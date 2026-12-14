const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { loader } = require('../test-support/load-ts.cjs');

const appPackage = 'com.example.app';

function storageFixture(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pocket-metro-updates-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const records = new Map();
  const metadata = { fileMetadata: { android: { bundle: 'bundle.js' } } };
  const server = {
    state: { packageName: null, updateId: null },
    getState() { return this.state; },
    async stop() { this.state = { packageName: null, updateId: null }; },
    async unzip(index, dest) {
      await fs.mkdir(dest, { recursive: true });
      await Promise.all([
        fs.writeFile(dest + '/metadata.json', JSON.stringify(metadata)),
        fs.writeFile(dest + '/assetmap.json', '{}'),
        fs.writeFile(dest + '/bundle.js', 'console.log("test")'),
        fs.writeFile(dest + '/pocket-metro.json', JSON.stringify({
          package: appPackage,
          gitSha: Number(index).toString(16).padStart(7, '0'),
          createdAt: new Date(Date.UTC(2026, 11, 2, 0, index)).toISOString(),
        })),
      ]);
      return 19;
    },
  };
  const updates = loader({
    '@react-native-async-storage/async-storage': {
      getItem: async key => records.get(key) ?? null,
      setItem: async (key, value) => { records.set(key, value); },
    },
    'expo-file-system/legacy': {
      documentDirectory: root + '/',
      getInfoAsync: async file => {
        const stat = await fs.stat(file).catch(error => {
          if (error.code === 'ENOENT') return undefined;
          throw error;
        });
        return { exists: Boolean(stat), isDirectory: stat?.isDirectory() ?? false };
      },
      readAsStringAsync: file => fs.readFile(file, 'utf8'),
      readDirectoryAsync: fs.readdir,
      writeAsStringAsync: fs.writeFile,
      makeDirectoryAsync: (file, { intermediates }) => fs.mkdir(file, { recursive: intermediates }),
      deleteAsync: (file, { idempotent }) => fs.rm(file, { recursive: true, force: idempotent }),
      moveAsync: ({ from, to }) => fs.rename(from, to),
    },
    '@/modules/pocket-metro-server': server,
  })('src/updates/index.ts');
  const importBundle = (index, name) => updates.installUpdate(String(index), appPackage, async () => false, name);
  return { updates, server, importBundle };
}

test('keeps a pinned bundle across imports and evicts its files after unpinning', async t => {
  const { updates, importBundle } = storageFixture(t);
  const first = await importBundle(1);
  const second = await importBundle(2);
  await updates.setPinned(appPackage, first.id, true);
  for (let index = 3; index <= 12; index++) await importBundle(index);

  const kept = await updates.listUpdates(appPackage);
  assert.equal(kept.length, 11);
  assert.equal(kept.find(record => record.id === first.id)?.pinned, true);
  assert.equal(kept.find(record => record.id === first.id)?.active, true);
  assert.equal(kept.some(record => record.id === second.id), false);
  await assert.rejects(fs.access(updates.updateDirectory(appPackage, second.id)), { code: 'ENOENT' });

  assert.equal((await importBundle(1)).pinned, true);
  await updates.setPinned(appPackage, first.id, false);
  await importBundle(13);
  assert.equal((await updates.listUpdates(appPackage)).some(record => record.id === first.id), false);
  await assert.rejects(fs.access(updates.updateDirectory(appPackage, first.id)), { code: 'ENOENT' });
});

test('deleting a served pinned bundle stops serving it and removes its files', async t => {
  const { updates, importBundle, server } = storageFixture(t);
  const first = await importBundle(1);
  const second = await importBundle(2);
  await updates.setPinned(appPackage, first.id, true);
  server.state = { packageName: appPackage, updateId: first.id };
  const remaining = await updates.deleteUpdate(appPackage, first.id);

  assert.deepEqual(remaining.map(record => [record.id, record.active]), [[second.id, true]]);
  assert.equal(server.state.updateId, null);
  await assert.rejects(fs.access(updates.updateDirectory(appPackage, first.id)), { code: 'ENOENT' });
  await fs.access(updates.updateDirectory(appPackage, second.id));
});

test('remembers the import filename and backfills it when a legacy bundle is reimported', async t => {
  const { updates, importBundle } = storageFixture(t);
  const legacy = await importBundle(1);
  const fresh = await importBundle(2, 'Kage test v2.zip');

  assert.equal(updates.updateName(legacy), '0000001');
  assert.equal(updates.updateName(fresh), 'Kage test v2.zip');
  assert.equal(updates.updateName(await importBundle(1, 'Kage test v1.zip')), 'Kage test v1.zip');

  const records = await updates.listUpdates(appPackage);
  assert.equal(records.length, 2);
  assert.equal(records.find(record => record.id === legacy.id).active, true);
  assert.equal(records.find(record => record.id === legacy.id).archiveName, 'Kage test v1.zip');
});
