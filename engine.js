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

// Per-build cap for a stat (what the build lets you raise it to). 99 = no cap entered.
function cap(caps, stat) {
  var c = caps && caps[stat];
  if (c == null || c === "" || Number.isNaN(Number(c))) return 99;
  return Math.max(0, Math.min(99, Number(c)));
}

// A locked gate is unreachable if its requirement can never be met under the caps.
// "any": unreachable only if EVERY requirement's threshold exceeds its cap. "all": if ANY does.
function gateReachable(caps, gate) {
  if (!caps) return true;
  var fits = gate.need.map(function (nn) { return nn[1] <= cap(caps, nn[0]); });
  return gate.mode === "all" ? fits.every(Boolean) : fits.some(Boolean);
}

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
// Pass caps to mark gates that are unreachable under the build's caps (sorted last).
function nearestLocked(attrs, caps) {
  return GATES.filter((g) => !gateUnlocked(attrs, g))
    .map((g) => ({
      name: g.name,
      gap: gateGap(attrs, g),
      mode: g.mode,
      reachable: gateReachable(caps, g),
      need: g.need.map(([stat, threshold]) => ({ stat, threshold, now: val(attrs, stat), short: Math.max(0, threshold - val(attrs, stat)), cap: cap(caps, stat) })),
    }))
    .sort((a, b) => (a.reachable === b.reachable ? a.gap - b.gap : a.reachable ? -1 : 1));
}

// Next-buy: the single attribute that, raised, unlocks the most not-yet-unlocked gates soonest.
// Scores each attribute by how many locked gates it is the nearest path for, then by smallest total gap.
function nextBuy(attrs, caps) {
  const locked = nearestLocked(attrs, caps).filter((g) => g.reachable);
  const score = {}; // stat -> {count, totalGap}
  const hasRoom = (stat) => val(attrs, stat) < cap(caps, stat); // skip attrs already at their cap
  for (const g of locked) {
    // the requirement(s) that drive this gate's gap (only ones you can still raise)
    const open = g.need.filter((n) => n.short > 0 && hasRoom(n.stat));
    const drivers = g.mode === "all" ? open : [open.sort((a, b) => a.short - b.short)[0]].filter(Boolean);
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

const API = { GROUPS, ALL_ATTRS, GATES, gateUnlocked, unlockedGates, gateGap, nearestLocked, nextBuy, problems, cap, gateReachable, VC_COST_PER_POINT };
if (typeof module !== "undefined") module.exports = API;
if (typeof window !== "undefined") window.ENGINE = API;
