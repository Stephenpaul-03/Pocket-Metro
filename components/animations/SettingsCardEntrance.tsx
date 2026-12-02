import React from "react";
import type { SharedValue } from "react-native-reanimated";
import { useManagementEntranceProgress } from "./ManagementEntranceItem";

const duration = 900;
const stagger = 60;

export const SettingsCardEntranceContext = React.createContext<{
  progress: SharedValue<number>;
  duration: number;
  stagger: number;
  indexFor: (key: string, count: number) => number;
} | null>(null);

/** One native timeline per route, shared by card shells and their rows. */
export function SettingsCardEntranceProvider({ children }: { children: React.ReactNode }) {
  const progress = useManagementEntranceProgress(duration);
  const nextIndex = React.useRef(0);
  const indices = React.useRef(new Map<string, number>());
  const indexFor = React.useCallback((key: string, count: number) => {
    const existing = indices.current.get(key);
    if (existing !== undefined) return existing;
    const index = nextIndex.current;
    nextIndex.current += count;
    indices.current.set(key, index);
    return index;
  }, []);
  const value = React.useMemo(() => ({ progress, duration, stagger, indexFor }), [progress, indexFor]);
  return <SettingsCardEntranceContext.Provider value={value}>{children}</SettingsCardEntranceContext.Provider>;
}
