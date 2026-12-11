"use strict";

const Economy = (() => {
  const limits = Object.freeze({
    initial: 1000000, income: 1000000, recruit: 1000000, recruits: 100,
    teammateTickets: 100, training: 1000000, edits: 100, trainingTickets: 100,
    equipment: 1000000, purchases: 100, reused: 100, credit: 1000000, horizon: 365
  });
  const defaults = Object.freeze({
    initial: 450, income: 200, recruit: 0, recruits: 0, teammateTickets: 0,
    training: 560, edits: 1, trainingTickets: 0, equipment: 0, purchases: 0,
    reused: 0, credit: 0, horizon: 10
  });

  function minimum(key) {
    return key === "horizon" ? 1 : 0;
  }

  function valid(key, value) {
    return Object.hasOwn(limits, key) && Number.isInteger(value)
      && value >= minimum(key) && value <= limits[key];
  }

  function calculate(inputs) {
    for (const key of Object.keys(limits)) {
      if (!valid(key, inputs[key])) {
        throw new RangeError(`${key} must be a whole number from ${minimum(key)} to ${limits[key]}`);
      }
    }

    const { initial, income, recruit, recruits, teammateTickets, training, edits,
      trainingTickets, equipment, purchases, credit, horizon } = inputs;
    const recruitTicketsUsed = recruit > 0 ? Math.min(recruits, teammateTickets) : 0;
    const trainingTicketsUsed = training > 0 ? Math.min(edits, trainingTickets) : 0;
    const paidEdits = edits - trainingTicketsUsed;
    const appliedCredit = paidEdits > 0 ? Math.min(credit, training) : 0;
    const breakdown = {
      recruitment: (recruits - recruitTicketsUsed) * recruit,
      training: paidEdits * training - appliedCredit,
      equipment: purchases * equipment,
      recruitTicketsUsed,
      trainingTicketsUsed
    };
    const cost = breakdown.recruitment + breakdown.training + breakdown.equipment;
    const shortfall = Math.max(0, cost - initial);
    let targetPeriod = 0;
    if (shortfall > 0) {
      targetPeriod = income === 0 ? null : Math.ceil(shortfall / income);
    }

    const ledger = [];
    for (let period = 0; period <= horizon; period += 1) {
      const spent = period === targetPeriod ? cost : 0;
      const totalSpent = targetPeriod !== null && period >= targetPeriod ? cost : 0;
      ledger.push({
        period, income: period === 0 ? 0 : income, spent,
        balance: initial + period * income - totalSpent
      });
    }

    return {
      cost, breakdown, appliedCredit, shortfall, targetPeriod, ledger,
      targetBalance: targetPeriod === null ? null : initial + targetPeriod * income - cost,
      endingBalance: ledger[horizon].balance,
      endingShortfall: targetPeriod === null || targetPeriod > horizon
        ? Math.max(0, cost - ledger[horizon].balance) : 0
    };
  }

  function compareBuilds({ batch, recruit, prep, edits, tickets, gear }) {
    const fields = { batch, recruit, prep, edits, tickets, gear };
    for (const [key, value] of Object.entries(fields)) {
      const max = key === "edits" || key === "tickets" ? 100 : 1000000;
      if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`Invalid ${key}`);
    }
    const second = recruit + prep + gear;
    const retrainAt = count => Math.max(0, count - tickets) * batch;
    const firstCheaper = batch > 0 ? tickets + Math.floor(second / batch) + 1 : null;
    const around = firstCheaper && firstCheaper <= 100 ? [firstCheaper - 1, firstCheaper] : [];
    const steps = [...new Set([...around, edits])].sort((a,b) => a - b);
    return { second, repeat: retrainAt(edits), firstCheaper,
      sensitivity: steps.map(count => ({ count, repeat: retrainAt(count), second })) };
  }

  return { limits, defaults, minimum, valid, calculate, compareBuilds };
})();

if (typeof module !== "undefined") {
  module.exports = Economy;
}
