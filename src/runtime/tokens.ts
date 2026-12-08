/**
 * Surface and category colors follow the mix ratios documented on the
 * canvas token declarations. Chart palette hexes are the values declared
 * in the SDK (including their alpha suffixes).
 */

export type CanvasHostThemeBrand = "cursor" | "grok";

export interface CanvasHostThemeOverrides {
  readonly brand?: CanvasHostThemeBrand;
  readonly primary?: string;
  readonly editorBackground?: string;
  readonly editorForeground?: string;
}

export interface CanvasPalette {
  readonly foreground: string;
  readonly foregroundSecondary: string;
  readonly foregroundTertiary: string;
  readonly foregroundQuaternary: string;
  readonly editor: string;
  readonly chrome: string;
  readonly sidebar: string;
  readonly elevated: string;
  readonly fillPrimary: string;
  readonly fillSecondary: string;
  readonly fillTertiary: string;
  readonly fillQuaternary: string;
  readonly strokePrimary: string;
  readonly strokeSecondary: string;
  readonly strokeTertiary: string;
  readonly strokeFocused: string;
  readonly accent: string;
  readonly buttonBackground: string;
  readonly buttonForeground: string;
  readonly buttonHoverBackground: string;
  readonly link: string;
  readonly diffInsertedLine: string;
  readonly diffRemovedLine: string;
  readonly diffStripAdded: string;
  readonly diffStripRemoved: string;
}

export type Color =
  | "gray"
  | "purple"
  | "green"
  | "yellow"
  | "cyan"
  | "pink"
  | "blue"
  | "orange"
  | "red";

export type CategoryPalette = Readonly<Record<Color, string>>;

export interface CanvasTokens {
  bg: {
    editor: string;
    chrome: string;
    elevated: string;
  };
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    quaternary: string;
    link: string;
    onAccent: string;
  };
  stroke: {
    primary: string;
    secondary: string;
    tertiary: string;
    focused: string;
  };
  fill: {
    primary: string;
    secondary: string;
    tertiary: string;
    quaternary: string;
  };
  accent: {
    primary: string;
    control: string;
    controlHover: string;
  };
  diff: {
    insertedLine: string;
    removedLine: string;
    stripAdded: string;
    stripRemoved: string;
  };
  category: CategoryPalette;
}

export const chartPalette = {
  green: "#1F8A65E8",
  darkGreen: "#0D855AE0",
  lightGreen: "#52B896E0",
  mintGreen: "#7DCAB0E0",
  blue: "#2E79B5E0",
  lightBlue: "#70B0D8E0",
  indigo: "#5A6CC0F0",
  lightIndigo: "#9AAADCE0",
  purple: "#7B64B8F0",
  lightPurple: "#AA98D8E0",
  warmPink: "#C85898E0",
  lightPink: "#E8A0C4E0",
  brightOrange: "#F0A040E0",
  deepOrange: "#C06028E0",
  goldenYellow: "#E8C030E0",
  darkAmber: "#C04848E0",
  warmPeach: "#F0A088E0",
  vibrantTeal: "#2A9A8AE0",
  muted: "#8888A8E0",
  neutralLine: "#888899D0",
} as const;

export type ChartPalette = {
  readonly [K in keyof typeof chartPalette]: string;
};

export const chartPaletteGrok = {
  green: "#00C972E8",
  darkGreen: "#009957E0",
  lightGreen: "#38D591E0",
  mintGreen: "#78E2B4E0",
  blue: "#1084FEE0",
  lightBlue: "#459FFEE0",
  indigo: "#0C64C1F0",
  lightIndigo: "#80BEFEE0",
  purple: "#9159FEF0",
  lightPurple: "#A97EFEE0",
  warmPink: "#FF309BE0",
  lightPink: "#FF5EB1E0",
  brightOrange: "#FF6700E0",
  deepOrange: "#C24E00E0",
  goldenYellow: "#FF9800E0",
  darkAmber: "#FF263CE0",
  warmPeach: "#FF8838E0",
  vibrantTeal: "#00BCA6E0",
  muted: "#777777E0",
  neutralLine: "#777777D0",
} as const satisfies ChartPalette;

export const chartColorSequence: readonly string[] = [
  chartPalette.blue,
  chartPalette.brightOrange,
  chartPalette.purple,
  chartPalette.green,
  chartPalette.goldenYellow,
  chartPalette.warmPink,
  chartPalette.vibrantTeal,
  chartPalette.deepOrange,
  chartPalette.lightBlue,
  chartPalette.lightPurple,
  chartPalette.lightGreen,
  chartPalette.darkAmber,
  chartPalette.indigo,
  chartPalette.mintGreen,
  chartPalette.lightPink,
  chartPalette.warmPeach,
  chartPalette.lightIndigo,
  chartPalette.darkGreen,
  chartPalette.muted,
  chartPalette.neutralLine,
];

export const chartColorSequenceGrok: readonly string[] = [
  chartPaletteGrok.blue,
  chartPaletteGrok.brightOrange,
  chartPaletteGrok.purple,
  chartPaletteGrok.green,
  chartPaletteGrok.goldenYellow,
  chartPaletteGrok.warmPink,
  chartPaletteGrok.vibrantTeal,
  chartPaletteGrok.deepOrange,
  chartPaletteGrok.lightBlue,
  chartPaletteGrok.lightPurple,
  chartPaletteGrok.lightGreen,
  chartPaletteGrok.darkAmber,
  chartPaletteGrok.indigo,
  chartPaletteGrok.mintGreen,
  chartPaletteGrok.lightPink,
  chartPaletteGrok.warmPeach,
  chartPaletteGrok.lightIndigo,
  chartPaletteGrok.darkGreen,
  chartPaletteGrok.muted,
  chartPaletteGrok.neutralLine,
];

export const usageColorSequence: readonly Color[] = [
  "gray",
  "purple",
  "green",
  "yellow",
  "pink",
  "blue",
  "orange",
  "cyan",
  "red",
];

type Rgb = { r: number; g: number; b: number };

export function parseHexColor(value: string): Rgb | undefined {
  const trimmed = value.trim();
  if (!trimmed.startsWith("#")) return undefined;
  const hex = trimmed.slice(1);
  if (!/^[0-9a-fA-F]+$/.test(hex)) return undefined;
  let full = hex;
  if (hex.length === 3 || hex.length === 4) {
    full = [...hex].map((channel) => channel + channel).join("");
  } else if (hex.length !== 6 && hex.length !== 8) {
    return undefined;
  }
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((channel) => Number.isNaN(channel))) return undefined;
  return { r, g, b };
}

function toHex(rgb: Rgb): string {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`;
}

function mixHex(foreground: string, background: string, amount: number): string {
  const fg = parseHexColor(foreground);
  const bg = parseHexColor(background);
  if (!fg || !bg) return foreground;
  return toHex({
    r: fg.r * amount + bg.r * (1 - amount),
    g: fg.g * amount + bg.g * (1 - amount),
    b: fg.b * amount + bg.b * (1 - amount),
  });
}

function channelLuminance(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

function readableOn(rgb: Rgb): string {
  const luminance =
    0.2126 * channelLuminance(rgb.r) +
    0.7152 * channelLuminance(rgb.g) +
    0.0722 * channelLuminance(rgb.b);
  return luminance > 0.45 ? "#141414" : "#F0F0F0";
}

type PaletteBase = {
  editor: string;
  chrome: string;
  sidebar: string;
  foreground: string;
  accent: string;
  link: string;
  buttonForeground: string;
  diffAdded: string;
  diffRemoved: string;
};

function derivePalette(base: PaletteBase): CanvasPalette {
  const foreground = base.foreground;
  const editor = base.editor;
  return {
    foreground,
    foregroundSecondary: mixHex(foreground, editor, 0.74),
    foregroundTertiary: mixHex(foreground, editor, 0.62),
    foregroundQuaternary: mixHex(foreground, editor, 0.36),
    editor,
    chrome: base.chrome,
    sidebar: base.sidebar,
    elevated: editor,
    fillPrimary: mixHex(foreground, editor, 0.2),
    fillSecondary: mixHex(foreground, editor, 0.14),
    fillTertiary: mixHex(foreground, editor, 0.08),
    fillQuaternary: mixHex(foreground, editor, 0.06),
    strokePrimary: mixHex(foreground, editor, 0.2),
    strokeSecondary: mixHex(foreground, editor, 0.12),
    strokeTertiary: mixHex(foreground, editor, 0.08),
    strokeFocused: base.accent,
    accent: base.accent,
    buttonBackground: base.accent,
    buttonForeground: base.buttonForeground,
    buttonHoverBackground: mixHex(base.buttonForeground, base.accent, 0.1),
    link: base.link,
    diffInsertedLine: mixHex(base.diffAdded, editor, 0.18),
    diffRemovedLine: mixHex(base.diffRemoved, editor, 0.18),
    diffStripAdded: base.diffAdded,
    diffStripRemoved: base.diffRemoved,
  };
}

const cursorDarkBase: PaletteBase = {
  editor: "#181818",
  chrome: "#141414",
  sidebar: "#141414",
  foreground: "#F0F0F0",
  accent: "#4C94E8",
  link: "#4C94E8",
  buttonForeground: "#F0F0F0",
  diffAdded: "#1F8A65",
  diffRemoved: "#C04848",
};

const cursorLightBase: PaletteBase = {
  editor: "#FCFCFC",
  chrome: "#F3F3F3",
  sidebar: "#F3F3F3",
  foreground: "#141414",
  accent: "#1A6BB5",
  link: "#1A6BB5",
  buttonForeground: "#F0F0F0",
  diffAdded: "#1F8A65",
  diffRemoved: "#C04848",
};

const grokDarkBase: PaletteBase = {
  editor: "#111111",
  chrome: "#0C0C0C",
  sidebar: "#0C0C0C",
  foreground: "#FAFAFA",
  accent: "#FAFAFA",
  link: "#4C94E8",
  buttonForeground: "#070707",
  diffAdded: "#00C972",
  diffRemoved: "#FF263C",
};

const grokLightBase: PaletteBase = {
  editor: "#FFFFFF",
  chrome: "#F5F5F5",
  sidebar: "#F5F5F5",
  foreground: "#070707",
  accent: "#070707",
  link: "#1A6BB5",
  buttonForeground: "#FAFAFA",
  diffAdded: "#009957",
  diffRemoved: "#C04848",
};

type HueSet = Omit<CategoryPalette, "gray">;

const cursorDarkHues: HueSet = {
  purple: "#C084FC",
  green: "#3DDC97",
  yellow: "#E6C35C",
  cyan: "#5AD2E0",
  pink: "#F08AB8",
  blue: "#70B0F0",
  orange: "#E8924A",
  red: "#F08080",
};

const cursorLightHues: HueSet = {
  purple: "#6D28D9",
  green: "#047857",
  yellow: "#A16207",
  cyan: "#0E7490",
  pink: "#BE185D",
  blue: "#1D4ED8",
  orange: "#C2410C",
  red: "#B91C1C",
};

const grokDarkHues: HueSet = {
  purple: "#B48CFF",
  green: "#3DDC97",
  yellow: "#FFB020",
  cyan: "#2EE6D6",
  pink: "#FF6BB0",
  blue: "#4DA3FF",
  orange: "#FF7A33",
  red: "#FF5A6A",
};

const grokLightHues: HueSet = {
  purple: "#6D28D9",
  green: "#047857",
  yellow: "#B45309",
  cyan: "#0F766E",
  pink: "#BE185D",
  blue: "#1D4ED8",
  orange: "#C2410C",
  red: "#BE123C",
};

function withGray(palette: CanvasPalette, hues: HueSet): CategoryPalette {
  return {
    gray: palette.foregroundTertiary,
    purple: hues.purple,
    green: hues.green,
    yellow: hues.yellow,
    cyan: hues.cyan,
    pink: hues.pink,
    blue: hues.blue,
    orange: hues.orange,
    red: hues.red,
  };
}

export const canvasPaletteDark: CanvasPalette = derivePalette(cursorDarkBase);
export const canvasPaletteLight: CanvasPalette = derivePalette(cursorLightBase);
export const canvasPaletteGrokDark: CanvasPalette = derivePalette(grokDarkBase);
export const canvasPaletteGrokLight: CanvasPalette = derivePalette(grokLightBase);

export const categoryPaletteDark: CategoryPalette = withGray(canvasPaletteDark, cursorDarkHues);
export const categoryPaletteLight: CategoryPalette = withGray(canvasPaletteLight, cursorLightHues);
export const categoryPaletteGrokDark: CategoryPalette = withGray(canvasPaletteGrokDark, grokDarkHues);
export const categoryPaletteGrokLight: CategoryPalette = withGray(canvasPaletteGrokLight, grokLightHues);

export const colorPalette: CategoryPalette = categoryPaletteDark;

function paletteToTokens(palette: CanvasPalette, category: CategoryPalette): CanvasTokens {
  return {
    bg: {
      editor: palette.editor,
      chrome: palette.chrome,
      elevated: palette.elevated,
    },
    text: {
      primary: palette.foreground,
      secondary: palette.foregroundSecondary,
      tertiary: palette.foregroundTertiary,
      quaternary: palette.foregroundQuaternary,
      link: palette.link,
      onAccent: palette.buttonForeground,
    },
    stroke: {
      primary: palette.strokePrimary,
      secondary: palette.strokeSecondary,
      tertiary: palette.strokeTertiary,
      focused: palette.strokeFocused,
    },
    fill: {
      primary: palette.fillPrimary,
      secondary: palette.fillSecondary,
      tertiary: palette.fillTertiary,
      quaternary: palette.fillQuaternary,
    },
    accent: {
      primary: palette.accent,
      control: palette.buttonBackground,
      controlHover: palette.buttonHoverBackground,
    },
    diff: {
      insertedLine: palette.diffInsertedLine,
      removedLine: palette.diffRemovedLine,
      stripAdded: palette.diffStripAdded,
      stripRemoved: palette.diffStripRemoved,
    },
    category,
  };
}

export const canvasTokens: CanvasTokens = paletteToTokens(canvasPaletteDark, categoryPaletteDark);
export const canvasTokensLight: CanvasTokens = paletteToTokens(canvasPaletteLight, categoryPaletteLight);

export function parseCanvasHostThemeBrand(value: unknown): CanvasHostThemeBrand {
  return value === "grok" ? "grok" : "cursor";
}

export function applyWorkbenchSurfaces(
  palette: CanvasPalette,
  surfaces: Pick<CanvasHostThemeOverrides, "editorBackground" | "editorForeground">,
): CanvasPalette {
  const editor =
    surfaces.editorBackground && parseHexColor(surfaces.editorBackground)
      ? surfaces.editorBackground
      : palette.editor;
  const foreground =
    surfaces.editorForeground && parseHexColor(surfaces.editorForeground)
      ? surfaces.editorForeground
      : palette.foreground;
  if (editor === palette.editor && foreground === palette.foreground) return palette;
  const derived = derivePalette({
    editor,
    chrome: palette.chrome,
    sidebar: palette.sidebar,
    foreground,
    accent: palette.accent,
    link: palette.link,
    buttonForeground: palette.buttonForeground,
    diffAdded: palette.diffStripAdded,
    diffRemoved: palette.diffStripRemoved,
  });
  return {
    ...derived,
    chrome: palette.chrome,
    sidebar: palette.sidebar,
    accent: palette.accent,
    buttonBackground: palette.buttonBackground,
    buttonForeground: palette.buttonForeground,
    buttonHoverBackground: palette.buttonHoverBackground,
    link: palette.link,
    strokeFocused: palette.strokeFocused,
  };
}

export function applyPrimaryColor(palette: CanvasPalette, primary: string): CanvasPalette {
  const rgb = parseHexColor(primary);
  if (!rgb) return palette;
  const hex = toHex(rgb);
  const onAccent = readableOn(rgb);
  return {
    ...palette,
    accent: hex,
    buttonBackground: hex,
    buttonHoverBackground: mixHex(onAccent, hex, 0.1),
    buttonForeground: onAccent,
    strokeFocused: hex,
    link: hex,
  };
}

export function chartThemeForBrand(brand: CanvasHostThemeBrand): {
  palette: ChartPalette;
  sequence: readonly string[];
} {
  if (brand === "grok") {
    return { palette: chartPaletteGrok, sequence: chartColorSequenceGrok };
  }
  return { palette: chartPalette, sequence: chartColorSequence };
}

function categoryFor(palette: CanvasPalette, brand: CanvasHostThemeBrand, light: boolean): CategoryPalette {
  if (brand === "grok") {
    return withGray(palette, light ? grokLightHues : grokDarkHues);
  }
  return withGray(palette, light ? cursorLightHues : cursorDarkHues);
}

export function buildHostTokens(
  kind: string,
  overrides?: CanvasHostThemeOverrides,
): {
  tokens: CanvasTokens;
  palette: CanvasPalette;
  brand: CanvasHostThemeBrand;
} {
  const brand = parseCanvasHostThemeBrand(overrides?.brand);
  const light = kind === "light" || kind === "hc-light";
  const base =
    brand === "grok"
      ? light
        ? grokLightBase
        : grokDarkBase
      : light
        ? cursorLightBase
        : cursorDarkBase;
  let palette = derivePalette(base);
  if (overrides?.editorBackground || overrides?.editorForeground) {
    palette = applyWorkbenchSurfaces(palette, overrides);
  }
  if (brand !== "grok" && overrides?.primary) {
    palette = applyPrimaryColor(palette, overrides.primary);
  }
  const category = categoryFor(palette, brand, light);
  return {
    tokens: paletteToTokens(palette, category),
    palette,
    brand,
  };
}
