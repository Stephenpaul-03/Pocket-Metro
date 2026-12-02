import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import React from "react";
import { AppState, PermissionsAndroid, Platform, ScrollView, View } from "react-native";
import { ActivityIndicator, Button, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionRow } from "@/components/ActionRow";
import { AdaptiveDataList } from "@/components/AdaptiveDataList";
import { ContentCard } from "@/components/ContentCard";
import { DesignText as Text } from "@/components/DesignText";
import { EmptyState } from "@/components/EmptyStates";
import { SearchablePicker } from "@/components/SearchablePicker";
import { SectionLabel } from "@/components/SectionLabel";
import { AlertModal } from "@/components/alert/AlertModal";
import { PermissionRequestModal } from "@/components/alert/PermissionRequestModal";
import { UndoSnackbar } from "@/components/feedback/UndoSnackbar";
import { Page } from "@/components/layout/Page";
import { toast } from "@/components/toast/ToastProvider";
import PocketMetro, { type DebuggableApp, type RequestLogEntry } from "@/modules/pocket-metro-server";
import { deleteUpdate, installUpdate, listUpdates, setActive, setPinned, shortSha, updateDirectory, type UpdateRecord } from "@/src/updates";

const SELECTED_APP = "pocket-metro.selected-app";
const NOTIFICATION_PROMPT = "pocket-metro.notification-prompt";
const PORT = 8081;
const SERVER_URL = `http://127.0.0.1:${PORT}`;
const updateColumns = [{ key: "message", label: "Commit", value: (update: UpdateRecord) => update.meta.commitMessage ?? "Untitled update" }] as const;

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
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [progress, setProgress] = React.useState<string | null>(null);
  const [mismatch, setMismatch] = React.useState<Mismatch | null>(null);
  const [permission, setPermission] = React.useState<((value: boolean) => void) | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<PendingDelete | null>(null);
  const [server, setServer] = React.useState(() => PocketMetro.getState());
  const [launcherHint, setLauncherHint] = React.useState(false);
  const [logOpen, setLogOpen] = React.useState(false);
  const [requests, setRequests] = React.useState<RequestLogEntry[]>([]);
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

  React.useEffect(() => {
    if (!logOpen) return;
    const refresh = () => setRequests(PocketMetro.getRequestLog().reverse());
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => clearInterval(timer);
  }, [logOpen]);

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
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["application/zip", "application/octet-stream"],
        copyToCacheDirectory: false,
      });
      if (picked.canceled) return;
      setProgress("Installing update…");
      const previousServer = PocketMetro.getState();
      const result = await installUpdate(picked.assets[0].uri, target.packageName, builtFor =>
        new Promise(resolve => setMismatch({ builtFor, selected: target.label, resolve })));
      if (!result) return;
      await applyUpdates(target, await listUpdates(target.packageName), previousServer.updateId,
        previousServer.packageName === target.packageName);
      toast.success("Update installed");
    });
  }

  function resolveMismatch(accepted: boolean) {
    mismatch?.resolve(accepted);
    setMismatch(null);
  }

  async function applyUpdates(target: DebuggableApp, next: UpdateRecord[], runningId: string | null, sameApp: boolean) {
    setUpdates(next);
    const nextActive = next.find(record => record.active);
    if (sameApp && nextActive && nextActive.id !== runningId) {
      await PocketMetro.start(updateDirectory(target.packageName, nextActive.id), PORT, target.label);
    }
  }

  function activate(target: DebuggableApp, record: UpdateRecord) {
    if (record.active) return;
    run("Switching update…", async () => {
      const previousServer = PocketMetro.getState();
      const next = await setActive(target.packageName, record.id);
      await applyUpdates(target, next, previousServer.updateId, previousServer.packageName === target.packageName);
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
      await applyUpdates(target, next, previousServer.updateId, previousServer.packageName === target.packageName);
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
      setLauncherHint(false);
      await requestNotifications();
      await PocketMetro.start(updateDirectory(target.packageName, record.id), PORT, target.label);
      if (record.meta.scheme) {
        const link = `${record.meta.scheme}://expo-development-client/?url=${encodeURIComponent(SERVER_URL)}`;
        try {
          await PocketMetro.openUrl(link, target.packageName);
          return;
        } catch {
          // The installed debug build may register a different scheme.
        }
      }
      setLauncherHint(true);
      toast.info(`In the dev launcher, enter ${SERVER_URL}`);
      await PocketMetro.launchApp(target.packageName);
    });
  }

  const buttonLabel = server.running ? "Stop server" : app ? `Serve & open ${app.label}` : "Serve & open app";
  const servedSha = server.updateId?.split("-").at(-1);
  return (
    <>
      <Page bottomSpace={false}>
        <ContentCard>
          <SectionLabel label="Debug app" />
          <ActionRow theme={theme} icon="cellphone-cog" label={app?.label ?? "Choose a debug app"}
            description={app?.packageName ?? "Select an installed Android debug build"} disabled={blocked}
            onPress={() => setPickerOpen(true)} />
          <ActionRow theme={theme} icon="folder-zip-outline" label="Add update"
            description={app ? "Choose an Expo export zip" : "Choose a debug app first"} disabled={!app || blocked}
            onPress={app ? () => addUpdate(app) : undefined} />
        </ContentCard>
        <ContentCard>
          <SectionLabel label="Updates" />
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
        </ContentCard>
      </Page>
      <View style={{ width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20,
        paddingTop: 8, paddingBottom: insets.bottom, gap: 6, backgroundColor: theme.colors.background }}>
        {progress ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <ActivityIndicator size="small" /><Text accessibilityLiveRegion="polite">{progress}</Text>
          </View>
        ) : server.running ? (
          <Text accessibilityLiveRegion="polite" style={{ textAlign: "center" }}>Serving {servedSha} on :{server.port}</Text>
        ) : null}
        {launcherHint && server.running ? <Text variant="bodySmall" style={{ textAlign: "center" }}>
          In the dev launcher, enter {SERVER_URL}
        </Text> : null}
        <Button mode="contained" icon={server.running ? "stop-circle-outline" : "play"}
          contentStyle={{ minHeight: 54 }} disabled={Boolean(progress) || (!server.running && (!app || !active || blocked))}
          onPress={() => {
            if (server.running) run("Stopping server…", async () => { await PocketMetro.stop(); });
            else if (app && active) serve(app, active);
          }}>{buttonLabel}</Button>
        <Button mode="text" icon={logOpen ? "chevron-up" : "chevron-down"}
          accessibilityState={{ expanded: logOpen }} onPress={() => setLogOpen(!logOpen)}>Server log</Button>
        {logOpen ? (
          <ScrollView style={{ maxHeight: 160 }} accessibilityLabel="Recent server requests">
            {requests.length ? requests.map((request, index) => (
              <Text key={index} variant="bodySmall" selectable>{request.method} {request.path} · {request.status} · {request.ms} ms</Text>
            )) : <Text variant="bodySmall">No requests yet.</Text>}
          </ScrollView>
        ) : null}
      </View>
      <SearchablePicker visible={pickerOpen} title="Debug app" value={app?.packageName ?? null}
        options={apps.map(item => ({
          key: item.packageName, label: `${item.label}\n${item.packageName}`,
          iconUri: item.iconBase64 ? `data:image/png;base64,${item.iconBase64}` : undefined,
        }))}
        onChange={selectApp} onDismiss={() => setPickerOpen(false)} searchPlaceholder="Search debug apps" />
      <AlertModal isOpen={mismatch !== null} title="Update is for a different app"
        message={mismatch ? `This update was built for ${mismatch.builtFor}, but you picked ${mismatch.selected}. Continue anyway?` : undefined}
        confirmLabel="Continue" cancelLabel="Cancel" onConfirm={() => resolveMismatch(true)} onCancel={() => resolveMismatch(false)} />
      <PermissionRequestModal isOpen={permission !== null} title="Server notification"
        message="Allow notifications to see what is serving and stop the server from the notification shade."
        primaryLabel="Allow" secondaryLabel="Skip" onPrimary={() => finishPermission(true)} onSecondary={() => finishPermission(false)} />
      <UndoSnackbar visible={pendingDelete !== null} message="Bundle deleted" bottomOffset={insets.bottom + 100}
        onUndo={() => showDelete(null)} onDismiss={confirmDelete} />
    </>
  );
}
