/**
 * buildPaperTheme.ts
 *
 * Neutral-base + accent-only theming system for react-native-paper (MD3).
 *
 * Philosophy:
 *   - ALL surfaces, backgrounds, and text stay neutral across every theme.
 *   - ONLY accent slots (primary, secondary, tertiary + containers) change per theme.
 *   - Adding a new theme = add one entry to ACCENTS. Nothing else changes.
 *
 * Base surfaces (mode-level, not accent-level):
 *   - Light  → true white, cool-neutral. Reads like a printed page in daylight.
 *   - Dark   → deep charcoal, not black. Comfortable for long reading sessions.
 *   - Amoled → true black. Opt-in "true black" switch, only available in dark mode.
 *              Battery-friendly on OLED screens, maximum contrast for night reading.
 *
 * Aesthetic target: Linear / Raycast / Arc — premium minimal, NOT colorful fintech.
 * Quiet surfaces and a configurable accent for content-first apps.
 */

import color from "color";
import { Appearance } from "react-native";
import type { MD3Theme } from "react-native-paper";
import { MD3DarkTheme, MD3LightTheme } from "react-native-paper";
import { paperFonts } from "./typography";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

/** Stored user preference — "system" is resolved to light/dark at build time. */
export type ThemeMode = "light" | "dark" | "system";

/** Fully resolved mode, after "system" has been mapped to an actual scheme. */
export type ResolvedThemeMode = "light" | "dark";

export type ThemeId =
  | "slate"
  | "sakura"
  | "inkBlue"
  | "forest"
  | "mocha"
  | "mono"
  | "ocean"
  | "amethyst"
  | "gold"
  | "sage"
  | "terracotta"
  | "citrus";

/** Only accent slots are required per theme. */
export type AccentPalette = {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
};

/** Shared status colors for badges, messages, and controls. */
export type SemanticColors = {
  pending: string;
  success: string;
  failed: string;
};

export type ExtendedMD3Theme = MD3Theme & {
  expressive?: boolean;
  semantic: SemanticColors;
};

// ─────────────────────────────────────────────
// Neutral base surfaces  (CONSTANT across accent themes)
// ─────────────────────────────────────────────

type BaseSurfaces = {
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  inverseSurface: string;
  inverseOnSurface: string;
  shadow: string;
  scrim: string;
  elevationOverlay: string;
};

/**
 * Light — white cards on a cool-neutral page.
 * Separate page, card and control tones keep groups visible without shadows.
 */
const BASE_LIGHT: BaseSurfaces = {
  background: "#F2F2F5",
  onBackground: "#0A0A0B",
  surface: "#FFFFFF",
  onSurface: "#0A0A0B",
  surfaceVariant: "#ECECF0", // chips/input fills — cool light gray, not warm
  onSurfaceVariant: "#4A4A52",
  outline: "#9A9AA8",
  outlineVariant: "#DDDDE2",
  error: "#C0392B",
  onError: "#FFFFFF",
  errorContainer: "#FDECEA",
  onErrorContainer: "#7B1D1D",
  inverseSurface: "#16161A",
  inverseOnSurface: "#F1F3F5",
  shadow: "#000000",
  scrim: "#000000",
  elevationOverlay: "#6E7191",
};

/**
 * Dark — deep charcoal, not black.
 * Comfortable for long reading sessions; darker than before for a moodier,
 * more premium feel, while still remaining clearly distinct from amoled's
 * pure black.
 */
const BASE_DARK: BaseSurfaces = {
  background: "#121214",
  onBackground: "#EDEDED",
  surface: "#242428",
  onSurface: "#EDEDED",
  surfaceVariant: "#303036",
  onSurfaceVariant: "#A1A1A8",
  outline: "#525259",
  outlineVariant: "#3B3B43",
  error: "#F87171",
  onError: "#7F1D1D",
  errorContainer: "#991B1B",
  onErrorContainer: "#FEE2E2",
  inverseSurface: "#F4F4F5",
  inverseOnSurface: "#2A2A2E",
  shadow: "#000000",
  scrim: "#000000",
  elevationOverlay: "#FAFAFA",
};

/**
 * Amoled — true black.
 * Opt-in "true black" switch, only meaningful in dark mode. Battery-friendly
 * on OLED panels. Cards and controls retain distinct dark tones so grouping
 * remains visible against the pure-black page.
 */
const BASE_AMOLED: BaseSurfaces = {
  background: "#000000",
  onBackground: "#F2F2F2",
  surface: "#141416",
  onSurface: "#F2F2F2",
  surfaceVariant: "#222226",
  onSurfaceVariant: "#AAAAB2",
  outline: "#505058",
  outlineVariant: "#303036",
  error: "#F87171",
  onError: "#7F1D1D",
  errorContainer: "#5C1717",
  onErrorContainer: "#FEE2E2",
  inverseSurface: "#F4F4F5",
  inverseOnSurface: "#0D0D0D",
  shadow: "#000000",
  scrim: "#000000",
  elevationOverlay: "#FAFAFA",
};

// ─────────────────────────────────────────────
// Accent palettes  (ONLY these change per theme)
// ─────────────────────────────────────────────

/**
 * Each entry provides light + dark accent slots. Amoled reuses the dark
 * accent slots as-is — only base surfaces change for amoled, not accents.
 *
 * primary   → buttons, FAB, active tabs, focus rings
 * secondary → chips, secondary actions
 * tertiary  → graphs, highlights, badges (optional)
 *
 * Adding a new theme: add ACCENTS.myTheme = { light: {...}, dark: {...} }
 */
const ACCENTS: Record<ThemeId, { light: AccentPalette; dark: AccentPalette }> =
  {
    // ── Slate — Default ───────────────────────────
    // Cool blue-gray — nearly achromatic with a calming blue undertone.
    // The app's default: trustworthy, neutral, never competes with content.
    slate: {
      light: {
        primary: "#3F4C60",
        onPrimary: "#FFFFFF",
        primaryContainer: "#E2E7EF",
        onPrimaryContainer: "#1A2232",
        secondary: "#556070",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#DDE2EA",
        onSecondaryContainer: "#202C38",
        tertiary: "#6A7A8A",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#E8EDF2",
        onTertiaryContainer: "#2A3640",
      },
      dark: {
        primary: "#9AAABB",
        onPrimary: "#1A2232",
        primaryContainer: "#2A3340",
        onPrimaryContainer: "#E2E7EF",
        secondary: "#8A9CAC",
        onSecondary: "#202C38",
        secondaryContainer: "#223040",
        onSecondaryContainer: "#DDE2EA",
        tertiary: "#7A8C9C",
        onTertiary: "#2A3640",
        tertiaryContainer: "#1E2C38",
        onTertiaryContainer: "#E8EDF2",
      },
    },

    // ── Sakura — Warm ─────────────────────────────
    sakura: {
      light: {
        primary: "#9D5F6A",
        onPrimary: "#FFFFFF",
        primaryContainer: "#F5E0E3",
        onPrimaryContainer: "#5C2832",
        secondary: "#7D5259",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#EDD8DA",
        onSecondaryContainer: "#3D1F24",
        tertiary: "#8C6A6D",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#EFE0E1",
        onTertiaryContainer: "#4A2D2F",
      },
      dark: {
        primary: "#DEADB3",
        onPrimary: "#5C2832",
        primaryContainer: "#7A404A",
        onPrimaryContainer: "#FFD9DF",
        secondary: "#D4A8AE",
        onSecondary: "#3D1F24",
        secondaryContainer: "#5A3840",
        onSecondaryContainer: "#EDD8DA",
        tertiary: "#C8A8AA",
        onTertiary: "#4A2D2F",
        tertiaryContainer: "#624444",
        onTertiaryContainer: "#EFE0E1",
      },
    },

    // ── Ink Blue — Technical ──────────────────────
    inkBlue: {
      light: {
        primary: "#3730A3",
        onPrimary: "#FFFFFF",
        primaryContainer: "#E0E7FF",
        onPrimaryContainer: "#1E1A5E",
        secondary: "#4F46A3",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#E8E7F8",
        onSecondaryContainer: "#26234E",
        tertiary: "#6366A8",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#ECEEF9",
        onTertiaryContainer: "#2E2F58",
      },
      dark: {
        primary: "#A5B4FC",
        onPrimary: "#1E1A5E",
        primaryContainer: "#3730A3",
        onPrimaryContainer: "#E0E7FF",
        secondary: "#9FA3E8",
        onSecondary: "#26234E",
        secondaryContainer: "#38357A",
        onSecondaryContainer: "#E8E7F8",
        tertiary: "#A8AADF",
        onTertiary: "#2E2F58",
        tertiaryContainer: "#464888",
        onTertiaryContainer: "#ECEEF9",
      },
    },

    terracotta: {
      light: {
        primary: "#9C432C",
        onPrimary: "#FFFFFF",
        primaryContainer: "#FFDBD0",
        onPrimaryContainer: "#3B0900",
        secondary: "#77574D",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#FFDBD0",
        onSecondaryContainer: "#2C160F",
        tertiary: "#6C5D2F",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#F5E1A7",
        onTertiaryContainer: "#241B00",
      },
      dark: {
        primary: "#FFB59E",
        onPrimary: "#5F1504",
        primaryContainer: "#7D2D17",
        onPrimaryContainer: "#FFDBD0",
        secondary: "#E7BDB0",
        onSecondary: "#442A22",
        secondaryContainer: "#5D4037",
        onSecondaryContainer: "#FFDBD0",
        tertiary: "#D8C58D",
        onTertiary: "#3B2F05",
        tertiaryContainer: "#53451A",
        onTertiaryContainer: "#F5E1A7",
      },
    },
    citrus: {
      light: {
        primary: "#556500",
        onPrimary: "#FFFFFF",
        primaryContainer: "#D9ED89",
        onPrimaryContainer: "#181E00",
        secondary: "#5C6147",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#E1E6C5",
        onSecondaryContainer: "#191D0B",
        tertiary: "#3E6657",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#C0ECD9",
        onTertiaryContainer: "#002116",
      },
      dark: {
        primary: "#BDD16F",
        onPrimary: "#2B3400",
        primaryContainer: "#404D00",
        onPrimaryContainer: "#D9ED89",
        secondary: "#C5CAAA",
        onSecondary: "#2E331F",
        secondaryContainer: "#444A34",
        onSecondaryContainer: "#E1E6C5",
        tertiary: "#A5D0BE",
        onTertiary: "#0E382A",
        tertiaryContainer: "#275040",
        onTertiaryContainer: "#C0ECD9",
      },
    },
    sage: {
      light: {
        primary: "#006B5B",
        onPrimary: "#FFFFFF",
        primaryContainer: "#A2F2DC",
        onPrimaryContainer: "#00201A",
        secondary: "#3F6359",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#CDE8DF",
        onSecondaryContainer: "#0B2019",
        tertiary: "#426277",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#C5E7FF",
        onTertiaryContainer: "#001E2E",
      },
      dark: {
        primary: "#86D6C1",
        onPrimary: "#00382E",
        primaryContainer: "#005144",
        onPrimaryContainer: "#A2F2DC",
        secondary: "#B1CCC2",
        onSecondary: "#1D352D",
        secondaryContainer: "#334B44",
        onSecondaryContainer: "#CDE8DF",
        tertiary: "#AACBE2",
        onTertiary: "#103447",
        tertiaryContainer: "#294B5F",
        onTertiaryContainer: "#C5E7FF",
      },
    },

    // ── Forest — Natural ──────────────────────────
    forest: {
      light: {
        primary: "#1E4D3A",
        onPrimary: "#FFFFFF",
        primaryContainer: "#D0E8DF",
        onPrimaryContainer: "#082418",
        secondary: "#2E5C4A",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#D4EADF",
        onSecondaryContainer: "#0C2E1E",
        tertiary: "#3A6A52",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#D8EEE4",
        onTertiaryContainer: "#103424",
      },
      dark: {
        primary: "#70B898",
        onPrimary: "#082418",
        primaryContainer: "#183A2C",
        onPrimaryContainer: "#D0E8DF",
        secondary: "#80A898",
        onSecondary: "#0C2E1E",
        secondaryContainer: "#1C3028",
        onSecondaryContainer: "#D4EADF",
        tertiary: "#88B8A0",
        onTertiary: "#103424",
        tertiaryContainer: "#1A3020",
        onTertiaryContainer: "#D8EEE4",
      },
    },

    // ── Mocha — Cozy ──────────────────────────────
    mocha: {
      light: {
        primary: "#6B3F2A",
        onPrimary: "#FFFFFF",
        primaryContainer: "#EFE0D8",
        onPrimaryContainer: "#341606",
        secondary: "#7A5444",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#ECDDD6",
        onSecondaryContainer: "#2E1509",
        tertiary: "#8C6A52",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#F0E2D8",
        onTertiaryContainer: "#3A1F0D",
      },
      dark: {
        primary: "#D4A68A",
        onPrimary: "#341606",
        primaryContainer: "#4E2612",
        onPrimaryContainer: "#EFE0D8",
        secondary: "#C4957E",
        onSecondary: "#2E1509",
        secondaryContainer: "#3F2015",
        onSecondaryContainer: "#ECDDD6",
        tertiary: "#C8A48C",
        onTertiary: "#3A1F0D",
        tertiaryContainer: "#553524",
        onTertiaryContainer: "#F0E2D8",
      },
    },

    // ── Mono — Minimal ────────────────────────────
    mono: {
      light: {
        primary: "#0A0A0B",
        onPrimary: "#FFFFFF",
        primaryContainer: "#EBEBED",
        onPrimaryContainer: "#0A0A0B",
        secondary: "#3A3A3F",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#E4E4E8",
        onSecondaryContainer: "#1A1A1F",
        tertiary: "#6B6B72",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#F0F0F2",
        onTertiaryContainer: "#2A2A2F",
      },
      dark: {
        primary: "#FAFAFA",
        onPrimary: "#0A0A0B",
        primaryContainer: "#2A2A2D",
        onPrimaryContainer: "#FAFAFA",
        secondary: "#C4C4CC",
        onSecondary: "#0A0A0B",
        secondaryContainer: "#232328",
        onSecondaryContainer: "#E4E4E8",
        tertiary: "#909098",
        onTertiary: "#0A0A0B",
        tertiaryContainer: "#1E1E22",
        onTertiaryContainer: "#D0D0D8",
      },
    },

    // ── Ocean — Fresh ─────────────────────────────
    ocean: {
      light: {
        primary: "#0F5C78",
        onPrimary: "#FFFFFF",
        primaryContainer: "#CCE8F0",
        onPrimaryContainer: "#002E40",
        secondary: "#1A6880",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#CCEAF0",
        onSecondaryContainer: "#003040",
        tertiary: "#207088",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#C8E8EE",
        onTertiaryContainer: "#003848",
      },
      dark: {
        primary: "#68C0D8",
        onPrimary: "#002E40",
        primaryContainer: "#083848",
        onPrimaryContainer: "#CCE8F0",
        secondary: "#58B0C8",
        onSecondary: "#003040",
        secondaryContainer: "#063040",
        onSecondaryContainer: "#CCEAF0",
        tertiary: "#60B8D0",
        onTertiary: "#003848",
        tertiaryContainer: "#053040",
        onTertiaryContainer: "#C8E8EE",
      },
    },

    // ── Amethyst — Creative ───────────────────────
    amethyst: {
      light: {
        primary: "#6B4E9B",
        onPrimary: "#FFFFFF",
        primaryContainer: "#EDE5F8",
        onPrimaryContainer: "#2E1558",
        secondary: "#7A5E9A",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#EAE2F6",
        onSecondaryContainer: "#341A58",
        tertiary: "#8C70A8",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#F0EAF8",
        onTertiaryContainer: "#3C2460",
      },
      dark: {
        primary: "#B49AD8",
        onPrimary: "#2E1558",
        primaryContainer: "#3A2860",
        onPrimaryContainer: "#EDE5F8",
        secondary: "#A88EC8",
        onSecondary: "#341A58",
        secondaryContainer: "#2E2050",
        onSecondaryContainer: "#EAE2F6",
        tertiary: "#BEA8D8",
        onTertiary: "#3C2460",
        tertiaryContainer: "#261A44",
        onTertiaryContainer: "#F0EAF8",
      },
    },

    // ── Gold — Premium ────────────────────────────
    gold: {
      light: {
        primary: "#A67C3A",
        onPrimary: "#FFFFFF",
        primaryContainer: "#F5E9C8",
        onPrimaryContainer: "#3E2A00",
        secondary: "#8A6C2A",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#F0E2C2",
        onSecondaryContainer: "#3C2B00",
        tertiary: "#B8922A",
        onTertiary: "#FFFFFF",
        tertiaryContainer: "#F5E8C6",
        onTertiaryContainer: "#3F2D00",
      },
      dark: {
        primary: "#E8C99A",
        onPrimary: "#1A0F00",
        primaryContainer: "#3D2E08",
        onPrimaryContainer: "#F5E9C8",
        secondary: "#B08A3E",
        onSecondary: "#1A0F00",
        secondaryContainer: "#2E2006",
        onSecondaryContainer: "#F0E2C2",
        tertiary: "#C4A045",
        onTertiary: "#1A0F00",
        tertiaryContainer: "#332408",
        onTertiaryContainer: "#F5E8C6",
      },
    },
  };

// ─────────────────────────────────────────────
// Shared status colors
// ─────────────────────────────────────────────

const SEMANTIC_LIGHT: SemanticColors = {
  pending: "#D97706",
  success: "#15803D",
  failed: "#B91C1C",
};

const SEMANTIC_DARK: SemanticColors = {
  pending: "#FCD34D",
  success: "#86EFAC",
  failed: "#FCA5A5",
};

// ─────────────────────────────────────────────
// Elevation overlay builder
// ─────────────────────────────────────────────

/**
 * Dark/amoled: white overlay into dark surface → natural luminous lift.
 * Light mode: cool blue-gray tint overlay → airy depth, not muddy gray.
 */
function buildElevationColors(
  surfaceHex: string,
  overlayHex: string,
): MD3Theme["colors"]["elevation"] {
  const surface = color(surfaceHex);
  const overlay = color(overlayHex);
  return {
    level0: "transparent",
    level1: surface.mix(overlay, 0.05).rgb().string(),
    level2: surface.mix(overlay, 0.08).rgb().string(),
    level3: surface.mix(overlay, 0.11).rgb().string(),
    level4: surface.mix(overlay, 0.12).rgb().string(),
    level5: surface.mix(overlay, 0.14).rgb().string(),
  };
}

// ─────────────────────────────────────────────
// System mode resolution
// ─────────────────────────────────────────────

/**
 * Resolves a stored ThemeMode ("light" | "dark" | "system") to an actual
 * "light" | "dark" scheme, using the OS setting when mode is "system".
 * Falls back to "light" if the OS reports no preference.
 */
export function resolveThemeMode(
  mode: ThemeMode | undefined | null,
): ResolvedThemeMode {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  // "system" (or unset) → ask the OS
  return Appearance.getColorScheme() === "dark" ? "dark" : "light";
}

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

export type BuildPaperThemeInput = {
  themeId: ThemeId | undefined | null;
  mode: ThemeMode | undefined | null;
  /**
   * "True black" switch. Only takes effect when the resolved mode is "dark" —
   * ignored in light mode. Swaps the deep-charcoal dark base for pure #000000
   * (amoled) surfaces while keeping the same dark-mode accent colors.
   */
  trueBlack?: boolean;
};

export function buildPaperTheme(input: BuildPaperThemeInput): ExtendedMD3Theme {
  const resolvedMode = resolveThemeMode(input.mode);
  const themeId: ThemeId =
    input.themeId && input.themeId in ACCENTS ? input.themeId : "mono";
  const isDark = resolvedMode === "dark";
  const isAmoled = isDark && Boolean(input.trueBlack);

  const baseTheme: MD3Theme = isDark ? MD3DarkTheme : MD3LightTheme;
  const base = isAmoled ? BASE_AMOLED : isDark ? BASE_DARK : BASE_LIGHT;
  const accent = ACCENTS[themeId][isDark ? "dark" : "light"];
  const semantic = isDark ? SEMANTIC_DARK : SEMANTIC_LIGHT;

  const elevation = buildElevationColors(base.surface, base.elevationOverlay);

  const merged: MD3Theme["colors"] = {
    ...baseTheme.colors,

    primary: accent.primary,
    onPrimary: accent.onPrimary,
    primaryContainer: accent.primaryContainer,
    onPrimaryContainer: accent.onPrimaryContainer,
    secondary: accent.secondary,
    onSecondary: accent.onSecondary,
    secondaryContainer: accent.secondaryContainer,
    onSecondaryContainer: accent.onSecondaryContainer,
    tertiary: accent.tertiary,
    onTertiary: accent.onTertiary,
    tertiaryContainer: accent.tertiaryContainer,
    onTertiaryContainer: accent.onTertiaryContainer,

    // inversePrimary — used by SnackBar action buttons, FAB on colored surfaces
    inversePrimary: isDark ? accent.primaryContainer : accent.primary,

    background: base.background,
    onBackground: base.onBackground,
    surface: base.surface,
    onSurface: base.onSurface,
    surfaceVariant: base.surfaceVariant,
    onSurfaceVariant: base.onSurfaceVariant,
    outline: base.outline,
    outlineVariant: base.outlineVariant,
    error: base.error,
    onError: base.onError,
    errorContainer: base.errorContainer,
    onErrorContainer: base.onErrorContainer,
    inverseSurface: base.inverseSurface,
    inverseOnSurface: base.inverseOnSurface,
    shadow: base.shadow,
    scrim: base.scrim,

    backdrop: color(base.shadow).alpha(0.4).rgb().string(),
    surfaceDisabled: color(base.onSurface).alpha(0.12).rgb().string(),
    onSurfaceDisabled: color(base.onSurface).alpha(0.38).rgb().string(),
    elevation,
  };

  return {
    ...baseTheme,
    roundness: 12,
    colors: merged,
    fonts: paperFonts,
    semantic,
  };
}

// ─────────────────────────────────────────────
// Convenience helpers
// ─────────────────────────────────────────────

/** All preset metadata (label, description) for a theme picker UI. */
export const THEME_PRESETS: Record<
  ThemeId,
  {
    label: string;
    mood: string;
    description: string;
    primarySeed: string;
    secondarySeed?: string;
  }
> = {
  mono: {
    label: "Mono",
    mood: "Minimal",
    description: "Pure black & white — zero hue, maximum intent",
    primarySeed: "#0A0A0B",
    secondarySeed: "#3A3A3F",
  },
  slate: {
    label: "Slate",
    mood: "Default",
    description: "Cool blue-gray — calm, neutral, never competes with content",
    primarySeed: "#3F4C60",
    secondarySeed: "#556070",
  },
  inkBlue: {
    label: "Ink Blue",
    mood: "Technical",
    description: "Deep indigo for a focused workspace",
    primarySeed: "#3730A3",
    secondarySeed: "#4F46A3",
  },
  amethyst: {
    label: "Amethyst",
    mood: "Creative",
    description: "Muted plum — the only true violet in the set",
    primarySeed: "#6B4E9B",
    secondarySeed: "#7A5E9A",
  },
  sakura: {
    label: "Sakura",
    mood: "Warm",
    description: "Muted rose accent, surfaces stay white",
    primarySeed: "#9D5F6A",
    secondarySeed: "#7D5259",
  },
  terracotta: {
    label: "Terracotta",
    mood: "Warm",
    description: "Earthy clay and peach",
    primarySeed: "#9C432C",
    secondarySeed: "#77574D",
  },
  mocha: {
    label: "Mocha",
    mood: "Cozy",
    description: "Warm espresso brown — grounded, calm, tactile",
    primarySeed: "#6B3F2A",
    secondarySeed: "#7A5444",
  },
  gold: {
    label: "Gold",
    mood: "Premium",
    description: "Antique bronze — warm, prestigious, timeless",
    primarySeed: "#A67C3A",
    secondarySeed: "#8A6C2A",
  },
  citrus: {
    label: "Citrus",
    mood: "Bright",
    description: "Lively lime and olive",
    primarySeed: "#556500",
    secondarySeed: "#5C6147",
  },
  forest: {
    label: "Forest",
    mood: "Natural",
    description: "Dark pine green — organic, grounded, deep",
    primarySeed: "#1E4D3A",
    secondarySeed: "#2E5C4A",
  },
  sage: {
    label: "Sage",
    mood: "Expressive",
    description: "Fresh mint and sage green",
    primarySeed: "#006B5B",
    secondarySeed: "#3F6359",
  },
  ocean: {
    label: "Ocean",
    mood: "Fresh",
    description: "Teal-blue — crisp, open, bright",
    primarySeed: "#0F5C78",
    secondarySeed: "#1A6880",
  },
};

/** Build every theme variant at once (useful for theme preview screens). */
export function buildAllThemes(
  mode: ResolvedThemeMode,
  trueBlack = false,
): Record<ThemeId, ExtendedMD3Theme> {
  return (Object.keys(THEME_PRESETS) as ThemeId[]).reduce(
    (acc, id) => ({
      ...acc,
      [id]: buildPaperTheme({ themeId: id, mode, trueBlack }),
    }),
    {} as Record<ThemeId, ExtendedMD3Theme>,
  );
}
