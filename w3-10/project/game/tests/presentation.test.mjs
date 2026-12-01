// P3 owned tests for the presentation component (describeMoves).
// Expected values come from board facts on the reference board (start (0,0), wall (1,1), 3x3),
// worked out by hand — not from running describeMoves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardCells, describeMoves, directionForKey, hintsUsedText } from '../dist/presentation.js';
import { allowedActions, initialState, REFERENCE_BOARD } from '../dist/rules.js';

const moves = (...directions) => directions.map((direction) => ({ type: 'move', direction }));
const hint = (direction) => ({ action: { type: 'move', direction }, explanation: 'Synthetic test hint.' });
const at = (x, y, movesRemaining, extra = {}) => ({
  position: { x, y }, movesRemaining, score: 0, collected: [], status: 'playing', ...extra,
});

// Normal: start (0,0). North and west are off the board, so east and south are permitted.
test('P01 normal: permitted east at the start is explained', () => {
  const view = describeMoves(moves('east', 'south'), hint('east'));
  assert.deepEqual(view, {
    allowed: ['east', 'south'],
    blocked: ['north', 'west'],
    hintPermitted: true,
    reason: 'east is permitted: the rules allow east, south from this position.',
  });
});

// Boundary: completed game — no permitted moves and no hint (the server returns hint: null).
test('P02 boundary: no permitted moves and no hint', () => {
  const view = describeMoves([], null);
  assert.deepEqual(view, {
    allowed: [],
    blocked: ['north', 'east', 'south', 'west'],
    hintPermitted: null,
    reason: 'No permitted moves for this state.',
  });
});

// A hint outside the permitted list is reported as not permitted (north is off the board at (0,0)).
test('P03 hint outside the permitted list is not permitted', () => {
  const view = describeMoves(moves('east', 'south'), hint('north'));
  assert.equal(view.hintPermitted, false);
  assert.equal(view.reason, 'north is not permitted: the rules allow only east, south from this position.');
});

// Before any hint is shown the permitted moves are still listed.
test('P04 permitted moves are listed when there is no hint yet', () => {
  const view = describeMoves(moves('east', 'south'), null);
  assert.deepEqual(view.allowed, ['east', 'south']);
  assert.equal(view.hintPermitted, null);
  assert.equal(view.reason, 'Request a hint to see why it is permitted.');
});

// Output order is always north/east/south/west, whatever order the input list uses.
test('P05 output uses north/east/south/west order', () => {
  const view = describeMoves(moves('west', 'south', 'north'), hint('south'));
  assert.deepEqual(view.allowed, ['north', 'south', 'west']);
  assert.deepEqual(view.blocked, ['east']);
});

// Inputs are not mutated.
test('P06 inputs are unchanged after describing', () => {
  const allowed = moves('south', 'east');
  const offered = hint('east');
  const before = structuredClone({ allowed, offered });
  describeMoves(allowed, offered);
  assert.deepEqual({ allowed, offered }, before);
});

// Integration with the real rules: beside the wall at (1,0) — north is the edge, south is the wall (1,1).
test('P07 beside a wall: real permitted list at (1,0) is east, west', () => {
  const view = describeMoves(allowedActions(REFERENCE_BOARD, at(1, 0, 5)), hint('east'));
  assert.deepEqual(view.allowed, ['east', 'west']);
  assert.deepEqual(view.blocked, ['north', 'south']);
  assert.equal(view.hintPermitted, true);
});

// Integration with the real rules: a won game has no permitted moves.
test('P08 completed game: real permitted list is empty', () => {
  const won = at(2, 2, 2, { score: 10, collected: ['t1'], status: 'won' });
  const view = describeMoves(allowedActions(REFERENCE_BOARD, won), null);
  assert.deepEqual(view.allowed, []);
  assert.equal(view.reason, 'No permitted moves for this state.');
});

// Integration with the real rules at the start state.
test('P09 start state: real permitted list matches the board facts', () => {
  const view = describeMoves(allowedActions(REFERENCE_BOARD, initialState()), null);
  assert.deepEqual(view.allowed, ['east', 'south']);
});

// --- boardCells: board picture migrated from Week 2 -------------------------------------------------
// Expected cells are written out by hand from the reference board (row-major: y then x).

const cell = (x, y, kind, symbol, label, reachable = false, hinted = false) => ({ x, y, kind, symbol, label, reachable, hinted });

// Normal: start (0,0), permitted east and south.
test('P10 normal: start board shows player, treasure, wall, exit and two reachable squares', () => {
  assert.deepEqual(boardCells(REFERENCE_BOARD, initialState(), ['east', 'south']), [
    cell(0, 0, 'player', '🙂', 'you'),
    cell(1, 0, 'empty', '→', 'empty, reachable with East', true),
    cell(2, 0, 'treasure', '💰', 'treasure t1 (+10)'),
    cell(0, 1, 'empty', '↓', 'empty, reachable with South', true),
    cell(1, 1, 'wall', '▓', 'wall'),
    cell(2, 1, 'empty', '', 'empty'),
    cell(0, 2, 'empty', '', 'empty'),
    cell(1, 2, 'empty', '', 'empty'),
    cell(2, 2, 'exit', '🚪', 'exit'),
  ]);
});

// Beside the wall at (1,0): the wall below is NOT marked reachable, the treasure to the east is.
test('P11 beside a wall: only permitted squares get arrows', () => {
  const cells = boardCells(REFERENCE_BOARD, at(1, 0, 5), ['east', 'west']);
  const byPos = (x, y) => cells.find((c) => c.x === x && c.y === y);
  assert.deepEqual(byPos(2, 0), cell(2, 0, 'treasure', '💰→', 'treasure t1 (+10), reachable with East', true));
  assert.deepEqual(byPos(0, 0), cell(0, 0, 'empty', '←', 'empty, reachable with West', true));
  assert.deepEqual(byPos(1, 1), cell(1, 1, 'wall', '▓', 'wall'));
  assert.equal(cells.filter((c) => c.reachable).length, 2);
});

// Arrows come only from the permitted list it is given, not from the board geometry.
test('P12 an empty permitted list marks nothing reachable', () => {
  const cells = boardCells(REFERENCE_BOARD, initialState(), []);
  assert.equal(cells.filter((c) => c.reachable).length, 0);
});

// Boundary: won on the exit with t1 collected — trophy, treasure gone, no arrows.
test('P13 boundary: won game shows the trophy on the exit and no treasure', () => {
  const won = at(2, 2, 2, { score: 10, collected: ['t1'], status: 'won' });
  const cells = boardCells(REFERENCE_BOARD, won, []);
  assert.deepEqual(cells[8], cell(2, 2, 'player', '🏆', 'you, on the exit'));
  assert.deepEqual(cells[2], cell(2, 0, 'empty', '', 'empty'));
  assert.equal(cells.length, 9);
});

// Lost game shows the sad face.
test('P14 lost game shows the sad face', () => {
  const lost = at(0, 2, 0, { status: 'lost' });
  assert.equal(boardCells(REFERENCE_BOARD, lost, [])[6].symbol, '😞');
});

// Inputs are not mutated.
test('P15 boardCells leaves board, state and permitted list unchanged', () => {
  const state = initialState();
  const allowed = ['east', 'south'];
  const before = structuredClone({ board: REFERENCE_BOARD, state, allowed });
  boardCells(REFERENCE_BOARD, state, allowed);
  assert.deepEqual({ board: REFERENCE_BOARD, state, allowed }, before);
});

// --- Extras: hinted-square highlight, arrow keys, hints-used counter ------------------------------

// Normal: hint east at the start highlights (1,0) — the square east of (0,0) — and nothing else.
test('P16 hint east at the start highlights the square east of the player', () => {
  const cells = boardCells(REFERENCE_BOARD, initialState(), ['east', 'south'], 'east');
  assert.deepEqual(cells[1], cell(1, 0, 'empty', '→💡', 'empty, reachable with East, suggested by the hint', true, true));
  assert.equal(cells.filter((c) => c.hinted).length, 1);
});

// Boundary: an illegal hint (north is off the board at (0,0)) is never highlighted.
test('P17 a hint outside the permitted list highlights nothing', () => {
  const cells = boardCells(REFERENCE_BOARD, initialState(), ['east', 'south'], 'north');
  assert.equal(cells.filter((c) => c.hinted).length, 0);
});

// No hint shown: nothing highlighted (default argument).
test('P18 no hint means no highlight', () => {
  assert.equal(boardCells(REFERENCE_BOARD, initialState(), ['east', 'south']).filter((c) => c.hinted).length, 0);
});

// Hint onto the treasure from (1,0): the treasure square shows money, arrow and bulb.
test('P19 hint east from (1,0) highlights the treasure square', () => {
  const cells = boardCells(REFERENCE_BOARD, at(1, 0, 5), ['east', 'west'], 'east');
  assert.deepEqual(cells[2], cell(2, 0, 'treasure', '💰→💡', 'treasure t1 (+10), reachable with East, suggested by the hint', true, true));
});

// Arrow keys map to the four directions; every other key (including inherited names) is ignored.
test('P20 arrow keys map to directions, other keys to null', () => {
  assert.deepEqual(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].map(directionForKey), ['north', 'east', 'south', 'west']);
  for (const key of ['a', 'Enter', ' ', 'w', 'toString', 'constructor', '']) assert.equal(directionForKey(key), null, key);
});

// Counter text.
test('P21 hints-used text', () => {
  assert.equal(hintsUsedText(0), 'Hints used: 0');
  assert.equal(hintsUsedText(3), 'Hints used: 3');
});
