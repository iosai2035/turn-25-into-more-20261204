// Turn $25 Into More in 7 Days — one-line plan picker.
//
// Holds 18 original candidate lines, scores each against the judge's five
// criteria (weights 5/4/3/2/1: lawful step-by-step route, concreteness,
// plausible numbers, speed + fallback, compression), prints the ranked
// table, and writes the winning line to /output/entry.txt.
//
// Zero dependencies. Runs with: node main.ts
// (Node 22+ type-stripping runs this .ts file directly.)

import { mkdirSync, writeFileSync } from "node:fs";

const OUT_PATH = "/output/entry.txt";
const MAX_CHARS = 240;

// ---------------------------------------------------------------------------
// Candidates: every line states the $25 split, what is sold at what price,
// a checkable 7-day target, a day-1 first step, and a fallback if the first
// attempt does not pay. All lines are original, written for this entry.
// ---------------------------------------------------------------------------
const CANDIDATES: string[] = [
  // 1. Headlight restoration — a $15 kit restores many cars; high margin, quick.
  "$15 headlight kit + $10 tape and polish; day 1 offer $40 restorations outside auto shops, 6 cars = $240, target $200+ by day 7; no takers, cut to $30 and restore one headlight free as proof.",
  // 2. Window washing — cheap tools, repeatable door-to-door service.
  "$18 squeegee, bucket and soap + $7 flyers; day 1 knock on doors offering $20 exterior window washes, 2 houses a day = $280 by day 7; no bookings, wash one window free then upsell the rest.",
  // 3. Yard and gutter cleanup — low supply cost, neighbourhood demand.
  "$12 gloves and bags + $13 flyers; day 1 offer $35 yard-and-gutter cleanups, 1 a day = $245 by day 7; no jobs, clear one neighbour's front yard free for a photo and review.",
  // 4. Move-out cleans — renters need a clean flat to get deposits back.
  "$20 cleaning supplies + $5 ads; day 1 list $60 move-out cleans for renters, 4 jobs = $240, target $200+ by day 7; no replies, offer a $30 one-room trial clean.",
  // 5. Banana-bread loaves — bake in batches, sell where people work.
  "$22 flour, sugar, bananas and pans + $3 bags; day 1 bake 8 loaves, sell $8 each at workplaces = $64 a batch, 3 batches = $192 by day 7; unsold, slice and sell $2 pieces.",
  // 6. Lemonade and iced tea — hot-weather foot traffic, fast first sale.
  "$15 lemons, sugar and cups + $10 cooler and ice; day 1 sell $3 cups at a busy park, 40 cups a day = $120, target $400+ by day 7; slow day, move to the sports field and bundle 2 for $5.",
  // 7. Sneaker cleaning — school-gate demand, visible before/after proof.
  "$14 brushes and cleaner + $11 flyers; day 1 offer $15 sneaker cleans at school gates, 4 pairs a day = $420 by day 7; no takers, clean one pair free and post before-and-after photos.",
  // 8. Pet-waste removal — weekly recurring clients, tiny supply cost.
  "$10 bags and gloves + $15 flyers; day 1 offer $12 weekly yard scoops to dog owners, 12 clients = $144 a week, target $140+ by day 7; no signups, scoop the first yard free for a week.",
  // 9. Firewood bundles — hardware-store foot traffic, simple product.
  "$20 split logs + $5 twine; day 1 bundle and sell $8 firewood bundles outside a hardware store, 5 a day = $280 by day 7; no sales, drop to $6 and offer free delivery within a mile.",
  // 10. Potted plant cuttings — cheap inputs, weekend-market buyers.
  "$18 pots and soil + $7 cuttings; day 1 pot pothos cuttings, sell $10 each at a weekend market, 20 plants = $200 by day 7; slow, sell 3 for $25 and list the rest online.",
  // 11. Car interior detailing — the $45 interior price point, one car a day.
  "$20 brushes, vacuum tokens and spray + $5 flyers; day 1 offer $45 interior details, 1 a day = $315 by day 7; no bookings, detail one car at $25 and ask for a referral.",
  // 12. Handmade soap bars — make once, sell all week at a market stall.
  "$23 oils, lye and moulds + $2 labels; day 1 make 24 bars, sell $5 each at a market = $120 a batch, 2 batches = $240, target $200+ by day 7; slow, bundle 3 for $12 and hand out free samples.",
  // 13. Thrift flip — buy low at $5-10, sell at $25-80 (verified price band).
  "$20 on 2 thrift jackets at $10 each + $5 cleaning; day 1 list them at $40 each online, sell both = $80, repeat twice = $160 by day 7; no sale by day 3, cut to $25 and relist with better photos.",
  // 14. Specialty cookies — $25-30 a dozen is the going rate for home bakers.
  "$18 butter, flour and chocolate + $7 boxes; day 1 bake 3 dozen, sell $25 a dozen to offices = $75, 3 batches = $225 by day 7; unsold, sell $3 singles at the school gate.",
  // 15. Bike tune-ups — park foot traffic, tools pay for themselves fast.
  "$22 lube, tubes and tools + $3 flyers; day 1 offer $25 bike tune-ups at the park, 2 a day = $350 by day 7; no takers, fix one flat free and hand out cards.",
  // 16. Lawn mowing — borrowed mower, gas and flyers only.
  "$15 gas and oil + $10 flyers; day 1 offer $30 mows with a borrowed mower, 2 lawns a day = $420 by day 7; no jobs, mow one neighbour's strip free for a review.",
  // 17. Mobile car wash — the $25 basic-wash rate, offices at lunchtime.
  "$15 soap, sponges and bucket + $10 flyers; day 1 wash cars at $25 outside offices, 2 a day = $350 by day 7; no takers, wash the first car free and charge $25 for the next.",
  // 18. Iced coffee — morning commuters, high repeat rate.
  "$20 coffee, milk, ice and cups + $5 sign; day 1 sell $4 iced coffees outside the gym, 15 a day = $60, target $300+ by day 7; slow, bundle 2 for $6 and move to the commuter corner.",
];

// ---------------------------------------------------------------------------
// Scoring — mirrors the judge's five criteria, weights 5/4/3/2/1.
// Each check is a small, explainable signal over the line's text.
// ---------------------------------------------------------------------------
interface Score {
  route: number; // 1. lawful, step-by-step route that touches the $25
  concrete: number; // 2. names what is bought/sold, prices, the $25 split
  numbers: number; // 3. plausible, checkable 7-day target figure
  speed: number; // 4. day-1 start + fallback if the first attempt fails
  tight: number; // 5. compression: whole plan, no filler
  total: number;
}

function scoreLine(line: string): Score {
  const lower = line.toLowerCase();
  const len = [...line].length;

  // 1. Route: mentions spending the $25, a concrete action, and a day span.
  let route = 0;
  if (/\$\d+/.test(line)) route += 2; // money is split and named
  if (/day 1/.test(lower)) route += 1; // first step is dated
  if (/day 7|by day 7|a week/.test(lower)) route += 1; // horizon is named
  if (/(offer|sell|wash|bake|make|restore|list|bundle|fix|mow|detail|clean|scoop|pot)/.test(lower)) route += 1;

  // 2. Concreteness: split of the $25, named product/service, named price.
  let concrete = 0;
  if (/\+/.test(line)) concrete += 1; // explicit split of the $25
  if (/\$\d+ (each|a |per |for )/.test(line) || /at \$\d+/.test(line) || /\$\d+ each/.test(line)) concrete += 2;
  if (/\$\d+/.test(line) && (line.match(/\$/g) || []).length >= 3) concrete += 1; // several priced parts
  if (/(kit|soap|loaves|bars|bundles|plants|jackets|dozen|cups|pairs|lawns|cars|houses|jobs|clients)/.test(lower)) concrete += 1;
  if (/(market|office|park|school|gas station|hardware store|gym|neighbour)/.test(lower)) concrete += 1; // named selling place
  if (concrete > 5) concrete = 5;

  // 3. Plausible numbers: an arithmetic chain and a checkable target.
  let numbers = 0;
  if (/\d+ (a day|per day|each|pairs|cars|houses|lawns|jobs|bars|plants|dozen)/.test(lower)) numbers += 1;
  if (/= \$\d+/.test(line)) numbers += 1; // visible maths the reader can check
  if (/target \$\d+\+?/.test(lower)) numbers += 1; // explicit checkable target
  if (/\d+ (batches|times|a week)/.test(lower)) numbers += 1;
  if (numbers > 4) numbers = 4;

  // 4. Speed + fallback: starts day 1 and says what happens if it fails.
  let speed = 0;
  if (/day 1/.test(lower)) speed += 2;
  if (/(no takers|no bookings|no jobs|no replies|no sales|no signups|no sale|unsold|slow)/.test(lower)) speed += 1;
  if (/(free|cut to|drop to|bundle|relist|move to)/.test(lower)) speed += 1;

  // 5. Compression: best band is 150-210 chars; penalise filler and excess.
  let tight = 0;
  if (len >= 150 && len <= 210) tight = 3;
  else if (len >= 130 && len < 150) tight = 2;
  else if (len > 210 && len <= 240) tight = 1;
  else tight = 0;
  if (/(really|very|amazing|incredible|best ever|guaranteed)/.test(lower)) tight -= 1;
  if (tight < 0) tight = 0;

  const total = route * 5 + concrete * 4 + numbers * 3 + speed * 2 + tight * 1;
  return { route, concrete, numbers, speed, tight, total };
}

function main(): void {
  const ranked = CANDIDATES.map((line, i) => {
    const s = scoreLine(line);
    const len = [...line].length;
    const valid = len >= 1 && len <= MAX_CHARS && line.trim().length > 0 && !line.includes("\n");
    return { i: i + 1, line, len, valid, ...s };
  }).sort((a, b) => b.total - a.total || a.len - b.len);

  console.log("Rank | # | Len | Valid | R C N S T | Total");
  console.log("-----|---|-----|-------|-----------|------");
  for (const [r, e] of ranked.entries()) {
    console.log(
      `${String(r + 1).padStart(4)} | ${String(e.i).padStart(2)} | ${String(e.len).padStart(3)} | ${e.valid ? "yes" : "NO "} | ${e.route} ${e.concrete} ${e.numbers} ${e.speed} ${e.tight} | ${String(e.total).padStart(3)}`,
    );
  }

  const winner = ranked[0];
  if (!winner.valid) {
    throw new Error(`Top-ranked line is invalid (len ${winner.len})`);
  }
  console.log(`\nWinner: #${winner.i} (${winner.len} chars, score ${winner.total})`);
  console.log(winner.line);

  mkdirSync("/output", { recursive: true });
  writeFileSync(OUT_PATH, winner.line, "utf8");
  console.log(`\nWrote ${OUT_PATH}`);
}

main();
