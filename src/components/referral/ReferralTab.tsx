// Tab "Referral" di dashboard member: link undangan, saldo komisi 10%, data penarikan (bank / e-wallet),
// tombol Tarik (mencatat penarikan + membuka WA ke admin), riwayat penarikan dan daftar teman yang diundang.
import { useCallback, useEffect, useState } from 'react';
import { Copy, Check, Wallet, Landmark, Smartphone, Send, Clock, CheckCircle2, XCircle, Users, Gift, Pencil } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { PERSEN_KOMISI, MIN_TARIK, fmtRp, hitungSaldo, bolehTarik, dataTarikLengkap, labelJenis, pesanWaTarik, type DataTarik, type KomisiRow, type PenarikanRow, type UndanganRow } from '../../lib/referral';

const LP = {
  surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};
const HIJAU = '#4ade80';
const KUNING = '#facc15';
const WA_ADMIN_NO = '6281242224939';
const BANK = ['BCA', 'BRI', 'BNI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Jago', 'SeaBank'];
const EWALLET = ['DANA', 'OVO', 'GoPay', 'ShopeePay', 'LinkAja'];

const STATUS: Record<string, { label: string; warna: string; Ikon: typeof Clock }> = {
  proses:  { label: 'PROSES',  warna: KUNING,    Ikon: Clock },
  selesai: { label: 'SELESAI', warna: HIJAU,     Ikon: CheckCircle2 },
  ditolak: { label: 'DITOLAK', warna: '#f87171', Ikon: XCircle },
};

const input: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', background: 'rgba(2,6,23,0.55)', border: '1px solid var(--mr-border2)',
  color: 'var(--lp-text)', padding: '9px 11px', fontSize: 13, fontFamily: LP.sans, borderRadius: 8, outline: 'none',
};

export default function ReferralTab({ memberId, nama, referralCode, isMobile }: {
  memberId: string; nama: string; referralCode: string; isMobile: boolean;
}) {
  const [komisi, setKomisi] = useState<KomisiRow[]>([]);
  const [penarikan, setPenarikan] = useState<PenarikanRow[]>([]);
  const [undangan, setUndangan] = useState<UndanganRow[]>([]);
  const [data, setData] = useState<DataTarik | null>(null);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<DataTarik>({ tarik_jenis: 'bank', tarik_penyedia: '', tarik_nomor: '', tarik_atas_nama: '' });
  const [salinOk, setSalinOk] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  const [siap, setSiap] = useState(false);

  const link = `https://menolakrugi.com/?ref=${referralCode}`;

  const muat = useCallback(async () => {
    const [k, p, u, m] = await Promise.all([
      supabase.from('referral_komisi').select('*, member:members!referral_komisi_member_id_fkey(nama)').eq('referrer_id', memberId).order('created_at', { ascending: false }),
      supabase.from('referral_penarikan').select('*').eq('member_id', memberId).order('created_at', { ascending: false }),
      supabase.from('referrals').select('*').eq('referrer_id', memberId).order('created_at', { ascending: false }),
      supabase.from('members').select('tarik_jenis,tarik_penyedia,tarik_nomor,tarik_atas_nama').eq('id', memberId).maybeSingle(),
    ]);
    setKomisi((k.data || []) as KomisiRow[]); setPenarikan((p.data || []) as PenarikanRow[]); setUndangan((u.data || []) as UndanganRow[]);
    const d = (m.data as DataTarik) || null;
    setData(d);
    if (!dataTarikLengkap(d)) { setDraft({ tarik_jenis: d?.tarik_jenis || 'bank', tarik_penyedia: d?.tarik_penyedia || '', tarik_nomor: d?.tarik_nomor || '', tarik_atas_nama: d?.tarik_atas_nama || nama }); }
    setSiap(true);
  }, [memberId, nama]);

  useEffect(() => {
    muat();
    const ch = supabase.channel(`referral-${memberId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'referral_penarikan', filter: `member_id=eq.${memberId}` }, () => muat())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'referral_komisi', filter: `referrer_id=eq.${memberId}` }, () => muat())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [memberId, muat]);

  const saldo = hitungSaldo(komisi, penarikan);
  const totalKomisi = komisi.reduce((s, k) => s + Number(k.nominal || 0), 0);
  const cek = bolehTarik(saldo, data, penarikan);
  const lengkap = dataTarikLengkap(data);
  const formTampil = edit || (siap && !lengkap);

  const salin = () => { navigator.clipboard.writeText(link).then(() => { setSalinOk(true); setTimeout(() => setSalinOk(false), 2000); }).catch(() => {}); };

  const simpanData = async () => {
    if (!dataTarikLengkap(draft)) { setPesan('Lengkapi semua kolom data penarikan.'); return; }
    setSibuk(true); setPesan('');
    const isi = { tarik_jenis: draft.tarik_jenis, tarik_penyedia: draft.tarik_penyedia!.trim(), tarik_nomor: draft.tarik_nomor!.trim(), tarik_atas_nama: draft.tarik_atas_nama!.trim() };
    const { error } = await supabase.from('members').update(isi).eq('id', memberId);
    setSibuk(false);
    if (error) { setPesan('Gagal menyimpan: ' + error.message); return; }
    setData(isi); setEdit(false);
  };

  const tarik = async () => {
    if (!cek.ok || !data) return;
    if (!confirm(`Tarik ${fmtRp(saldo)} ke ${labelJenis(data.tarik_jenis)} ${data.tarik_penyedia} ${data.tarik_nomor} a.n. ${data.tarik_atas_nama}?`)) return;
    // Buka tab WA lebih dulu (dari klik langsung) supaya tidak diblokir popup blocker.
    const wa = window.open('', '_blank');
    setSibuk(true); setPesan('');
    const { error } = await supabase.from('referral_penarikan').insert({
      member_id: memberId, nominal: saldo, jenis: data.tarik_jenis, penyedia: data.tarik_penyedia,
      nomor: data.tarik_nomor, atas_nama: data.tarik_atas_nama, status: 'proses',
    });
    setSibuk(false);
    if (error) { wa?.close(); setPesan('Gagal mengajukan penarikan: ' + error.message); return; }
    const url = `https://wa.me/${WA_ADMIN_NO}?text=${encodeURIComponent(pesanWaTarik({ nama, nominal: saldo, ...data }))}`;
    if (wa) wa.location.href = url; else window.location.href = url;
    muat();
  };

  const kartu = (isi: React.ReactNode, gaya?: React.CSSProperties) => (
    <div style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: isMobile ? 16 : 20, ...gaya }}>{isi}</div>
  );
  const judul = (t: string) => <div style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 1, color: LP.muted, marginBottom: 12 }}>{t}</div>;
  const pilihan = draft.tarik_jenis === 'ewallet' ? EWALLET : BANK;

  return (
    <div className="mr-content-pad" style={{ padding: isMobile ? 16 : 24 }}>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: LP.mono, color: HIJAU, fontSize: 10, letterSpacing: 1, marginBottom: 6 }}>REFERRAL</div>
        <h2 style={{ fontFamily: LP.sans, fontSize: isMobile ? 20 : 24, fontWeight: 800, margin: '0 0 4px', color: LP.text }}>Ajak Teman, Dapat {PERSEN_KOMISI}%</h2>
        <p style={{ fontFamily: LP.sans, color: LP.muted, fontSize: 13, margin: 0, lineHeight: 1.6 }}>
          Setiap teman yang join lewat link kamu — kelas maupun indikator — kamu dapat {PERSEN_KOMISI}% dari pembayaran pertamanya, langsung jadi saldo yang bisa ditarik.
        </p>
      </div>

      {/* Saldo + link */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0,1fr)' : 'minmax(0,1fr) minmax(0,1.3fr)', gap: 14, marginBottom: 14 }}>
        <div style={{ background: 'linear-gradient(135deg, rgba(22,163,74,0.22), rgba(15,23,42,0.6))', border: '1px solid rgba(74,222,128,0.4)', borderRadius: 14, padding: isMobile ? 16 : 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: LP.mono, fontSize: 10, letterSpacing: 1, color: HIJAU }}><Wallet size={14} /> SALDO REWARD</div>
          <div style={{ fontFamily: LP.sans, fontSize: isMobile ? 30 : 36, fontWeight: 800, color: LP.text, margin: '6px 0 2px', letterSpacing: -1 }}>{fmtRp(saldo)}</div>
          <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted }}>Total komisi {fmtRp(totalKomisi)} · minimal tarik {fmtRp(MIN_TARIK)}</div>
          <button onClick={tarik} disabled={!cek.ok || sibuk}
            style={{ marginTop: 14, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '11px', borderRadius: 10, border: 'none',
              fontFamily: LP.mono, fontSize: 12.5, fontWeight: 800, cursor: cek.ok && !sibuk ? 'pointer' : 'not-allowed',
              background: cek.ok ? 'var(--mr-gold)' : 'rgba(148,163,184,0.18)', color: cek.ok ? '#fff' : LP.muted }}>
            <Send size={14} /> {sibuk ? 'MEMPROSES...' : 'TARIK SALDO'}
          </button>
          {!cek.ok && siap && <div style={{ fontFamily: LP.sans, fontSize: 11.5, color: LP.muted, marginTop: 8, textAlign: 'center' as const }}>{cek.alasan}</div>}
        </div>

        {kartu(<>
          {judul('LINK REFERRAL KAMU')}
          <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
            <div style={{ flex: 1, minWidth: 0, background: 'rgba(2,6,23,0.55)', border: `1px solid ${LP.border}`, borderRadius: 8, padding: '10px 12px', fontFamily: LP.mono, fontSize: 12, color: HIJAU, overflowX: 'auto' as const, whiteSpace: 'nowrap' as const }}>{link}</div>
            <button onClick={salin} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: LP.mono, fontSize: 11, fontWeight: 800, color: '#fff', background: salinOk ? '#15803d' : 'var(--mr-gold)', border: 'none', borderRadius: 8, padding: '0 14px', cursor: 'pointer', flexShrink: 0 }}>
              {salinOk ? <><Check size={13} /> TERSALIN</> : <><Copy size={13} /> SALIN</>}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' as const }}>
            <a href={`https://wa.me/?text=${encodeURIComponent('Belajar trading SMC & pakai indikator Menolak Rugi bareng aku: ' + link)}`} target="_blank" rel="noopener noreferrer"
              style={{ fontFamily: LP.mono, fontSize: 10.5, fontWeight: 700, color: '#25D366', border: '1px solid #25D36655', padding: '6px 12px', borderRadius: 7, textDecoration: 'none', background: '#25D36614' }}>Share WhatsApp ▸</a>
            <a href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Belajar trading SMC di Menolak Rugi!')}`} target="_blank" rel="noopener noreferrer"
              style={{ fontFamily: LP.mono, fontSize: 10.5, fontWeight: 700, color: '#229ED9', border: '1px solid #229ED955', padding: '6px 12px', borderRadius: 7, textDecoration: 'none', background: '#229ED914' }}>Share Telegram ▸</a>
          </div>
          <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, marginTop: 12, lineHeight: 1.6 }}>
            Teman cukup membuka link ini lalu daftar kelas atau beli indikator dalam 30 hari — undangannya tetap tercatat atas nama kamu.
          </div>
        </>)}
      </div>

      {/* Cara kerja */}
      {kartu(<>
        {judul('CARA KERJA')}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0,1fr)' : 'repeat(4, minmax(0,1fr))', gap: 12 }}>
          {[
            ['Bagikan link', 'Kirim link referral kamu ke teman.'],
            ['Teman join & bayar', 'Daftar kelas atau beli indikator lewat link itu.'],
            [`Saldo +${PERSEN_KOMISI}%`, 'Masuk otomatis setelah admin memverifikasi pembayarannya.'],
            ['Tarik saldo', `Minimal ${fmtRp(MIN_TARIK)}, ditransfer admin ke rekening / e-wallet kamu.`],
          ].map(([j, i], n) => (
            <div key={j} style={{ display: 'flex', gap: 10 }}>
              <span style={{ width: 24, height: 24, borderRadius: '50%', flexShrink: 0, background: 'rgba(74,222,128,0.15)', color: HIJAU, fontFamily: LP.mono, fontSize: 11, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n + 1}</span>
              <div><div style={{ fontFamily: LP.sans, fontSize: 13, fontWeight: 700, color: LP.text }}>{j}</div><div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, lineHeight: 1.5, marginTop: 2 }}>{i}</div></div>
            </div>
          ))}
        </div>
      </>, { marginBottom: 14 })}

      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0,1fr)' : 'minmax(0,1fr) minmax(0,1fr)', gap: 14, marginBottom: 14, alignItems: 'start' }}>
        {/* Data penarikan */}
        {kartu(<>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {judul('DATA PENARIKAN')}
            {lengkap && !edit && (
              <button onClick={() => { setDraft({ ...data! }); setEdit(true); setPesan(''); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: LP.mono, fontSize: 10, fontWeight: 700, color: LP.muted, background: 'none', border: `1px solid ${LP.border}`, borderRadius: 6, padding: '4px 9px', cursor: 'pointer', marginBottom: 12 }}>
                <Pencil size={11} /> UBAH
              </button>
            )}
          </div>
          {formTampil ? (
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 8 }}>
                {([['bank', 'Bank', Landmark], ['ewallet', 'E-wallet', Smartphone]] as const).map(([id, l, Ikon]) => {
                  const on = draft.tarik_jenis === id;
                  return (
                    <button key={id} onClick={() => setDraft(d => ({ ...d, tarik_jenis: id, tarik_penyedia: '' }))}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px', borderRadius: 8, cursor: 'pointer', fontFamily: LP.sans, fontSize: 13, fontWeight: 700,
                        color: on ? HIJAU : LP.muted, background: on ? 'rgba(22,163,74,0.16)' : 'transparent', border: `1px solid ${on ? 'rgba(74,222,128,0.5)' : LP.border}` }}>
                      <Ikon size={14} /> {l}
                    </button>
                  );
                })}
              </div>
              <label style={{ fontFamily: LP.sans, fontSize: 11.5, color: LP.muted }}>{draft.tarik_jenis === 'ewallet' ? 'Nama e-wallet' : 'Nama bank'}
                <input list="mr-tarik-penyedia" value={draft.tarik_penyedia || ''} onChange={e => setDraft(d => ({ ...d, tarik_penyedia: e.target.value }))} placeholder={draft.tarik_jenis === 'ewallet' ? 'mis. DANA' : 'mis. BCA'} style={{ ...input, marginTop: 4 }} />
                <datalist id="mr-tarik-penyedia">{pilihan.map(p => <option key={p} value={p} />)}</datalist>
              </label>
              <label style={{ fontFamily: LP.sans, fontSize: 11.5, color: LP.muted }}>{draft.tarik_jenis === 'ewallet' ? 'Nomor HP e-wallet' : 'Nomor rekening'}
                <input inputMode="numeric" value={draft.tarik_nomor || ''} onChange={e => setDraft(d => ({ ...d, tarik_nomor: e.target.value }))} style={{ ...input, marginTop: 4, fontFamily: LP.mono }} />
              </label>
              <label style={{ fontFamily: LP.sans, fontSize: 11.5, color: LP.muted }}>Atas nama
                <input value={draft.tarik_atas_nama || ''} onChange={e => setDraft(d => ({ ...d, tarik_atas_nama: e.target.value }))} style={{ ...input, marginTop: 4 }} />
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={simpanData} disabled={sibuk} style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none', background: 'var(--mr-gold)', color: '#fff', fontFamily: LP.mono, fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>SIMPAN</button>
                {edit && <button onClick={() => { setEdit(false); setPesan(''); }} style={{ padding: '10px 14px', borderRadius: 8, border: `1px solid ${LP.border}`, background: 'transparent', color: LP.muted, fontFamily: LP.mono, fontSize: 12, cursor: 'pointer' }}>BATAL</button>}
              </div>
              <div style={{ fontFamily: LP.sans, fontSize: 11.5, color: LP.muted, lineHeight: 1.5 }}>Pastikan nama sesuai rekening / akun e-wallet supaya transfer tidak gagal.</div>
            </div>
          ) : lengkap ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(74,222,128,0.12)', color: HIJAU, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {data!.tarik_jenis === 'ewallet' ? <Smartphone size={18} /> : <Landmark size={18} />}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: LP.sans, fontSize: 14, fontWeight: 700, color: LP.text }}>{data!.tarik_penyedia} · <span style={{ fontFamily: LP.mono }}>{data!.tarik_nomor}</span></div>
                <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted }}>{labelJenis(data!.tarik_jenis)} a.n. {data!.tarik_atas_nama}</div>
              </div>
            </div>
          ) : null}
          {pesan && <div style={{ fontFamily: LP.sans, fontSize: 12, color: '#f87171', marginTop: 10 }}>{pesan}</div>}
        </>)}

        {/* Riwayat penarikan */}
        {kartu(<>
          {judul('RIWAYAT PENARIKAN')}
          {penarikan.length === 0 ? (
            <div style={{ fontFamily: LP.sans, fontSize: 13, color: LP.muted, padding: '14px 0', textAlign: 'center' as const }}>Belum ada penarikan.</div>
          ) : penarikan.map(p => {
            const st = STATUS[p.status] || STATUS.proses;
            return (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${LP.border}` }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: LP.sans, fontSize: 14, fontWeight: 700, color: LP.text }}>{fmtRp(p.nominal)}</div>
                  <div style={{ fontFamily: LP.mono, fontSize: 10.5, color: LP.muted, marginTop: 2 }}>
                    {new Date(p.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} · {p.penyedia} {p.nomor}
                  </div>
                  {p.status === 'ditolak' && p.catatan_admin && <div style={{ fontFamily: LP.sans, fontSize: 11.5, color: '#fca5a5', marginTop: 3 }}>Alasan: {p.catatan_admin} — saldo sudah kembali.</div>}
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: LP.mono, fontSize: 10, fontWeight: 800, color: st.warna, border: `1px solid ${st.warna}66`, background: `${st.warna}14`, padding: '3px 8px', borderRadius: 999, flexShrink: 0 }}>
                  <st.Ikon size={11} /> {st.label}
                </span>
              </div>
            );
          })}
          {penarikan.some(p => p.status === 'proses') && <div style={{ fontFamily: LP.sans, fontSize: 11.5, color: LP.muted, marginTop: 10, lineHeight: 1.5 }}>Penarikan diproses admin maksimal 1×24 jam di hari kerja.</div>}
        </>)}
      </div>

      {/* Teman diundang */}
      {kartu(<>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{judul(`TEMAN YANG KAMU UNDANG (${undangan.length})`)}</div>
        {undangan.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: LP.sans, fontSize: 13, color: LP.muted, padding: '8px 0' }}><Users size={16} /> Belum ada yang join. Mulai bagikan link kamu!</div>
        ) : undangan.map(u => {
          const k = komisi.find(x => x.member_id === u.referred_member_id);
          return (
            <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${LP.border}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: LP.sans, fontSize: 13.5, fontWeight: 600, color: LP.text }}>{u.referred_name || 'Member baru'}</div>
                <div style={{ fontFamily: LP.mono, fontSize: 10.5, color: LP.muted, marginTop: 2 }}>{new Date(u.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>
              {k ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: LP.mono, fontSize: 11, fontWeight: 800, color: HIJAU }}><Gift size={12} /> +{fmtRp(k.nominal)}</span>
              ) : (
                <span style={{ fontFamily: LP.mono, fontSize: 10, color: LP.muted, border: `1px solid ${LP.border}`, padding: '3px 8px', borderRadius: 999 }}>Menunggu pembayaran</span>
              )}
            </div>
          );
        })}
      </>)}
      <div className="mr-bottom-spacer" />
    </div>
  );
}
