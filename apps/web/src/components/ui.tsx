import type { ReactNode } from "react";
import type { ClaimStatus, EncounterStatus, OrderStatus } from "@hms/shared-types";
import type { Resource } from "@/hooks/types";
import { formatLabel, statusColor } from "@/lib/format";

export function Status({ status }: { status: EncounterStatus | OrderStatus | ClaimStatus }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-medium ${statusColor(status)}`}>
      <span aria-hidden className="h-2 w-2 rounded-full bg-current" />
      {formatLabel(status)}
    </span>
  );
}

export function SectionHeader({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-5">
      <h2 className="text-[15px] font-medium">{title}</h2>
      {aside}
    </div>
  );
}

/** Renders loading, failed and empty states; otherwise the children. */
export function ResourceView<T>({
  resource,
  empty,
  children,
}: {
  resource: Resource<T>;
  empty: string;
  children: ReactNode;
}) {
  const message =
    resource.state === "loading"
      ? "Loading"
      : resource.state === "error"
        ? "Could not load this information. Select Refresh to try again."
        : resource.items.length === 0
          ? empty
          : null;
  return message ? <p className="row py-10 text-center text-sm text-fg-3">{message}</p> : <>{children}</>;
}
