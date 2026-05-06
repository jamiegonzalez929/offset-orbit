# Offset Orbit

Offset Orbit is a dependency-free static data visualization of IANA timezone
offsets across 2026. It generates a local dataset from Python's standard
`zoneinfo` module and renders a browser-based atlas of offset density, seasonal
time changes, and regional patterns.

## Why It Exists

Timezone behavior is easy to underestimate until scheduling, logging, or data
pipelines cross borders. This project turns the installed timezone database into
a compact visual reference that makes offset spread and daylight-saving movement
visible without relying on a third-party API.

## Features

- Generates real timezone data from local IANA tzdata through Python `zoneinfo`.
- Shows a month-by-offset density heatmap for sampled 2026 offsets.
- Lists zones with stable, seasonal, or larger offset movement patterns.
- Filters zone data by top-level IANA region and text search.
- Runs as a static GitHub Pages site with no build service or backend.
- Includes automated tests for formatting, generated data shape, summaries, and
  heatmap calculations.

## Setup

Requirements:

- Python 3.9 or newer
- Node.js 20 or newer
- npm

Install dependencies:

```sh
npm install
```

There are currently no package dependencies; `npm install` just prepares the
standard npm project metadata.

## How To Run

Rebuild the timezone dataset:

```sh
npm run build:data
```

Serve the static site locally:

```sh
npm run serve
```

Then open `http://localhost:8000`.

## How To Test

```sh
npm test
```

The tests use Node's built-in test runner and read the generated
`src/timezone-data.json` file.

## Example Usage

```sh
npm run build:data
npm test
npm run serve
```

Use the region dropdown to compare areas such as `America`, `Europe`, and
`Pacific`, then search for a city or zone name in the explorer table.

## Limitations And Next Ideas

- The dataset reflects the tzdata installed on the machine that runs the build.
- The samples use one instant per month, so it is built for annual pattern
  comparison rather than exact transition timestamps.
- The visualization counts IANA zone entries, not population or land area.
- A future version could add transition-day detection, population weighting, or
  side-by-side year comparison.

## Documentation

See [docs/data-methodology.md](docs/data-methodology.md) for details on how the
dataset is generated and interpreted.
