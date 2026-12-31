import { base44 } from '@/api/base44Client';

// A player's stable identity, separate from the record it is stored in. Two
// people with the same name get different IDs; every record of one person
// shares the same ID, so their stats always land together.

// A bracketed nickname is not a different person: "Nikhil Choughule (Tinku)"
// and "Nikhil Choughule" match.
export const normPlayerName = (name) =>
  (name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const UID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newPlayerUid() {
  const bytes = new Uint8Array(8);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < bytes.length; i++) code += UID_CHARS[bytes[i] % UID_CHARS.length];
  return `PL-${code}`;
}

export const playerUid = (player) => player?.player_uid || player?.id || '';

// The identity a new record joins when a named person is added by name: the
// profile that person already has in this mode, or a brand-new identity.
export function uidForNamedPlayer({ name, mode = 'turf', players = [] }) {
  const key = normPlayerName(name);
  if (key) {
    const existing = players.find(
      (p) => (p.ground_mode || 'turf') === mode && normPlayerName(p.name) === key && p.player_uid
    );
    if (existing) return existing.player_uid;
  }
  return newPlayerUid();
}

// One entry per player identity, however many records it holds. Records sharing
// a player_uid are the same person; records with different IDs stay separate
// even when their names match.
export function groupPlayersByIdentity(players = [], teamsMap = {}) {
  const groups = new Map();
  players.forEach((p) => {
    const uid = playerUid(p);
    if (!uid) return;
    if (!groups.has(uid)) groups.set(uid, []);
    groups.get(uid).push(p);
  });

  return [...groups.entries()].map(([uid, records]) => {
    const rep =
      records.find((p) => p.team_id && teamsMap[p.team_id]) ||
      records.find((p) => p.team_id) ||
      records.find((p) => !p.tournament_id) ||
      records[0];
    const team =
      teamsMap[rep.team_id] || records.map((p) => teamsMap[p.team_id]).find(Boolean) || null;
    return {
      id: uid,
      uid,
      ids: records.map((p) => p.id),
      records,
      rep,
      name: rep.name || records[0].name || '',
      team_id: team?.id || '',
      team,
      role: rep.role || records.find((p) => p.role)?.role || '',
      photo_url: records.find((p) => p.photo_url)?.photo_url || ''
    };
  });
}

// Records saved before stable IDs existed have none yet. Records of one name in
// one mode were always treated as the same person, so they share a new ID; a
// record that already holds an ID keeps it. Returns the list with IDs filled in.
export async function ensurePlayerUids(players = []) {
  const list = Array.isArray(players) ? players : [];
  const keyOf = (p) => `${p.ground_mode || 'turf'}|${normPlayerName(p.name) || p.id}`;
  const uidByKey = new Map();
  list.forEach((p) => {
    if (p.player_uid && !uidByKey.has(keyOf(p))) uidByKey.set(keyOf(p), p.player_uid);
  });

  const assigned = new Map();
  const updates = [];
  list.forEach((p) => {
    if (p.player_uid) return;
    const key = keyOf(p);
    if (!uidByKey.has(key)) uidByKey.set(key, newPlayerUid());
    const uid = uidByKey.get(key);
    assigned.set(p.id, uid);
    updates.push({ id: p.id, player_uid: uid });
  });

  if (!updates.length) return list;

  // Saved in chunks to stay inside the bulk limit. If the save is refused the
  // IDs still hold for this session, so screens stay consistent.
  try {
    for (let i = 0; i < updates.length; i += 200) {
      await base44.entities.Player.bulkUpdate(updates.slice(i, i + 200));
    }
  } catch (e) {
    // keep the in-memory IDs
  }

  return list.map((p) => (assigned.has(p.id) ? { ...p, player_uid: assigned.get(p.id) } : p));
}

// Every player with a stable ID, giving legacy records one on the way.
export async function loadPlayersWithUids() {
  const players = await base44.entities.Player.list();
  return ensurePlayerUids(players);
}