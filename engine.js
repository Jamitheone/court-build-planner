// Pure logic for the Court Build Planner (fan-made NBA 2K27 badge/takeover unlock planner).
// Ported verbatim from ../gates.py (GATES) and ../stats.py (GROUPS). No I/O, no deps.
// VC price per point is UNKNOWN and never invented here (same rule as gates.py).

const GROUPS = {
  "Shooting": ["Three-Point", "Mid-Range", "Free Throw"],
  "Playmaking": ["Ball Handle", "Speed With Ball", "Pass Accuracy"],
  "Finishing": ["Driving Dunk", "Close Shot", "Driving Layup", "Standing Dunk", "Post Control"],
  "Defense": ["Perimeter Defense", "Steal", "Block", "Interior Defense", "Def Rebound", "Off Rebound"],
  "Physicals": ["Speed", "Agility", "Vertical", "Strength"],
};
const ALL_ATTRS = Object.values(GROUPS).flat(); // 21

// Each gate: name, mode ("any" = OR across needs, "all" = AND), need = [[stat, threshold], ...]
const GATES = [
  { name: "Set and Fire badge, silver", mode: "any", need: [["Three-Point", 78]] },
  { name: "Set and Fire badge, gold", mode: "any", need: [["Three-Point", 89]] },
  { name: "Calibrated takeover", mode: "any", need: [["Three-Point", 85], ["Mid-Range", 85]] },
  { name: "Deadeye badge, silver", mode: "any", need: [["Three-Point", 85], ["Mid-Range", 85]] },
  { name: "Deadeye badge, gold", mode: "any", need: [["Three-Point", 92], ["Mid-Range", 92]] },
  { name: "Arc Cadence badge, silver", mode: "any", need: [["Three-Point", 86]] },
  { name: "Arc Cadence badge, gold", mode: "any", need: [["Three-Point", 91]] },
  { name: "Pro size-up, behind-the-back launch, escapes", mode: "any", need: [["Ball Handle", 70]] },
  { name: "Jimmy Butler dribble style", mode: "any", need: [["Speed With Ball", 70]] },
  { name: "Lightning Launch badge, silver", mode: "any", need: [["Speed With Ball", 75]] },
  { name: "Blur takeover", mode: "all", need: [["Ball Handle", 85], ["Speed With Ball", 80]] },
  { name: "Ankle Assassin badge, gold", mode: "any", need: [["Ball Handle", 93]] },
];

const VC_COST_PER_POINT = null; // UNKNOWN. Never invent a number.

function val(attrs, stat) { return Math.max(0, Math.min(99, Number(attrs[stat]) || 0)); }

function gateUnlocked(attrs, gate) {
  const hits = gate.need.map(([stat, need]) => val(attrs, stat) >= need);
  return gate.mode === "all" ? hits.every(Boolean) : hits.some(Boolean);
}

function unlockedGates(attrs) {
  return GATES.filter((g) => gateUnlocked(attrs, g)).map((g) => g.name);
}

// Points still needed to unlock a locked gate.
// "any": the cheapest single requirement (min gap). "all": every requirement (sum of gaps).
function gateGap(attrs, gate) {
  const gaps = gate.need.map(([stat, need]) => Math.max(0, need - val(attrs, stat)));
  if (gateUnlocked(attrs, gate)) return 0;
  return gate.mode === "all" ? gaps.reduce((a, b) => a + b, 0) : Math.min(...gaps);
}

// Locked gates sorted by how close they are (fewest points first) = the plan order.
function nearestLocked(attrs) {
  return GATES.filter((g) => !gateUnlocked(attrs, g))
    .map((g) => ({
      name: g.name,
      gap: gateGap(attrs, g),
      mode: g.mode,
      need: g.need.map(([stat, threshold]) => ({ stat, threshold, now: val(attrs, stat), short: Math.max(0, threshold - val(attrs, stat)) })),
    }))
    .sort((a, b) => a.gap - b.gap);
}

// Next-buy: the single attribute that, raised, unlocks the most not-yet-unlocked gates soonest.
// Scores each attribute by how many locked gates it is the nearest path for, then by smallest total gap.
function nextBuy(attrs) {
  const locked = nearestLocked(attrs);
  const score = {}; // stat -> {count, totalGap}
  for (const g of locked) {
    // the requirement(s) that drive this gate's gap
    const drivers = g.mode === "all" ? g.need.filter((n) => n.short > 0) : [g.need.filter((n) => n.short > 0).sort((a, b) => a.short - b.short)[0]].filter(Boolean);
    for (const d of drivers) {
      if (!d) continue;
      score[d.stat] = score[d.stat] || { count: 0, totalGap: 0 };
      score[d.stat].count += 1;
      score[d.stat].totalGap += d.short;
    }
  }
  const ranked = Object.entries(score)
    .map(([stat, s]) => ({ stat, count: s.count, totalGap: s.totalGap }))
    .sort((a, b) => b.count - a.count || a.totalGap - b.totalGap);
  return { pick: ranked[0] ? ranked[0].stat : null, ranked, vc_cost_per_point: VC_COST_PER_POINT };
}

function problems(attrs) {
  const p = [];
  for (const n of ALL_ATTRS) {
    const v = Number(attrs[n]);
    if (attrs[n] === undefined || attrs[n] === "" || Number.isNaN(v)) continue; // blank = not entered yet, ok
    if (!(v >= 0 && v <= 99)) p.push(`${n} out of range: ${attrs[n]}`);
  }
  return p;
}

const API = { GROUPS, ALL_ATTRS, GATES, gateUnlocked, unlockedGates, gateGap, nearestLocked, nextBuy, problems, VC_COST_PER_POINT };
if (typeof module !== "undefined") module.exports = API;
if (typeof window !== "undefined") window.ENGINE = API;
