import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAHIP_UID, sahipMi } from '../js/sahip.js';

test('sahipMi: yalnızca sahip uid kabul edilir', () => {
  assert.equal(sahipMi(SAHIP_UID), true);
  assert.equal(sahipMi('baska'), false);
  assert.equal(sahipMi(undefined), false);
  assert.equal(sahipMi(''), false);
});
