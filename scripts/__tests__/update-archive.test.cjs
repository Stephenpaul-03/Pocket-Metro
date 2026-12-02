const assert = require('node:assert/strict');
const test = require('node:test');
const { loader } = require('../test-support/load-ts.cjs');

const { buildAssetPaths, readBundlePath, readUpdateMeta } = loader()('src/updates/archive.ts');

test('uses the Android export bundle and maps each Expo asset scale to its file hash', () => {
  const bundle = '_expo/static/js/android/AppEntry-abc.js';
  assert.equal(readBundlePath({ fileMetadata: { android: { bundle } } }), bundle);
  const assets = buildAssetPaths({
    overallHash: {
      httpServerLocation: '/assets/assets/images',
      name: 'test icon',
      type: 'png',
      scales: [1, 1, 2, 3],
      fileHashes: ['abc1', 'ffff', 'abc2', 'abc3'],
    },
  });
  assert.deepEqual({ ...assets }, {
    '/assets/assets/images/test icon.png': 'assets/abc1',
    '/assets/assets/images/test icon@2x.png': 'assets/abc2',
    '/assets/assets/images/test icon@3x.png': 'assets/abc3',
  });
});

test('rejects unsafe export paths and bytecode, and dates archives without Pocket Metro metadata', () => {
  for (const bundle of ['../entry.js', '/entry.js', '_expo/entry.hbc']) {
    assert.throws(() => readBundlePath({ fileMetadata: { android: { bundle } } }), /Android JavaScript bundle/);
  }
  assert.throws(() => buildAssetPaths({
    test: { httpServerLocation: '/assets', name: 'test', type: 'png', scales: [1], fileHashes: ['../outside'] },
  }), /Invalid asset/);
  assert.deepEqual(readUpdateMeta(null, new Date('2026-12-02T00:00:00Z')), {
    package: 'unknown',
    gitSha: 'unknown',
    createdAt: '2026-12-02T00:00:00.000Z',
  });
});
