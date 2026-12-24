import type { SettingsSectionHeadingProps } from "./types";

export const SettingsSectionHeading = ({
  icon: Icon,
  title,
  children,
}: SettingsSectionHeadingProps) => (
  <div className="gap-md flex items-start">
    <div className="bg-primary-soft text-primary-ink grid size-11 shrink-0 place-items-center rounded-xl">
      <Icon aria-hidden="true" size={24} />
    </div>
    <div className="gap-xs grid self-center">
      <h2 className="text-h3">{title}</h2>
      {children && <p className="text-body-sm text-muted">{children}</p>}
    </div>
  </div>
);
