// Catalog / challenge invariants (src/content/catalog.ts and content/*.json).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import fc from "fast-check";
import { CHALLENGE_GOALS, PLANES, REGIONS, badgeForTiers, type ChallengeTier } from "../src/content/catalog";
import { getProgressKey } from "../src/state/app-flow";

const TIERS: ChallengeTier[] = ["bronze", "silver", "gold"];
const rank = { none: 0, bronze: 1, silver: 2, gold: 3 } as const;

test("plane and region ids are unique and contain no ':' (progress keys stay unambiguous)", () => {
  const planeIds = PLANES.map((p) => p.id);
  const regionIds = REGIONS.map((r) => r.id);
  assert.equal(new Set(planeIds).size, planeIds.length);
  assert.equal(new Set(regionIds).size, regionIds.length);
  for (const id of [...planeIds, ...regionIds]) assert.ok(!id.includes(":"), id);
  const keys = PLANES.flatMap((p) => REGIONS.map((r) => getProgressKey(p.id, r.id)));
  assert.equal(new Set(keys).size, PLANES.length * REGIONS.length);
});

test("catalog tuning matches content/planes/*.json (wetland-scene flies from the JSON)", () => {
  const files = readdirSync("content/planes").filter((f) => f.endsWith(".json"));
  const json = new Map(files.map((f) => {
    const d = JSON.parse(readFileSync(`content/planes/${f}`, "utf8"));
    return [d.id as string, d];
  }));
  assert.deepEqual([...json.keys()].sort(), PLANES.map((p) => p.id).sort(), "same plane set");
  for (const p of PLANES) {
    const j = json.get(p.id);
    // JSON may carry extra keys (foldArrows); every catalog tuning value must match it.
    for (const [k, v] of Object.entries(p.tuning)) assert.equal(j[k], v, `${p.id}.${k}`);
  }
});

test("tuning values are finite and positive; every plane has fold steps", () => {
  for (const p of PLANES) {
    for (const [k, v] of Object.entries(p.tuning)) assert.ok(Number.isFinite(v) && v > 0, `${p.id}.${k}=${v}`);
    assert.ok(p.folds.length > 0 && p.folds.every((f) => f.trim().length > 0), p.id);
  }
});

test("challenge goals get harder (or equal) from bronze to silver to gold", () => {
  for (const k of ["distance", "rings", "thermalChain", "targetTime"] as const) {
    assert.ok(CHALLENGE_GOALS.bronze[k] <= CHALLENGE_GOALS.silver[k] && CHALLENGE_GOALS.silver[k] <= CHALLENGE_GOALS.gold[k], k);
  }
});

test("badgeForTiers is the highest completed tier and never drops when a tier is added", () => {
  fc.assert(
    fc.property(fc.array(fc.constantFrom(...TIERS), { maxLength: 6 }), fc.constantFrom(...TIERS), (tiers, extra) => {
      const b = badgeForTiers(tiers);
      const expected = tiers.length === 0 ? 0 : Math.max(...tiers.map((t) => rank[t]));
      assert.equal(rank[b], expected);
      assert.ok(rank[badgeForTiers([...tiers, extra])] >= rank[b]);
    }),
    { numRuns: 2000, seed: 43 },
  );
});
