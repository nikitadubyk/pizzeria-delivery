import { StorefrontBody } from "@/components/storefront-layout";

export default function CustomerLayout({ children }: LayoutProps<"/r/[slug]">) {
  return <StorefrontBody>{children}</StorefrontBody>;
}
