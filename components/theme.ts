import {
  createTheme,
  rem,
  type ButtonProps,
  type CSSVariablesResolver,
  type MantineColorsTuple,
  type MantineTheme,
} from "@mantine/core";

import { getContrastOnWhite, withColorOpacity } from "@/lib/colors";

import { pizzeriaChoiceControlTheme } from "./theme-choice-controls";
import { pizzeriaComboboxTheme } from "./theme-combobox";
import { pizzeriaDialogTheme } from "./theme-dialog";
import { pizzeriaTextFieldTheme } from "./theme-text-fields";

export type PizzeriaBrandColor =
  | string
  | {
      base: string;
      hover?: string;
      active?: string;
      soft?: string;
      contrast?: string;
    };

const orange = [
  "#fff4e6",
  "#ffe3c7",
  "#ffc28d",
  "#ff9e4f",
  "#ff7f1d",
  "#ff650f",
  "#f75c05",
  "#dc4d00",
  "#c44100",
  "#aa3600",
] satisfies MantineColorsTuple;

const dough = [
  "#fffaf5",
  "#f8f1eb",
  "#eaded5",
  "#d9c7bb",
  "#c6ad9d",
  "#a58775",
  "#7d6151",
  "#5a4438",
  "#3a2a23",
  "#241911",
] satisfies MantineColorsTuple;

const tomato = [
  "#fff0ee",
  "#ffd9d3",
  "#ffaea3",
  "#ff8171",
  "#ff5d4b",
  "#f04438",
  "#dd3429",
  "#ba251d",
  "#971f19",
  "#7d1b16",
] satisfies MantineColorsTuple;

const success = [
  "#ecfdf3",
  "#d1fadf",
  "#a6f4c5",
  "#6ce9a6",
  "#32d583",
  "#12b76a",
  "#039855",
  "#027a48",
  "#05603a",
  "#054f31",
] satisfies MantineColorsTuple;

const info = [
  "#eff8ff",
  "#d1e9ff",
  "#b2ddff",
  "#84caff",
  "#53b1fd",
  "#2e90fa",
  "#1570ef",
  "#175cd3",
  "#1849a9",
  "#194185",
] satisfies MantineColorsTuple;

const warning = [
  "#fffaeb",
  "#fef0c7",
  "#fedf89",
  "#fec84b",
  "#fdb022",
  "#f79009",
  "#dc6803",
  "#b54708",
  "#93370d",
  "#7a2e0e",
] satisfies MantineColorsTuple;

export const pizzeriaPalette = {
  white: "#ffffff",
  black: "#171717",
  brand: orange,
  orange,
  dough,
  failed: tomato,
  info,
  success,
  tomato,
  warning,
} as const;

export const pizzeriaTypography = {
  fontFamily: '"Roboto Variable", Arial, Helvetica, sans-serif',
  fontFamilyMonospace: '"Roboto Variable", Arial, Helvetica, sans-serif',
  fontSizes: {
    xs: rem(12),
    sm: rem(14),
    md: rem(16),
    lg: rem(18),
    xl: rem(20),
  },
  lineHeights: {
    xs: "var(--app-leading-tight)",
    sm: "var(--app-leading-snug)",
    md: "var(--app-leading-normal)",
    lg: "var(--app-leading-normal)",
    xl: "var(--app-leading-relaxed)",
  },
} as const;

export const pizzeriaSpacing = {
  xs: rem(4),
  sm: rem(8),
  md: rem(12),
  lg: rem(16),
  xl: rem(24),
} as const;

export const pizzeriaBreakpoints = {
  xs: "36em",
  sm: "48em",
  md: "64em",
  lg: "75em",
  xl: "88em",
} as const;

type ResolvedPizzeriaBrandColor = {
  palette: MantineColorsTuple;
  contrast: string;
};

const minimumTextContrast = 4.5;

function normalizeHexColor(color: string): string | null {
  const colorWithoutHash = color.trim().replace(/^#/, "").toLowerCase();

  if (/^[0-9a-f]{3}$/i.test(colorWithoutHash)) {
    return `#${colorWithoutHash
      .split("")
      .map((value) => value + value)
      .join("")}`;
  }

  if (/^[0-9a-f]{6}$/i.test(colorWithoutHash)) {
    return `#${colorWithoutHash}`;
  }

  return null;
}

function getContrastColor(color: string): string {
  return getContrastOnWhite("#000000", color) >= minimumTextContrast
    ? "#000000"
    : pizzeriaPalette.white;
}

function createPaletteFromColor(color: string): MantineColorsTuple {
  const baseColor = normalizeHexColor(color);
  if (!baseColor) return orange;

  const soft = withColorOpacity(baseColor, 0.08);
  const hover = withColorOpacity(baseColor, 0.94);
  const hasHoverContrast =
    getContrastOnWhite(getContrastColor(baseColor), hover) >=
    minimumTextContrast;
  const accent =
    getContrastOnWhite(baseColor, soft) >= minimumTextContrast
      ? baseColor
      : pizzeriaPalette.black;

  return [
    soft,
    withColorOpacity(baseColor, 0.2),
    withColorOpacity(baseColor, 0.38),
    withColorOpacity(baseColor, 0.58),
    withColorOpacity(baseColor, 0.82),
    baseColor,
    hasHoverContrast ? hover : baseColor,
    // Mantine also uses the last shade for foregrounds on light surfaces.
    accent,
    accent,
    accent,
  ] satisfies MantineColorsTuple;
}

function resolveBrandColor(
  primaryColor?: PizzeriaBrandColor
): ResolvedPizzeriaBrandColor {
  if (!primaryColor) {
    return {
      palette: orange,
      contrast: getContrastColor(orange[5]),
    };
  }

  if (typeof primaryColor === "string") {
    const palette = createPaletteFromColor(primaryColor);

    return {
      palette,
      contrast: getContrastColor(palette[5]),
    };
  }

  const palette = createPaletteFromColor(primaryColor.base);

  return {
    palette: [
      primaryColor.soft ?? palette[0],
      palette[1],
      palette[2],
      palette[3],
      palette[4],
      palette[5],
      primaryColor.hover ?? palette[6],
      primaryColor.active ?? palette[7],
      palette[8],
      palette[9],
    ] satisfies MantineColorsTuple,
    contrast: primaryColor.contrast ?? getContrastColor(palette[5]),
  };
}

export function createPizzeriaCssVariablesResolver({
  contrast,
}: ResolvedPizzeriaBrandColor): CSSVariablesResolver {
  return (theme) => ({
    variables: {
      "--app-color-white": theme.white,
      "--app-color-black": theme.black,
      "--app-color-background": theme.white,
      "--app-color-foreground": theme.colors.dough[9],
      "--app-color-surface": theme.colors.dough[0],
      "--app-color-surface-muted": theme.colors.dough[1],
      "--app-color-border": theme.colors.dough[2],
      "--app-color-text": theme.colors.dough[9],
      "--app-color-text-muted": theme.colors.dough[6],
      "--app-color-primary": theme.colors.brand[5],
      "--app-color-primary-hover": theme.colors.brand[6],
      "--app-color-primary-active": theme.colors.brand[7],
      "--app-color-primary-soft": theme.colors.brand[0],
      "--app-color-primary-contrast": contrast,
      "--app-color-secondary": theme.colors.dough[7],
      "--app-color-secondary-hover": theme.colors.dough[8],
      "--app-color-secondary-active": theme.colors.dough[9],
      "--app-color-secondary-soft": theme.colors.dough[1],
      "--app-color-secondary-contrast": theme.white,
      "--app-color-danger": theme.colors.tomato[5],
      "--app-color-danger-hover": theme.colors.tomato[6],
      "--app-color-danger-active": theme.colors.tomato[7],
      "--app-color-danger-soft": theme.colors.tomato[0],
      "--app-color-danger-contrast": theme.white,
      "--app-color-failed": theme.colors.failed[5],
      "--app-color-failed-hover": theme.colors.failed[6],
      "--app-color-failed-active": theme.colors.failed[7],
      "--app-color-failed-soft": theme.colors.failed[0],
      "--app-color-failed-contrast": theme.white,
      "--app-color-info": theme.colors.info[5],
      "--app-color-info-hover": theme.colors.info[6],
      "--app-color-info-active": theme.colors.info[7],
      "--app-color-info-soft": theme.colors.info[0],
      "--app-color-info-contrast": theme.white,
      "--app-color-success": theme.colors.success[5],
      "--app-color-success-hover": theme.colors.success[6],
      "--app-color-success-active": theme.colors.success[7],
      "--app-color-success-soft": theme.colors.success[0],
      "--app-color-success-contrast": theme.white,
      "--app-color-warning": theme.colors.warning[5],
      "--app-color-warning-hover": theme.colors.warning[6],
      "--app-color-warning-active": theme.colors.warning[7],
      "--app-color-warning-soft": theme.colors.warning[0],
      "--app-color-warning-contrast": theme.colors.dough[9],
      "--app-font-sans": pizzeriaTypography.fontFamily,
      "--app-font-mono": pizzeriaTypography.fontFamilyMonospace,
      "--app-text-xs": pizzeriaTypography.fontSizes.xs,
      "--app-text-sm": pizzeriaTypography.fontSizes.sm,
      "--app-text-md": pizzeriaTypography.fontSizes.md,
      "--app-text-lg": pizzeriaTypography.fontSizes.lg,
      "--app-text-xl": pizzeriaTypography.fontSizes.xl,
      "--app-text-2xl": rem(24),
      "--app-text-3xl": rem(32),
      "--app-text-4xl": rem(40),
      "--app-leading-tight": "1.2",
      "--app-leading-snug": "1.35",
      "--app-leading-normal": "1.5",
      "--app-leading-relaxed": "1.6",
      "--app-space-2xs": rem(4),
      "--app-space-xs": pizzeriaSpacing.sm,
      "--app-space-sm": pizzeriaSpacing.md,
      "--app-space-md": pizzeriaSpacing.lg,
      "--app-space-lg": pizzeriaSpacing.xl,
      "--app-space-xl": rem(32),
      "--app-space-2xl": rem(48),
    },
    light: {},
    dark: {},
  });
}

export function createPizzeriaTheme(primaryColor?: PizzeriaBrandColor) {
  const brandColor = resolveBrandColor(primaryColor);

  return {
    cssVariablesResolver: createPizzeriaCssVariablesResolver(brandColor),
    theme: createTheme({
      primaryColor: "brand",
      primaryShade: { light: 5, dark: 4 },
      white: pizzeriaPalette.white,
      black: pizzeriaPalette.black,
      defaultRadius: "xl",
      fontFamily: pizzeriaTypography.fontFamily,
      fontFamilyMonospace: pizzeriaTypography.fontFamilyMonospace,
      fontSizes: pizzeriaTypography.fontSizes,
      lineHeights: pizzeriaTypography.lineHeights,
      spacing: pizzeriaSpacing,
      breakpoints: pizzeriaBreakpoints,
      headings: {
        fontFamily: pizzeriaTypography.fontFamily,
        fontWeight: "800",
        sizes: {
          h1: {
            fontSize: "var(--app-text-4xl)",
            lineHeight: "var(--app-leading-tight)",
          },
          h2: {
            fontSize: "var(--app-text-3xl)",
            lineHeight: "var(--app-leading-tight)",
          },
          h3: {
            fontSize: "var(--app-text-2xl)",
            lineHeight: "var(--app-leading-snug)",
          },
          h4: {
            fontSize: "var(--app-text-xl)",
            lineHeight: "var(--app-leading-snug)",
          },
          h5: {
            fontSize: "var(--app-text-lg)",
            lineHeight: "var(--app-leading-snug)",
          },
          h6: {
            fontSize: "var(--app-text-md)",
            lineHeight: "var(--app-leading-snug)",
          },
        },
      },
      colors: {
        brand: brandColor.palette,
        failed: pizzeriaPalette.failed,
        info: pizzeriaPalette.info,
        orange: pizzeriaPalette.orange,
        dough: pizzeriaPalette.dough,
        success: pizzeriaPalette.success,
        tomato: pizzeriaPalette.tomato,
        warning: pizzeriaPalette.warning,
      },
      components: {
        ...pizzeriaChoiceControlTheme,
        ...pizzeriaComboboxTheme,
        ...pizzeriaDialogTheme,
        ...pizzeriaTextFieldTheme,
        Badge: {
          defaultProps: {
            radius: "xl",
            size: "md",
            tt: "none",
          },
          styles: {
            root: {
              borderWidth: rem(1),
              fontWeight: 800,
              letterSpacing: 0,
            },
          },
        },
        Button: {
          defaultProps: {
            radius: "xl",
            fw: 800,
            size: "md",
          },
          vars: (_theme: MantineTheme, { color, variant }: ButtonProps) => ({
            root:
              color === "brand" && variant === "filled"
                ? {
                    "--button-bg": "var(--app-color-primary)",
                    "--button-hover": "var(--app-color-primary-hover)",
                    "--button-color": "var(--app-color-primary-contrast)",
                  }
                : {},
          }),
          styles: {
            root: {
              minHeight: rem(44),
              paddingInline: rem(24),
              borderWidth: rem(1),
              letterSpacing: 0,
              transition:
                "background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease",
            },
          },
        },
        Tabs: {
          defaultProps: {
            color: "brand",
            radius: "xl",
          },
        },
      },
    }),
  };
}

const defaultPizzeriaTheme = createPizzeriaTheme();

export const pizzeriaTheme = defaultPizzeriaTheme.theme;

export const pizzeriaCssVariablesResolver =
  defaultPizzeriaTheme.cssVariablesResolver;
