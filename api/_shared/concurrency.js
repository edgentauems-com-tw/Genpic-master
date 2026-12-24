/**
 * Run `worker(item, index)` over every item with a bounded fan-out.
 *
 * After a failure no new item starts, and the call rejects with the first error
 * only once the items already in flight have settled. Callers clean up or retry
 * on rejection, so nothing may still be writing behind them.
 */
const mapWithConcurrency = async (items, limit, worker) => {
  let cursor = 0;
  const failures = [];

  const runner = async () => {
    while (failures.length === 0 && cursor < items.length) {
      const index = cursor;
      cursor += 1;
      try {
        await worker(items[index], index);
      } catch (error) {
        failures.push(error);
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => runner())
  );
  if (failures.length > 0) throw failures[0];
};

module.exports = { mapWithConcurrency };
