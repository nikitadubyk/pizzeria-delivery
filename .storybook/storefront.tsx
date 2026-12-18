import type { Decorator } from "@storybook/nextjs-vite";
import {
  useParams,
  usePathname,
  useRouter,
} from "@storybook/nextjs-vite/navigation.mock";
import { fn } from "storybook/test";
import { StorefrontProvider } from "../components/storefront-layout/storefront-context";
import type { Storefront } from "../components/storefront-layout/types";

export const exampleStorefront: Storefront = {
  name: "Nonna Pizza",
  slug: "nonna",
  isActive: true,
};

export function withStorefront(overrides: Partial<Storefront> = {}): Decorator {
  const value = { ...exampleStorefront, ...overrides };
  const StorefrontDecorator: Decorator = (Story) => (
    <StorefrontProvider value={value}>
      <Story />
    </StorefrontProvider>
  );
  return StorefrontDecorator;
}

export function mockStorefrontRouter() {
  useRouter.mockReturnValue({
    back: fn(),
    forward: fn(),
    prefetch: fn(),
    push: fn(),
    refresh: fn(),
    replace: fn(),
    bfcacheId: "storybook",
  });
  useParams.mockReturnValue({});
  usePathname.mockReturnValue("/");
}
