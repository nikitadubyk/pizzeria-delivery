import type { DetailFieldProps } from "./types";

export const DetailField = ({ label, value }: DetailFieldProps) => (
  <div className="gap-xs grid min-w-0">
    <dt className="text-muted text-body-sm">{label}</dt>
    <dd className="text-text text-label m-0 min-w-0 break-words">
      {value === null || value === "" ? "Не указано" : value}
    </dd>
  </div>
);
