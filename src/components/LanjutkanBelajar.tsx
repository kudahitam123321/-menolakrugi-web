import { useEffect, useState } from 'react';
import {
  fetchLastWatched,
  fetchLatestVideos,
  normalizeVideo,
  trackVideoWatch,
  type DbVideo,
  type LanjutkanVideo,
} from '../hooks/useWatchHistory';

const C = {
  panel: 'var(--lp-surface)',
  border: 'var(--lp-border)',
  border2: 'var(--lp-border)',
  text: 'var(--lp-text)',
  dim: 'var(--lp-muted)',
  dimmer: 'var(--lp-muted)',
  gold: 'var(--lp-primary)',
  mono: '"Geist Mono", monospace',
};

type Props = {
  memberId: string;
  memberTier: string;
  /** Video kelas berikutnya yang belum selesai (dari antrianBelajar). Kosong → tampilkan riwayat tonton. */
  antrian?: DbVideo[];
  /** Dipanggil saat kartu dari antrian ditonton (mis. tandai progress 'mulai'). */
  onTonton?: (videoId: string) => void;
  onLihatSemua?: () => void;
};

type Mode = 'antrian' | 'riwayat' | 'mulai';

export default function LanjutkanBelajar({ memberId, memberTier, antrian, onTonton, onLihatSemua }: Props) {
  const [videos, setVideos] = useState<LanjutkanVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>('mulai');
  const antrianKey = (antrian ?? []).map((v) => v.id).join(',');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!memberId) return;

      if (antrian && antrian.length > 0) {
        setMode('antrian');
        setVideos(antrian.map(normalizeVideo));
        setLoading(false);
        return;
      }

      setLoading(true);
      const history = await fetchLastWatched(memberId, 4);

      if (cancelled) return;

      if (history.length > 0) {
        setMode('riwayat');
        setVideos(history.map((item) => item.video));
      } else {
        setMode('mulai');
        setVideos(await fetchLatestVideos(memberTier, 4));
      }

      if (!cancelled) setLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberId, memberTier, antrianKey]);

  async function openVideo(video: LanjutkanVideo) {
    await trackVideoWatch(memberId, video.id);
    if (mode === 'antrian') onTonton?.(video.id);
    if (video.youtubeUrl) {
      window.open(video.youtubeUrl, '_blank', 'noopener,noreferrer');
    }
  }

  if (loading) {
    return (
      <section style={{ marginTop: 18, marginBottom: 16 }}>
        <div style={{ fontFamily: C.mono, color: C.gold, fontSize: 10, letterSpacing: 1, marginBottom: 10 }}>
          // MEMUAT LANJUTKAN BELAJAR
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: window.innerWidth < 768 ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: window.innerWidth < 768 ? 10 : 14 }}>
          {[0, 1, 2, 3].map((item) => (
            <div key={item} style={{ height: window.innerWidth < 768 ? 130 : 160, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12 }} />
          ))}
        </div>
      </section>
    );
  }

  if (videos.length === 0) return null;

  return (
    <section style={{ marginTop: 18, marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontFamily: C.mono, color: C.gold, fontSize: 10, letterSpacing: 1, marginBottom: 5 }}>
            // {mode === 'antrian' ? 'VIDEO BERIKUTNYA' : mode === 'riwayat' ? 'TONTON ULANG' : 'MULAI BELAJAR'}
          </div>
          <h2 style={{ fontSize: 18, margin: 0, fontWeight: 700 }}>
            {mode === 'antrian' ? 'Lanjutkan Belajar' : mode === 'riwayat' ? 'Terakhir Ditonton' : 'Mulai Belajar'}
          </h2>
        </div>
        <button
          onClick={() => {
            if (onLihatSemua) onLihatSemua();
            else window.location.href = '/member';
          }}
          style={{
            fontFamily: C.mono,
            fontSize: 11,
            color: C.gold,
            background: 'transparent',
            border: `1px solid ${C.border}`,
            padding: '6px 12px',
            cursor: 'pointer',
            borderRadius: 6,
          }}
        >
          LIHAT SEMUA
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: window.innerWidth < 768 ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: window.innerWidth < 768 ? 10 : 14 }}>
        {videos.map((video) => (
          <button
            key={video.id}
            onClick={() => openVideo(video)}
            style={{
              display: 'block',
              textAlign: 'left',
              background: C.panel,
              border: `1px solid ${C.border}`,
              borderRadius: 12,
              overflow: 'hidden',
              padding: 0,
              cursor: video.youtubeUrl ? 'pointer' : 'default',
              color: C.text,
            }}
          >
            <div style={{ position: 'relative', aspectRatio: '16 / 9', background: '#070707' }}>
              {video.thumbnailUrl ? (
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontFamily: C.mono }}>
                  VIDEO
                </div>
              )}
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ width: 38, height: 38, borderRadius: 999, background: C.gold, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
                  ▶
                </span>
              </div>
            </div>
            <div style={{ padding: '12px 14px' }}>
              <div style={{ fontFamily: C.mono, color: C.dimmer, fontSize: 10, letterSpacing: 0.7, marginBottom: 6 }}>
                {video.category.replace('-', ' ').toUpperCase()}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.35, minHeight: 36 }}>
                {video.title}
              </div>
              <div style={{ fontFamily: C.mono, color: C.gold, fontSize: 10, marginTop: 8 }}>
                {video.youtubeUrl ? 'TONTON' : 'SEGERA'}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

