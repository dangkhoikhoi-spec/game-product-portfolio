"use strict";

const form = document.querySelector("#economy-form");
const unit = document.querySelector("#unit");
const results = document.querySelector("#results");
const errors = document.querySelector("#errors");
const status = document.querySelector("#status");
const download = document.querySelector("#export");
const chart = document.querySelector("#chart");
const presetSelect = document.querySelector("#preset-select");
const presetNote = document.querySelector("#preset-note");
const presetResultsLink = document.querySelector("#preset-results-link");
const fields = Object.keys(Economy.limits);
const number = new Intl.NumberFormat("en-US");
const names = ["A", "B"];
const presets = {
  owned: {
    labels: ["Pay with VP", "Use a Training Ticket"],
    note: "The 560 VP training batch uses the captured Golisopod quote. Wallet and income are illustrative.",
    scenarios: [{}, { trainingTickets: 1 }]
  },
  recruit: {
    labels: ["Buy a new item", "Reuse an item"],
    note: "An illustrative basket combining three separate captured quotes. The second scenario assumes an eligible owned item.",
    scenarios: [
      { initial: 2000, income: 600, recruit: 2500, recruits: 1, equipment: 2000, purchases: 1 },
      { initial: 2000, income: 600, recruit: 2500, recruits: 1, equipment: 2000, reused: 1 }
    ]
  },
  "two-builds": {
    labels: ["Retrain one copy", "Prepare a second copy"],
    note: "A models four illustrative paid switches as a bundle. B models one additional recruit and one training batch. Compare total VP.",
    scenarios: [
      { initial: 1750, income: 600, edits: 4 },
      { initial: 1750, income: 600, recruit: 2500, recruits: 1 }
    ]
  },
  credit: {
    labels: ["Current wallet", "With a capped credit"],
    note: "Sensitivity case for the conditional pilot. Both scenarios lack a usable Training Ticket. B grants a hypothetical one-time 150 VP credit.",
    scenarios: [{}, { credit: 150 }]
  }
};
let comparison = null;

function readScenario(name) {
  const values = {};
  const invalid = [];
  for (const key of fields) {
    const input = form.elements.namedItem(`${name}-${key}`);
    const value = input.valueAsNumber;
    const valid = Economy.valid(key, value);
    input.setAttribute("aria-invalid", String(!valid));
    if (!valid) {
      const label = input.labels[0].textContent.trim();
      invalid.push(`Scenario ${name}, ${label}. Enter a whole number from ${Economy.minimum(key)} to ${number.format(Economy.limits[key])}.`);
    }
    values[key] = value;
  }
  return { values, invalid };
}

function displayTime(period) {
  if (period === null) return "Unreachable at zero income";
  if (period === 0) return "Immediately";
  return `${number.format(period)} ${unit.value}${period === 1 ? "" : "s"}`;
}

function row(cells) {
  const tr = document.createElement("tr");
  cells.forEach((value, index) => {
    const cell = document.createElement(index === 0 ? "th" : "td");
    if (index === 0) cell.scope = "row";
    cell.textContent = value;
    tr.append(cell);
  });
  return tr;
}

function renderChart() {
  if (!comparison || results.hidden) return;
  const context = chart.getContext("2d");
  if (!context) return;
  const width = chart.clientWidth;
  const height = chart.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  chart.width = Math.round(width * ratio);
  chart.height = Math.round(height * ratio);
  context.scale(ratio, ratio);

  const horizon = Math.max(...comparison.map(({ inputs }) => inputs.horizon));
  const maxBalance = Math.max(1, ...comparison.flatMap(({ model }) => model.ledger.map(point => point.balance)));
  const axis = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
  const left = 66;
  const bottom = height - 34;
  const top = 12;
  const right = width - 12;
  const x = period => left + period * (right - left) / horizon;
  const y = balance => bottom - balance * (bottom - top) / maxBalance;
  context.font = "12px system-ui";
  context.textAlign = "right";

  for (let tick = 0; tick <= 4; tick += 1) {
    const balance = tick * maxBalance / 4;
    const position = y(balance);
    context.strokeStyle = "#344955";
    context.beginPath();
    context.moveTo(left, position);
    context.lineTo(right, position);
    context.stroke();
    context.fillStyle = "#edf4f3";
    context.fillText(axis.format(balance), left - 6, position + 4);
  }

  context.textAlign = "left";
  context.fillText("0", left, height - 10);
  context.textAlign = "right";
  context.fillText(`${horizon} ${unit.value}${horizon === 1 ? "" : "s"}`, right, height - 10);

  comparison.forEach(({ model }, index) => {
    context.strokeStyle = index === 0 ? "#91d7d1" : "#c9b9f2";
    context.lineWidth = 2.5;
    context.setLineDash(index === 0 ? [] : [5, 4]);
    context.beginPath();
    model.ledger.forEach(({ period, balance }) => {
      if (period === 0) context.moveTo(x(period), y(balance));
      else context.lineTo(x(period), y(balance));
    });
    context.stroke();
  });
}

function compare(moveFocus = false) {
  const scenarios = names.map(readScenario);
  const invalid = scenarios.flatMap(scenario => scenario.invalid);
  errors.hidden = invalid.length === 0;
  errors.textContent = invalid.join(" ");
  if (invalid.length > 0) {
    comparison = null;
    results.hidden = true;
    presetResultsLink.hidden = true;
    download.disabled = true;
    status.textContent = "";
    if (moveFocus) {
      const input = form.querySelector('[aria-invalid="true"]');
      const group = input.closest("details");
      if (group) group.open = true;
      input.focus();
    }
    return;
  }

  comparison = scenarios.map(({ values }) => ({ inputs: values, model: Economy.calculate(values) }));
  const [a, b] = comparison.map(({ model }) => model);
  const diff = b.cost - a.cost;
  const costComparison = diff === 0 ? "Both targets cost the same."
    : `Scenario B costs ${number.format(Math.abs(diff))} VP ${diff < 0 ? "less" : "more"} than A.`;
  document.querySelector("#comparison").textContent =
    `A reaches target: ${displayTime(a.targetPeriod)}. B reaches target: ${displayTime(b.targetPeriod)}. ${costComparison}`;
  document.querySelector("#result-strip").replaceChildren(...comparison.map(({ model }, index) => {
    const panel = document.createElement("div");
    const value = document.createElement("strong");
    value.textContent = `${names[index]}: ${number.format(model.cost)} VP`;
    const details = document.createElement("span");
    details.textContent = model.shortfall ? `${number.format(model.shortfall)} VP short today` : "Affordable now";
    panel.append(value, details);
    return panel;
  }));

  const measures = [
    ["Target cost (VP)", ({ model }) => number.format(model.cost)],
    ["Recruitment VP", ({ model }) => number.format(model.breakdown.recruitment)],
    ["Training VP after credit", ({ model }) => number.format(model.breakdown.training)],
    ["Equipment VP", ({ model }) => number.format(model.breakdown.equipment)],
    ["Reused items", ({ inputs }) => number.format(inputs.reused)],
    ["Teammate Tickets used", ({ model }) => number.format(model.breakdown.recruitTicketsUsed)],
    ["Training Tickets used", ({ model }) => number.format(model.breakdown.trainingTicketsUsed)],
    ["Credit applied (VP)", ({ model }) => number.format(model.appliedCredit)],
    ["Time to target", ({ model }) => displayTime(model.targetPeriod)],
    ["Starting shortfall (VP)", ({ model }) => number.format(model.shortfall)],
    ["VP left after buying", ({ model }) => model.targetBalance === null ? "Unavailable" : number.format(model.targetBalance)],
    ["Timeline end period", ({ inputs }) => number.format(inputs.horizon)],
    ["VP at timeline end", ({ model }) => number.format(model.endingBalance)],
    ["VP still needed at timeline end", ({ model }) => number.format(model.endingShortfall)]
  ];
  document.querySelector("#summary").replaceChildren(...measures.map(([label, format]) => row([label, ...comparison.map(format)])));
  document.querySelector("#ledger").replaceChildren(...comparison.flatMap(({ model }, index) =>
    model.ledger.map(point => row([names[index], point.period, number.format(point.income), number.format(point.spent), number.format(point.balance)]))));
  results.hidden = false;
  presetResultsLink.hidden = false;
  download.disabled = false;
  status.textContent = "Comparison updated.";
  renderChart();
}

function loadPreset() {
  const preset = presets[presetSelect.value];
  const legends = form.querySelectorAll(".scenarios legend");
  names.forEach((name, index) => {
    legends[index].textContent = `${name}. ${preset.labels[index]}`;
    const values = { ...Economy.defaults, ...preset.scenarios[index] };
    for (const [key, value] of Object.entries(values)) {
      form.elements.namedItem(`${name}-${key}`).value = value;
    }
  });
  presetNote.textContent = preset.note;
  compare();
}

function reset() {
  presetSelect.value = "owned";
  unit.value = "session";
  loadPreset();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  compare(true);
});
form.addEventListener("input", event => {
  if (event.target === presetSelect) return;
  comparison = null;
  download.disabled = true;
  results.hidden = true;
  presetResultsLink.hidden = true;
  errors.hidden = true;
  form.querySelectorAll('[aria-invalid="true"]').forEach(input => input.removeAttribute("aria-invalid"));
  status.textContent = "Select Compare scenarios to apply your edits.";
});
document.querySelector("#load-preset").addEventListener("click", loadPreset);
document.querySelector("#reset").addEventListener("click", reset);
download.addEventListener("click", () => {
  if (!comparison) return;
  const lines = [
    ["scenario", "unit", ...fields, "recruitment_vp", "training_vp_after_credit", "equipment_vp",
      "teammate_tickets_used", "training_tickets_used", "applied_credit", "target_vp",
      "target_period", "period", "income_vp", "spend_vp", "remaining_vp"]
  ];
  comparison.forEach(({ inputs, model }, index) => {
    for (const point of model.ledger) {
      lines.push([names[index], unit.value, ...fields.map(key => inputs[key]), ...Object.values(model.breakdown),
        model.appliedCredit, model.cost,
        model.targetPeriod ?? "", point.period, point.income, point.spent, point.balance]);
    }
  });
  const csv = lines.map(line => line.join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "vp-scenarios.csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(renderChart).observe(chart);
} else {
  window.addEventListener("resize", renderChart);
}
reset();

const decisionForm = document.querySelector("#decision-form");
const decisionHeadline = document.querySelector("#decision-headline");
const decisionCurrent = document.querySelector("#decision-current");
const decisionRows = document.querySelector("#decision-sensitivity tbody");

function updateDecision() {
  const values = Object.fromEntries([...decisionForm.querySelectorAll("input")]
    .map(input => [input.id.replace("decision-", ""), input.valueAsNumber]));
  try {
    const result = Economy.compareBuilds(values);
    decisionHeadline.textContent = result.firstCheaper === null
      ? "A repeat edit costs zero VP in this scenario." : result.firstCheaper > 100
        ? "The second copy does not cost less within 100 edits."
        : `The second copy first costs less at ${result.firstCheaper} ${result.firstCheaper === 1 ? "edit" : "edits"}.`;
    decisionCurrent.textContent = `For ${values.edits} selected edits: ${number.format(result.repeat)} VP to retrain, ${number.format(result.second)} VP for the second copy.`;
    decisionRows.replaceChildren(...result.sensitivity.map(item =>
      row([item.count, number.format(item.repeat), number.format(item.second)])));
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    decisionHeadline.textContent = "Enter whole numbers within the input limits.";
    decisionCurrent.textContent = "";
    decisionRows.replaceChildren();
  }
}
decisionForm.addEventListener("input", updateDecision);
decisionForm.addEventListener("submit", event => event.preventDefault());
updateDecision();
