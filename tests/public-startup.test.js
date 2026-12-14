import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const core = read('nezam-core.js');

test('a fresh public page starts without case, letter, task or selected-case defaults', () => {
  const section = core.slice(core.indexOf('var casesDB ='), core.indexOf('var editingLetterId ='));
  const load = new Function(section + '\nreturn { casesDB, lettersDB, tasksDB, activeCaseId };');
  assert.match(section, /var casesDB = \[\];/);
  assert.deepEqual(load(), { casesDB: [], lettersDB: [], tasksDB: [], activeCaseId: '' });
  assert.doesNotMatch(core, /var DEFAULT_(?:UNIFIED_CASES|LETTERS|TASKS)\s*=/);
});

test('the 10 ha croquis is independent of case data and has five synthetic layers', () => {
  const customizer = read('nezam-customizer.js');
  const start = customizer.indexOf('function makeSynthetic10HectareGreenhouseMap(');
  const end = customizer.indexOf('function loadSample10HectareGreenhouseMap(', start);
  assert.ok(start >= 0 && end > start, 'expected a standalone synthetic map');
  const makeMap = new Function(customizer.slice(start, end) + '\nreturn makeSynthetic10HectareGreenhouseMap;')();
  const map = makeMap();
  assert.equal(map.layers.length, 5);
  const area = ({ points: p }) => Math.abs(p.reduce((sum, a, i) => {
    const b = p[(i + 1) % p.length];
    return sum + a.x * b.y - a.y * b.x;
  }, 0)) / 2;
  assert.equal(area(map.layers[0]), 100000);
  assert.equal(area(map.layers[1]), 10000);
  assert.notStrictEqual(map.layers, makeMap().layers);
});
