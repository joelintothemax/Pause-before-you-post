import assert from "node:assert/strict";
import test from "node:test";
import { createLatestRequestGate, createSingleFlightAction } from "../src/single-flight.js";

test("runs only one overlapping action and permits a later retry", async () => {
  let calls = 0;
  let release;
  const action = createSingleFlightAction(async () => {
    calls += 1;
    if (calls === 1) await new Promise((resolve) => { release = resolve; });
  });

  const first = action();
  assert.equal(await action(), false);
  assert.equal(calls, 1);

  release();
  assert.equal(await first, true);
  assert.equal(await action(), true);
  assert.equal(calls, 2);
});

test("releases the guard when an action fails", async () => {
  let calls = 0;
  const action = createSingleFlightAction(async () => {
    calls += 1;
    if (calls === 1) throw new Error("temporary failure");
  });

  await assert.rejects(action(), /temporary failure/);
  assert.equal(await action(), true);
  assert.equal(calls, 2);
});

test("invalidates stale requests when a newer request starts or the session changes", () => {
  const requests = createLatestRequestGate();
  const older = requests.begin();
  const latest = requests.begin();

  assert.equal(requests.isCurrent(older), false);
  assert.equal(requests.isCurrent(latest), true);
  requests.invalidate();
  assert.equal(requests.isCurrent(latest), false);
});
