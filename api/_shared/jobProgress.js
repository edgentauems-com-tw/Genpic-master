/**
 * Progress of one queued conversation turn, stored on its row and polled by the
 * browser: the steps it runs, which one is active, the web searches, and the
 * model's reasoning summary.
 */

const SAVE_INTERVAL_MS = 1000;
const MAX_REASONING = 6000;

/**
 * `save(state)` stores a snapshot. Step and search changes are written at once;
 * streamed text at most once per interval. `close()` marks searches the turn
 * never finished as failed, writes the last change, waits for every write so
 * nothing lands after the result, and returns the final state.
 *
 * Each `step()` starts a new model call: its reasoning is added below the
 * earlier steps', and `restart()` discards only what the current call streamed.
 *
 * `details()` returns extra fields the caller derives for each write.
 */
const createJobProgress = ({ name, steps = [], save, details = () => ({}) }) => {
  const state = { steps, step: steps[0] ?? null };
  const searches = new Map();
  let earlierReasoning = "";
  let reasoning = "";
  let dirty = false;
  let closed = false;
  let timer = null;
  let writes = Promise.resolve();

  const allReasoning = () =>
    [earlierReasoning, reasoning].filter(Boolean).join("\n\n").slice(-MAX_REASONING);
  const snapshot = () => ({
    ...state,
    reasoning: allReasoning(),
    searches: [...searches.values()],
    ...details(),
  });

  const write = () => {
    clearTimeout(timer);
    timer = null;
    if (!dirty) return;
    dirty = false;
    const current = snapshot();
    writes = writes
      .then(() => save(current))
      .catch((error) => {
        console.error(`[${name}] Progress update failed:`, { name: error?.name, code: error?.code });
      });
  };

  const changed = (now = false) => {
    if (closed) return;
    dirty = true;
    if (now) write();
    else timer ??= setTimeout(write, SAVE_INTERVAL_MS);
  };

  return {
    changed,
    plan(names) {
      state.steps = names;
      state.step = names[0];
      changed(true);
    },
    step(next) {
      earlierReasoning = allReasoning();
      reasoning = "";
      state.step = next;
      changed(true);
    },
    /** Moves to another step within the same model call. */
    advance(next) {
      state.step = next;
      changed(true);
    },
    search(search) {
      searches.set(search.id, search);
      changed(true);
    },
    reasoning(delta) {
      reasoning += delta;
      changed();
    },
    restart() {
      reasoning = "";
      changed(true);
    },
    async close() {
      for (const search of searches.values()) {
        if (search.status !== "searching") continue;
        searches.set(search.id, { ...search, status: "failed" });
        dirty = true;
      }
      write();
      closed = true;
      await writes;
      return snapshot();
    },
  };
};

module.exports = { createJobProgress };
