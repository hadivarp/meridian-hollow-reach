// The entry point: open the canvas, keep one run, draw it, and hand the player's commands to
// the rules. Nothing here decides anything about the game — it only joins the three halves
// together, so the rules can be read in state.js and the frame in render.js.

import { listen } from './input.js';
import { drawFrame, HEIGHT, WIDTH } from './render.js';
import { buyRefit, chooseEvent, landHere, leavePort, leaveSurface, moves, newRun, PHASE_CHART, PHASE_EVENT, PHASE_OVER, PHASE_PORT, PHASE_SURFACE, sailTo, scanHere } from './state.js';
import { stageShot } from './shots.js';
import { PLATE_COLUMN, toScreen, chartView } from './draw/chart.js';

/** Open the game on the page's canvas. Called once, at the bottom of this file. */
export function openGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') ?? 1) || 1;
  const shot = params.get('shot');
  let run = newRun(seed);
  if (shot !== null) stageShot(shot, run);

  const paint = () => drawFrame(ctx, run);
  const announce = () => {
    const status = document.getElementById('status');
    if (status !== null) status.textContent = `${run.headline}. ${run.note}.`;
  };

  listen(canvas, (action, payload) => {
    if (run.phase === PHASE_OVER && action !== 'restart') return;
    switch (action) {
      case 'pick': return choose(payload);
      case 'scan': if (run.phase === PHASE_CHART) scanHere(run); break;
      case 'land': if (run.phase === PHASE_CHART) landHere(run); break;
      case 'home': if (run.phase === PHASE_CHART) stepHome(); break;
      case 'sail-on': if (run.phase === PHASE_PORT) leavePort(run); else if (run.phase === PHASE_SURFACE) leaveSurface(run); break;
      case 'back': if (run.phase === PHASE_SURFACE) leaveSurface(run); break;
      case 'restart': run = newRun(seed + 1); break;
      case 'click': return clicked(payload);
      default: return undefined;
    }
    paint();
    announce();
    return undefined;
  });

  /** A number key: a leg on the chart, or a refit at the quay. */
  function choose(index) {
    if (run.phase === PHASE_EVENT) {
      chooseEvent(run, index);
    } else if (run.phase === PHASE_PORT) {
      const refit = (run.offer ?? [])[index];
      if (refit !== undefined) buyRefit(run, refit);
    } else if (run.phase === PHASE_CHART) {
      const open = moves(run);
      if (open[index] !== undefined) sailTo(run, open[index].world);
    }
    paint();
    announce();
  }

  /** One leg along the shortest way back to Candle Quay. */
  function stepHome() {
    const open = moves(run);
    if (open.length === 0) return;
    const inward = open.filter((m) => m.world.reach < run.at.reach);
    const step = (inward.length > 0 ? inward : open).sort((a, b) => a.world.reach - b.world.reach)[0];
    sailTo(run, step.world);
  }

  /** A click on the chart picks the world under the pointer, if a leg reaches it. */
  function clicked(point) {
    if (run.phase !== PHASE_CHART || point === undefined) return;
    const view = chartView({ x: 0, y: 98, w: WIDTH - 306, h: 560 }, run.chart, PLATE_COLUMN);
    for (const move of moves(run)) {
      const p = toScreen(view, move.world);
      if (Math.hypot(p.x - point.x, p.y - point.y) < 22) {
        sailTo(run, move.world);
        paint();
        announce();
        return;
      }
    }
  }

  paint();
  announce();
  return run;
}

openGame();
