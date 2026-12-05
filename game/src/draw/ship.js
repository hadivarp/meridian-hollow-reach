// The cutter Meridian and her rover, drawn as the chart draws them: a silhouette in iron-gall
// ink with a sail of thin wash, small enough to sit on a leg and distinct enough to find at a
// glance. A ship silhouette you know is the fourth criterion's own words.

import { INK } from './ink.js';
import { withAlpha } from './worlds.js';

/**
 * The cutter at `(x, y)`, heading `angle`, at scale `s` (1 is the chart's own size).
 * `wake` draws the dotted track she has just sailed.
 */
export function drawCutter(ctx, x, y, angle, s = 1, { glow = true } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  if (glow) {
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha('#b0472f', 0.12);
    ctx.fill();
  }
  // Hull: a long cutter's hull, bow to the right.
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.quadraticCurveTo(6, -4.4, -8, -3.8);
  ctx.lineTo(-11.5, -2.2);
  ctx.lineTo(-11.5, 2.2);
  ctx.lineTo(-8, 3.8);
  ctx.quadraticCurveTo(6, 4.4, 15, 0);
  ctx.closePath();
  ctx.fillStyle = INK.main;
  ctx.fill();
  // The solar sail, raked back: thin wash over a ruled spar.
  ctx.beginPath();
  ctx.moveTo(-1, -1.5);
  ctx.lineTo(-7, -13.5);
  ctx.lineTo(4, -11);
  ctx.closePath();
  ctx.fillStyle = withAlpha('#b0472f', 0.52);
  ctx.fill();
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, -1.5);
  ctx.lineTo(-7, -13.5);
  ctx.stroke();
  // The lamp at the bow: the one warm point on the whole chart.
  ctx.beginPath();
  ctx.arc(13, 0, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c24a';
  ctx.fill();
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

/** The rover, six wheels and a mast, for the surface scene. */
export function drawRover(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = INK.main;
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 1.6;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.arc(i * 11, 9, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#efe3c6';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(i * 11, 9, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = INK.main;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-15, 4);
  ctx.lineTo(-13, -4);
  ctx.lineTo(12, -4);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.fillStyle = INK.main;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -4);
  ctx.lineTo(6, -17);
  ctx.lineTo(13, -13);
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6, -18.4, 2.1, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c24a';
  ctx.fill();
  ctx.strokeStyle = INK.main;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

/** The surveyor herself, at the rail: the one figure on the sheet. */
export function drawSurveyor(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  const ink = INK.main;
  // Coat, cut long, with the collar turned up against the cold of the Reach.
  ctx.beginPath();
  ctx.moveTo(-7.5, -8);
  ctx.quadraticCurveTo(0, -11, 7.5, -8);
  ctx.lineTo(10, 10);
  ctx.quadraticCurveTo(0, 13, -10, 10);
  ctx.closePath();
  ctx.fillStyle = '#2f5f86';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // The coat's seam and its one brass button.
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, 11);
  ctx.strokeStyle = withAlpha('#2b2219', 0.45);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2.6, -1, 1.1, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c24a';
  ctx.fill();
  // Arms: one down, one raised to hold the glass up to the light.
  ctx.strokeStyle = '#2f5f86';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6.5, -5);
  ctx.lineTo(-9.5, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -5.5);
  ctx.lineTo(11.5, -11);
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-6.5, -5);
  ctx.lineTo(-9.5, 5);
  ctx.moveTo(6, -5.5);
  ctx.lineTo(11.5, -11);
  ctx.stroke();
  // Head, and the surveyor's cap.
  ctx.beginPath();
  ctx.arc(0, -13.5, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#e8cfa8';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-5, -16.2);
  ctx.quadraticCurveTo(0, -21.4, 5, -16.2);
  ctx.lineTo(6.6, -15.4);
  ctx.lineTo(-5, -15.4);
  ctx.closePath();
  ctx.fillStyle = ink;
  ctx.fill();
  // The sighting glass she is holding up to the Reach.
  ctx.beginPath();
  ctx.arc(13.6, -12.4, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha('#8fc9bf', 0.55);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}
