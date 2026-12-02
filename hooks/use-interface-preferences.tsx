import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";

type Preferences = {
  animationsEnabled: boolean;
  tabletNavigationSide: "left" | "right";
};
const defaults: Preferences = { animationsEnabled: true, tabletNavigationSide: "left" };
const key = "interface.preferences.v1";
const Context = React.createContext<{
  preferences: Preferences;
  isHydrated: boolean;
  update: (value: Partial<Preferences>) => void;
} | null>(null);

export function InterfacePreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = React.useState(defaults);
  const [isHydrated, setHydrated] = React.useState(false);
  React.useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (!raw || !mounted) return;
      const value = JSON.parse(raw);
      if (!value || typeof value !== "object") return;
      setPreferences({
        animationsEnabled: value.animationsEnabled !== false,
        tabletNavigationSide: value.tabletNavigationSide === "right" ? "right" : "left",
      });
    }).catch(() => {}).finally(() => { if (mounted) setHydrated(true); });
    return () => { mounted = false; };
  }, []);
  React.useEffect(() => {
    if (!isHydrated) return;
    const timer = setTimeout(() => { void AsyncStorage.setItem(key, JSON.stringify(preferences)).catch(() => {}); }, 150);
    return () => clearTimeout(timer);
  }, [isHydrated, preferences]);
  const update = React.useCallback((value: Partial<Preferences>) => setPreferences(previous => ({ ...previous, ...value })), []);
  return <Context.Provider value={{ preferences, isHydrated, update }}>{children}</Context.Provider>;
}
export function useInterfacePreferences() {
  const value = React.useContext(Context);
  if (!value) throw new Error("InterfacePreferencesProvider is required");
  return value;
}
