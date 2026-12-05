// Drawing a world. Every kind gets its own face: the ink outline is the same hand
// throughout, but the wash under it, the pattern on it, and whether it carries a ring, a
// moon or an atmosphere are the kind's own, so fourteen kinds read apart at a glance.

import { INK } from './ink.js';
import { makeRandom } from '../random.js';

/**
 * A world's disc at `(x, y)` with radius `r`. `detail` at 1 draws the full face; at 0.5 it
 * draws the chart-size version, outline and wash only.
 */
export function drawWorld(ctx, world, x, y, r, detail = 1) {
  const kind = world.kind;
  const random = makeRandom((world.seed ?? world.id ?? 1) * 7919);
  ctx.save();
  if (kind.ring) drawRingBack(ctx, x, y, r, kind);
  if (kind.atmos) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.16, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(kind.wash, 0.3);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = kind.wash;
  ctx.fill();
  if (detail > 0.5) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    drawFace(ctx, kind, x, y, r, random);
    ctx.restore();
  }
  // The terminator: every world is lit from the upper left, as the chart's convention has it.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const shade = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  shade.addColorStop(0, 'rgba(255,248,230,0.34)');
  shade.addColorStop(0.52, 'rgba(255,248,230,0)');
  shade.addColorStop(1, 'rgba(40,30,16,0.30)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = kind.ink;
  ctx.lineWidth = Math.max(1, r * 0.085);
  ctx.stroke();
  if (kind.ring) drawRingFront(ctx, x, y, r, kind);
  for (let m = 0; m < kind.moons && detail > 0.5; m += 1) {
    const a = random() * Math.PI * 2;
    const d = r * (1.5 + m * 0.42);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, Math.max(1.4, r * 0.14), 0, Math.PI * 2);
    ctx.fillStyle = kind.ink;
    ctx.fill();
  }
  ctx.restore();
}

/** The pattern on a world's face: one per kind, drawn inside the clipped disc. */
function drawFace(ctx, kind, x, y, r, random) {
  ctx.strokeStyle = withAlpha(kind.ink, 0.55);
  ctx.fillStyle = withAlpha(kind.ink, 0.42);
  ctx.lineWidth = Math.max(0.6, r * 0.05);
  const n = (k) => Math.max(2, Math.round(k));
  switch (kind.face) {
    case 'cracks':
      for (let i = 0; i < n(r * 0.5); i += 1) {
        ctx.beginPath();
        let px = x - r + random() * r * 2;
        let py = y - r + random() * r * 2;
        ctx.moveTo(px, py);
        for (let s = 0; s < 3; s += 1) { px += (random() - 0.5) * r * 0.8; py += (random() - 0.5) * r * 0.8; ctx.lineTo(px, py); }
        ctx.strokeStyle = withAlpha('#e8623a', 0.8);
        ctx.stroke();
      }
      break;
    case 'floes':
      for (let i = 0; i < n(r * 0.45); i += 1) {
        const px = x - r + random() * r * 2; const py = y - r + random() * r * 2;
        ctx.beginPath();
        ctx.ellipse(px, py, r * (0.1 + random() * 0.22), r * (0.07 + random() * 0.14), random() * Math.PI, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    case 'dunes':
      for (let i = 0; i < n(r * 0.4); i += 1) {
        const py = y - r + (i / n(r * 0.4)) * r * 2;
        ctx.beginPath();
        ctx.moveTo(x - r, py);
        ctx.quadraticCurveTo(x, py + (random() - 0.5) * r * 0.5, x + r, py + (random() - 0.4) * r * 0.3);
        ctx.stroke();
      }
      break;
    case 'swell':
      for (let i = 0; i < n(r * 0.5); i += 1) {
        const py = y - r + (i / n(r * 0.5)) * r * 2;
        ctx.beginPath();
        for (let t = -1; t <= 1; t += 0.12) ctx.lineTo(x + t * r, py + Math.sin(t * 7 + i) * r * 0.08);
        ctx.stroke();
      }
      break;
    case 'canopy':
      for (let i = 0; i < n(r * 0.9); i += 1) {
        const px = x - r + random() * r * 2; const py = y - r + random() * r * 2;
        ctx.beginPath();
        ctx.arc(px, py, r * (0.07 + random() * 0.13), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'bands':
      for (let i = 0; i < n(r * 0.38); i += 1) {
        const py = y - r + (i / n(r * 0.38)) * r * 2;
        ctx.globalAlpha = 0.25 + random() * 0.4;
        ctx.fillRect(x - r, py, r * 2, r * (0.07 + random() * 0.1));
      }
      ctx.globalAlpha = 1;
      break;
    case 'craters':
      for (let i = 0; i < n(r * 0.55); i += 1) {
        const px = x - r + random() * r * 2; const py = y - r + random() * r * 2;
        const cr = r * (0.08 + random() * 0.2);
        ctx.beginPath(); ctx.arc(px, py, cr, 0, Math.PI * 2); ctx.stroke();
      }
      break;
    case 'flats':
      for (let i = 0; i < n(r * 0.35); i += 1) {
        ctx.beginPath();
        const py = y - r + random() * r * 2;
        ctx.moveTo(x - r, py); ctx.lineTo(x + r, py + (random() - 0.5) * r * 0.2);
        ctx.stroke();
      }
      break;
    case 'spiral': {
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 6; t += 0.14) {
        const rr = (t / (Math.PI * 6)) * r * 1.05;
        ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr * 0.86);
      }
      ctx.lineWidth = Math.max(0.8, r * 0.07);
      ctx.stroke();
      break;
    }
    case 'shards':
      for (let i = 0; i < n(r * 0.5); i += 1) {
        ctx.beginPath();
        const px = x - r + random() * r * 2; const py = y - r + random() * r * 2;
        ctx.moveTo(px, py);
        ctx.lineTo(px + (random() - 0.5) * r * 0.9, py + (random() - 0.5) * r * 0.9);
        ctx.lineTo(px + (random() - 0.5) * r * 0.9, py + (random() - 0.5) * r * 0.9);
        ctx.closePath();
        ctx.globalAlpha = 0.5;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    case 'plumes':
      for (let i = 0; i < n(r * 0.3); i += 1) {
        const px = x - r + random() * r * 2;
        ctx.beginPath();
        ctx.moveTo(px, y + r);
        ctx.quadraticCurveTo(px + (random() - 0.5) * r * 0.6, y, px + (random() - 0.5) * r, y - r);
        ctx.stroke();
      }
      break;
    case 'hull':
      for (let i = 0; i < n(r * 0.4); i += 1) {
        ctx.strokeRect(x - r + random() * r * 1.6, y - r + random() * r * 1.6, r * (0.15 + random() * 0.4), r * (0.1 + random() * 0.3));
      }
      break;
    case 'fold':
      for (let i = 0; i < n(r * 0.7); i += 1) {
        ctx.beginPath();
        const a = random() * Math.PI * 2;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 0.4, x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.stroke();
      }
      break;
    case 'soot':
      for (let i = 0; i < n(r * 0.8); i += 1) {
        const px = x - r + random() * r * 2;
        const py = y - r + random() * r * 2;
        ctx.globalAlpha = 0.2 + random() * 0.4;
        ctx.beginPath();
        ctx.ellipse(px, py, r * (0.1 + random() * 0.3), r * (0.05 + random() * 0.14), random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    case 'terminator': {
      // One face burning, one frozen, and the ring of weather between them.
      ctx.save();
      ctx.fillStyle = withAlpha('#e8623a', 0.5);
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y, r * 1.1, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
      ctx.fillStyle = withAlpha('#bfe0ee', 0.62);
      ctx.beginPath();
      ctx.arc(x + r * 0.3, y, r * 1.1, Math.PI * 1.5, Math.PI * 0.5);
      ctx.fill();
      ctx.restore();
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.1 + Math.abs(i) * r * 0.05, r, 0, 0, Math.PI * 2);
        ctx.strokeStyle = withAlpha(kind.ink, 0.4);
        ctx.stroke();
      }
      break;
    }
    case 'broken': {
      // A body that came apart: a dark seam and the pieces still drifting off it.
      ctx.beginPath();
      ctx.moveTo(x - r, y - r * 0.2);
      for (let t = -1; t <= 1; t += 0.2) ctx.lineTo(x + t * r, y + Math.sin(t * 5) * r * 0.3);
      ctx.lineTo(x + r, y + r);
      ctx.lineTo(x - r, y + r);
      ctx.closePath();
      ctx.fillStyle = withAlpha(kind.ink, 0.55);
      ctx.fill();
      for (let i = 0; i < n(r * 0.3); i += 1) {
        ctx.beginPath();
        ctx.arc(x - r + random() * r * 2, y - r + random() * r * 0.8, r * 0.05 + random() * r * 0.06, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(kind.ink, 0.8);
        ctx.fill();
      }
      break;
    }
    case 'beam': {
      // Still lit: a lamp at the pole and the beam it throws.
      ctx.save();
      ctx.fillStyle = withAlpha('#f0c24a', 0.5);
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.2);
      ctx.lineTo(x + r * 1.4, y - r * 1.1);
      ctx.lineTo(x + r * 1.4, y + r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < n(r * 0.35); i += 1) {
        const py = y - r + (i / n(r * 0.35)) * r * 2;
        ctx.beginPath();
        ctx.moveTo(x - r, py);
        ctx.lineTo(x + r, py);
        ctx.strokeStyle = withAlpha(kind.ink, 0.3);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y - r * 0.2, Math.max(1.5, r * 0.14), 0, Math.PI * 2);
      ctx.fillStyle = '#f0c24a';
      ctx.fill();
      break;
    }
    default:
      break;
  }
}

function drawRingBack(ctx, x, y, r, kind) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.95, r * 0.52, -0.32, Math.PI, Math.PI * 2);
  ctx.strokeStyle = withAlpha(kind.ink, 0.75);
  ctx.lineWidth = Math.max(1.4, r * 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawRingFront(ctx, x, y, r, kind) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.95, r * 0.52, -0.32, 0, Math.PI);
  ctx.strokeStyle = withAlpha(kind.ink, 0.95);
  ctx.lineWidth = Math.max(1.4, r * 0.2);
  ctx.stroke();
  ctx.restore();
}

/** A hex colour with an alpha, the only way transparency is written in this entry. */
export function withAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** The ink badge a world wears on the chart when it has been read. */
export function drawReadMark(ctx, x, y, r) {
  ctx.save();
  ctx.strokeStyle = INK.red;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y);
  ctx.lineTo(x - r * 0.1, y + r * 0.34);
  ctx.lineTo(x + r * 0.46, y - r * 0.36);
  ctx.stroke();
  ctx.restore();
}
