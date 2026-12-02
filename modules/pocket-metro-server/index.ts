import { requireNativeModule } from "expo";

export type DebuggableApp = {
  packageName: string;
  label: string;
  versionName: string | null;
  iconBase64?: string | null;
};

export type ServerState = { running: boolean; port: number | null; updateId: string | null; packageName: string | null };
export type RequestLogEntry = { method: string; path: string; status: number; ms: number };

interface PocketMetroModule {
  addListener(event: "onStateChange", listener: (state: ServerState) => void): { remove(): void };
  start(updateDir: string, port: number, appLabel: string): Promise<ServerState>;
  stop(): Promise<void>;
  isRunning(): boolean;
  getState(): ServerState;
  getRequestLog(): RequestLogEntry[];
  notificationsEnabled(): boolean;
  openNotificationSettings(): Promise<void>;
  listDebuggableApps(): Promise<DebuggableApp[]>;
  launchApp(packageName: string): Promise<void>;
  openUrl(url: string, packageName?: string): Promise<void>;
  unzip(sourceUri: string, destDir: string): Promise<number>;
}

export default requireNativeModule<PocketMetroModule>("PocketMetroServer");
