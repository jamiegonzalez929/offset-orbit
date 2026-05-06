export function formatOffset(minutes) {
  if (!Number.isInteger(minutes)) {
    throw new TypeError("Offset must be an integer number of minutes.");
  }

  if (minutes === 0) return "UTC";
  const sign = minutes > 0 ? "+" : "-";
  const absolute = Math.abs(minutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, "0");
  const mins = String(absolute % 60).padStart(2, "0");
  return `UTC${sign}${hours}:${mins}`;
}

export function classifyShift(zone) {
  const uniqueOffsets = new Set(zone.offsets);
  if (uniqueOffsets.size === 1) return "stable";
  const spread = zone.maxOffset - zone.minOffset;
  if (spread >= 120) return "large-shift";
  return "seasonal-shift";
}

export function summarizeRegion(zones, region) {
  const selected = zones.filter((zone) => zone.region === region);
  if (selected.length === 0) {
    return {
      region,
      zoneCount: 0,
      shiftingZoneCount: 0,
      offsetRange: null,
    };
  }

  return {
    region,
    zoneCount: selected.length,
    shiftingZoneCount: selected.filter((zone) => zone.observesShift).length,
    offsetRange: [
      Math.min(...selected.map((zone) => zone.minOffset)),
      Math.max(...selected.map((zone) => zone.maxOffset)),
    ],
  };
}

export function topChangingZones(zones, limit = 8) {
  return [...zones]
    .filter((zone) => zone.observesShift)
    .sort((a, b) => {
      const spreadA = a.maxOffset - a.minOffset;
      const spreadB = b.maxOffset - b.minOffset;
      if (spreadA !== spreadB) return spreadB - spreadA;
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);
}

export function heatmapCells(data) {
  const maxCount = Math.max(
    ...data.offsetBins.flatMap((bin) => bin.monthlyCounts)
  );

  return data.offsetBins.flatMap((bin) =>
    bin.monthlyCounts.map((count, monthIndex) => ({
      offset: bin.offset,
      label: formatOffset(bin.offset),
      month: data.months[monthIndex],
      monthIndex,
      count,
      intensity: maxCount === 0 ? 0 : count / maxCount,
    }))
  );
}
