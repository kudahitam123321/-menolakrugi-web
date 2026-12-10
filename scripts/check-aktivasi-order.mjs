// Cek aktivasi order bersama admin + webhook Midtrans (src/lib/aktivasiOrder.ts) dengan database tiruan di memori.
// Pakai: node scripts/check-aktivasi-order.mjs
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const out = join('node_modules', '.cache', 'bt-check', `aktivasi-${Date.now()}.mjs`);
execSync(`npx esbuild src/lib/aktivasiOrder.ts --bundle --format=esm --platform=node --log-level=error --outfile="${out}"`, { stdio: 'inherit' });
const L = await import(pathToFileURL(resolve(out)).href);

// Tiruan kecil supabase-js: from().select/update/insert().eq/neq().maybeSingle()/single(), lalu await.
function dbTiruan(tabel) {
  return {
    tabel,
    from(nama) {
      const t = (tabel[nama] ||= []);
      let mode = 'select', payload = null, satu = false, kembali = false;
      const filter = [];
      const b = {
        select() { if (mode !== 'select') kembali = true; return b; },
        update(p) { mode = 'update'; payload = p; return b; },
        insert(p) { mode = 'insert'; payload = p; return b; },
        eq(k, v) { filter.push((r) => r[k] === v); return b; },
        neq(k, v) { filter.push((r) => r[k] !== v); return b; },
        maybeSingle() { satu = true; return b; },
        single() { satu = true; return b; },
        then(ok, gagal) {
          let data = null;
          if (mode === 'insert') { const rows = [].concat(payload).map((r) => ({ id: `id${t.length + 1}`, ...r })); t.push(...rows); data = rows; }
          else {
            const cocok = t.filter((r) => filter.every((f) => f(r)));
            if (mode === 'update') { cocok.forEach((r) => Object.assign(r, payload)); data = kembali ? cocok.map((r) => ({ ...r })) : null; }
            else data = cocok.map((r) => ({ ...r }));
          }
          if (satu) data = data?.[0] ?? null;
          return Promise.resolve({ data, error: null }).then(ok, gagal);
        },
      };
      return b;
    },
  };
}

const awal = () => dbTiruan({
  orders: [
    { id: 'o1', status: 'pending', member_id: 'm1', nama_member: 'Budi', plan_type: 'lifetime', tier_member: 'Indikator Lifetime', kode_diskon: null, total_bayar: 1500000 },
    { id: 'o2', status: 'pending', member_id: 'm2', nama_member: 'Sari', plan_type: null, tier_member: 'platinum', kode_diskon: 'UPGRADE:gold', total_bayar: 3000000 },
  ],
  members: [
    { id: 'm1', nama: 'Budi', is_active: false, referred_by: 'r1', tier: 'Indikator Lifetime' },
    { id: 'm2', nama: 'Sari', is_active: true, referred_by: null, tier: 'SMC Gold Mentorship' },
    { id: 'r1', nama: 'Rudi', is_active: true, referred_by: null },
  ],
  pricing_tiers: [{ id: 'platinum', name: 'SMC Platinum 1-on-1' }],
  referral_komisi: [], referrals: [{ id: 'x', referred_member_id: 'm1', status: 'pending' }],
});

// 1. Order indikator via Midtrans: order aktif, member aktif, komisi 10% sekali, sinkron Discord.
{
  const db = awal(); const sync = [];
  const now = new Date('2026-12-07T05:00:00Z');
  const h = await L.aktifkanOrder(db, 'o1', { via: 'midtrans', now, syncIndikator: async (id) => { sync.push(id); } });
  assert.equal(h.menang, true);
  const o = db.tabel.orders[0];
  assert.equal(o.status, 'aktif');
  assert.equal(o.activated_at, now.toISOString());
  assert.equal(o.dibayar_via, 'midtrans');
  assert.equal(o.paid_at, now.toISOString());
  assert.equal(db.tabel.members[0].is_active, true);
  assert.equal(db.tabel.referral_komisi.length, 1);
  assert.equal(db.tabel.referral_komisi[0].nominal, 150000);
  assert.equal(db.tabel.referral_komisi[0].referrer_id, 'r1');
  assert.equal(db.tabel.referrals[0].status, 'rewarded');
  assert.deepEqual(sync, ['m1']);

  // 1b. Webhook datang lagi → tidak ada efek kedua.
  const h2 = await L.aktifkanOrder(db, 'o1', { via: 'midtrans', now, syncIndikator: async (id) => { sync.push(id); } });
  assert.equal(h2.menang, false);
  assert.equal(db.tabel.referral_komisi.length, 1);
  assert.deepEqual(sync, ['m1']);
}

// 2. Dua webhook bersamaan → hanya satu yang menang, komisi tetap satu.
{
  const db = awal();
  const [a, b] = await Promise.all([L.aktifkanOrder(db, 'o1', { via: 'midtrans' }), L.aktifkanOrder(db, 'o1', { via: 'midtrans' })]);
  assert.equal([a.menang, b.menang].filter(Boolean).length, 1);
  assert.equal(db.tabel.referral_komisi.length, 1);
}

// 3. Order upgrade: tier naik ke nama kelas tujuan; order kelas tidak memicu sinkron indikator.
{
  const db = awal(); const sync = [];
  const h = await L.aktifkanOrder(db, 'o2', { via: 'midtrans', syncIndikator: async (id) => { sync.push(id); } });
  assert.equal(h.menang, true);
  assert.equal(db.tabel.members[1].tier, 'SMC Platinum 1-on-1');
  assert.ok(h.pesan.some((p) => p.ok && p.teks.includes('SMC Platinum 1-on-1')));
  assert.deepEqual(sync, []);
  assert.equal(db.tabel.referral_komisi.length, 0);
}

// 4. Admin (paksa): kolom Midtrans tidak ditulis (aman sebelum migrasi), catatan ikut, nominal referral ditanya bila kosong.
{
  const db = awal();
  db.tabel.orders[0].total_bayar = null;
  const h = await L.aktifkanOrder(db, 'o1', { via: 'manual', paksa: true, tambahan: { catatan: 'ok' }, mintaNominal: async () => 2000000 });
  assert.equal(h.menang, true);
  const o = db.tabel.orders[0];
  assert.equal(o.catatan, 'ok');
  assert.equal('dibayar_via' in o, false);
  assert.equal(o.total_bayar, 2000000);
  assert.equal(db.tabel.referral_komisi[0].nominal, 200000);
  // Admin memilih "aktif" lagi → tetap jalan (paksa), komisi tidak dobel.
  const h2 = await L.aktifkanOrder(db, 'o1', { via: 'manual', paksa: true });
  assert.equal(h2.menang, true);
  assert.equal(db.tabel.referral_komisi.length, 1);
}

// 5. Order tidak ada → tidak menang.
assert.equal((await L.aktifkanOrder(awal(), 'zzz', { via: 'midtrans' })).menang, false);

console.log('check-aktivasi-order: semua lolos');
