import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  classifyShift,
  formatOffset,
  heatmapCells,
  summarizeRegion,
  topChangingZones,
} from "../src/analysis.js";

const data = JSON.parse(await readFile(new URL("../src/timezone-data.json", import.meta.url), "utf8"));

test("formatOffset renders whole and partial hour offsets", () => {
  assert.equal(formatOffset(0), "UTC");
  assert.equal(formatOffset(330), "UTC+05:30");
  assert.equal(formatOffset(-210), "UTC-03:30");
});

test("generated data has expected shape and real timezone coverage", () => {
  assert.equal(data.months.length, 12);
  assert.ok(data.summary.zoneCount > 300);
  assert.ok(data.offsetBins.length > 20);
  assert.ok(data.zones.some((zone) => zone.name === "America/New_York"));
  assert.ok(data.zones.every((zone) => zone.offsets.length === 12));
});

test("heatmap cells cover every offset and month", () => {
  const cells = heatmapCells(data);
  assert.equal(cells.length, data.offsetBins.length * data.months.length);
  assert.ok(cells.every((cell) => cell.intensity >= 0 && cell.intensity <= 1));
  assert.ok(cells.some((cell) => cell.label === "UTC"));
});

test("region summaries include counts and offset range", () => {
  const america = summarizeRegion(data.zones, "America");
  assert.equal(america.region, "America");
  assert.ok(america.zoneCount > 100);
  assert.ok(america.shiftingZoneCount > 0);
  assert.ok(america.offsetRange[0] < america.offsetRange[1]);

  assert.deepEqual(summarizeRegion(data.zones, "Missing"), {
    region: "Missing",
    zoneCount: 0,
    shiftingZoneCount: 0,
    offsetRange: null,
  });
});

test("classification separates stable and seasonal zones", () => {
  assert.equal(classifyShift({ offsets: [60, 60], minOffset: 60, maxOffset: 60 }), "stable");
  assert.equal(classifyShift({ offsets: [60, 120], minOffset: 60, maxOffset: 120 }), "seasonal-shift");
  assert.equal(classifyShift({ offsets: [0, 120], minOffset: 0, maxOffset: 120 }), "large-shift");
});

test("topChangingZones returns deterministic shifting zones", () => {
  const zones = topChangingZones(data.zones, 5);
  assert.equal(zones.length, 5);
  assert.ok(zones.every((zone) => zone.observesShift));
  assert.deepEqual(zones, [...zones].sort((a, b) => {
    const spreadA = a.maxOffset - a.minOffset;
    const spreadB = b.maxOffset - b.minOffset;
    if (spreadA !== spreadB) return spreadB - spreadA;
    return a.name.localeCompare(b.name);
  }));
});
