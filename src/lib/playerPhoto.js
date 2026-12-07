import { base44 } from '@/api/base44Client';

const cache = new Map();
const norm = (s) => String(s || '').trim().toLowerCase();

// A player's photo lives on their Players-section profile. Auction-only players
// have no profile of their own, so their name is matched to a profile that does.
export async function resolvePlayerPhoto(row) {
  const name = norm(row?.name);
  const key = row?.player_id || `name:${name}`;
  if (cache.has(key)) return cache.get(key);

  let url = '';
  if (row?.player_id) {
    const record = await base44.entities.Player.get(row.player_id).catch(() => null);
    url = record?.photo_url || '';
  }
  if (!url && name) {
    const matches = await base44.entities.Player.filter(
      { name: row.name.trim() },
      'name',
      5
    ).catch(() => []);
    url = (matches || []).find((p) => p.photo_url)?.photo_url || '';
  }

  cache.set(key, url);
  return url;
}