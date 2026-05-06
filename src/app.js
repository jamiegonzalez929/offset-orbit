import {
  classifyShift,
  formatOffset,
  heatmapCells,
  summarizeRegion,
  topChangingZones,
} from "./analysis.js";

const data = await fetch("./src/timezone-data.json").then((response) => {
  if (!response.ok) throw new Error(`Unable to load timezone data: ${response.status}`);
  return response.json();
});

const state = {
  region: "All",
  query: "",
};

const regions = ["All", ...Object.keys(data.summary.regionCounts)];
const maxMonthlyCount = Math.max(
  ...data.offsetBins.flatMap((bin) => bin.monthlyCounts)
);

function qs(selector) {
  return document.querySelector(selector);
}

function setText(selector, value) {
  qs(selector).textContent = value;
}

function renderStats() {
  setText("#zoneCount", data.summary.zoneCount.toLocaleString());
  setText("#offsetCount", data.summary.offsetBinCount.toLocaleString());
  setText("#shiftCount", data.summary.shiftingZoneCount.toLocaleString());
  setText("#range", `${formatOffset(data.summary.minOffset)} to ${formatOffset(data.summary.maxOffset)}`);
}

function renderRegionControls() {
  const select = qs("#regionSelect");
  select.innerHTML = regions
    .map((region) => `<option value="${region}">${region}</option>`)
    .join("");
  select.addEventListener("change", () => {
    state.region = select.value;
    renderRegionPanel();
    renderZoneTable();
  });

  qs("#zoneSearch").addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    renderZoneTable();
  });
}

function renderHeatmap() {
  const heatmap = qs("#heatmap");
  heatmap.style.setProperty("--month-count", data.months.length);
  heatmap.innerHTML = "";

  const corner = document.createElement("div");
  corner.className = "heatmap-corner";
  heatmap.append(corner);

  data.months.forEach((month) => {
    const label = document.createElement("div");
    label.className = "heatmap-month";
    label.textContent = month;
    heatmap.append(label);
  });

  const cells = heatmapCells(data);
  data.offsetBins.forEach((bin) => {
    const rowLabel = document.createElement("div");
    rowLabel.className = "heatmap-offset";
    rowLabel.textContent = formatOffset(bin.offset);
    heatmap.append(rowLabel);

    cells
      .filter((cell) => cell.offset === bin.offset)
      .forEach((cell) => {
        const square = document.createElement("button");
        square.className = "heatmap-cell";
        square.type = "button";
        square.style.setProperty("--intensity", cell.intensity.toFixed(3));
        square.title = `${cell.month} ${cell.label}: ${cell.count} zones`;
        square.setAttribute("aria-label", square.title);
        square.textContent = cell.count === 0 ? "" : String(cell.count);
        heatmap.append(square);
      });
  });
}

function renderTopChangers() {
  const list = qs("#topChangers");
  list.innerHTML = topChangingZones(data.zones, 10)
    .map((zone) => {
      const offsets = [...new Set(zone.offsets)].sort((a, b) => a - b);
      return `<li><span>${zone.name}</span><strong>${offsets.map(formatOffset).join(" / ")}</strong></li>`;
    })
    .join("");
}

function filteredZones() {
  return data.zones.filter((zone) => {
    const regionMatch = state.region === "All" || zone.region === state.region;
    const queryMatch = state.query === "" || zone.name.toLowerCase().includes(state.query);
    return regionMatch && queryMatch;
  });
}

function renderRegionPanel() {
  const region = state.region === "All" ? null : summarizeRegion(data.zones, state.region);
  if (!region) {
    setText("#regionSummary", "All regions");
    setText("#regionDetails", `${data.summary.zoneCount} zones across ${regions.length - 1} top-level IANA regions.`);
    return;
  }

  setText("#regionSummary", region.region);
  setText(
    "#regionDetails",
    `${region.zoneCount} zones, ${region.shiftingZoneCount} with seasonal offset changes, spanning ${formatOffset(region.offsetRange[0])} to ${formatOffset(region.offsetRange[1])}.`
  );
}

function renderZoneTable() {
  const rows = filteredZones().slice(0, 160);
  qs("#resultCount").textContent = `${filteredZones().length.toLocaleString()} matches`;
  qs("#zoneRows").innerHTML = rows
    .map((zone) => {
      const className = classifyShift(zone);
      const offsets = [...new Set(zone.offsets)].sort((a, b) => a - b).map(formatOffset).join(", ");
      return `
        <tr>
          <td>${zone.name}</td>
          <td>${zone.region}</td>
          <td>${offsets}</td>
          <td><span class="badge ${className}">${className.replace("-", " ")}</span></td>
        </tr>
      `;
    })
    .join("");
}

renderStats();
renderRegionControls();
renderHeatmap();
renderTopChangers();
renderRegionPanel();
renderZoneTable();
