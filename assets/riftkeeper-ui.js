"use strict";

const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const pct = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const { data } = Riftkeeper;
let build = {};
let rng;
let draft = [];
let history = [];
const discovered = new Set();

function node(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function restart() {
  const seed = $("draft-seed");
  if (!seed.reportValidity()) return;
  build = {};
  history = [];
  rng = Riftkeeper.seeded(seed.valueAsNumber);
  renderDraft("New run. Choose a starting ability.");
}

function selectOption(option) {
  if (!draft.some(item => item.id === option.id) || history.length >= data.waves.length) return;
  const before = new Set(Riftkeeper.choices(build).filter(item => item.kind === "Evolution").map(item => item.id));
  build = Riftkeeper.applyPick(build, option.id);
  const wave = history.length + 1;
  history.push(`Wave ${wave}: ${option.name}${option.kind === "Rank II" ? " II" : ""}`);
  if (option.kind === "Evolution") discovered.add(option.id);
  const unlocked = Riftkeeper.choices(build).filter(item => item.kind === "Evolution" && !before.has(item.id));
  const ending = unlocked.length ? ` Eligible now: ${unlocked.map(item => item.name).join(", ")}.` : "";
  renderDraft(`${option.name} selected.${ending}`);
  ($("draft-options").querySelector("button") || $("draft-heading")).focus();
}

function renderDraft(message) {
  const next = history.length;
  const wave = data.waves[next];
  $("draft-heading").textContent = wave ? `Draft for wave ${next + 1} of ${data.waves.length}` : "Six picks complete";
  $("wave-context").textContent = wave ? wave.pressure : "Compare your build with another seed or restart the same route.";
  $("draft-status").textContent = message;
  draft = wave ? Riftkeeper.offer(build, rng) : [];
  $("draft-options").replaceChildren(...draft.map(option => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "draft-card";
    button.dataset.choice = option.id;
    button.append(node("span", option.kind, "tag"), node("strong", option.name), node("span", option.description));
    button.addEventListener("click", () => selectOption(option));
    return button;
  }));

  const current = data.abilities.filter(item => build[item.id]).map(item => {
    const evolution = data.evolutions.find(option => option.changes === item.id && build[option.id]);
    return `${item.name}${build[item.id] === 2 ? " II" : ""}: ${evolution ? evolution.effect : item.description}`;
  });
  $("build-effects").replaceChildren(...(current.length ? current : ["No abilities selected."])
    .map(item => node("li", item)));
  $("draft-history").replaceChildren(...history.map(item => node("li", item)));
  $("draft-history").hidden = history.length === 0;
  const signals = data.evolutions.map(option => {
    const count = option.requires.filter(id => build[id]).length;
    if (build[option.id]) return `${option.name} is active in this build.`;
    if (count === option.requires.length) return `${option.name} is eligible. It may appear in a later offer.`;
    if (discovered.has(option.id)) return `${option.name} is in your session archive. Requirements are unmet in this build.`;
    if (count) return "A resonance is hinted. A second compatible ability could complete it.";
    return "Unknown resonance. No prerequisite met.";
  });
  $("synergy-status").replaceChildren(...signals.map(item => node("li", item)));
  updateProbability();
}

function updateProbability() {
  const select = $("probability-choice");
  const keep = select.value;
  const pool = Riftkeeper.choices(build);
  select.replaceChildren(...pool.map(option => {
    const entry = node("option", `${option.name} (${option.kind})`);
    entry.value = option.id;
    return entry;
  }));
  if (pool.some(option => option.id === keep)) select.value = keep;
  showProbability();
}

function showProbability() {
  const target = $("probability-choice").value;
  $("draft-probability").textContent = target
    ? pct.format(Riftkeeper.probability(build, target))
    : "Unavailable";
}

function updateBalance() {
  const waveNumber = Number($("balance-wave").value);
  const wave = data.waves[waveNumber - 1];
  const archetype = data.builds[Number($("balance-build").value)];
  const rankControl = $("balance-rank");
  rankControl.disabled = waveNumber < 4;
  if (rankControl.disabled) rankControl.value = "1";
  const rank = Number(rankControl.value);
  const coverage = $("balance-coverage").valueAsNumber / 100;
  const uptime = $("balance-uptime").valueAsNumber / 100;
  const ids = waveNumber === 1 ? archetype.abilityIds.slice(0, 1) : archetype.abilityIds;
  const candidate = Object.fromEntries(ids.map(id => [id, rank]));
  const damage = Riftkeeper.power(wave, candidate, coverage, uptime);
  const health = Riftkeeper.workload(wave);
  const max = Math.max(damage, health, 1);
  $("balance-damage").textContent = fmt.format(damage);
  $("balance-health").textContent = fmt.format(health);
  $("damage-bar").style.width = pct.format(damage / max);
  $("health-bar").style.width = pct.format(health / max);
  $("coverage-value").textContent = pct.format(coverage);
  $("uptime-value").textContent = pct.format(uptime);
  $("balance-pressure").textContent = wave.pressure;
  $("coverage-ratio").textContent = `${pct.format(damage / health)} of modeled workload. ${archetype.weakness} is a matchup to watch.`;
}

function selectBuild() {
  const archetype = data.builds[Number($("balance-build").value)];
  $("balance-coverage").value = archetype.coverage * 100;
  $("balance-uptime").value = archetype.uptime * 100;
  updateBalance();
}

for (const [index, wave] of data.waves.entries()) {
  const option = node("option", `Wave ${index + 1} (${wave.seconds} s)`);
  option.value = index + 1;
  $("balance-wave").append(option);
}
for (const [index, archetype] of data.builds.entries()) {
  const option = node("option", archetype.name);
  option.value = index;
  $("balance-build").append(option);
}
$("balance-wave").value = "3";
$("draft-form").addEventListener("submit", event => {
  event.preventDefault();
  restart();
});
$("probability-choice").addEventListener("change", showProbability);
$("balance-build").addEventListener("change", selectBuild);
$("power-form").addEventListener("input", event => {
  if (event.target.id !== "balance-build") updateBalance();
});
restart();
selectBuild();
