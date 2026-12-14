import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { AppState, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Icon, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdaptiveDataList } from "@/components/AdaptiveDataList";
import { ContentCard } from "@/components/ContentCard";
import { DesignText as Text } from "@/components/DesignText";
import { EmptyState } from "@/components/EmptyStates";
import { SearchablePicker } from "@/components/SearchablePicker";
import { SectionLabel } from "@/components/SectionLabel";
import { AlertModal } from "@/components/alert/AlertModal";
import { PermissionRequestModal } from "@/components/alert/PermissionRequestModal";
import { UndoSnackbar } from "@/components/feedback/UndoSnackbar";
import { toast } from "@/components/toast/ToastProvider";
import PocketMetro, { type DebuggableApp } from "@/modules/pocket-metro-server";
import { deleteUpdate, installUpdate, listUpdates, setActive, setPinned, shortSha, updateDirectory, updateName, type UpdateRecord } from "@/src/updates";

import { ServerConsole } from "./ServerConsole";

const SELECTED_APP = "pocket-metro.selected-app";
const NOTIFICATION_PROMPT = "pocket-metro.notification-prompt";
const PORT = 8081;
const bundleLocation = (packageName: string) => `pocket-metro.bundle-location.${packageName}`;
const LOG_BUTTON_HEIGHT = 44;
const updateColumns = [{ key: "name", label: "Bundle", value: updateName }] as const;

function relativeTime(isoDate: string) {
  const elapsed = Math.max(0, Date.now() - Date.parse(isoDate));
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

type PendingDelete = { app: DebuggableApp; record: UpdateRecord };
type Mismatch = { builtFor: string; selected: string; resolve: (accepted: boolean) => void };

export function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [apps, setApps] = React.useState<DebuggableApp[]>([]);
  const [selectionReady, setSelectionReady] = React.useState(false);
  const [selectedPackage, setSelectedPackage] = React.useState<string | null>(null);
  const [updates, setUpdates] = React.useState<UpdateRecord[]>([]);
  const [picker, setPicker] = React.useState<"app" | "bundle" | null>(null);
  const [progress, setProgress] = React.useState<string | null>(null);
  const [mismatch, setMismatch] = React.useState<Mismatch | null>(null);
  const [permission, setPermission] = React.useState<((value: boolean) => void) | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<PendingDelete | null>(null);
  const [server, setServer] = React.useState(() => PocketMetro.getState());
  const [logOpen, setLogOpen] = React.useState(false);
  const [dockHeight, setDockHeight] = React.useState(0);
  const closeLog = React.useCallback(() => setLogOpen(false), []);
  const busy = React.useRef(false);
  const pendingDeleteRef = React.useRef<PendingDelete | null>(null);

  React.useEffect(() => {
    let mounted = true;
    const refreshApps = () => PocketMetro.listDebuggableApps().then(next => {
      if (mounted) setApps(next);
    }).catch(error => { if (mounted) toast.error(String(error)); });

    void Promise.all([refreshApps(), AsyncStorage.getItem(SELECTED_APP)]).then(([, saved]) => {
      if (mounted) setSelectedPackage(saved);
    }).catch(error => { if (mounted) toast.error(String(error)); }).finally(() => {
      if (mounted) setSelectionReady(true);
    });
    const appListener = AppState.addEventListener("change", state => {
      if (state === "active") {
        setServer(PocketMetro.getState());
        void refreshApps();
      }
    });
    const serverListener = PocketMetro.addListener("onStateChange", setServer);
    return () => {
      mounted = false;
      appListener.remove();
      serverListener.remove();
    };
  }, []);

  React.useEffect(() => {
    let current = true;
    setUpdates([]);
    if (selectedPackage) void listUpdates(selectedPackage).then(records => {
      if (current) setUpdates(records);
    }).catch(error => { if (current) toast.error(String(error)); });
    return () => { current = false; };
  }, [selectedPackage]);

  const app = apps.find(item => item.packageName === selectedPackage);
  const visibleUpdates = updates
    .filter(record => pendingDelete?.app.packageName !== selectedPackage || pendingDelete.record.id !== record.id)
    .sort((left, right) => Number(Boolean(right.pinned)) - Number(Boolean(left.pinned)));
  const active = visibleUpdates.find(record => record.active);
  const blocked = !selectionReady || progress !== null || pendingDelete !== null;

  function run(message: string, task: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setProgress(message);
    void task().catch(error => toast.error(error instanceof Error ? error.message : String(error))).finally(() => {
      busy.current = false;
      setProgress(null);
    });
  }

  function selectApp(packageName: string) {
    if (packageName === selectedPackage) return;
    setUpdates([]);
    setSelectedPackage(packageName);
    void AsyncStorage.setItem(SELECTED_APP, packageName).catch(error => toast.error(String(error)));
  }

  function addUpdate(target: DebuggableApp) {
    run("Picking a zip…", async () => {
      const key = bundleLocation(target.packageName);
      const picked = await PocketMetro.pickBundle(await AsyncStorage.getItem(key).catch(() => null));
      if (!picked) return;
      void AsyncStorage.setItem(key, picked.uri).catch(() => {});
      setProgress("Installing update…");
      const previousServer = PocketMetro.getState();
      const result = await installUpdate(picked.uri, target.packageName, builtFor =>
        new Promise(resolve => setMismatch({ builtFor, selected: target.label, resolve })), picked.name);
      if (!result) return;
      await applyUpdates(target, await listUpdates(target.packageName), previousServer);
      toast.success("Update installed");
    });
  }

  function resolveMismatch(accepted: boolean) {
    mismatch?.resolve(accepted);
    setMismatch(null);
  }

  async function applyUpdates(target: DebuggableApp, next: UpdateRecord[], previousServer: ReturnType<typeof PocketMetro.getState>) {
    setUpdates(next);
    const nextActive = next.find(record => record.active);
    if (previousServer.running && previousServer.packageName === target.packageName && nextActive && nextActive.id !== previousServer.updateId) {
      await PocketMetro.start(updateDirectory(target.packageName, nextActive.id), previousServer.port ?? PORT, target.label);
    }
  }

  function activate(target: DebuggableApp, record: UpdateRecord) {
    if (record.active) return;
    run("Switching update…", async () => {
      const previousServer = PocketMetro.getState();
      const next = await setActive(target.packageName, record.id);
      await applyUpdates(target, next, previousServer);
    });
  }

  function togglePin(target: DebuggableApp, record: UpdateRecord) {
    run(record.pinned ? "Unpinning bundle…" : "Pinning bundle…", async () => {
      setUpdates(await setPinned(target.packageName, record.id, !record.pinned));
    });
  }

  function showDelete(next: PendingDelete | null) {
    pendingDeleteRef.current = next;
    setPendingDelete(next);
  }

  function confirmDelete() {
    const pending = pendingDeleteRef.current;
    if (!pending) return;
    const { app: target, record } = pending;
    showDelete(null);
    run("Deleting update…", async () => {
      const previousServer = PocketMetro.getState();
      const next = await deleteUpdate(target.packageName, record.id);
      await applyUpdates(target, next, previousServer);
    });
  }

  async function requestNotifications() {
    if (Number(Platform.Version) < 33 || await AsyncStorage.getItem(NOTIFICATION_PROMPT)) return;
    const name = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
    if (!await PermissionsAndroid.check(name)) {
      const accepted = await new Promise<boolean>(resolve => setPermission(() => resolve));
      if (accepted) await PermissionsAndroid.request(name);
    }
    await AsyncStorage.setItem(NOTIFICATION_PROMPT, "1");
  }

  function finishPermission(accepted: boolean) {
    permission?.(accepted);
    setPermission(null);
  }

  function serve(target: DebuggableApp, record: UpdateRecord) {
    run("Starting server…", async () => {
      await requestNotifications();
      await PocketMetro.start(updateDirectory(target.packageName, record.id), PORT, target.label);
    });
  }

  function openApp(target: DebuggableApp, record: UpdateRecord) {
    run("Opening app…", async () => {
      const current = PocketMetro.getState();
      if (!current.running || current.port == null || current.packageName !== target.packageName ||
        current.updateId !== record.id) throw new Error("Serve this bundle before opening the app.");
      const url = `http://127.0.0.1:${current.port}`;
      if (record.meta.scheme) {
        const link = `${record.meta.scheme}://expo-development-client/?url=${encodeURIComponent(url)}`;
        try {
          await PocketMetro.openUrl(link, target.packageName);
          return;
        } catch {
          // The installed debug app can register a different scheme.
        }
      }
      toast.info(`In the dev launcher, enter ${url}`);
      await PocketMetro.launchApp(target.packageName);
    });
  }

  const servingSelection = server.running && server.packageName === selectedPackage && server.updateId === active?.id;
  const canStop = server.running && (servingSelection || !app || !active);
  const status = progress ?? (server.running ? `Serving on :${server.port}` : "Server stopped");
  const servedApp = apps.find(item => item.packageName === server.packageName);
  return (
    <View style={styles.screen}>
      <View style={styles.main}>
        <View style={styles.actions}>
          <SelectionField label="Debug app" value={app?.label ?? "Choose app"} onPress={() => setPicker("app")} disabled={blocked} />
          <SelectionField label="Bundle" value={active ? updateName(active) : "Choose bundle"} onPress={() => setPicker("bundle")}
            disabled={blocked || !visibleUpdates.length} />
        </View>
        <ContentCard style={styles.updates}>
          <View style={styles.cardHeader}>
            <SectionLabel label="Updates" />
            <Button compact disabled={!app || blocked} onPress={() => { if (app) addUpdate(app); }}>Add update</Button>
          </View>
          <ScrollView style={styles.updateScroll} keyboardShouldPersistTaps="handled">
          {visibleUpdates.length && app ? (
            <AdaptiveDataList rows={visibleUpdates} columns={updateColumns} getKey={record => record.id}
              compact={{
                detail: record => `${record.meta.branch ?? "unknown"} · ${shortSha(record)} · ${relativeTime(record.installedAt)}`,
                badge: record => [record.active && "Active", record.pinned && "Pinned"].filter(Boolean).join(" · ") || undefined,
                selected: record => record.active,
                onPress: record => activate(app, record),
                disabled: blocked,
              }}
              rowActions={record => [
                { key: "active", label: "Make active", icon: "check-circle-outline",
                  disabled: blocked || record.active, onPress: () => activate(app, record) },
                { key: "pin", label: record.pinned ? "Unpin bundle" : "Pin bundle",
                  icon: record.pinned ? "pin-off-outline" : "pin-outline", disabled: blocked,
                  onPress: () => togglePin(app, record) },
                { key: "delete", label: "Delete bundle", icon: "delete-outline", disabled: blocked,
                  onPress: () => showDelete({ app, record }) },
              ]} />
          ) : <EmptyState icon="package-variant" title="No updates" subtitle={app ? "Add an export zip to get started." : "Choose a debug app to see its updates."} />}
          </ScrollView>
        </ContentCard>
      </View>
      <View onLayout={event => setDockHeight(event.nativeEvent.layout.height)} style={[styles.dock, { paddingBottom: insets.bottom }]}>
        <View style={[styles.status, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant }]}>
          {progress ? <ActivityIndicator size={14} /> : <View style={[styles.indicator, {
            backgroundColor: server.running ? (theme.dark ? "#65CF96" : "#26794B") : theme.colors.outline,
          }]} />}
          <Text numberOfLines={1} accessibilityLiveRegion="polite" style={{ flex: 1 }}>
            {status}{!progress && server.running && servedApp ? ` · ${servedApp.label}` : ""}
          </Text>
        </View>
        <View style={styles.actions}>
          <Button mode="contained" style={styles.control} contentStyle={styles.button}
            disabled={Boolean(progress) || (!canStop && (!app || !active || blocked))}
            onPress={() => {
              if (canStop) run("Stopping server…", async () => { await PocketMetro.stop(); });
              else if (app && active) serve(app, active);
            }}>{canStop ? "Stop" : "Serve"}</Button>
          <Button mode="outlined" style={styles.control} contentStyle={styles.button} disabled={blocked || !servingSelection}
            onPress={() => { if (app && active) openApp(app, active); }}>Open</Button>
        </View>
        <Button mode="outlined" contentStyle={{ height: LOG_BUTTON_HEIGHT }}
          icon={logOpen ? "chevron-up" : "chevron-down"} accessibilityState={{ expanded: logOpen }}
          onPress={() => setLogOpen(open => !open)}>Server log</Button>
      </View>
      <ServerConsole open={logOpen} close={closeLog} bottom={dockHeight} toggleHeight={insets.bottom + LOG_BUTTON_HEIGHT} />
      <SearchablePicker visible={picker === "app"} title="Debug app" value={app?.packageName ?? null}
        options={apps.map(item => ({
          key: item.packageName, label: `${item.label}
${item.packageName}`,
          iconUri: item.iconBase64 ? `data:image/png;base64,${item.iconBase64}` : undefined,
        }))}
        onChange={selectApp} onDismiss={() => setPicker(null)} searchPlaceholder="Search debug apps" />
      <SearchablePicker visible={picker === "bundle"} title="Bundle" value={active?.id ?? null}
        options={visibleUpdates.map(item => ({ key: item.id, label: updateName(item) }))}
        onChange={id => { const record = visibleUpdates.find(item => item.id === id); if (app && record) activate(app, record); }}
        onDismiss={() => setPicker(null)} searchPlaceholder="Search bundles" />
      <AlertModal isOpen={mismatch !== null} title="Update is for a different app"
        message={mismatch ? `This update was built for ${mismatch.builtFor}, but you picked ${mismatch.selected}. Continue anyway?` : undefined}
        confirmLabel="Swipe to confirm" confirmMode="slide" onConfirm={() => resolveMismatch(true)} onCancel={() => resolveMismatch(false)} />
      <PermissionRequestModal isOpen={permission !== null} title="Server notification"
        message="Allow notifications to see what is serving and stop the server from the notification shade."
        primaryLabel="Allow" secondaryLabel="Skip" onPrimary={() => finishPermission(true)} onSecondary={() => finishPermission(false)} />
      <UndoSnackbar visible={pendingDelete !== null} message="Bundle deleted" bottomOffset={insets.bottom + 100}
        onUndo={() => showDelete(null)} onDismiss={confirmDelete} />
    </View>
  );
}

function SelectionField({ label, value, disabled, onPress }: { label: string; value: string; disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return <View style={styles.control}>
    <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value}`} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress} style={[styles.field, {
        opacity: disabled ? 0.55 : 1, backgroundColor: colors.surface, borderColor: colors.outlineVariant,
      }]}>
      <Text numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1 }}>{value}</Text>
      <Icon source="chevron-down" size={18} color={colors.onSurfaceVariant} />
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { flex: 1, width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  updates: { flexShrink: 1, minHeight: 0, padding: 12, gap: 4 },
  updateScroll: { flexGrow: 0, flexShrink: 1 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dock: { width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 8, gap: 8 },
  status: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth, borderRadius: 12 },
  indicator: { width: 9, height: 9, borderRadius: 5 },
  actions: { flexDirection: "row", gap: 8 },
  control: { flex: 1, minWidth: 0, gap: 5 },
  field: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, minHeight: 44,
    borderWidth: 1, borderRadius: 12 },
  button: { minHeight: 44 },
});
