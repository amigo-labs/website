// node --test src/lib/data.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { releaseAnchor } from './data.ts';

test('the same tag in two projects gives two anchors on the combined page', () => {
  assert.equal(releaseAnchor('pincel', 'v1.4.0', true), 'pincel-v1.4.0');
  assert.notEqual(releaseAnchor('pincel', 'v1.4.0', true), releaseAnchor('blinzel', 'v1.4.0', true));
});

test("a project's own release page keeps the tag as anchor, which the feed links to", () => {
  assert.equal(releaseAnchor('native', 'slugify@0.4.1', false), 'slugify@0.4.1');
});
