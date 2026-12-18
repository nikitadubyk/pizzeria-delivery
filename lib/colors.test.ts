import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_THEME, mergeMantineTheme } from "@mantine/core";

import {
  createPizzeriaTheme,
  pizzeriaPalette,
  type PizzeriaBrandColor,
} from "../components/theme";
import { getContrastOnSurface } from "./colors";

function themeColors(primaryColor?: PizzeriaBrandColor) {
  const { theme, cssVariablesResolver } = createPizzeriaTheme(primaryColor);
  const { variables } = cssVariablesResolver(
    mergeMantineTheme(DEFAULT_THEME, theme)
  );
  return (name: string) => variables[`--app-color-${name}`];
}

describe("theme colors", () => {
  it("keeps all default shades when a restaurant explicitly sets the same orange", () => {
    const defaults = themeColors();
    const custom = themeColors(pizzeriaPalette.brand[5].toUpperCase());
    assert.equal(defaults("primary-contrast"), pizzeriaPalette.white);
    for (const key of [
      "primary",
      "primary-soft",
      "primary-hover",
      "primary-active",
      "primary-contrast",
    ]) {
      assert.equal(custom(key), defaults(key));
    }
  });

  it("keeps restaurant overrides isolated from the default palette", () => {
    const original = themeColors();
    const hover = pizzeriaPalette.info[8];
    const custom = themeColors({ base: pizzeriaPalette.brand[5], hover });
    assert.equal(custom("primary-hover"), hover);
    assert.equal(themeColors()("primary-hover"), original("primary-hover"));
  });

  it("keeps status labels readable on filled and soft backgrounds", () => {
    const color = themeColors();
    const ratio = (text: string, background: string) =>
      getContrastOnSurface(color(text), color(background), color("background"));

    for (const tone of ["danger", "failed", "info", "success", "warning"]) {
      assert.ok(ratio(`${tone}-contrast`, tone) >= 4.5, tone);
      assert.ok(ratio(`${tone}-active`, `${tone}-soft`) >= 4.5, tone);
    }
  });

  it("adapts primary text and hover colors without changing the default theme", () => {
    const original = themeColors();
    for (const brand of [pizzeriaPalette.info[8], pizzeriaPalette.warning[2]]) {
      const color = themeColors(brand);
      assert.equal(color("primary"), brand);
      assert.equal(color("secondary"), original("secondary"));
      for (const state of ["primary", "primary-hover", "primary-soft"]) {
        const text =
          state === "primary-soft" ? "primary-ink" : "primary-contrast";
        assert.ok(
          getContrastOnSurface(
            color(text),
            color(state),
            color("background")
          ) >= 4.5,
          state
        );
      }
    }
    assert.equal(themeColors()("primary"), original("primary"));
  });
});
