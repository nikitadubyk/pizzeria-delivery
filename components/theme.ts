import {
  createTheme,
  rem,
  type CSSVariablesResolver,
  type MantineColorsTuple,
} from "@mantine/core";

import { getContrastOnSurface, withColorOpacity } from "@/lib/colors";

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
  contrastBlack: "#000000",
  brand: orange,
  secondary: dough,
  failed: tomato,
  info,
  success,
  danger: tomato,
  warning,
} as const;

const fontFamily = '"Roboto Variable", Arial, Helvetica, sans-serif';
const fontSizes = {
  xs: rem(12),
  sm: rem(14),
  md: rem(16),
  lg: rem(18),
  xl: rem(20),
} as const;

const headingSize = (min: number, max: number) => {
  const minWidth = 320;
  const maxWidth = 640;
  const slope = (max - min) / (maxWidth - minWidth);
  const preferred = `${rem(min - slope * minWidth)} + ${slope * 100}vw`;
  return `clamp(${rem(min)}, ${preferred}, ${rem(max)})`;
};

export const pizzeriaTypography = {
  fontFamily,
  fontFamilyMonospace: fontFamily,
  fontSizes,
  lineHeights: {
    xs: "1.333333",
    sm: "1.428571",
    md: "1.5",
    lg: "1.5",
    xl: "1.4",
  },
  headings: {
    fontFamily,
    fontWeight: "700",
    sizes: {
      h1: {
        fontSize: headingSize(32, 40),
        lineHeight: "1.2",
        fontWeight: "800",
      },
      h2: {
        fontSize: headingSize(26, 32),
        lineHeight: "1.25",
        fontWeight: "800",
      },
      h3: {
        fontSize: headingSize(22, 24),
        lineHeight: "1.333333",
        fontWeight: "800",
      },
      h4: { fontSize: fontSizes.xl, lineHeight: "1.4" },
      h5: { fontSize: fontSizes.lg, lineHeight: "1.333333" },
      h6: { fontSize: fontSizes.md, lineHeight: "1.375" },
    },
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

function getContrastOnWhite(foreground: string, background: string): number {
  return getContrastOnSurface(foreground, background, pizzeriaPalette.white);
}

function getContrastColor(color: string): string {
  return getContrastOnWhite(pizzeriaPalette.contrastBlack, color) >=
    minimumTextContrast
    ? pizzeriaPalette.contrastBlack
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

function statusColors(
  name: "danger" | "failed" | "success" | "info" | "warning",
  palette: MantineColorsTuple
) {
  const token = `--app-color-${name}`;
  return {
    [token]: palette[5],
    [`${token}-hover`]: palette[6],
    [`${token}-active`]: palette[7],
    [`${token}-soft`]: palette[0],
    [`${token}-contrast`]: getContrastColor(palette[5]),
  };
}

export function createPizzeriaCssVariablesResolver({
  contrast,
}: ResolvedPizzeriaBrandColor): CSSVariablesResolver {
  return (theme) => ({
    variables: {
      "--app-color-background": theme.white,
      "--app-color-inverse": theme.black,
      "--app-color-inverse-contrast": theme.white,
      "--app-color-inverse-muted": theme.colors.secondary[1],
      "--app-color-inverse-subtle": theme.colors.secondary[2],
      "--app-color-surface": theme.colors.secondary[0],
      "--app-color-surface-muted": theme.colors.secondary[1],
      "--app-color-border": theme.colors.secondary[2],
      "--app-color-text": theme.colors.secondary[9],
      "--app-color-text-muted": theme.colors.secondary[6],
      "--app-color-primary": theme.colors.brand[5],
      "--app-color-primary-hover": theme.colors.brand[6],
      "--app-color-primary-active": theme.colors.brand[7],
      "--app-color-primary-soft": theme.colors.brand[0],
      "--app-color-primary-contrast": contrast,
      "--app-color-primary-ink": theme.colors.brand[9],
      "--app-color-product-order-button-text":
        theme.colors.brand[5] === orange[5] ? theme.white : contrast,
      "--app-color-secondary": theme.colors.secondary[7],
      "--app-color-secondary-hover": theme.colors.secondary[8],
      "--app-color-secondary-active": theme.colors.secondary[9],
      "--app-color-secondary-soft": theme.colors.secondary[1],
      "--app-color-secondary-contrast": theme.white,
      ...statusColors("danger", theme.colors.danger),
      ...statusColors("failed", theme.colors.failed),
      ...statusColors("info", theme.colors.info),
      ...statusColors("success", theme.colors.success),
      ...statusColors("warning", theme.colors.warning),
      "--app-space-2xs": rem(4),
      "--app-space-xs": pizzeriaSpacing.sm,
      "--app-space-sm": pizzeriaSpacing.md,
      "--app-space-md": pizzeriaSpacing.lg,
      "--app-space-lg": pizzeriaSpacing.xl,
      "--app-space-xl": rem(32),
      "--app-space-2xl": rem(48),
    },
    light: {
      "--mantine-color-body": "var(--app-color-background)",
      "--mantine-color-text": "var(--app-color-text)",
      "--mantine-color-dimmed": "var(--app-color-text-muted)",
      "--mantine-color-placeholder": "var(--app-color-text-muted)",
      "--mantine-color-error": "var(--app-color-danger-active)",
      "--mantine-color-disabled": "var(--app-color-surface-muted)",
      "--mantine-color-disabled-color": "var(--app-color-text-muted)",
      "--mantine-color-default-border": "var(--app-color-border)",
    },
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
      ...pizzeriaTypography,
      spacing: pizzeriaSpacing,
      breakpoints: pizzeriaBreakpoints,
      colors: {
        brand: brandColor.palette,
        failed: pizzeriaPalette.failed,
        info: pizzeriaPalette.info,
        secondary: pizzeriaPalette.secondary,
        success: pizzeriaPalette.success,
        danger: pizzeriaPalette.danger,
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
              letterSpacing: 0,
            },
          },
        },
        Button: {
          defaultProps: {
            radius: "xl",
            size: "md",
          },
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
