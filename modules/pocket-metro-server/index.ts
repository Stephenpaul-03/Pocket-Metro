import { requireNativeModule } from "expo";

export type DebuggableApp = {
  packageName: string;
  label: string;
  versionName: string | null;
  iconBase64?: string | null;
};

export type ServerState = { running: boolean; port: number | null; updateId: string | null; packageName: string | null };
export type ServerLogEntry = { id: number; time: number; level: "INFO" | "WARN" | "ERROR" | "LOG"; message: string };
export type PickedBundle = { uri: string; name: string };

interface PocketMetroModule {
  addListener(event: "onStateChange", listener: (state: ServerState) => void): { remove(): void };
  start(updateDir: string, port: number, appLabel: string): Promise<ServerState>;
  stop(): Promise<void>;
  isRunning(): boolean;
  getState(): ServerState;
  getServerLog(): ServerLogEntry[];
  clearServerLog?(): void;
  pickBundle(initialUri: string | null): Promise<PickedBundle | null>;
  notificationsEnabled(): boolean;
  openNotificationSettings(): Promise<void>;
  listDebuggableApps(): Promise<DebuggableApp[]>;
  launchApp(packageName: string): Promise<void>;
  openUrl(url: string, packageName?: string): Promise<void>;
  unzip(sourceUri: string, destDir: string): Promise<number>;
}

export default requireNativeModule<PocketMetroModule>("PocketMetroServer");
