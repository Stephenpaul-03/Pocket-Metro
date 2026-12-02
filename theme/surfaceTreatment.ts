import type { MD3Theme } from "react-native-paper";

type SurfaceTheme = Pick<MD3Theme, "dark" | "colors"> & { expressive?: boolean };

/** Light Expressive buttons sit on the same bright surface as cards. */
export function tonalButtonSurface(theme: SurfaceTheme, fallback = theme.colors.surfaceVariant): string {
  return theme.expressive && !theme.dark ? theme.colors.surface : fallback;
}
