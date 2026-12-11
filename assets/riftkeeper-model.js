"use strict";

const Riftkeeper = (() => {
  const data = {
  "waves": [
    {
      "seconds": 34,
      "interval": 2.7,
      "counts": {
        "drifter": 12
      },
      "pressure": "One lane opens. Learn focus and core damage."
    },
    {
      "seconds": 39,
      "interval": 2.3,
      "counts": {
        "drifter": 12,
        "wisp": 5
      },
      "pressure": "Fast Wisps expose leaks."
    },
    {
      "seconds": 43,
      "interval": 1.9,
      "counts": {
        "drifter": 14,
        "wisp": 6,
        "carapace": 3
      },
      "pressure": "Armored front unit delays a thin build."
    },
    {
      "seconds": 45,
      "interval": 1.7,
      "counts": {
        "drifter": 14,
        "wisp": 9,
        "carapace": 4
      },
      "pressure": "Overlapping rifts punish narrow reach."
    },
    {
      "seconds": 48,
      "interval": 1.55,
      "counts": {
        "drifter": 15,
        "wisp": 11,
        "carapace": 5
      },
      "pressure": "Mixed speeds stretch area timing."
    },
    {
      "seconds": 54,
      "interval": 1.8,
      "counts": {
        "drifter": 12,
        "wisp": 10,
        "carapace": 5,
        "herald": 1
      },
      "pressure": "The Herald braces the center while side units leak."
    }
  ],
  "enemies": [
    {
      "id": "drifter",
      "name": "Drifter",
      "hp": 32,
      "speed": 0.65,
      "impact": 5,
      "behavior": "Steady pressure; spawns from the current rift."
    },
    {
      "id": "wisp",
      "name": "Wisp",
      "hp": 19,
      "speed": 1.15,
      "impact": 4,
      "behavior": "Fast, low HP; can outrun delayed blasts."
    },
    {
      "id": "carapace",
      "name": "Carapace",
      "hp": 95,
      "speed": 0.4,
      "impact": 10,
      "behavior": "First 12 incoming damage absorbed; isolated units reduce chains."
    },
    {
      "id": "herald",
      "name": "Herald",
      "hp": 420,
      "speed": 0.32,
      "impact": 30,
      "behavior": "50% slow-effect strength; central spawn at 22 seconds."
    }
  ],
  "abilities": [
    {
      "id": "relay",
      "name": "Arc Relay",
      "role": "Chain",
      "damage": 18,
      "cooldown": 1.6,
      "targets": 2,
      "reach": "Front 6 units",
      "duration": 0,
      "scale": 1.25,
      "description": "Arc to one neighboring enemy within 2 units. With no neighbor it only hits once."
    },
    {
      "id": "brand",
      "name": "Void Brand",
      "role": "Mark",
      "damage": 10,
      "cooldown": 2,
      "targets": 1,
      "reach": "Front 6 units",
      "duration": 4,
      "scale": 1.25,
      "description": "Mark the front target for 4 s. A new hit refreshes its mark."
    },
    {
      "id": "lattice",
      "name": "Frost Lattice",
      "role": "Control",
      "damage": 8,
      "cooldown": 2.5,
      "targets": 3,
      "reach": "Lane patch of radius 2",
      "duration": 3,
      "scale": 1.25,
      "description": "Chill up to three enemies in a patch for 3 s. Chill slows by 25% and refreshes without stacking."
    },
    {
      "id": "beacon",
      "name": "Rupture Beacon",
      "role": "Delayed area",
      "damage": 28,
      "cooldown": 3,
      "targets": 3,
      "reach": "Radius 2; center within 6 units",
      "duration": 1,
      "scale": 1.25,
      "description": "Place a rupture at the front target's location. It bursts after 1 s and can miss moving enemies."
    },
    {
      "id": "ward",
      "name": "Mirror Ward",
      "role": "Absorb",
      "damage": 0,
      "cooldown": 4,
      "targets": 0,
      "reach": "Core",
      "duration": 3,
      "scale": 1.25,
      "description": "Refresh an 18-point shield for 3 s. It does not stack. Rank II refreshes 22.5 points."
    },
    {
      "id": "siphon",
      "name": "Echo Siphon",
      "role": "Sustain",
      "damage": 12,
      "cooldown": 2,
      "targets": 1,
      "reach": "Front 6 units",
      "duration": 0,
      "scale": 1.25,
      "description": "A finishing blow from Siphon heals the core for 4, at most once per cast. Rank II heals 5."
    }
  ],
  "evolutions": [
    {
      "id": "conduit",
      "name": "Hollow Conduit",
      "requires": [
        "relay",
        "brand"
      ],
      "changes": "relay",
      "effect": "If the original target is marked, consume its mark after the first hit. Redirect the second hit to the closest opposite-rift enemy within range. Fall back to the normal chain if none qualifies.",
      "risk": "Cross-rift coverage could erase split pressure. No extra jump."
    },
    {
      "id": "collapse",
      "name": "Still Collapse",
      "requires": [
        "lattice",
        "beacon"
      ],
      "changes": "beacon",
      "effect": "At detonation, pull nearby chilled non-boss enemies one unit toward the center, then apply damage to at most three targets. Resolve chill before pull and pull before damage.",
      "risk": "Clustering can overperform against Wisps. The cap and Herald immunity preserve limits."
    },
    {
      "id": "bastion",
      "name": "Echo Bastion",
      "requires": [
        "ward",
        "siphon"
      ],
      "changes": "ward",
      "effect": "After the first shield break each Ward cycle, prime the next Siphon hit within 2 s to restore 6 shield for 2 s, even without a kill. Uses one trigger per cycle; no shield stacking.",
      "risk": "Repeated low-pressure hits may create too much effective sustain. Measure leaks under burst pressure."
    }
  ],
  "builds": [
    {
      "name": "Split-rift chain",
      "abilityIds": [
        "relay",
        "brand"
      ],
      "early": "Arc Relay",
      "middle": "Void Brand then Relay II",
      "transformation": "Hollow Conduit",
      "strength": "Two lanes while both contain a valid target",
      "weakness": "Isolated Carapace and Herald",
      "fallback": "Upgrade Relay or add Rupture Beacon",
      "coverage": 0.75,
      "uptime": 0.7
    },
    {
      "name": "Freeze and burst",
      "abilityIds": [
        "lattice",
        "beacon"
      ],
      "early": "Frost Lattice",
      "middle": "Beacon then Lattice II",
      "transformation": "Still Collapse",
      "strength": "Clusters and grouped small units",
      "weakness": "Fast singles and slow-resistant Herald",
      "fallback": "Upgrade Beacon or add Relay to clean leaks",
      "coverage": 0.65,
      "uptime": 0.67
    },
    {
      "name": "Guard and recover",
      "abilityIds": [
        "siphon",
        "ward"
      ],
      "early": "Echo Siphon",
      "middle": "Mirror Ward plus Siphon II",
      "transformation": "Echo Bastion",
      "strength": "Recoverable chip damage and long runs",
      "weakness": "Low damage into late waves and burst leaks",
      "fallback": "Take Beacon when damage falls behind",
      "coverage": 0.95,
      "uptime": 0.8
    }
  ],
  "draft": {
    "baseWeight": 4,
    "upgradeWeight": 3,
    "evolutionWeight": 2,
    "maxRank": 2,
    "offers": 3
  },
  "progression": {
    "coreHP": 100,
    "maxWaves": 6,
    "focusCooldown": 3,
    "firstQualificationWave": 3,
    "rewardPerWave": 1,
    "clearBonus": 3,
    "routeUnlockCost": 18,
    "assumedWinRate": 0.4,
    "assumedFailWaves": 4
  }
};

  function choices(build) {
    const bases = data.abilities.filter(option => (build[option.id] ?? 0) < data.draft.maxRank)
      .map(option => ({
        id: option.id,
        name: option.name,
        description: option.description,
        kind: build[option.id] ? "Rank II" : "New ability",
        weight: build[option.id] ? data.draft.upgradeWeight : data.draft.baseWeight,
        anchor: Boolean(build[option.id])
      }));
    const evolutions = data.evolutions
      .filter(option => !build[option.id] && option.requires.every(id => build[id] > 0))
      .map(option => ({
        id: option.id, name: option.name, description: option.effect,
        kind: "Evolution", weight: data.draft.evolutionWeight, anchor: true
      }));
    return [...bases, ...evolutions];
  }

  function candidates(pool, first) {
    const preferred = first ? pool.filter(option => option.anchor) : [];
    return preferred.length ? preferred : pool;
  }

  function chooseOne(pool, rng) {
    const total = pool.reduce((sum, option) => sum + option.weight, 0);
    let remaining = rng() * total;
    for (const option of pool) {
      remaining -= option.weight;
      if (remaining < 0) return option;
    }
    return pool.at(-1);
  }

  function offer(build, rng) {
    let pool = choices(build);
    const result = [];
    while (pool.length && result.length < data.draft.offers) {
      const selected = chooseOne(candidates(pool, result.length === 0), rng);
      result.push(selected);
      pool = pool.filter(option => option.id !== selected.id);
    }
    return result;
  }

  function applyPick(build, id) {
    if (!choices(build).some(option => option.id === id)) throw new RangeError("Pick is unavailable");
    return { ...build, [id]: (build[id] ?? 0) + 1 };
  }

  function probability(build, desired) {
    const pool = choices(build);
    if (!pool.some(option => option.id === desired)) return 0;
    function find(remaining, draws) {
      if (!remaining.length || draws === data.draft.offers) return 0;
      const available = candidates(remaining, draws === 0);
      const total = available.reduce((sum, option) => sum + option.weight, 0);
      return available.reduce((sum, option) => sum + option.weight / total *
        (option.id === desired ? 1 : find(remaining.filter(item => item.id !== option.id), draws + 1)), 0);
    }
    return find(pool, 0);
  }

  function seeded(seed) {
    let state = seed >>> 0;
    return () => {
      let n = state = (state + 0x6D2B79F5) | 0;
      n = Math.imul(n ^ (n >>> 15), n | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dps(ability, rank = 1) {
    if (!ability || !Number.isInteger(rank) || rank < 1 || rank > data.draft.maxRank || ability.cooldown <= 0) {
      throw new RangeError("Use a valid ability and rank");
    }
    return ability.damage * ability.targets * ability.scale ** (rank - 1) / ability.cooldown;
  }

  function workload(wave) {
    if (!wave) throw new RangeError("Use a valid wave");
    return data.enemies.reduce((sum, enemy) =>
      sum + (wave.counts[enemy.id] ?? 0) * (enemy.hp + (enemy.id === "carapace" ? 12 : 0)), 0);
  }

  function power(wave, build, coverage, uptime) {
    if (![coverage, uptime].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
      throw new RangeError("Coverage and uptime must be between 0 and 1");
    }
    const theoretical = data.abilities.reduce((sum, ability) =>
      sum + (build[ability.id] ? dps(ability, build[ability.id]) : 0), 0);
    return theoretical * coverage * uptime * wave.seconds;
  }

  function progression(winRate, failWaves) {
    const rule = data.progression;
    if (!Number.isFinite(winRate) || winRate < 0 || winRate > 1 ||
        !Number.isInteger(failWaves) || failWaves < 0 || failWaves >= rule.maxWaves) {
      throw new RangeError("Use a valid win rate and failed-wave count");
    }
    const win = rule.maxWaves * rule.rewardPerWave + rule.clearBonus;
    const fail = failWaves >= rule.firstQualificationWave ? failWaves * rule.rewardPerWave : 0;
    const expected = winRate * win + (1 - winRate) * fail;
    return { win, fail, expected, runs: expected ? Math.ceil(rule.routeUnlockCost / expected) : null };
  }

  return { data, choices, offer, applyPick, probability, seeded, dps, workload, power, progression };
})();

if (typeof module !== "undefined") module.exports = Riftkeeper;
