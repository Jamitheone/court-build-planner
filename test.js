// node test.js : engine.js matches the Python gates (../gates.py). Prints "build-planner web tests ok".
const E = require("./engine.js");
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log("FAIL " + m); } };

ok(E.ALL_ATTRS.length === 21, "21 attrs, got " + E.ALL_ATTRS.length);
ok(E.GATES.length === 12, "12 gates, got " + E.GATES.length);

// Empty build unlocks nothing.
ok(E.unlockedGates({}).length === 0, "empty build unlocks nothing");

// A 90 Three-Point unlocks the 3PT-only "any" gates (78/85/86/89/91 silver+gold set/fire, arc cadence) but not 92-gold ones.
const shooter = { "Three-Point": 90 };
const su = E.unlockedGates(shooter);
ok(su.includes("Set and Fire badge, silver"), "3pt90 -> set&fire silver");
ok(su.includes("Set and Fire badge, gold"), "3pt90 -> set&fire gold (89)");
ok(!su.includes("Arc Cadence badge, gold"), "3pt90 -> NOT arc cadence gold (needs 91)");
ok(su.includes("Arc Cadence badge, silver"), "3pt90 -> arc cadence silver (86)");
ok(!su.includes("Deadeye badge, gold"), "3pt90 alone -> no deadeye gold (needs MR too)");
ok(E.gateGap(shooter, E.GATES.find((g) => g.name === "Arc Cadence badge, gold")) === 1, "arc cadence gold gap = 1 at 3pt90");

// "any" gap = cheapest requirement. Calibrated takeover needs 3pt85 OR mr85; at 3pt90 it is unlocked (gap 0).
ok(E.gateUnlocked(shooter, E.GATES.find((g) => g.name === "Calibrated takeover")), "calibrated takeover is 'any', 3pt90 unlocks it");

// "all" gap = sum. Blur takeover needs BallHandle85 AND SpeedWithBall80. At 80/70 -> gap = 5 + 10 = 15.
const blur = { "Ball Handle": 80, "Speed With Ball": 70 };
ok(E.gateGap(blur, E.GATES.find((g) => g.name === "Blur takeover")) === 15, "blur 'all' gap sums to 15");

// nearestLocked is sorted ascending by gap.
const nl = E.nearestLocked({ "Three-Point": 77 });
for (let i = 1; i < nl.length; i++) ok(nl[i].gap >= nl[i - 1].gap, "nearestLocked sorted at " + i);
ok(nl[0].name === "Set and Fire badge, silver" && nl[0].gap === 1, "closest unlock at 3pt77 is set&fire silver, gap 1");

// nextBuy picks the attribute that drives the most locked gates. All-shooting build -> Three-Point.
const nb = E.nextBuy({ "Three-Point": 80 });
ok(nb.pick === "Three-Point", "nextBuy at 3pt80 picks Three-Point, got " + nb.pick);
ok(nb.vc_cost_per_point === null, "no invented VC price");

// Caps: a gate whose path exceeds the cap is unreachable and sorts last.
const blurGate = E.GATES.find((g) => g.name === "Blur takeover"); // 'all': Ball Handle 85 AND Speed With Ball 80
ok(!E.gateReachable({ "Ball Handle": 80, "Speed With Ball": 99 }, blurGate), "blur unreachable when Ball Handle capped at 80 ('all')");
ok(E.gateReachable({ "Ball Handle": 90, "Speed With Ball": 90 }, blurGate), "blur reachable when both caps clear the thresholds");
const deadeyeGold = E.GATES.find((g) => g.name === "Deadeye badge, gold"); // 'any': 3pt92 OR mr92
ok(E.gateReachable({ "Three-Point": 85, "Mid-Range": 99 }, deadeyeGold), "deadeye gold ('any') still reachable via Mid-Range when 3pt capped");
const setFireSilver = E.GATES.find((g) => g.name === "Set and Fire badge, silver"); // 'any', 3pt78
ok(!E.gateReachable({ "Three-Point": 70 }, setFireSilver), "set&fire silver unreachable at 3pt cap 70 ('any', only path)");
// Reachable gates sort before unreachable ones.
const nlc = E.nearestLocked({ "Three-Point": 60 }, { "Three-Point": 70 });
ok(nlc[nlc.length - 1].reachable === false, "unreachable gate sorts last");
ok(nlc[0].reachable === true, "a reachable gate sorts first");
// nextBuy ignores attrs already at cap.
const nbc = E.nextBuy({ "Three-Point": 85, "Mid-Range": 60 }, { "Three-Point": 85 }); // 3pt maxed, only MR can move
ok(nbc.pick !== "Three-Point", "nextBuy skips Three-Point when it is at its cap, got " + nbc.pick);
// No caps passed = unconstrained (base behavior unchanged). Test BOTH undefined and explicit null
// (render passes null; cap(null) must be 99, not 0 -> else hasRoom is always false and nextBuy returns nothing).
ok(E.cap(null, "Three-Point") === 99 && E.cap(undefined, "Three-Point") === 99, "cap(null/undefined) = 99");
ok(E.gateReachable(null, deadeyeGold) === true, "no caps -> everything reachable");
ok(E.nextBuy({ "Three-Point": 80 }).pick === "Three-Point", "nextBuy(undefined caps) unchanged");
ok(E.nextBuy({ "Three-Point": 80 }, null).pick === "Three-Point", "nextBuy(null caps) unchanged");

// Validation: out-of-range flagged, blanks ignored.
ok(E.problems({ "Three-Point": 120 }).length === 1, "120 out of range flagged");
ok(E.problems({ "Three-Point": "" }).length === 0, "blank ignored");

console.log(fails ? fails + " failed" : "build-planner web tests ok");
process.exit(fails ? 1 : 0);
