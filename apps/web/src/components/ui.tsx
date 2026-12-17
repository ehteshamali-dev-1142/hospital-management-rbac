import type { ReactNode } from "react";
import {
  hasPermission,
  type Action,
  type ClaimStatus,
  type EncounterStatus,
  type OrderStatus,
  type Role,
} from "@hms/shared-types";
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

/** Non-blocking: the control stays usable and the server makes the decision. */
export function RoleHint({
  role,
  actions,
  children,
}: {
  role?: Role;
  /** The hint shows only when the role has none of these. */
  actions: Action[];
  children: ReactNode;
}) {
  if (!role || actions.some((action) => hasPermission(role, action))) return null;
  return <p className="text-[13px] text-warn">{children}</p>;
}

/** Renders loading, restricted, failed and empty states; otherwise the children. */
export function ResourceView<T>({
  resource,
  restricted,
  empty,
  children,
}: {
  resource: Resource<T>;
  restricted: string;
  empty: string;
  children: ReactNode;
}) {
  if (resource.state === "forbidden") {
    return (
      <div role="status" className="row">
        <p className="text-sm font-medium text-warn">403 · Access restricted</p>
        <p className="mt-1 text-sm text-fg-2">{restricted}</p>
      </div>
    );
  }
  const message =
    resource.state === "loading"
      ? "Loading"
      : resource.state === "error"
        ? "Could not load this data. Check the API, then refresh."
        : resource.items.length === 0
          ? empty
          : null;
  return message ? <p className="row py-10 text-center text-sm text-fg-3">{message}</p> : <>{children}</>;
}
