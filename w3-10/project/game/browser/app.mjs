// Supplied browser hint flow. Moves are applied locally by the rule evaluator; advice is display data.
import { allowedActions, evaluate, initialState, REFERENCE_BOARD } from '/dist/rules.js';
import { boardCells, describeMoves, directionForKey, hintsUsedText } from '/dist/presentation.js'; // P3 owned presentation component
import { paintBoard } from './board-view.mjs'; // P3: board picture migrated from my Week 2 game
import { askForHint } from './client.mjs';

const board = REFERENCE_BOARD;
let state = initialState(board);
let stateVersion = 0; // changes whenever the player's state changes (accepted move or reset)
// Extras (display data only, never part of the game state):
let hintedDirection = null; // direction of the hint currently shown, for the board highlight
let hintsUsed = 0;          // Hint requests this game

const $ = (selector) => document.querySelector(selector);
const hintButton = $('#hint');

function render(message) {
  const view = describeMoves(allowedActions(board, state), null); // display only; never applies a move
  paintBoard($('#board'), boardCells(board, state, view.allowed, hintedDirection), board.width,
    `Board ${board.width} by ${board.height}; you are at (${state.position.x},${state.position.y})`);
  $('#state').textContent = JSON.stringify(state);
  $('#status').textContent = `Status: ${state.status} | moves remaining: ${state.movesRemaining} | score: ${state.score}`;
  $('#allowed').textContent = view.allowed.length === 0
    ? 'Allowed moves: none.'
    : `Allowed moves: ${view.allowed.join(', ')} (blocked: ${view.blocked.join(', ') || 'none'})`;
  $('#hints-used').textContent = hintsUsedText(hintsUsed);
  if (message !== undefined) $('#message').textContent = message;
}

function showAdvice(text) {
  $('#advice').textContent = text;
}

// Why the displayed hint is permitted, for the state the hint was requested for.
function showWhy(text) {
  $('#why').textContent = text;
}

// Only the player's move action invokes the rule evaluator to update state.
function move(direction) {
  const result = evaluate(board, state, { type: 'move', direction });
  if (result.accepted) {
    state = result.state;
    stateVersion += 1;
    showAdvice(''); // advice and its explanation belonged to the previous state (as on reset)
    showWhy('');
    hintedDirection = null;
  }
  render(result.accepted ? `Moved ${direction}.` : `Rejected (${result.reason}); state unchanged.`);
}

function reset() {
  state = initialState(board); // restart is a fresh initial state, never a mutated completed one
  stateVersion += 1;
  hintedDirection = null;
  hintsUsed = 0;
  render('New game.');
  showAdvice('');
  showWhy('');
}

// Optional lab controls (W3.09 scenario and wait) are sent only when the page provides them.
function controls() {
  const scenario = $('#scenario');
  const wait = $('#wait');
  return scenario && wait ? { scenario: scenario.value, waitMs: Number(wait.value) } : undefined;
}

async function onHint() {
  const version = stateVersion;           // saved before the request
  const snapshot = structuredClone(state); // copy at request time
  hintButton.disabled = true;
  hintsUsed += 1;
  hintedDirection = null;
  render();
  showAdvice('Loading advice...');
  showWhy('');
  try {
    const envelope = await askForHint({ boardId: board.id, state: snapshot, stateVersion: version, control: controls() });
    if (version !== stateVersion) {
      showAdvice('State changed while waiting; request fresh advice.');
      return;
    }
    if (envelope.hint === null) {
      showAdvice(`No permitted action. (source: ${envelope.source}, request ID: ${envelope.requestId})`);
    } else {
      showAdvice(`Suggested: ${envelope.hint.action.direction} - ${envelope.hint.explanation} (source: ${envelope.source}, request ID: ${envelope.requestId})`);
    }
    // Explained against the snapshot the hint was requested for (unchanged, as checked above).
    showWhy(describeMoves(allowedActions(board, snapshot), envelope.hint).reason);
    hintedDirection = envelope.hint ? envelope.hint.action.direction : null;
    render(); // redraw the board with the hinted square highlighted
  } catch {
    showAdvice('Advice unavailable; keep playing.');
  } finally {
    hintButton.disabled = false; // re-enabled on either path
  }
}

for (const button of document.querySelectorAll('[data-move]')) {
  button.addEventListener('click', () => move(button.dataset.move));
}
$('#reset').addEventListener('click', reset);
// Extra: arrow keys call the same move() as the buttons (ignored while typing in a form field or with modifiers).
document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, select, textarea')) return;
  const direction = directionForKey(event.key);
  if (direction === null) return;
  event.preventDefault(); // stop the page from scrolling
  move(direction);
});
hintButton.addEventListener('click', onHint);
render('Collect t1 and reach the exit before the move budget runs out.');
