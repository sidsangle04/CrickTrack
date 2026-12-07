// Builds a shareable PNG "performance card" for a tournament leaderboard player.
// Everything is drawn on a canvas at 2x, so the download is crisp on phones.
import { initials } from '@/components/auction/Shared';

const W = 540;
const PAD = 36;
const INNER = W - PAD * 2;
const SCALE = 2;
const SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const LOGO_URL =
  'https://media.base44.com/images/public/69cd6e7dda99287bd2ab65f2/c49e9414c_CrickTrackLogo.png';

const fmt = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));

const CATEGORIES = {
  batting: {
    pill: 'BATTING',
    headlineLabel: 'RUNS',
    accent: '#34d399',
    headline: (r) => r.runs,
    tiles: (r) => [
      { label: 'INNINGS', value: r.innings },
      { label: 'AVERAGE', value: fmt(r.average) },
      { label: 'STRIKE RATE', value: fmt(r.strike_rate) },
      { label: 'HIGHEST', value: r.hs_text },
    ],
  },
  bowling: {
    pill: 'BOWLING',
    headlineLabel: 'WICKETS',
    accent: '#fbbf24',
    headline: (r) => r.wickets,
    tiles: (r) => [
      { label: 'OVERS', value: r.overs },
      { label: 'BEST', value: r.best_text },
      { label: 'AVERAGE', value: fmt(r.average) },
      { label: 'ECONOMY', value: fmt(r.economy) },
    ],
  },
  fielding: {
    pill: 'FIELDING',
    headlineLabel: 'DISMISSALS',
    accent: '#38bdf8',
    headline: (r) => r.total,
    tiles: (r) => [
      { label: 'MATCHES', value: r.matches },
      { label: 'CATCHES', value: r.catches },
      { label: 'RUN-OUTS', value: r.run_outs },
      { label: 'STUMPINGS', value: r.stumpings },
    ],
  },
};

const rating = (v) => (Math.round((v || 0) * 10) / 10).toFixed(1);

CATEGORIES.mvp = {
  pill: 'MVP',
  headlineLabel: 'RATING',
  accent: '#fbbf24',
  headline: (r) => rating(r.total),
  tiles: (r) => [
    { label: 'MATCHES', value: r.matches },
    { label: 'BATTING', value: rating(r.batting) },
    { label: 'BOWLING', value: rating(r.bowling) },
    { label: 'FIELDING', value: rating(r.fielding) },
  ],
};

export function performanceCardPayload({ category, row, rank, tournamentName, photoUrl }) {
  const conf = CATEGORIES[category];
  if (!conf || !row) return null;
  return {
    category,
    rank,
    photoUrl: photoUrl || '',
    playerName: row.name || 'Player',
    teamName: row.team_name || '',
    tournamentName: tournamentName || 'Tournament',
    pillLabel: `${conf.pill} · #${rank}`,
    headlineLabel: conf.headlineLabel,
    headlineValue: fmt(conf.headline(row)),
    tiles: conf.tiles(row).map((t) => ({ label: t.label, value: fmt(t.value) })),
    accent: conf.accent,
  };
}

const font = (weight, size) => `${weight} ${size}px ${SANS}`;

function rgba(hex, alpha) {
  const raw = String(hex || '#34d399').replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r},${g},${b},${Math.min(1, Math.max(0, alpha))})`;
}

function roundPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function spacedWidth(ctx, text, spacing) {
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width + spacing;
  return text ? w - spacing : 0;
}

function drawSpaced(ctx, text, x, y, spacing, align = 'center') {
  const w = spacedWidth(ctx, text, spacing);
  let cursor = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.save();
  ctx.textAlign = 'left';
  for (const ch of text) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
  ctx.restore();
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  if (!lines.length) return ['Player'];
  if (lines.length > 2) return [lines[0], `${lines[1]}…`];
  return lines;
}

function fitText(ctx, text, maxWidth) {
  const value = String(text || '');
  if (!value || ctx.measureText(value).width <= maxWidth) return value;
  let cut = value;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function buildPerformanceCardCanvas(payload) {
  if (!payload) return null;
  const accent = payload.accent || '#34d399';

  if (document.fonts?.ready) await document.fonts.ready;
  const [logoImg, photoImg] = await Promise.all([
    loadImage(LOGO_URL),
    loadImage(payload.photoUrl),
  ]);

  const scratch = document.createElement('canvas').getContext('2d');
  scratch.font = font(900, 30);
  const nameLines = wrapLines(scratch, payload.playerName, INNER - 12);
  scratch.font = font(600, 13);
  const teamLine = fitText(scratch, payload.teamName, INNER - 24);
  scratch.font = font(600, 10);
  const tourLine = fitText(scratch, String(payload.tournamentName).toUpperCase(), INNER - 30);
  scratch.font = font(900, 11);
  const pillText = String(payload.pillLabel).toUpperCase();
  const pillW = spacedWidth(scratch, pillText, 2.2) + 34;

  // ---- vertical rhythm -----------------------------------------------------
  const avatarSize = 150;
  let y = PAD;
  const tourBaseline = y + 12;
  y += 20;
  const pillTop = y;
  y += 26 + 24;
  const avatarTop = y;
  y += avatarSize + 24;
  const nameTop = y;
  y += nameLines.length * 36 + 6;
  const teamBaseline = y + 13;
  y += 20 + 22;
  const panelTop = y;
  const panelH = 104;
  y += panelH + 16;
  const tilesTop = y;
  const tileH = 76;
  y += tileH + 24;
  const footerTop = y;
  y += 24 + PAD;
  const H = Math.round(y);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * SCALE);
  canvas.height = Math.round(H * SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'alphabetic';

  // backdrop halo
  const halo = ctx.createRadialGradient(W / 2, H * 0.32, 16, W / 2, H * 0.32, H * 0.8);
  halo.addColorStop(0, rgba(accent, 0.32));
  halo.addColorStop(0.52, '#0b1220');
  halo.addColorStop(1, '#020617');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // card face
  const cardX = 20;
  const cardY = 20;
  const cardW = W - 40;
  const cardH = H - 40;
  const face = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  face.addColorStop(0, 'rgba(255,255,255,0.08)');
  face.addColorStop(1, 'rgba(2,6,23,0.6)');
  ctx.fillStyle = face;
  roundPath(ctx, cardX, cardY, cardW, cardH, 30);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = rgba(accent, 0.38);
  ctx.lineWidth = 1.5;
  roundPath(ctx, cardX + 0.75, cardY + 0.75, cardW - 1.5, cardH - 1.5, 30);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundPath(ctx, cardX, cardY, cardW, cardH, 30);
  ctx.clip();
  const bar = ctx.createLinearGradient(cardX, 0, cardX + cardW, 0);
  bar.addColorStop(0, rgba(accent, 0));
  bar.addColorStop(0.5, rgba(accent, 0.95));
  bar.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = bar;
  ctx.fillRect(cardX, cardY, cardW, 3);
  ctx.restore();

  const centreX = W / 2;

  // ---- tournament + category pill -----------------------------------------
  ctx.fillStyle = '#94a3b8';
  ctx.font = font(600, 10);
  drawSpaced(ctx, tourLine, centreX, tourBaseline, 2.4, 'center');

  const pillX = centreX - pillW / 2;
  ctx.fillStyle = rgba(accent, 0.16);
  roundPath(ctx, pillX, pillTop, pillW, 26, 13);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = rgba(accent, 0.5);
  ctx.lineWidth = 1;
  roundPath(ctx, pillX + 0.5, pillTop + 0.5, pillW - 1, 25, 13);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.font = font(900, 11);
  drawSpaced(ctx, pillText, centreX, pillTop + 17, 2.2, 'center');

  // ---- avatar --------------------------------------------------------------
  const avatarCX = centreX;
  const avatarCY = avatarTop + avatarSize / 2;
  ctx.save();
  ctx.shadowColor = rgba(accent, 0.5);
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#131f33';
  ctx.beginPath();
  ctx.arc(avatarCX, avatarCY, avatarSize / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = rgba(accent, 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(avatarCX, avatarCY, avatarSize / 2 - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // The player's own photo when their profile has one, initials otherwise.
  if (photoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarCX, avatarCY, avatarSize / 2 - 3, 0, Math.PI * 2);
    ctx.clip();
    const ratio = Math.max(avatarSize / photoImg.width, avatarSize / photoImg.height);
    const dw = photoImg.width * ratio;
    const dh = photoImg.height * ratio;
    ctx.drawImage(photoImg, avatarCX - dw / 2, avatarCY - dh / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.font = font(900, 54);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials(payload.playerName), avatarCX, avatarCY + 2);
    ctx.textBaseline = 'alphabetic';
  }

  // ---- name + team ---------------------------------------------------------
  ctx.fillStyle = '#ffffff';
  ctx.font = font(900, 30);
  ctx.textAlign = 'center';
  nameLines.forEach((line, i) => {
    ctx.fillText(line, centreX, nameTop + 30 + i * 36);
  });

  if (teamLine) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = font(600, 13);
    ctx.fillText(teamLine, centreX, teamBaseline);
  }

  // ---- headline panel ------------------------------------------------------
  const panelFill = ctx.createLinearGradient(0, panelTop, 0, panelTop + panelH);
  panelFill.addColorStop(0, rgba(accent, 0.24));
  panelFill.addColorStop(1, 'rgba(2,6,23,0.65)');
  ctx.fillStyle = panelFill;
  roundPath(ctx, PAD, panelTop, INNER, panelH, 20);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = rgba(accent, 0.42);
  ctx.lineWidth = 1;
  roundPath(ctx, PAD + 0.5, panelTop + 0.5, INNER - 1, panelH - 1, 20);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = font(600, 10);
  drawSpaced(ctx, payload.headlineLabel, centreX, panelTop + 34, 2.8, 'center');

  ctx.fillStyle = '#ffffff';
  ctx.font = font(900, 46);
  ctx.textAlign = 'center';
  ctx.fillText(String(payload.headlineValue), centreX, panelTop + 86);

  // ---- stat tiles ----------------------------------------------------------
  const tiles = payload.tiles || [];
  const gap = 10;
  const tileW = tiles.length ? (INNER - gap * (tiles.length - 1)) / tiles.length : INNER;
  tiles.forEach((tile, i) => {
    const x = PAD + i * (tileW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundPath(ctx, x, tilesTop, tileW, tileH, 16);
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    roundPath(ctx, x + 0.5, tilesTop + 0.5, tileW - 1, tileH - 1, 16);
    ctx.stroke();
    ctx.restore();

    const cx = x + tileW / 2;
    ctx.fillStyle = '#ffffff';
    ctx.font = font(900, 20);
    ctx.textAlign = 'center';
    ctx.fillText(String(tile.value), cx, tilesTop + 34);

    ctx.fillStyle = '#94a3b8';
    ctx.font = font(600, 8);
    drawSpaced(ctx, tile.label, cx, tilesTop + 56, 1.2, 'center');
  });

  // ---- CrickTrack lockup ---------------------------------------------------
  ctx.font = font(900, 11);
  const brandW = spacedWidth(ctx, 'CRICKTRACK', 2.2);
  const groupW = 24 + 8 + brandW;
  const logoX = centreX - groupW / 2;
  ctx.fillStyle = '#ffffff';
  roundPath(ctx, logoX, footerTop, 24, 24, 6);
  ctx.fill();
  if (logoImg) {
    ctx.save();
    roundPath(ctx, logoX + 2, footerTop + 2, 20, 20, 4);
    ctx.clip();
    const ratio = Math.max(20 / logoImg.width, 20 / logoImg.height);
    const dw = logoImg.width * ratio;
    const dh = logoImg.height * ratio;
    ctx.drawImage(logoImg, logoX + 2 + (20 - dw) / 2, footerTop + 2 + (20 - dh) / 2, dw, dh);
    ctx.restore();
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.font = font(900, 11);
  drawSpaced(ctx, 'CRICKTRACK', logoX + 24 + 8, footerTop + 11, 2.2, 'left');
  ctx.fillStyle = '#64748b';
  ctx.font = font(600, 8);
  drawSpaced(ctx, 'TAG · ANALYSE · ELEVATE', logoX + 24 + 8, footerTop + 22, 1.6, 'left');

  return canvas;
}

export async function downloadPerformanceCard(payload) {
  const canvas = await buildPerformanceCardCanvas(payload);
  if (!canvas) return false;
  const slug = String(payload?.playerName || 'player')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `${slug || 'player'}-${payload.category}-card.png`;
  link.click();
  return true;
}