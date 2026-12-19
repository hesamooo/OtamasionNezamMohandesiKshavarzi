import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

class Control extends EventTarget {
  value = '';
  dataset = {};
  set innerHTML(markup) {
    this.options = [...markup.matchAll(/<option value="([^"]+)"/g)].map(match => match[1]);
    this.value = this.options[0] || '';
  }
  change(value) {
    this.value = value;
    this.dispatchEvent(new Event('change'));
  }
}

test('existing-operation stage survives a fresh livestock draft and is collected for issuance', () => {
  const draft = { mainGroup: 'LIVESTOCK_POULTRY_FISHERIES', actType: 'calf', isDraft: true };
  const stage = new Control(), action = new Control();
  const ids = { 'case-regulatory-workspace': {}, 'nezam636-regulatory-case-panel': {},
    'nrc-permit-stage': stage, 'nrc-request-type': action };
  const window = { caseDraft: draft, getActiveCase: () => null };
  const document = { readyState: 'loading', addEventListener() {},
    getElementById: id => ids[id] || null };
  runInNewContext(readFileSync('nezam-regulatory-case.js', 'utf8'), { window, document });
  window.renderNezamRegulatoryCasePanel(draft);
  stage.change('existing_operation');
  assert.equal(stage.value, 'existing_operation');
  assert.deepEqual(action.options, ['issue']);
  window.renderNezamRegulatoryCasePanel(draft);
  assert.equal(stage.value, 'existing_operation');
  const guide = window.collectNezamRegulatoryProfileFromForm().permitGuide;
  assert.equal(guide.permitStage, 'existing_operation');
  assert.equal(guide.requestType, 'issue');
  assert.equal(guide.isExistingOperation, true);
  stage.change('establishment');
  action.change('renewal');
  window.renderNezamRegulatoryCasePanel(draft);
  assert.equal(action.value, 'renewal');
});
