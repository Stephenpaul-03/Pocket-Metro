import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { AppState, Image, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Icon, useTheme } from "react-native-paper";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdaptiveDataList } from "@/components/AdaptiveDataList";
import { ContentCard } from "@/components/ContentCard";
import { DesignText as Text } from "@/components/DesignText";
import { EmptyState } from "@/components/EmptyStates";
import { SearchablePicker } from "@/components/SearchablePicker";
import { StatusBadge } from "@/components/StatusBadge";
import { AlertModal } from "@/components/alert/AlertModal";
import { PermissionRequestModal } from "@/components/alert/PermissionRequestModal";
import { toast } from "@/components/toast/ToastProvider";
import PocketMetro, { type DebuggableApp } from "@/modules/pocket-metro-server";
import { deleteUpdate, installUpdate, listUpdates, setActive, setPinned, shortSha, updateDirectory, updateName, type UpdateRecord } from "@/src/updates";

import { ServerConsole } from "./ServerConsole";

const SELECTED_APP = "pocket-metro.selected-app";
const NOTIFICATION_PROMPT = "pocket-metro.notification-prompt";
const PORT = 8081;
const bundleLocation = (packageName: string) => `pocket-metro.bundle-location.${packageName}`;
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

export function HomeScreen({ launchRevealed }: { launchRevealed: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [apps, setApps] = React.useState<DebuggableApp[]>([]);
  const [selectionReady, setSelectionReady] = React.useState(false);
  const [selectedPackage, setSelectedPackage] = React.useState<string | null>(null);
  const [updates, setUpdates] = React.useState<UpdateRecord[] | "failed" | null>(null);
  const [appPickerOpen, setAppPickerOpen] = React.useState(false);
  const [progress, setProgress] = React.useState<string | null>(null);
  const [mismatch, setMismatch] = React.useState<Mismatch | null>(null);
  const [permission, setPermission] = React.useState<((value: boolean) => void) | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<PendingDelete | null>(null);
  const [server, setServer] = React.useState(() => PocketMetro.getState());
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
    setUpdates(null);
    if (selectedPackage) void listUpdates(selectedPackage).then(records => {
      if (current) setUpdates(records);
    }).catch(error => {
      if (current) {
        setUpdates("failed");
        toast.error(String(error));
      }
    });
    return () => { current = false; };
  }, [selectedPackage]);

  const app = apps.find(item => item.packageName === selectedPackage);
  const bundlesReady = selectionReady && (!app || updates !== null);
  const visibleUpdates = (Array.isArray(updates) ? updates : [])
    .filter(record => pendingDelete?.app.packageName !== selectedPackage || pendingDelete.record.id !== record.id)
    .sort((left, right) => Number(Boolean(right.pinned)) - Number(Boolean(left.pinned)));
  const hasBundles = app !== undefined && visibleUpdates.length > 0;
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
    setUpdates(null);
    setSelectedPackage(packageName);
    void AsyncStorage.setItem(SELECTED_APP, packageName).catch(error => toast.error(String(error)));
  }

  function addUpdate(target: DebuggableApp) {
    run("Picking a zip…", async () => {
      const key = bundleLocation(target.packageName);
      const picked = await PocketMetro.pickBundle(await AsyncStorage.getItem(key).catch(() => null));
      if (!picked) return;
      void AsyncStorage.setItem(key, picked.uri).catch(() => {});
      setProgress("Installing bundle…");
      const previousServer = PocketMetro.getState();
      const result = await installUpdate(picked.uri, target.packageName, builtFor =>
        new Promise(resolve => setMismatch({ builtFor, selected: target.label, resolve })), picked.name);
      if (!result) return;
      await applyUpdates(target, await listUpdates(target.packageName), previousServer);
      toast.success("Bundle installed");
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
    run("Switching bundle…", async () => {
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

  function requestDelete(target: DebuggableApp, record: UpdateRecord) {
    if (pendingDeleteRef.current || busy.current) return;
    showDelete({ app: target, record });
    toast.show("Bundle deleted", "success", undefined, {
      action: { label: "Undo", onPress: () => showDelete(null) },
      onDismiss: confirmDelete,
    });
  }

  function confirmDelete() {
    const pending = pendingDeleteRef.current;
    if (!pending) return;
    const { app: target, record } = pending;
    showDelete(null);
    run("Deleting bundle…", async () => {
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
        <ContentCard title="Debug app" icon="cellphone-information">
          <DebugAppSelector app={app} onPress={() => setAppPickerOpen(true)} disabled={blocked} />
        </ContentCard>
        <View style={styles.middle}>
          <ContentCard style={styles.bundles} title="Bundles" icon="package-variant-closed"
            action={{ label: "Add bundle", disabled: !app || blocked || !bundlesReady, onPress: () => { if (app) addUpdate(app); } }}>
            <ScrollView keyboardShouldPersistTaps="handled"
              contentContainerStyle={hasBundles ? undefined : styles.emptyBody}>
              {launchRevealed && bundlesReady && (hasBundles ? (
                <AdaptiveDataList rows={visibleUpdates} columns={updateColumns} getKey={record => record.id}
                  compact={{
                    detail: record => `${record.meta.branch ?? "unknown"} · ${shortSha(record)} · ${relativeTime(record.installedAt)}`,
                    badges: record => <>
                      {record.active ? <StatusBadge label="Active" tone="success" /> : null}
                      {record.pinned ? <StatusBadge label="Pinned" tone="accent" /> : null}
                    </>,
                    selected: record => record.active,
                    onPress: record => activate(app, record),
                    disabled: blocked,
                    staggerOnMount: true,
                  }}
                  rowActions={record => [
                    { key: "active", label: "Make active", icon: "check-circle-outline",
                      disabled: blocked || record.active, onPress: () => activate(app, record) },
                    { key: "pin", label: record.pinned ? "Unpin bundle" : "Pin bundle",
                      icon: record.pinned ? "pin-off-outline" : "pin-outline", disabled: blocked,
                      onPress: () => togglePin(app, record) },
                    { key: "delete", label: "Delete bundle", icon: "delete-outline", disabled: blocked,
                      onPress: () => requestDelete(app, record) },
                  ]} />
              ) : (
                <Animated.View entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)} style={styles.emptyBody}>
                  {app && updates === "failed" ? (
                    <EmptyState icon="alert-circle-outline" title="Couldn’t load bundles" subtitle="Bundle storage could not be read." />
                  ) : (
                    <EmptyState icon="package-variant-closed" title="No bundles"
                      subtitle={app ? "Import an Expo export ZIP." : "Choose a debug app to import bundles."}
                      actionLabel={app ? "Add bundle" : "Choose debug app"} actionIcon={app ? "plus" : "cellphone"}
                      actionDisabled={blocked} onAction={() => { if (app) addUpdate(app); else setAppPickerOpen(true); }} />
                  )}
                </Animated.View>
              ))}
            </ScrollView>
          </ContentCard>
          <ServerConsole style={styles.output} />
        </View>
      </View>
      <View style={[styles.dock, { paddingBottom: insets.bottom }]}>
        <View style={[styles.status, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
          {progress ? <ActivityIndicator size={14} /> : <View style={[styles.indicator, {
            backgroundColor: server.running ? (theme.dark ? "#65CF96" : "#26794B") : theme.colors.outline,
          }]} />}
          <Text numberOfLines={1} accessibilityLiveRegion="polite" style={{ flex: 1 }}>
            {status}{!progress && server.running && servedApp ? ` · ${servedApp.label}` : ""}
          </Text>
        </View>
        <View style={styles.actions}>
          <Button mode="contained" icon={canStop ? "stop" : "server"} style={styles.control} contentStyle={styles.button}
            disabled={Boolean(progress) || (!canStop && (!app || !active || blocked))}
            onPress={() => {
              if (canStop) run("Stopping server…", async () => { await PocketMetro.stop(); });
              else if (app && active) serve(app, active);
            }}>{canStop ? "Stop" : "Serve"}</Button>
          <Button mode="contained" icon="open-in-new" style={styles.control} contentStyle={styles.button} disabled={blocked || !servingSelection}
            onPress={() => { if (app && active) openApp(app, active); }}>Open</Button>
        </View>
      </View>
      <SearchablePicker visible={appPickerOpen} title="Debug app" value={app?.packageName ?? null}
        options={apps.map(item => ({
          key: item.packageName, label: `${item.label}
${item.packageName}`,
          iconUri: debugAppIconUri(item),
        }))}
        onChange={selectApp} onDismiss={() => setAppPickerOpen(false)} searchPlaceholder="Search debug apps" />
      <AlertModal isOpen={mismatch !== null} title="Bundle is for a different app"
        message={mismatch ? `This bundle was built for ${mismatch.builtFor}, but you picked ${mismatch.selected}. Continue anyway?` : undefined}
        confirmLabel="Swipe to confirm" confirmMode="slide" onConfirm={() => resolveMismatch(true)} onCancel={() => resolveMismatch(false)} />
      <PermissionRequestModal isOpen={permission !== null} title="Server notification"
        message="Allow notifications to see what is serving and stop the server from the notification shade."
        primaryLabel="Allow" secondaryLabel="Skip" onPrimary={() => finishPermission(true)} onSecondary={() => finishPermission(false)} />
    </View>
  );
}

function debugAppIconUri(app: DebuggableApp) {
  return app.iconBase64 ? `data:image/png;base64,${app.iconBase64}` : undefined;
}

function DebugAppSelector({ app, disabled, onPress }: { app?: DebuggableApp; disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const iconUri = app && debugAppIconUri(app);
  const label = app?.label ?? "Choose app";
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Debug app, ${label}`} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.field, (disabled || pressed) && styles.dimmed]}>
      {iconUri ? <Image source={{ uri: iconUri }} style={styles.appIcon} accessible={false} />
        : app ? <Icon source="cellphone" size={24} color={colors.onSurfaceVariant} /> : null}
      <Text numberOfLines={1} ellipsizeMode="middle" style={styles.appLabel}>{label}</Text>
      <Icon source="chevron-down" size={18} color={colors.onSurfaceVariant} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { flex: 1, width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 6, gap: 12 },
  middle: { flex: 1, minHeight: 0, gap: 12 },
  bundles: { flex: 3, minHeight: 0 },
  output: { flex: 2, minHeight: 0 },
  emptyBody: { flexGrow: 1, justifyContent: "center" },
  dock: { width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 8, gap: 8 },
  status: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderWidth: 1 },
  indicator: { width: 9, height: 9 },
  actions: { flexDirection: "row", gap: 8 },
  control: { flex: 1, minWidth: 0 },
  field: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, minHeight: 48 },
  dimmed: { opacity: 0.55 },
  appIcon: { width: 24, height: 24 },
  appLabel: { flex: 1 },
  button: { minHeight: 44 },
});
