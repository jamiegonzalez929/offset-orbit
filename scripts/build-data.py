#!/usr/bin/env python3
"""Build static timezone offset data from the local IANA timezone database."""

from __future__ import annotations

import json
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo, available_timezones

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "src" / "timezone-data.json"

SAMPLE_DATES_UTC = [
    datetime(2026, month, 15, 12, 0, tzinfo=timezone.utc)
    for month in range(1, 13)
]

MONTH_LABELS = [dt.strftime("%b") for dt in SAMPLE_DATES_UTC]


def offset_minutes(zone_name: str, sample_time: datetime) -> int:
    local_time = sample_time.astimezone(ZoneInfo(zone_name))
    offset = local_time.utcoffset()
    if offset is None:
        raise ValueError(f"Timezone {zone_name} has no UTC offset for {sample_time}")
    return int(offset.total_seconds() // 60)


def main() -> None:
    zones = sorted(
        zone
        for zone in available_timezones()
        if "/" in zone and not zone.startswith(("Etc/", "posix/", "right/"))
    )

    zone_rows = []
    monthly_counts: list[Counter[int]] = [Counter() for _ in SAMPLE_DATES_UTC]
    offset_to_zones: dict[int, set[str]] = defaultdict(set)
    regions: Counter[str] = Counter()

    for zone in zones:
        offsets = [offset_minutes(zone, sample) for sample in SAMPLE_DATES_UTC]
        region = zone.split("/", 1)[0]
        observes_shift = len(set(offsets)) > 1
        rows = {
            "name": zone,
            "region": region,
            "offsets": offsets,
            "minOffset": min(offsets),
            "maxOffset": max(offsets),
            "observesShift": observes_shift,
        }
        zone_rows.append(rows)
        regions[region] += 1
        for index, value in enumerate(offsets):
            monthly_counts[index][value] += 1
            offset_to_zones[value].add(zone)

    offset_bins = []
    for offset in sorted(offset_to_zones):
        offset_bins.append(
            {
                "offset": offset,
                "monthlyCounts": [monthly_counts[index][offset] for index in range(12)],
                "zoneCount": len(offset_to_zones[offset]),
            }
        )

    data = {
        "generatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "source": "Python zoneinfo available_timezones() on the build machine",
        "sampleYear": 2026,
        "sampleDays": [sample.isoformat() for sample in SAMPLE_DATES_UTC],
        "months": MONTH_LABELS,
        "summary": {
            "zoneCount": len(zone_rows),
            "offsetBinCount": len(offset_bins),
            "shiftingZoneCount": sum(1 for row in zone_rows if row["observesShift"]),
            "regionCounts": dict(sorted(regions.items())),
            "minOffset": min(row["minOffset"] for row in zone_rows),
            "maxOffset": max(row["maxOffset"] for row in zone_rows),
        },
        "offsetBins": offset_bins,
        "zones": zone_rows,
    }

    OUTPUT.write_text(json.dumps(data, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT.relative_to(ROOT)} with {len(zone_rows)} zones")


if __name__ == "__main__":
    main()
