// Idle workers back off to this interval; every poll is billed as database
// telemetry, so an empty queue must stay cheap.
const IDLE_MAX_MS = 30000;
const SWEEP_MS = 60000;

/**
 * Runs `cycle` (which resolves true when it found work) on an adaptive timer:
 * `minMs` after work, doubling up to IDLE_MAX_MS while idle. `sweep` handles
 * timeouts and cleanup at most once per SWEEP_MS. `wake()` runs the next cycle
 * immediately, so work queued by this instance starts without the idle wait.
 */
const createJobPoller = ({ name, minMs, cycle, sweep }) => {
  let started = false;
  let running = false;
  let rerun = false;
  let delay = minMs;
  let lastSweep = -Infinity;
  let timer = null;

  const schedule = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(tick, ms);
    timer.unref?.();
  };

  async function tick() {
    if (running) {
      rerun = true;
      return;
    }
    running = true;
    let worked = false;
    try {
      if (sweep && Date.now() - lastSweep >= SWEEP_MS) {
        lastSweep = Date.now();
        await sweep();
      }
      worked = await cycle();
    } catch (error) {
      console.error(`[${name}] Worker cycle failed:`, { name: error?.name, code: error?.code });
    } finally {
      running = false;
    }
    const immediate = rerun;
    rerun = false;
    delay = worked || immediate ? minMs : Math.min(delay * 2, IDLE_MAX_MS);
    schedule(immediate ? 0 : delay);
  }

  return {
    start() {
      if (started) return;
      started = true;
      tick();
    },
    wake() {
      if (!started) return;
      if (running) rerun = true;
      else schedule(0);
    },
  };
};

module.exports = { IDLE_MAX_MS, SWEEP_MS, createJobPoller };
