import assert from "node:assert/strict";
import test from "node:test";
import { createExclusiveAction } from "../src/async-action.js";
import { labelPanelWithHeading } from "../src/accessibility.js";

test("prevents duplicate action calls while the first request is pending", async () => {
  let release;
  let calls = 0;
  const busyStates = [];
  const action = createExclusiveAction(
    () => {
      calls += 1;
      return new Promise((resolve) => { release = resolve; });
    },
    (busy) => busyStates.push(busy),
  );

  const first = action();
  const duplicate = await action();

  assert.equal(duplicate, false);
  assert.equal(calls, 1);
  assert.deepEqual(busyStates, [true]);

  release();
  assert.equal(await first, true);
  assert.deepEqual(busyStates, [true, false]);
});

test("restores the action after a failed request", async () => {
  const busyStates = [];
  const action = createExclusiveAction(
    async () => { throw new Error("network failure"); },
    (busy) => busyStates.push(busy),
  );

  await assert.rejects(action(), /network failure/);
  assert.deepEqual(busyStates, [true, false]);
  assert.equal(await createExclusiveAction(async () => true)(), true);
});

test("detail panel aria-labelledby always references the assigned heading id", () => {
  const attributes = new Map();
  const panel = { setAttribute: (name, value) => attributes.set(name, value) };
  const heading = {};

  const result = labelPanelWithHeading(panel, heading);

  assert.equal(result, heading);
  assert.equal(heading.id, "detailTitle");
  assert.equal(attributes.get("aria-labelledby"), heading.id);
});
