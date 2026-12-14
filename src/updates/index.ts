import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import PocketMetro from "@/modules/pocket-metro-server";
import { buildAssetPaths, object, readBundlePath, readUpdateMeta, type UpdateMeta } from "./archive";

export type UpdateRecord = {
  id: string;
  archiveName?: string;
  meta: UpdateMeta;
  size: number;
  installedAt: string;
  active: boolean;
  pinned?: boolean;
};

const MAX_UNPINNED_UPDATES = 10;
const storageKey = (appPackage: string) => `pocket-metro.updates.${appPackage}`;
const root = () => {
  if (!FileSystem.documentDirectory) throw new Error("App storage is unavailable");
  return `${FileSystem.documentDirectory}updates/`;
};
const appDirectory = (appPackage: string) => `${root()}${encodeURIComponent(appPackage)}/`;
export const updateDirectory = (appPackage: string, id: string) => appDirectory(appPackage) + encodeURIComponent(id);
export const updateName = (record: UpdateRecord) => record.archiveName ?? record.meta.commitMessage ?? shortSha(record);
export const shortSha = (record: UpdateRecord) => record.meta.gitSha.slice(0, 7);

let mutations: Promise<unknown> = Promise.resolve();
function serial<T>(operation: () => Promise<T>) {
  const next = mutations.then(operation);
  mutations = next.catch(() => {});
  return next;
}

async function readJson(uri: string): Promise<unknown> {
  return JSON.parse(await FileSystem.readAsStringAsync(uri));
}

async function optionalJson(uri: string) {
  return (await FileSystem.getInfoAsync(uri)).exists ? readJson(uri) : null;
}

async function exportRoot(stage: string) {
  if ((await FileSystem.getInfoAsync(stage + "/metadata.json")).exists) return stage;
  const entries = (await FileSystem.readDirectoryAsync(stage)).filter(name => name !== "__MACOSX" && name !== ".DS_Store");
  if (entries.length === 1) {
    const child = stage + "/" + encodeURIComponent(entries[0]);
    if ((await FileSystem.getInfoAsync(child + "/metadata.json")).exists) return child;
  }
  throw new Error("The zip must contain metadata.json at its root or inside one folder");
}

export async function listUpdates(appPackage: string): Promise<UpdateRecord[]> {
  const raw = await AsyncStorage.getItem(storageKey(appPackage));
  return raw ? JSON.parse(raw) : [];
}

async function saveRecords(appPackage: string, records: UpdateRecord[]) {
  await AsyncStorage.setItem(storageKey(appPackage), JSON.stringify(records));
}

async function removeFiles(appPackage: string, record: UpdateRecord) {
  const state = PocketMetro.getState();
  if (state.packageName === appPackage && state.updateId === record.id) await PocketMetro.stop();
  await FileSystem.deleteAsync(updateDirectory(appPackage, record.id), { idempotent: true });
}

export async function installUpdate(
  uri: string,
  appPackage: string,
  confirmMismatch: (builtFor: string) => Promise<boolean>,
  archiveName?: string,
): Promise<UpdateRecord | null> {
  const now = new Date();
  const stage = `${root()}.import-${now.getTime()}-${Math.random().toString(36).slice(2)}`;
  try {
    const size = await PocketMetro.unzip(uri, stage);
    const source = await exportRoot(stage);
    const meta = readUpdateMeta(await optionalJson(source + "/pocket-metro.json"), now);
    if (meta.package !== "unknown" && meta.package !== appPackage && !await confirmMismatch(meta.package)) return null;

    const bundlePath = readBundlePath(await readJson(source + "/metadata.json"));
    const assets = buildAssetPaths(await readJson(source + "/assetmap.json"));
    const config = await optionalJson(source + "/app.config.json");
    const manifest = config == null ? null : object(config);
    const relativeFiles = [...new Set([bundlePath, ...Object.values(assets)])];
    for (let offset = 0; offset < relativeFiles.length; offset += 24) {
      await Promise.all(relativeFiles.slice(offset, offset + 24).map(async file => {
        const info = await FileSystem.getInfoAsync(source + "/" + file);
        if (!info.exists || info.isDirectory) throw new Error(`File missing from export: ${file}`);
      }));
    }
    await FileSystem.writeAsStringAsync(source + "/serve-index.json", JSON.stringify({ bundlePath, assets, manifest, meta }));

    return await serial(async () => {
      const id = `${meta.createdAt.replace(/:/g, "-")}-${meta.gitSha.slice(0, 7)}`;
      const existing = await listUpdates(appPackage);
      const duplicate = existing.find(record => record.id === id);
      const target = updateDirectory(appPackage, id);
      if (duplicate && (await FileSystem.getInfoAsync(target + "/serve-index.json")).exists) {
        if (!archiveName || duplicate.archiveName) return duplicate;
        const named = { ...duplicate, archiveName };
        await saveRecords(appPackage, existing.map(item => item.id === id ? named : item));
        return named;
      }
      const previous = existing.filter(record => record.id !== id);
      let unpinnedSlots = MAX_UNPINNED_UPDATES - (duplicate?.pinned ? 0 : 1);
      const kept = previous.filter(item => item.pinned || unpinnedSlots-- > 0);
      const keptIds = new Set(kept.map(item => item.id));
      const record: UpdateRecord = {
        id, meta, size, archiveName, installedAt: now.toISOString(),
        active: duplicate?.active === true || !kept.some(item => item.active),
        pinned: duplicate?.pinned ?? false,
      };
      await FileSystem.makeDirectoryAsync(appDirectory(appPackage), { intermediates: true });
      await FileSystem.deleteAsync(target, { idempotent: true });
      await FileSystem.moveAsync({ from: source, to: target });
      try {
        await saveRecords(appPackage, [record, ...kept]);
      } catch (error) {
        await FileSystem.deleteAsync(target, { idempotent: true });
        throw error;
      }
      for (const old of previous) {
        if (!keptIds.has(old.id)) await removeFiles(appPackage, old);
      }
      return record;
    });
  } finally {
    await FileSystem.deleteAsync(stage, { idempotent: true });
  }
}

export function setActive(appPackage: string, id: string): Promise<UpdateRecord[]> {
  return serial(async () => {
    const records = await listUpdates(appPackage);
    if (!records.some(record => record.id === id)) throw new Error("This bundle has been deleted");
    const next = records.map(record => ({ ...record, active: record.id === id }));
    await saveRecords(appPackage, next);
    return next;
  });
}

export function setPinned(appPackage: string, id: string, pinned: boolean): Promise<UpdateRecord[]> {
  return serial(async () => {
    const records = await listUpdates(appPackage);
    if (!records.some(record => record.id === id)) throw new Error("This bundle has been deleted");
    const next = records.map(record => record.id === id ? { ...record, pinned } : record);
    await saveRecords(appPackage, next);
    return next;
  });
}

export function deleteUpdate(appPackage: string, id: string): Promise<UpdateRecord[]> {
  return serial(async () => {
    const records = await listUpdates(appPackage);
    const removed = records.find(record => record.id === id);
    if (!removed) return records;
    const next = records.filter(record => record.id !== id);
    if (removed.active && next[0]) next[0] = { ...next[0], active: true };
    await saveRecords(appPackage, next);
    await removeFiles(appPackage, removed);
    return next;
  });
}
