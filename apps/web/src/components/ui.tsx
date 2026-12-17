import type { ReactNode } from "react";
import type { Action, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/useWorkbench";
import { formatLabel, statusTone } from "@/lib/format";
import { hasUiHint } from "@/lib/rbac-ui";

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${statusTone(status)}`}>{formatLabel(status)}</span>;
}

export function SectionHeader({
  title,
  description,
  aside,
}: {
  title: string;
  description: string;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-white">{title}</h2>
        <p className="text-xs text-slate-400">{description}</p>
      </div>
      {aside}
    </div>
  );
}

/** Non-blocking: the control stays usable and the server makes the decision. */
export function RoleHint({ role, action }: { role?: Role; action: Action }) {
  if (!role || hasUiHint(role, action)) return null;
  return (
    <p className="text-xs text-amber-300">
      {formatLabel(role)} is not expected to have this permission. The server decides.
    </p>
  );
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
      <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-4">
        <p className="text-sm font-semibold text-amber-300">403 — Access restricted</p>
        <p className="mt-1 text-sm text-amber-100/80">{restricted}</p>
      </div>
    );
  }
  const message =
    resource.state === "loading"
      ? "Loading…"
      : resource.state === "error"
        ? "Could not load this data. Check the API and press Refresh."
        : resource.items.length === 0
          ? empty
          : null;
  return message ? (
    <p className="py-8 text-center text-sm text-slate-400">{message}</p>
  ) : (
    <>{children}</>
  );
}
