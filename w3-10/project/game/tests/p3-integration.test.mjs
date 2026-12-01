// P3 owned integration checks: the real local host (POST /api/hint) with the supplied serve-mode stubs,
// plus the display step (describeMoves) the browser applies to the envelope.
// Expected values are board facts on the reference board (3x3, wall (1,1), t1 at (2,0), exit (2,2)),
// worked out by hand — never read back from the code under test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from '../dist/server.js';
import { handleHint } from '../dist/handler.js';
import { modeClient, MODES } from '../dist/scenarios.js';
import { allowedActions, initialState, REFERENCE_BOARD } from '../dist/rules.js';
import { describeMoves } from '../dist/presentation.js';

const FALLBACK = 'A permitted next move.';
const at = (x, y, movesRemaining, extra = {}) => ({
  position: { x, y }, movesRemaining, score: 0, collected: [], status: 'playing', ...extra,
});
const move = (direction, explanation) => ({ action: { type: 'move', direction }, explanation });

// Start a real host on a free port with one serve mode; returns a poster and the recorded events.
async function withHost(mode, fn, { timeoutMs } = {}) {
  const events = [];
  const clients = [];
  const host = createHost({
    clientFor: () => {
      const client = modeClient(mode);
      clients.push(client);
      return { client, timeoutMs };
    },
    emit: (event) => events.push(event),
  });
  await new Promise((resolve) => host.listen(0, '127.0.0.1', resolve));
  const { port } = host.address();
  const post = async (state, boardId = 'reference') => {
    const response = await fetch(`http://127.0.0.1:${port}/api/hint`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ boardId, state, stateVersion: 0 }),
    });
    return { status: response.status, header: response.headers.get('x-request-id'), body: await response.json() };
  };
  try {
    return await fn({ post, events, clients });
  } finally {
    await new Promise((resolve) => host.close(resolve));
  }
}

// The request ID links what the player sees to exactly one terminal event.
function assertLinked(result, events, outcome, fallback) {
  assert.equal(result.status, 200);
  assert.match(result.body.requestId, /^hint-[0-9a-f]{8}$/);
  assert.equal(result.header, result.body.requestId, 'x-request-id header matches the displayed ID');
  assert.equal(events.length, 1, 'exactly one terminal event');
  assert.equal(events[0].requestId, result.body.requestId, 'event carries the displayed ID');
  assert.equal(events[0].outcome, outcome);
  assert.equal(events[0].fallback, fallback);
}

// I01 integrated hint request with a permitted response.
test('I01 success at the start: permitted east is shown from the model and explained', async () => {
  await withHost('success', async ({ post, events }) => {
    const result = await post(initialState());
    assert.deepEqual(result.body.hint, move('east', 'Explore the open eastern square.'));
    assert.equal(result.body.source, 'model');
    assertLinked(result, events, 'model-success', false);
    const view = describeMoves(allowedActions(REFERENCE_BOARD, initialState()), result.body.hint);
    assert.equal(view.hintPermitted, true);
    assert.equal(view.reason, 'east is permitted: the rules allow east, south from this position.');
  });
});

// I02 valid-shaped but illegal action: the stub answers north, which is off the board at (0,0).
test('I02 validation at the start: well-shaped north is rejected, fallback east', async () => {
  await withHost('validation', async ({ post, events }) => {
    const result = await post(initialState());
    assert.deepEqual(result.body.hint, move('east', FALLBACK));
    assert.equal(result.body.source, 'fallback');
    assertLinked(result, events, 'validation-failure', true);
  });
});

// I03 deterministic fallback depends on the state: at (2,0) north/east are edges, so N,E,S,W gives south.
test('I03 validation at the treasure square (2,0): fallback is south, not east', async () => {
  await withHost('validation', async ({ post, events }) => {
    const result = await post(at(2, 0, 4, { score: 10, collected: ['t1'] }));
    assert.deepEqual(result.body.hint, move('south', FALLBACK));
    assertLinked(result, events, 'validation-failure', true);
  });
});

// I04 timeout: the stub never answers; a short deadline keeps the test fast.
test('I04 timeout: fallback east and a timeout event (not a validation failure)', async () => {
  await withHost('timeout', async ({ post, events }) => {
    const result = await post(initialState());
    assert.deepEqual(result.body.hint, move('east', FALLBACK));
    assertLinked(result, events, 'timeout', true);
    assert.ok(events[0].latencyMs >= 50, 'waited for the deadline');
  }, { timeoutMs: 50 });
});

// I05 provider failure and malformed JSON: same fallback, different recorded causes.
test('I05 provider-failure and malformed give the same fallback but distinct outcomes', async () => {
  for (const [mode, outcome] of [['provider-failure', 'provider-failure'], ['malformed', 'validation-failure']]) {
    await withHost(mode, async ({ post, events }) => {
      const result = await post(initialState());
      assert.deepEqual(result.body.hint, move('east', FALLBACK), mode);
      assertLinked(result, events, outcome, true);
    });
  }
});

// I06 no permitted action: a won game gets null and the model is never called.
test('I06 completed game: hint null, no model call, no-action event', async () => {
  await withHost('success', async ({ post, events, clients }) => {
    const result = await post(at(2, 2, 2, { score: 10, collected: ['t1'], status: 'won' }));
    assert.equal(result.body.hint, null);
    assert.equal(result.body.source, 'fallback');
    assertLinked(result, events, 'no-action', true);
    assert.equal(clients[0].calls.length, 0, 'no model call');
    assert.equal(describeMoves(allowedActions(REFERENCE_BOARD, at(2, 2, 2, { status: 'won' })), null).reason,
      'No permitted moves for this state.');
  });
});

// I07 unchanged state after advice, in every serve mode: a deep-frozen state would throw if touched.
const deepFreeze = (value) => {
  if (value && typeof value === 'object') { Object.values(value).forEach(deepFreeze); Object.freeze(value); }
  return value;
};
test('I07 advice never changes the posted state, in any mode', async () => {
  for (const mode of MODES) {
    const state = at(1, 0, 5);
    const body = deepFreeze({ boardId: 'reference', state, stateVersion: 3 });
    const envelope = await handleHint(body, { requestId: `p3-I07-${mode}`, client: modeClient(mode), timeoutMs: 50 });
    assert.deepEqual(state, at(1, 0, 5), `${mode}: position, moves, score, collected, status unchanged`);
    assert.deepEqual(Object.keys(envelope).sort(), ['hint', 'requestId', 'source'], `${mode}: advice carries no state`);
  }
});

// I08 legal is not the same as useful: the irrelevant explanation passes every automatic check.
test('I08 irrelevant: "Bananas are yellow." is accepted as legal — usefulness needs a human', async () => {
  await withHost('irrelevant', async ({ post, events }) => {
    const result = await post(initialState());
    assert.deepEqual(result.body.hint, move('east', 'Bananas are yellow.'));
    assertLinked(result, events, 'model-success', false);
  });
});

// I09 bad request: an unknown board is refused with its own request ID and no hint.
test('I09 unknown board is a 400 with a request ID and no terminal event', async () => {
  await withHost('success', async ({ post, events }) => {
    const result = await post(initialState(), 'not-a-board');
    assert.equal(result.status, 400);
    assert.equal(result.body.code, 'INVALID_REQUEST');
    assert.equal(result.header, result.body.requestId);
    assert.equal(events.length, 0);
  });
});
