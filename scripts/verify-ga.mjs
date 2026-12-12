// Automated Game-Anything Quality Gate Verifier for 蝉声三百载 · 碎片录
// Verifies: Specs & Assets, BFS Map Reachability across all 11 maps, Non-linear Shard Coverage,
// Portrait SVG validity, and Domain-Rule Ground-Truth Ablation (Game-Anything groundTruth gate).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGIONS, SOLID_TILES } from '../src/data/regions.js';
import { SHARDS, SHARD_LIST } from '../src/data/shards.js';
import { ENCOUNTERS } from '../src/data/encounters.js';
import { PROPOSITIONS } from '../src/data/propositions.js';
import { CHARACTERS, renderPortraitSVG } from '../src/art/portraits.js';
import { SIM_SCENARIOS, evaluateHistoricalPolicy } from '../src/engine/historySim.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let failures = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error('  [FAIL]', msg);
    failures += 1;
  } else {
    console.log('  [PASS]', msg);
  }
}

console.log('=== 1. Game-Anything Specs & Assets ===');
for (const rel of ['ga.json', 'requirements.json', 'design/knowledge.json']) {
  const full = path.join(ROOT, rel);
  assert(fs.existsSync(full), `Spec exists: ${rel}`);
  JSON.parse(fs.readFileSync(full, 'utf8'));
}
for (const reg of Object.values(REGIONS)) {
  const imgPath = path.join(ROOT, reg.bgImage);
  assert(fs.existsSync(imgPath) && fs.statSync(imgPath).size > 20000, `Backdrop image valid: ${reg.bgImage}`);
}

console.log('\n=== 2. Walkable Map BFS Reachability & Non-Linear Coverage (11 Maps) ===');
const collectibleShards = new Set();
let totalMaps = 0;

function bfsWalkable(grid, startTx, startTy) {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = new Set();
  if (SOLID_TILES.has(grid[startTy]?.[startTx])) return visited;
  const q = [[startTx, startTy]];
  visited.add(`${startTx},${startTy}`);
  while (q.length > 0) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key) || SOLID_TILES.has(grid[ny][nx])) continue;
      visited.add(key);
      q.push([nx, ny]);
    }
  }
  return visited;
}

function isReachableOrAdjacent(visited, tx, ty) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (visited.has(`${tx + dx},${ty + dy}`)) return true;
    }
  }
  return false;
}

for (const reg of Object.values(REGIONS)) {
  for (const stratum of reg.strata) {
    totalMaps += 1;
    const grid = stratum.grid;
    const widthOk = grid.every((row) => row.length === grid[0].length);
    assert(widthOk, `Map rectangular: ${reg.id}/${stratum.id} (${grid[0].length}x${grid.length})`);
    const visited = bfsWalkable(grid, stratum.spawn.tx, stratum.spawn.ty);
    assert(visited.size >= 30, `Map has generous walkable space: ${reg.id}/${stratum.id} (${visited.size} tiles)`);

    for (const npc of stratum.npcs || []) {
      assert(!SOLID_TILES.has(grid[npc.ty][npc.tx]), `NPC not on solid tile: ${npc.id} in ${reg.id}/${stratum.id}`);
      assert(isReachableOrAdjacent(visited, npc.tx, npc.ty), `NPC reachable: ${npc.id} in ${reg.id}/${stratum.id}`);
      assert(!!ENCOUNTERS[npc.encounterId], `NPC encounter exists: ${npc.encounterId}`);
      assert(!!CHARACTERS[npc.charId], `NPC portrait char exists: ${npc.charId}`);
      if (npc.shardId) collectibleShards.add(npc.shardId);
    }
    for (const rel of stratum.relics || []) {
      assert(!SOLID_TILES.has(grid[rel.ty][rel.tx]), `Relic not on solid tile: ${rel.id} in ${reg.id}/${stratum.id}`);
      assert(isReachableOrAdjacent(visited, rel.tx, rel.ty), `Relic reachable: ${rel.id} in ${reg.id}/${stratum.id}`);
      assert(!!ENCOUNTERS[rel.encounterId], `Relic encounter exists: ${rel.encounterId}`);
      if (rel.shardId) collectibleShards.add(rel.shardId);
    }
    for (const p of stratum.portals || []) {
      assert(!SOLID_TILES.has(grid[p.ty][p.tx]), `Portal not on solid tile: ${p.id} in ${reg.id}/${stratum.id}`);
      assert(isReachableOrAdjacent(visited, p.tx, p.ty), `Portal reachable: ${p.id} -> ${p.targetRegion}`);
      assert(!!REGIONS[p.targetRegion], `Portal target valid: ${p.targetRegion}`);
    }
    if (stratum.timeStele) {
      assert(isReachableOrAdjacent(visited, stratum.timeStele.tx, stratum.timeStele.ty), `TimeStele reachable in ${reg.id}/${stratum.id}`);
    }
    if (stratum.loomPedestal) {
      assert(isReachableOrAdjacent(visited, stratum.loomPedestal.tx, stratum.loomPedestal.ty), `Loom pedestal reachable in ${reg.id}/${stratum.id}`);
    }
  }
}

assert(totalMaps === 11, `All 11 walkable maps verified (got ${totalMaps})`);
assert(
  SHARD_LIST.every((s) => collectibleShards.has(s.id)),
  `All ${SHARD_LIST.length} historical shards are discoverable across non-linear regions (found ${collectibleShards.size})`
);

for (const prop of PROPOSITIONS) {
  const allExist = prop.requiredShards.every((sid) => !!SHARDS[sid] && collectibleShards.has(sid));
  assert(allExist, `Proposition solvable from discoverable shards: ${prop.id}`);
}

console.log('\n=== 3. Portrait SVG Rendering Check ===');
let svgCount = 0;
for (const charId of Object.keys(CHARACTERS)) {
  for (const expr of ['calm', 'thoughtful', 'wry', 'grave', 'piercing']) {
    const svg = renderPortraitSVG(charId, expr);
    if (!svg.includes('<svg') || !svg.includes('</svg>')) {
      assert(false, `Invalid SVG for ${charId}/${expr}`);
    }
    svgCount += 1;
  }
}
assert(svgCount === Object.keys(CHARACTERS).length * 5, `Rendered ${svgCount} original anime expression portraits cleanly`);

console.log('\n=== 4. Domain-Rule Ground-Truth Ablation Gate (Game-Anything groundTruth) ===');
for (const sc of Object.values(SIM_SCENARIOS)) {
  const pol = sc.policies[0];
  const normal = evaluateHistoricalPolicy(sc.id, pol.id);
  const ablated = evaluateHistoricalPolicy(sc.id, pol.id, { ablatedRuleId: pol.ruleId });
  const scoreDiff = Math.abs(normal.resilienceScore - ablated.resilienceScore);
  assert(
    scoreDiff >= 4,
    `Ablating rule '${pol.ruleId}' alters outcome in ${sc.id} (normal=${normal.resilienceScore}, ablated=${ablated.resilienceScore}, delta=${scoreDiff})`
  );
}

console.log(`\n=== VERIFICATION SUMMARY: ${failures === 0 ? 'ALL GATES PASSED' : `${failures} FAILURES`} ===`);
process.exit(failures === 0 ? 0 : 1);
