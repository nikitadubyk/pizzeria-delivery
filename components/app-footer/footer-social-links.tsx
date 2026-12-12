import { ActionIcon } from "@mantine/core";

import { socialIconProps, socialNetworks } from "./config";
import type { FooterSocialLinksProps, FooterSocialNetwork } from "./types";

export const FooterSocialLinks = ({ links }: FooterSocialLinksProps) => (
  <ul
    aria-label="Социальные сети"
    className="m-0 flex list-none flex-wrap gap-2 p-0"
  >
    {(Object.keys(socialNetworks) as FooterSocialNetwork[]).map((network) => {
      const { label, Icon } = socialNetworks[network];
      const href = links?.[network];
      const icon = <Icon aria-hidden="true" size={21} stroke={1.8} />;

      return (
        <li key={network}>
          {href ? (
            <ActionIcon
              {...socialIconProps}
              aria-label={label}
              component="a"
              href={href}
            >
              {icon}
            </ActionIcon>
          ) : (
            <ActionIcon
              {...socialIconProps}
              aria-label={`${label} — пока недоступно`}
              disabled
              type="button"
            >
              {icon}
            </ActionIcon>
          )}
        </li>
      );
    })}
  </ul>
);
