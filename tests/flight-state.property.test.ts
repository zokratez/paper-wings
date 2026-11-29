// Model-based property test for the flight store (src/state/flight-state.ts):
// random sequences of store actions, checked against invariants after every step.
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { useFlightState } from "../src/state/flight-state";

const ringKey = fc.constantFrom("r1", "r2", "r3", "r4", "r5");
const thermal = fc.constantFrom(null, "t-a", "t-b", "t-c");
const action = fc.oneof(
  fc.constant({ kind: "launch" as const }),
  fc.constant({ kind: "reset" as const }),
  fc.constant({ kind: "land" as const }),
  fc.constant({ kind: "pause" as const }),
  ringKey.map((key) => ({ kind: "ring" as const, key })),
  fc.record({ distance: fc.double({ min: 0, max: 500, noNaN: true }), flightTime: fc.double({ min: 0, max: 120, noNaN: true }), thermal }).map((t) => ({ kind: "telemetry" as const, t })),
  fc.record({ roll: fc.double({ min: -1, max: 1, noNaN: true }), pitch: fc.double({ min: -1, max: 1, noNaN: true }) }).map((input) => ({ kind: "input" as const, input })),
);

test("flight store invariants hold for any action sequence", () => {
  const initial = useFlightState.getState();
  fc.assert(
    fc.property(fc.array(action, { maxLength: 60 }), (actions) => {
      useFlightState.setState(initial, true);
      // reference model
      let launchToken = initial.launchToken;
      let rings = new Set<string>();
      let thermalEntries = 0;
      let lastThermal: string | null = null;
      for (const a of actions) {
        const s = useFlightState.getState();
        switch (a.kind) {
          case "launch":
            s.launch();
            launchToken += 1;
            rings = new Set();
            thermalEntries = 0;
            lastThermal = null;
            break;
          case "reset":
            s.reset();
            rings = new Set();
            thermalEntries = 0;
            lastThermal = null;
            break;
          case "land":
            s.land();
            break;
          case "pause":
            s.togglePause();
            break;
          case "ring":
            s.collectRing(a.key, [0, 0, 0]);
            rings.add(a.key);
            break;
          case "telemetry":
            s.setTelemetry(a.t);
            if (a.t.thermal !== null && a.t.thermal !== lastThermal) thermalEntries += 1;
            lastThermal = a.t.thermal;
            break;
          case "input":
            s.setInput(a.input);
            break;
        }
        const n = useFlightState.getState();
        assert.equal(n.launchToken, launchToken, "launchToken changes only on launch, by +1");
        assert.equal(n.ringCount, n.collectedRingKeys.length, "ringCount == collected keys");
        assert.equal(new Set(n.collectedRingKeys).size, n.collectedRingKeys.length, "ring keys unique");
        assert.deepEqual(new Set(n.collectedRingKeys), rings, "collected keys match the model");
        assert.equal(n.thermalCount, thermalEntries, "thermalCount counts entries into a new thermal");
        if (a.kind === "land") {
          assert.equal(n.launched, false);
          assert.equal(n.paused, false);
          assert.deepEqual(n.input, { roll: 0, pitch: 0 });
        }
        if (a.kind === "launch") assert.ok(n.launched && !n.landed && !n.paused);
      }
    }),
    { numRuns: 3000, seed: 41 },
  );
});

test("collectRing is idempotent per key", () => {
  fc.assert(
    fc.property(fc.array(ringKey, { maxLength: 30 }), (keys) => {
      useFlightState.getState().launch();
      for (const k of keys) useFlightState.getState().collectRing(k, [0, 0, 0]);
      assert.equal(useFlightState.getState().ringCount, new Set(keys).size);
    }),
    { numRuns: 2000, seed: 42 },
  );
});
