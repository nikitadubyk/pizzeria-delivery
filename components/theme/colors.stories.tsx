import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { cn } from "@/lib/class-names";
import { exampleStorefront } from "../../.storybook/storefront";
import { StorefrontProvider } from "../storefront-layout/storefront-context";
import { StorefrontTheme } from "../storefront-layout/storefront-theme";
import { pizzeriaPalette } from "./";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

const surfaces = [
  "bg-background text-text",
  "bg-surface text-secondary",
  "bg-surface-muted text-muted",
  "bg-inverse text-inverse-contrast",
];

const tones = [
  [
    "bg-primary text-primary-contrast",
    "bg-primary-hover",
    "bg-primary-active",
    "bg-primary-soft text-primary-ink",
  ],
  [
    "bg-secondary text-secondary-contrast",
    "bg-secondary-hover",
    "bg-secondary-active",
    "bg-secondary-soft text-secondary",
  ],
  [
    "bg-info text-info-contrast",
    "bg-info-hover",
    "bg-info-active",
    "bg-info-soft text-info-active",
  ],
  [
    "bg-success text-success-contrast",
    "bg-success-hover",
    "bg-success-active",
    "bg-success-soft text-success-active",
  ],
  [
    "bg-warning text-warning-contrast",
    "bg-warning-hover",
    "bg-warning-active",
    "bg-warning-soft text-warning-active",
  ],
  [
    "bg-danger text-danger-contrast",
    "bg-danger-hover",
    "bg-danger-active",
    "bg-danger-soft text-danger-active",
  ],
  [
    "bg-failed text-failed-contrast",
    "bg-failed-hover",
    "bg-failed-active",
    "bg-failed-soft text-failed-active",
  ],
];

const meta = {
  title: "UI/Colors",
} satisfies Meta;

export default meta;

export const Palette: StoryObj = {
  render: () => (
    <div className="grid max-w-5xl gap-6">
      <h2 className="text-h3 m-0">Фон и текст</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {surfaces.map((classes) => (
          <div
            key={classes}
            className={cn(
              "text-label border-border rounded-xl border p-4",
              classes
            )}
          >
            {classes}
          </div>
        ))}
      </div>
      <h2 className="text-h3 m-0">Цвета и состояния</h2>
      {tones.map((row) => (
        <div key={row[0]} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {row.map((classes) => (
            <div key={classes} className="grid content-start gap-1">
              <div
                className={cn(
                  "text-label flex h-14 items-center rounded-xl px-3",
                  classes
                )}
              >
                {classes.includes("text-") && "Аа"}
              </div>
              <code className="text-body-sm">{classes}</code>
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};

export const RestaurantBrand: StoryObj<{ primaryColor: string }> = {
  args: { primaryColor: pizzeriaPalette.info[8] },
  argTypes: { primaryColor: { control: "color" } },
  parameters: { layout: "fullscreen" },
  render: ({ primaryColor }) => (
    <div className="grid w-4xl max-w-full gap-4">
      <Button className="max-sm:px-2!">Цвет по умолчанию</Button>
      <StorefrontProvider value={{ ...exampleStorefront, primaryColor }}>
        <StorefrontTheme className="grid gap-3">
          <div className="bg-primary-soft text-primary-ink flex flex-wrap items-center justify-between gap-2 rounded-xl p-4">
            <span className="text-h5">Предложение ресторана</span>
            <Badge variant="filled">Новинка</Badge>
          </div>
          <Button className="max-sm:px-2!">Добавить в корзину</Button>
        </StorefrontTheme>
      </StorefrontProvider>
    </div>
  ),
};
