// Every set and couple look must point at real items in the right slot, and every item needs a 3D builder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WARDROBE, SETS, COUPLES, setPrice, couplePrice } from '../src/content/cosmetics.js';

const has = (who, slot, id) => WARDROBE[who].some((o) => o.id === id && o.slot === slot);
const check = (who, name, pieces) => { for (const [slot, id] of Object.entries(pieces)) if (id) assert.ok(has(who, slot, id), `${who} ${name}: no ${slot} "${id}"`); };

test('sets and couple looks only use items that exist', () => {
  for (const who of ['pixie', 'oreo']) for (const st of SETS[who]) check(who, st.name, st.pieces);
  for (const cp of COUPLES) for (const who of ['pixie', 'oreo']) check(who, cp.name, cp[who]);
});

test('every item has a builder', () => {
  const src = readFileSync(new URL('../src/view/three/wardrobe.js', import.meta.url), 'utf8');
  for (const who of ['pixie', 'oreo']) for (const { id } of WARDROBE[who]) assert.match(src, new RegExp(`\\b${id}:`), `no builder for ${id}`);
});

test('both cats have mermaid, cyborg and AI wedding costumes, and matching looks', () => {
  for (const id of ['mermaid', 'cyborg', 'aiwedding']) for (const who of ['pixie', 'oreo']) assert.ok(setPrice(who, SETS[who].find((s) => s.id === id), {}) > 0);
  for (const id of ['mermaids', 'synthetics', 'aiwedding']) assert.ok(couplePrice(COUPLES.find((c) => c.id === id), {}) > 0);
});
