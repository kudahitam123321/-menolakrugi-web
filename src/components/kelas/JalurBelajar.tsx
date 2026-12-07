// Tab "Kelas Saya" di dashboard member: kurikulum sebagai jalur belajar (roadmap) vertikal.
// Tiap tahap (Intro → Basic → Tips Basic → Advanced → Tips Advanced) berisi langkah bernomor
// yang dihubungkan garis progres. Logika simpan progres tetap di DashboardPage (lewat callback).

import { useState } from 'react';
import { Check, Play, Lock, Star, RotateCcw, Clock, XCircle, ArrowRight, Flag, Compass, ChevronDown } from 'lucide-react';

const LP = {
  surface: 'var(--lp-surface)', text: 'var(--lp-text)', muted: 'var(--lp-muted)', border: 'var(--lp-border)',
  primary: 'var(--lp-primary)', danger: 'var(--lp-danger)',
  sans: '"Geist",system-ui,sans-serif', mono: '"Geist Mono",monospace',
};
const HIJAU = '#4ade80';
const ORANYE = '#fb923c';
const UNGU = '#a78bfa';

const TAHAP: { id: string; label: string; ket: string; warna: string; advanced?: boolean }[] = [
  { id: 'intro',         label: 'Intro',         ket: 'Kenali cara belajar di Menolak Rugi', warna: '#facc15' },
  { id: 'basic',         label: 'Basic',         ket: 'Fondasi SMC: struktur, POI, sampai entry', warna: HIJAU },
  { id: 'tips-basic',    label: 'Tips Basic',    ket: 'Latihan mapping & studi kasus', warna: '#2dd4bf' },
  { id: 'advanced',      label: 'Advanced',      ket: 'Setup lanjutan untuk member Advanced', warna: UNGU, advanced: true },
  { id: 'tips-advanced', label: 'Tips Advanced', ket: 'Studi kasus lanjutan', warna: '#c084fc', advanced: true },
];

export interface VideoKelas {
  id: string; judul: string; deskripsi?: string | null; kategori: string; urutan: number;
  youtube_url?: string | null; coming_soon_img?: string | null;
}

function infoVideo(v: VideoKelas) {
  const ytId = v.youtube_url?.match(/(?:youtu\.be\/|v=)([^&?/\s]+)/)?.[1];
  const extUrl = v.youtube_url && !ytId ? v.youtube_url : null;
  return {
    href: ytId ? `https://youtube.com/watch?v=${ytId}` : extUrl,
    thumb: ytId ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` : (v.coming_soon_img || null),
  };
}

export default function JalurBelajar({ videos, progress, ratings, isAdvance, advanceReq, isMobile,
  onTonton, onSelesai, onReset, onRate, onRequestAdvance, onBukaTab }: {
  videos: VideoKelas[];
  progress: Record<string, string>;
  ratings: Record<string, number>;
  isAdvance: boolean;
  advanceReq: { status?: string; alasan_tolak?: string | null } | null;
  isMobile: boolean;
  onTonton: (v: VideoKelas) => void;
  onSelesai: (v: VideoKelas) => void;
  onReset: (v: VideoKelas) => void;
  onRate: (videoId: string, star: number) => void;
  onRequestAdvance: () => void;
  onBukaTab?: (tab: string) => void;
}) {
  const tahap = TAHAP.map(t => ({
    ...t,
    locked: !!t.advanced && !isAdvance,
    vids: videos.filter(v => v.kategori === t.id).sort((a, b) => a.urutan - b.urutan),
  })).filter(t => t.vids.length);

  // Langkah berikutnya: video pertama (urut tahap) yang punya link dan belum selesai.
  const terbuka = tahap.filter(t => !t.locked).flatMap(t => t.vids);
  const bisaDitonton = terbuka.filter(v => infoVideo(v).href);
  const selesai = bisaDitonton.filter(v => progress[v.id] === 'selesai').length;
  const total = bisaDitonton.length;
  const pct = total ? Math.round(selesai / total * 100) : 0;
  const berikut = bisaDitonton.find(v => progress[v.id] !== 'selesai') || null;
  const tahapBerikut = berikut ? tahap.find(t => t.id === berikut.kategori) : null;
  const thumbW = isMobile ? 96 : 168;

  return (
    <div>
      <PanduanUrutan tahap={tahap} progress={progress} isAdvance={isAdvance} advanceReq={advanceReq} isMobile={isMobile}
        adaProgres={selesai > 0} onRequestAdvance={onRequestAdvance} onBukaTab={onBukaTab} />
      <style>{`
        .jb-step:hover .jb-card { border-color: rgba(74,222,128,0.35); background: rgba(15,23,42,0.7); }
        .jb-btn { display:inline-flex; align-items:center; gap:5px; font-family:${LP.mono}; font-size:10.5px; font-weight:700; padding:5px 11px; border-radius:7px; cursor:pointer; text-decoration:none; line-height:1.2; }
        @keyframes jbDenyut { 0%,100% { box-shadow: 0 0 0 0 rgba(251,146,60,0.55); } 50% { box-shadow: 0 0 0 7px rgba(251,146,60,0); } }
      `}</style>

      {/* ── Ringkasan + lanjut belajar ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0,1fr) minmax(0,1.4fr)', gap: 12, marginBottom: 22 }}>
        <div style={{ background: LP.surface, border: `1px solid ${LP.border}`, borderRadius: 14, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg width={72} height={72} viewBox="0 0 72 72" style={{ flexShrink: 0, display: 'block' }}>
            <circle cx={36} cy={36} r={30} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth={7} />
            <circle cx={36} cy={36} r={30} fill="none" stroke={HIJAU} strokeWidth={7} strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 30 * pct / 100} ${2 * Math.PI * 30}`} transform="rotate(-90 36 36)" />
            <text x={36} y={41} textAnchor="middle" fill="#F8FAFC" style={{ fontFamily: LP.mono, fontSize: 15, fontWeight: 800 }}>{pct}%</text>
          </svg>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 1, color: LP.muted }}>PROGRES BELAJAR</div>
            <div style={{ fontFamily: LP.sans, fontSize: 18, fontWeight: 800, color: LP.text, marginTop: 3 }}>{selesai} dari {total} video</div>
            <div style={{ display: 'flex', gap: 5, marginTop: 8, flexWrap: 'wrap' as const }}>
              {tahap.map(t => {
                const v = t.vids.filter(x => infoVideo(x).href);
                const d = v.filter(x => progress[x.id] === 'selesai').length;
                const beres = !t.locked && v.length > 0 && d === v.length;
                return (
                  <a key={t.id} href={`#jb-${t.id}`} onClick={e => { e.preventDefault(); document.getElementById(`jb-${t.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                    title={t.locked ? 'Butuh Advanced' : `${d}/${v.length} selesai`}
                    style={{ fontFamily: LP.mono, fontSize: 9.5, fontWeight: 700, padding: '2px 7px', borderRadius: 999, textDecoration: 'none',
                      color: t.locked ? LP.muted : t.warna, border: `1px solid ${t.locked ? 'rgba(148,163,184,0.3)' : t.warna + '66'}`,
                      background: beres ? t.warna + '22' : 'transparent' }}>
                    {t.locked ? '🔒 ' : beres ? '✓ ' : ''}{t.label}
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ background: 'linear-gradient(135deg, rgba(251,146,60,0.14), rgba(15,23,42,0.55))', border: '1px solid rgba(251,146,60,0.35)', borderRadius: 14, padding: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
          {berikut ? (
            <>
              <Thumb v={berikut} w={isMobile ? 104 : 150} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 1, color: ORANYE }}>LANJUT DARI SINI · {tahapBerikut?.label.toUpperCase()}</div>
                <div style={{ fontFamily: LP.sans, fontSize: 15, fontWeight: 700, color: LP.text, margin: '4px 0 10px', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>{berikut.judul}</div>
                <a href={infoVideo(berikut).href!} target="_blank" rel="noopener noreferrer" onClick={() => onTonton(berikut)} className="jb-btn"
                  style={{ background: ORANYE, color: '#1c1917', fontSize: 11.5, padding: '7px 14px' }}>
                  <Play size={12} fill="#1c1917" /> {progress[berikut.id] === 'mulai' ? 'LANJUTKAN' : 'MULAI TONTON'}
                </a>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Flag size={28} color={HIJAU} />
              <div>
                <div style={{ fontFamily: LP.sans, fontSize: 16, fontWeight: 800, color: LP.text }}>Semua materi selesai 🎉</div>
                <div style={{ fontFamily: LP.sans, fontSize: 12.5, color: LP.muted, marginTop: 3 }}>Saatnya praktik dan isi jurnal trading.</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Jalur per tahap ── */}
      {tahap.map((t, ti) => {
        const d = t.vids.filter(v => progress[v.id] === 'selesai').length;
        // Tahap terkunci cukup cuplikan 3 materi supaya halaman tidak kepanjangan.
        const vids = t.locked ? t.vids.slice(0, 3) : t.vids;
        const sisa = t.vids.length - vids.length;
        return (
          <section key={t.id} id={`jb-${t.id}`} style={{ marginBottom: 26, scrollMarginTop: 80 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: t.locked ? 'rgba(148,163,184,0.12)' : t.warna + '22', border: `1px solid ${t.locked ? 'rgba(148,163,184,0.3)' : t.warna + '77'}`,
                color: t.locked ? LP.muted : t.warna, fontFamily: LP.mono, fontWeight: 800, fontSize: 14 }}>
                {t.locked ? <Lock size={15} /> : ti + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' as const }}>
                  <span style={{ fontFamily: LP.mono, fontSize: 10, letterSpacing: 1, color: t.locked ? LP.muted : t.warna }}>TAHAP {ti + 1}</span>
                  <span style={{ fontFamily: LP.sans, fontSize: 17, fontWeight: 800, color: LP.text }}>{t.label}</span>
                </div>
                <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, marginTop: 1 }}>{t.ket}</div>
              </div>
              <div style={{ textAlign: 'right' as const, flexShrink: 0 }}>
                <div style={{ fontFamily: LP.mono, fontSize: 12, fontWeight: 700, color: t.locked ? LP.muted : LP.text }}>{t.locked ? `Terkunci · ${t.vids.length} materi` : `${d}/${vids.length}`}</div>
                {!t.locked && <div style={{ width: 80, height: 4, borderRadius: 4, background: 'rgba(148,163,184,0.18)', marginTop: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${vids.length ? d / vids.length * 100 : 0}%`, height: '100%', background: t.warna }} />
                </div>}
              </div>
            </div>

            {t.locked && (
              <div style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(167,139,250,0.35)', borderRadius: 12, padding: '14px 16px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' as const }}>
                <div style={{ flex: 1, minWidth: 200, fontFamily: LP.sans, fontSize: 13, color: LP.text, lineHeight: 1.55 }}>
                  Tahap ini untuk member <b style={{ color: UNGU }}>Advanced</b>. Ajukan naik kelas dengan melampirkan jurnal trading.
                </div>
                {advanceReq?.status === 'pending' ? (
                  <span className="jb-btn" style={{ color: HIJAU, border: '1px solid rgba(74,222,128,0.4)', cursor: 'default' }}><Clock size={12} /> SEDANG DIREVIEW ADMIN</span>
                ) : advanceReq?.status === 'rejected' ? (
                  <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 6, alignItems: 'flex-end' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: LP.mono, fontSize: 10.5, color: '#fca5a5' }}>
                      <XCircle size={12} /> DITOLAK — {advanceReq.alasan_tolak?.split('\n')[0] || 'lihat notifikasi'}
                    </span>
                    <button onClick={onRequestAdvance} className="jb-btn" style={{ color: '#fff', background: '#7c3aed', border: 'none' }}>AJUKAN ULANG <ArrowRight size={12} /></button>
                  </div>
                ) : (
                  <button onClick={onRequestAdvance} className="jb-btn" style={{ color: '#fff', background: '#7c3aed', border: 'none', fontSize: 11.5, padding: '8px 14px' }}>REQUEST NAIK KELAS <ArrowRight size={12} /></button>
                )}
              </div>
            )}

            <div>
              {vids.map((v, i) => {
                const s = progress[v.id];
                const { href } = infoVideo(v);
                const done = !t.locked && s === 'selesai';
                const sekarang = !t.locked && berikut?.id === v.id;
                const akhir = i === vids.length - 1 && !sisa;
                const garisIsi = done && !akhir;
                const warnaNode = t.locked ? 'rgba(148,163,184,0.35)' : done ? t.warna : sekarang ? ORANYE : 'rgba(148,163,184,0.45)';
                return (
                  <div key={v.id} className="jb-step" style={{ display: 'flex', gap: isMobile ? 10 : 14 }}>
                    {/* Node + garis */}
                    <div style={{ width: 34, flexShrink: 0, display: 'flex', flexDirection: 'column' as const, alignItems: 'center' }}>
                      <div style={{ width: 30, height: 30, borderRadius: '50%', flexShrink: 0, marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: done ? t.warna : sekarang ? 'rgba(251,146,60,0.18)' : 'rgba(2,6,23,0.6)',
                        border: `2px ${!href && !t.locked ? 'dashed' : 'solid'} ${warnaNode}`,
                        color: done ? '#052e16' : sekarang ? ORANYE : LP.muted, fontFamily: LP.mono, fontSize: 12, fontWeight: 800,
                        animation: sekarang ? 'jbDenyut 2s ease-in-out infinite' : undefined }}>
                        {t.locked ? <Lock size={12} /> : done ? <Check size={15} strokeWidth={3} /> : sekarang ? <Play size={12} fill={ORANYE} /> : i + 1}
                      </div>
                      {!akhir && <div style={{ width: 2, flex: 1, minHeight: 14, background: garisIsi ? t.warna : 'rgba(148,163,184,0.22)', borderRadius: 2 }} />}
                    </div>

                    {/* Kartu langkah */}
                    <div className="jb-card" style={{ flex: 1, minWidth: 0, display: 'flex', gap: isMobile ? 10 : 14, alignItems: 'center', margin: '6px 0',
                      padding: isMobile ? 8 : 10, borderRadius: 12, transition: 'border-color .15s, background .15s',
                      background: sekarang ? 'rgba(251,146,60,0.08)' : LP.surface,
                      border: `1px solid ${sekarang ? 'rgba(251,146,60,0.5)' : LP.border}`, opacity: t.locked ? 0.55 : 1 }}>
                      <Thumb v={v} w={thumbW} redup={done} kunci={t.locked} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' as const, marginBottom: 2 }}>
                          <span style={{ fontFamily: LP.mono, fontSize: 9.5, color: t.locked ? LP.muted : t.warna, letterSpacing: 0.6 }}>LANGKAH {i + 1}</span>
                          {sekarang && <span style={{ fontFamily: LP.mono, fontSize: 9, fontWeight: 800, color: '#1c1917', background: ORANYE, padding: '1px 6px', borderRadius: 4 }}>SEDANG DI SINI</span>}
                          {done && <span style={{ fontFamily: LP.mono, fontSize: 9, fontWeight: 700, color: t.warna }}>✓ SELESAI</span>}
                          {!href && !t.locked && <span style={{ fontFamily: LP.mono, fontSize: 9, color: LP.muted, border: `1px solid ${LP.border}`, padding: '0 6px', borderRadius: 4 }}>SEGERA</span>}
                        </div>
                        <div style={{ fontFamily: LP.sans, fontSize: isMobile ? 13 : 14, fontWeight: 700, color: LP.text, lineHeight: 1.35 }}>{v.judul}</div>
                        {v.deskripsi && !isMobile && (
                          <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, lineHeight: 1.5, marginTop: 3, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>{v.deskripsi}</div>
                        )}
                        {href && !t.locked && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' as const, marginTop: 8 }}>
                            <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => onTonton(v)} className="jb-btn"
                              style={done ? { color: LP.text, border: `1px solid ${LP.border}` } : { color: '#fff', background: 'var(--mr-gold)', border: '1px solid transparent' }}>
                              <Play size={11} /> {done ? 'TONTON LAGI' : 'TONTON'}
                            </a>
                            {done ? (
                              <button onClick={() => onReset(v)} className="jb-btn" style={{ color: LP.muted, background: 'transparent', border: `1px solid ${LP.border}` }}>
                                <RotateCcw size={11} /> RESET
                              </button>
                            ) : (
                              <button onClick={() => onSelesai(v)} className="jb-btn" style={{ color: HIJAU, background: 'rgba(22,163,74,0.14)', border: '1px solid rgba(74,222,128,0.4)' }}>
                                <Check size={11} /> TANDAI SELESAI
                              </button>
                            )}
                            <div style={{ display: 'flex', gap: 1, marginLeft: 2 }} title="Beri rating video">
                              {[1, 2, 3, 4, 5].map(star => (
                                <button key={star} onClick={() => onRate(v.id, star)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 1, lineHeight: 1, display: 'flex' }}>
                                  <Star size={12} fill={(ratings[v.id] || 0) >= star ? '#facc15' : 'none'} color={(ratings[v.id] || 0) >= star ? '#facc15' : 'rgba(148,163,184,0.5)'} />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {sisa > 0 && (
                <div style={{ display: 'flex', gap: isMobile ? 10 : 14, alignItems: 'center' }}>
                  <div style={{ width: 34, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'rgba(148,163,184,0.35)', marginTop: 4 }} />
                  </div>
                  <div style={{ fontFamily: LP.mono, fontSize: 11, color: LP.muted, padding: '8px 0' }}>+ {sisa} materi lagi terbuka setelah naik kelas Advanced</div>
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Thumb({ v, w, redup, kunci }: { v: VideoKelas; w: number; redup?: boolean; kunci?: boolean }) {
  const { thumb } = infoVideo(v);
  const h = Math.round(w * 9 / 16);
  return (
    <div style={{ width: w, height: h, flexShrink: 0, borderRadius: 8, overflow: 'hidden', position: 'relative' as const,
      background: 'linear-gradient(135deg, rgba(22,163,74,0.25), rgba(15,23,42,0.9))', border: '1px solid rgba(255,255,255,0.06)' }}>
      {thumb && !kunci && <img src={thumb} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: redup ? 'grayscale(0.5) brightness(0.7)' : undefined }} />}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {kunci ? <Lock size={18} color="rgba(226,232,240,0.7)" /> : !thumb ? <Play size={18} color="rgba(226,232,240,0.7)" /> : redup ? (
          <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(22,163,74,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Check size={15} color="#fff" strokeWidth={3} /></div>
        ) : null}
      </div>
    </div>
  );
}


// ── Panduan urutan belajar ──────────────────────────────────────────────────
// Langkah tetap (tonton berurutan → praktik di jurnal → naik kelas → Advanced);
// status tiap langkah dihitung dari progres member supaya ia tahu sedang di mana.
const KUNCI_PANDUAN = 'mr_panduan_kelas_tutup';

function PanduanUrutan({ tahap, progress, isAdvance, advanceReq, isMobile, adaProgres, onRequestAdvance, onBukaTab }: {
  tahap: { id: string; label: string; warna: string; locked: boolean; vids: VideoKelas[] }[];
  progress: Record<string, string>;
  isAdvance: boolean;
  advanceReq: { status?: string } | null;
  isMobile: boolean;
  adaProgres: boolean;
  onRequestAdvance: () => void;
  onBukaTab?: (tab: string) => void;
}) {
  const [buka, setBuka] = useState(() => {
    const s = localStorage.getItem(KUNCI_PANDUAN);
    return s === null ? !adaProgres : s === '0';
  });
  const ubah = () => { const b = !buka; setBuka(b); localStorage.setItem(KUNCI_PANDUAN, b ? '0' : '1'); };

  const beres = (...ids: string[]) => ids.every(id => {
    const t = tahap.find(x => x.id === id);
    if (!t) return true;                       // tahap tanpa video tidak menghalangi
    if (t.locked) return false;
    const v = t.vids.filter(x => infoVideo(x).href);
    return v.every(x => progress[x.id] === 'selesai');
  });
  const pending = advanceReq?.status === 'pending';

  const ada = (id: string) => tahap.some(t => t.id === id);
  // Langkah tonton hanya muncul kalau tahapnya punya video (mis. belum ada video Intro).
  const semua: { judul: string; isi: string; selesai: boolean; tampil?: boolean; aksi?: { label: string; jalan: () => void } }[] = [
    { judul: 'Tonton Intro dulu', selesai: beres('intro'), tampil: ada('intro'),
      isi: 'Pahami cara belajar di Menolak Rugi dan cara pakai dashboard ini sebelum masuk materi.' },
    { judul: 'Kerjakan Basic berurutan', selesai: beres('basic'), tampil: ada('basic'),
      isi: 'Ikuti dari Langkah 1, jangan loncat — tiap materi dipakai di materi berikutnya. Setelah menonton, buka chart dan coba mapping sendiri, baru klik TANDAI SELESAI.' },
    { judul: 'Latihan di Tips Basic', selesai: beres('tips-basic'), tampil: ada('tips-basic'),
      isi: 'Studi kasus dan latihan mapping. Ulangi video yang belum paham sampai bisa menandai struktur dan POI sendiri.' },
    { judul: 'Praktik & isi Jurnal Trading', selesai: isAdvance,
      isi: 'Praktik di akun demo atau risk kecil (0,2–0,5% per trade). Catat setiap trade di Jurnal — jurnal inilah yang dinilai saat naik kelas.',
      aksi: onBukaTab ? { label: 'BUKA JURNAL', jalan: () => onBukaTab('jurnal') } : undefined },
    { judul: 'Ajukan naik kelas Advanced', selesai: isAdvance,
      isi: pending ? 'Pengajuanmu sedang direview admin. Sambil menunggu, tetap isi jurnal.' : 'Kalau Basic sudah dikuasai dan jurnal konsisten, ajukan naik kelas dengan melampirkan jurnalmu.',
      aksi: !isAdvance && !pending ? { label: 'REQUEST NAIK KELAS', jalan: onRequestAdvance } : undefined },
    { judul: 'Advanced → Tips Advanced', selesai: isAdvance && beres('advanced', 'tips-advanced'),
      isi: 'Setup lanjutan dan studi kasusnya, dengan urutan yang sama: tonton → praktik → tandai selesai.' },
  ];
  const langkah = semua.filter(l => l.tampil !== false);
  const sekarang = langkah.findIndex(l => !l.selesai);

  return (
    <div style={{ background: 'linear-gradient(135deg, rgba(56,189,248,0.10), rgba(15,23,42,0.55))', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 14, marginBottom: 16, overflow: 'hidden' }}>
      <button onClick={ubah} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' as const }}>
        <Compass size={20} color="#38bdf8" style={{ flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: LP.sans, fontSize: 15, fontWeight: 800, color: LP.text }}>Panduan Urutan Belajar</div>
          <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, marginTop: 2 }}>
            {sekarang < 0 ? 'Semua langkah sudah kamu lewati 🎉' : `Kamu sekarang di langkah ${sekarang + 1} dari ${langkah.length}: ${langkah[sekarang].judul}`}
          </div>
        </div>
        <span style={{ fontFamily: LP.mono, fontSize: 10, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {buka ? 'TUTUP' : 'LIHAT'} <ChevronDown size={14} style={{ transform: buka ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
        </span>
      </button>
      {buka && (
        <div style={{ padding: isMobile ? '0 14px 14px' : '0 18px 16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0,1fr))', gap: 10 }}>
            {langkah.map((l, i) => {
              const ini = i === sekarang;
              return (
                <div key={i} style={{ borderRadius: 10, padding: '12px 13px', background: ini ? 'rgba(251,146,60,0.10)' : 'rgba(2,6,23,0.35)',
                  border: `1px solid ${ini ? 'rgba(251,146,60,0.55)' : l.selesai ? 'rgba(74,222,128,0.35)' : LP.border}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: LP.mono, fontSize: 11, fontWeight: 800,
                      background: l.selesai ? HIJAU : ini ? ORANYE : 'rgba(148,163,184,0.18)', color: l.selesai || ini ? '#0f172a' : LP.muted }}>
                      {l.selesai ? <Check size={13} strokeWidth={3} /> : i + 1}
                    </span>
                    <span style={{ fontFamily: LP.sans, fontSize: 13.5, fontWeight: 700, color: LP.text, lineHeight: 1.3 }}>{l.judul}</span>
                  </div>
                  <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, lineHeight: 1.55 }}>{l.isi}</div>
                  {ini && <div style={{ fontFamily: LP.mono, fontSize: 9.5, fontWeight: 800, color: ORANYE, marginTop: 8 }}>▶ KAMU DI SINI</div>}
                  {l.aksi && !l.selesai && (
                    <button onClick={l.aksi.jalan} className="jb-btn" style={{ marginTop: 8, color: '#e0f2fe', background: 'rgba(56,189,248,0.16)', border: '1px solid rgba(56,189,248,0.45)' }}>
                      {l.aksi.label} <ArrowRight size={11} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ fontFamily: LP.sans, fontSize: 12, color: LP.muted, marginTop: 12, lineHeight: 1.6 }}>
            💡 <b style={{ color: LP.text }}>Aturan emas:</b> satu materi selesai = sudah dipraktikkan di chart, bukan sekadar ditonton. Ada yang belum paham? Tanyakan di Komunitas Discord.
          </div>
        </div>
      )}
    </div>
  );
}
