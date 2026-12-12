import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Typography,
  typographyVariants,
  type TypographyVariant,
} from "./typography";

const examples = {
  display: "Вкусно Дома",
  h1: "Горячая пицца за 35 минут",
  h2: "Популярные блюда",
  h3: "Пицца Маргарита",
  h4: "Добавки и размер",
  h5: "Способ доставки",
  h6: "Адрес получателя",
  lead: "Готовим каждую пиццу после заказа.",
  body: "Томатный соус, моцарелла, свежий базилик и тонкое тесто.",
  bodySm: "Можно убрать ингредиенты или добавить начинку.",
  labelLg: "В корзину за 349 ₽",
  label: "Номер телефона",
  caption: "Диаметр 30 см, вес 540 г",
  captionStrong: "Осталось 2 порции",
  eyebrow: "Предложение недели",
} satisfies Record<TypographyVariant, string>;

const variants = Object.keys(examples) as TypographyVariant[];

const meta = {
  title: "UI/Typography",
  component: Typography,
  args: {
    children: "Вкусно Дома",
    variant: "h2",
  },
  argTypes: {
    variant: {
      control: "select",
      options: variants,
    },
  },
} satisfies Meta<typeof Typography>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Scale: Story = {
  render: () => (
    <div className="divide-border max-w-4xl divide-y">
      {variants.map((variant) => (
        <div
          key={variant}
          className="grid items-center gap-2 py-4 sm:grid-cols-[14rem_1fr]"
        >
          <div className="grid">
            <span className="text-label">{variant}</span>
            <code className="text-caption text-muted">
              {typographyVariants[variant].className}
            </code>
          </div>
          <Typography variant={variant}>{examples[variant]}</Typography>
        </div>
      ))}
    </div>
  ),
};
