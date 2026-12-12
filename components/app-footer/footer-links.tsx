import Link from "next/link";

import { cn } from "@/lib/class-names";

import { footerLinkClassName } from "./config";
import type { FooterLinksProps } from "./types";

export const FooterLinks = ({ links, className }: FooterLinksProps) => (
  <ul className={cn("m-0 list-none p-0", className)}>
    {links.map(({ href, label }) => (
      <li key={href}>
        <Link className={footerLinkClassName} href={href}>
          {label}
        </Link>
      </li>
    ))}
  </ul>
);
