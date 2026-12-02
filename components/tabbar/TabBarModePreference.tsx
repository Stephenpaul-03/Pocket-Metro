import { useInterfacePreferences } from "@/hooks/use-interface-preferences";
export function useTabBarModePreference() {
  const { preferences, isHydrated, update } = useInterfacePreferences();
  return {
    tabBarMode: "basic" as const,
    tabBarEnabled: true,
    tabletNavigationSide: preferences.tabletNavigationSide,
    isHydrated,
    setTabletNavigationSide: (tabletNavigationSide: "left" | "right") => update({ tabletNavigationSide }),
  };
}
