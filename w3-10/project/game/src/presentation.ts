// P3 owned component: presentation of permitted moves and why an offered hint is permitted.
// Pure: no DOM, no clock, no rule calls, and inputs are never mutated. It only describes data it is
// given; deciding legality stays with the rules (allowedActions) and the server-side validator.
import type { Direction, GameState, Hint, MoveAction } from './contracts.js';
import { DIRECTION_ORDER, type Board } from './rules.js';

export interface MovesView {
  allowed: Direction[];          // permitted directions, always in north/east/south/west order
  blocked: Direction[];          // the remaining directions, same order
  hintPermitted: boolean | null; // null when there is no hint to judge
  reason: string;                // one sentence for the player
}

const list = (directions: readonly Direction[]): string => directions.join(', ');

export function describeMoves(allowed: readonly MoveAction[], hint: Pick<Hint, 'action'> | null): MovesView {
  const permitted = new Set(allowed.map((action) => action.direction));
  const allowedDirections = DIRECTION_ORDER.filter((d) => permitted.has(d));
  const blocked = DIRECTION_ORDER.filter((d) => !permitted.has(d));

  if (allowedDirections.length === 0) {
    return { allowed: [], blocked, hintPermitted: null, reason: 'No permitted moves for this state.' };
  }
  if (hint === null) {
    return { allowed: allowedDirections, blocked, hintPermitted: null, reason: 'Request a hint to see why it is permitted.' };
  }
  const direction = hint.action.direction;
  if (permitted.has(direction)) {
    return {
      allowed: allowedDirections,
      blocked,
      hintPermitted: true,
      reason: `${direction} is permitted: the rules allow ${list(allowedDirections)} from this position.`,
    };
  }
  return {
    allowed: allowedDirections,
    blocked,
    hintPermitted: false,
    reason: `${direction} is not permitted: the rules allow only ${list(allowedDirections)} from this position.`,
  };
}

// --- Board picture (migrated from my Week 2 P2 drawBoard) -----------------------------------------
// The P2 version mixed this logic with DOM code and worked out reachable squares from the walls itself.
// Here it is a pure function, and "reachable" comes only from the permitted list it is given, so the
// board arrows, the "Allowed moves" line and the hint explanation all use the same rules-derived list.

export type CellKind = 'wall' | 'player' | 'treasure' | 'exit' | 'empty';

export interface BoardCell {
  x: number;
  y: number;
  kind: CellKind;
  symbol: string;     // what the square shows (an arrow is appended when reachable)
  label: string;      // text equivalent, so the symbol/colour is never the only signal
  reachable: boolean; // true when a permitted move from the player lands here
  hinted: boolean;    // extra: true on the square the displayed hint points to (only if that move is permitted)
}

const ARROWS: Record<Direction, { dx: number; dy: number; arrow: string; name: string }> = {
  north: { dx: 0, dy: -1, arrow: '↑', name: 'North' },
  east: { dx: 1, dy: 0, arrow: '→', name: 'East' },
  south: { dx: 0, dy: 1, arrow: '↓', name: 'South' },
  west: { dx: -1, dy: 0, arrow: '←', name: 'West' },
};

// One cell per square in row-major order (y, then x). `hint` (extra) is the direction of the displayed hint;
// it is highlighted only when it is in the permitted list, so an illegal hint can never be highlighted.
export function boardCells(
  board: Board, state: GameState, allowed: readonly Direction[], hint: Direction | null = null,
): BoardCell[] {
  const same = (p: { x: number; y: number }, x: number, y: number) => p.x === x && p.y === y;
  const cells: BoardCell[] = [];
  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      const isWall = board.walls.some((w) => same(w, x, y));
      const treasure = board.treasures.find((t) => same(t, x, y) && !state.collected.includes(t.id));
      const isExit = same(board.exit, x, y);
      const isPlayer = same(state.position, x, y);
      const step = DIRECTION_ORDER.find((d) => allowed.includes(d)
        && state.position.x + ARROWS[d].dx === x && state.position.y + ARROWS[d].dy === y);

      let kind: CellKind = 'empty';
      let symbol = '';
      let label = 'empty';
      if (isWall) [kind, symbol, label] = ['wall', '▓', 'wall'];
      else if (isPlayer) {
        kind = 'player';
        symbol = state.status === 'won' ? '🏆' : state.status === 'lost' ? '😞' : '🙂';
        label = isExit ? 'you, on the exit' : 'you';
      } else if (treasure) [kind, symbol, label] = ['treasure', '💰', `treasure ${treasure.id} (+${treasure.value})`];
      else if (isExit) [kind, symbol, label] = ['exit', '🚪', 'exit'];

      let reachable = false;
      let hinted = false;
      if (step !== undefined && !isPlayer) {
        reachable = true;
        symbol = `${symbol}${ARROWS[step].arrow}`;
        label = `${label}, reachable with ${ARROWS[step].name}`;
        if (step === hint) {
          hinted = true;
          symbol = `${symbol}💡`;
          label = `${label}, suggested by the hint`;
        }
      }
      cells.push({ x, y, kind, symbol, label, reachable, hinted });
    }
  }
  return cells;
}

// --- Extra: arrow-key controls ----------------------------------------------------------------------
// Maps a KeyboardEvent.key to a move direction, or null for any other key. The browser passes the
// direction to the existing move() handler, so keys go through exactly the same rules as the buttons.
const KEYS: Record<string, Direction> = { ArrowUp: 'north', ArrowRight: 'east', ArrowDown: 'south', ArrowLeft: 'west' };

export function directionForKey(key: string): Direction | null {
  return Object.hasOwn(KEYS, key) ? KEYS[key] : null;
}

// --- Extra: hints-used counter ----------------------------------------------------------------------
export function hintsUsedText(count: number): string {
  return `Hints used: ${count}`;
}
