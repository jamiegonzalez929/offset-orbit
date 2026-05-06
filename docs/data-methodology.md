# Data Methodology

Offset Orbit uses the local IANA timezone database exposed by Python's `zoneinfo`
module. The build script samples each included timezone at noon UTC on the 15th
day of every month in 2026. Those samples are enough to show the annual offset
pattern for zones that use daylight saving time or other seasonal rules.

The generator excludes administrative aliases that live under `Etc/`, `posix/`,
and `right/`, then keeps named zones that include a region prefix such as
`America/New_York` or `Europe/London`.

## Rebuilding

Run this from the repository root:

```sh
npm run build:data
```

The output is `src/timezone-data.json`. Because the source is the tzdata
installed on the build machine, future rebuilds may differ when governments
change timezone rules and the operating system receives updated tzdata.

## Reading the Heatmap

Each row is a UTC offset. Each column is a sampled month. The cell value is the
number of IANA zones that used that offset at the sampled instant.

This is a civil-time visualization, not a population-weighted map. One timezone
entry counts the same whether it covers a small island or a major metropolitan
area.
