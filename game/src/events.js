// What happens to the cutter between the scanning. An event offers three ways out, and every
// one of them costs or pays twice: once now, and once later, when the Reach has had time to
// make good on it. A later consequence is a real debt — it is carried on the run and settled
// on the day it falls due, or alongside at Candle Quay, whichever the option named.

import { pick } from './random.js';

/**
 * A consequence. `kind` is what it moves, `amount` by how much, and `when` is 'now', a number
 * of days from now, or 'port' for the next time she is alongside.
 */
const owe = (kind, amount, when, line) => ({ kind, amount, when, line });

/**
 * The twelve events. Each offers three ways out: one that pays now and costs later, one that
 * costs now and pays later, and one that is quiet both ways. None is strictly best — that is
 * the point of it.
 */
export const EVENTS = [
  {
    id: 'derelict', title: 'A DERELICT OFF {world}',
    line: 'a hull drifts dark above the rock, its hatch open',
    options: [
      { name: 'Strip it for air', now: owe('air', 16, 'now', '+16 air'), later: owe('crate', -1, 'port', 'a crate goes missing at the quay') },
      { name: 'Strip it for plate', now: owe('days', -2, 'now', '2 days'), later: owe('rover', 1, 'port', 'the rover reads one more, for good') },
      { name: 'Read its log', now: owe('finding', 1, 'now', 'one finding, free'), later: owe('none', 0, 'now', 'nothing owed') },
    ],
  },
  {
    id: 'hail', title: 'A HAIL FROM THE {world} LANE',
    line: 'somebody else is out here, and wants to talk about it',
    options: [
      { name: 'Answer it', now: owe('days', -3, 'now', '3 days'), later: owe('reveal', 2, 3, 'two worlds open up in 3 days') },
      { name: 'Trade for air', now: owe('air', 11, 'now', '+11 air'), later: owe('value', -2200, 'port', '2,200 owed at the Hall') },
      { name: 'Run silent', now: owe('days', -1, 'now', '1 day'), later: owe('none', 0, 'now', 'nothing owed') },
    ],
  },
  {
    id: 'seam', title: 'A SEAM OPENS AFT',
    line: 'the hull is talking, and it will not stop until somebody answers it',
    options: [
      { name: 'Patch it cold', now: owe('air', -9, 'now', '-9 air'), later: owe('none', 0, 'now', 'done with, for good') },
      { name: 'Run it and hope', now: owe('none', 0, 'now', 'nothing now'), later: owe('air', -18, 6, '-18 air in 6 days') },
      { name: 'Put in at the quay', now: owe('days', -4, 'now', '4 days'), later: owe('tank', 8, 'port', 'the tank takes 8 more, for good') },
    ],
  },
  {
    id: 'wreck', title: 'A LIFEBOAT, STILL SEALED',
    line: 'it has been out here longer than the Hall has had a charter',
    options: [
      { name: 'Open it here', now: owe('finding', 2, 'now', 'two findings'), later: owe('days', -3, 4, '3 days lost in 4 days') },
      { name: 'Tow it home', now: owe('air', -7, 'now', '-7 air'), later: owe('value', 5200, 'port', '+5,200 at the Hall') },
      { name: 'Mark it and leave', now: owe('none', 0, 'now', 'nothing now'), later: owe('reveal', 1, 2, 'a world opens in 2 days') },
    ],
  },
  {
    id: 'current', title: 'A CURRENT RUNNING OUT',
    line: 'it is going the way she is, and it is going faster',
    options: [
      { name: 'Ride it out', now: owe('air', 13, 'now', '+13 air'), later: owe('days', -4, 5, '4 days in 5 days') },
      { name: 'Cut across it', now: owe('days', -2, 'now', '2 days'), later: owe('none', 0, 'now', 'nothing owed') },
      { name: 'Sound it first', now: owe('none', 0, 'now', 'nothing now'), later: owe('chainset', 3, 2, 'the chain starts at 3 in 2 days') },
    ],
  },
  {
    id: 'sickness', title: 'THE AIR PLANT TURNS SOUR',
    line: 'it can be nursed, or it can be rebuilt, and only one of those is quick',
    options: [
      { name: 'Nurse it along', now: owe('air', -5, 'now', '-5 air'), later: owe('air', -5, 5, '-5 air again in 5 days') },
      { name: 'Rebuild it now', now: owe('days', -5, 'now', '5 days'), later: owe('tank', 12, 'now', 'the tank takes 12 more, for good') },
      { name: 'Vent and run', now: owe('crate', -1, 'now', 'a crate overboard'), later: owe('none', 0, 'now', 'nothing owed') },
    ],
  },
  {
    id: 'beacon', title: 'A BEACON, STILL COUNTING',
    line: 'it has a number on it and the number is going down',
    options: [
      { name: 'Wait for the count', now: owe('days', -4, 'now', '4 days'), later: owe('value', 7400, 'port', '+7,400 at the Hall') },
      { name: 'Take its lamp', now: owe('air', 9, 'now', '+9 air'), later: owe('reveal', -1, 'port', 'the Hall is not pleased') },
      { name: 'Log it and go', now: owe('finding', 1, 'now', 'one finding'), later: owe('none', 0, 'now', 'nothing owed') },
    ],
  },
  {
    id: 'ice', title: 'A SHELF OF CLEAN ICE',
    line: 'enough of it to fill the tank twice, if the winch holds',
    options: [
      { name: 'Cut it all', now: owe('air', 22, 'now', '+22 air'), later: owe('days', -5, 3, '5 days in 3 days') },
      { name: 'Cut what is easy', now: owe('air', 8, 'now', '+8 air'), later: owe('none', 0, 'now', 'nothing owed') },
      { name: 'Leave it charted', now: owe('none', 0, 'now', 'nothing now'), later: owe('value', 2600, 'port', '+2,600 at the Hall') },
    ],
  },
  {
    id: 'watch', title: 'THE WATCH WANTS TO TURN BACK',
    line: 'they are not wrong, and they know she knows it',
    options: [
      { name: 'Turn for home', now: owe('chain', -1, 'now', 'the chain breaks'), later: owe('value', 3000, 'port', '+3,000 at the Hall') },
      { name: 'Press on one arc', now: owe('days', -1, 'now', '1 day'), later: owe('crate', -1, 6, 'a crate goes in 6 days') },
      { name: 'Put it to them', now: owe('days', -2, 'now', '2 days'), later: owe('chainset', 2, 'now', 'the chain starts at 2') },
    ],
  },
  {
    id: 'storm', title: 'WEATHER MAKING UP AHEAD',
    line: 'it will be here before she is through, whatever she decides',
    options: [
      { name: 'Run before it', now: owe('days', -1, 'now', '1 day'), later: owe('air', -12, 4, '-12 air in 4 days') },
      { name: 'Heave to', now: owe('days', -4, 'now', '4 days'), later: owe('none', 0, 'now', 'nothing owed') },
      { name: 'Go through it', now: owe('air', -6, 'now', '-6 air'), later: owe('value', 4100, 'port', '+4,100 at the Hall') },
    ],
  },
  {
    id: 'chart', title: 'A CHART IN ANOTHER HAND',
    line: 'older than the Hall, and it disagrees with the Hall',
    options: [
      { name: 'Trust it', now: owe('reveal', 3, 'now', 'three worlds open'), later: owe('days', -4, 5, '4 days in 5 days') },
      { name: 'Check one bearing', now: owe('days', -2, 'now', '2 days'), later: owe('reveal', 1, 2, 'a world opens in 2 days') },
      { name: 'Sell it at the Hall', now: owe('none', 0, 'now', 'nothing now'), later: owe('value', 3400, 'port', '+3,400 at the Hall') },
    ],
  },
  {
    id: 'passenger', title: 'SOMEONE ASKS FOR PASSAGE',
    line: 'they have been waiting on this rock a long time',
    options: [
      { name: 'Take them aboard', now: owe('crate', -1, 'now', 'a crate of room'), later: owe('value', 6300, 'port', '+6,300 at the Hall') },
      { name: 'Take their charts', now: owe('reveal', 2, 'now', 'two worlds open'), later: owe('none', 0, 'now', 'nothing owed') },
      { name: 'Leave them', now: owe('none', 0, 'now', 'nothing now'), later: owe('chain', -1, 2, 'the chain breaks in 2 days') },
    ],
  },
];

/** How often the Reach has something to say: more often the deeper she is. */
export function fires(random, world) {
  return !world.port && random() < 0.16 + world.reach * 0.045;
}

/** One event, with its title filled in for the world it found her at. */
export function rollEvent(random, world) {
  const event = pick(random, EVENTS);
  return { ...event, title: event.title.replace('{world}', world.name.toUpperCase()), world: world.name };
}

/** Every event in the game, for the almanac line. */
export function eventCount() {
  return EVENTS.length;
}

/** Every way out of every event: the number the almanac quotes. */
export function optionCount() {
  return EVENTS.reduce((sum, e) => sum + e.options.length, 0);
}
