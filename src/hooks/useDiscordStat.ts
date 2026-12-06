// hooks/useDiscordStat.ts — Jumlah member & yang online di server Discord Menolak Rugi,
// diambil langsung dari endpoint publik undangan Discord (tanpa token, CORS diizinkan).
import React from 'react';

export const DISCORD_INVITE = 'd2Tpf6sGMr';
export const DISCORD_URL = `https://discord.gg/${DISCORD_INVITE}`;

export interface DiscordStat { member: number; online: number }

let cache: DiscordStat | null = null;

export function useDiscordStat(): DiscordStat | null {
  const [stat, setStat] = React.useState<DiscordStat | null>(cache);
  React.useEffect(() => {
    if (cache) return;
    let batal = false;
    fetch(`https://discord.com/api/v9/invites/${DISCORD_INVITE}?with_counts=true`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || typeof d.approximate_member_count !== 'number') return;
        cache = { member: d.approximate_member_count, online: d.approximate_presence_count ?? 0 };
        if (!batal) setStat(cache);
      })
      .catch(() => {});
    return () => { batal = true; };
  }, []);
  return stat;
}

/** "712" → "700+" supaya angka di teks tidak terlihat kaku; di bawah 100 ditampilkan apa adanya. */
export function bulatkanMember(n: number): string {
  if (n < 100) return String(n);
  return `${Math.floor(n / 100) * 100}+`;
}
