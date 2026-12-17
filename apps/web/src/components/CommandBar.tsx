import type { AuthUser } from "@hms/shared-types";
import type { WorkspaceTab } from "@/hooks/useWorkbench";
import { formatLabel } from "@/lib/format";

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: "clinical", label: "Clinical Desk" },
  { id: "billing", label: "Billing & Claims" },
  { id: "audit", label: "Audit Trail" },
];

export function CommandBar({
  personas,
  userId,
  activeUser,
  tab,
  busy,
  isLoading,
  onPersonaChange,
  onTabChange,
  onRefresh,
}: {
  personas: AuthUser[];
  userId: string;
  activeUser: AuthUser | null;
  tab: WorkspaceTab;
  busy: boolean;
  isLoading: boolean;
  onPersonaChange: (id: string) => void;
  onTabChange: (tab: WorkspaceTab) => void;
  onRefresh: () => void;
}) {
  return (
    <header className="border-b border-slate-800 bg-slate-950/95 backdrop-blur md:sticky md:top-0 md:z-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-600 text-2xl font-bold leading-none text-white"
          >
            +
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              St. Jude General Hospital
            </h1>
            <p className="text-xs font-medium text-sky-400">ClinicalOps HMS</p>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1 text-xs font-medium text-slate-400">
            Active staff persona
            <select
              value={userId}
              onChange={(e) => onPersonaChange(e.target.value)}
              disabled={busy || personas.length === 0}
              className="field mt-1 md:w-80"
            >
              {personas.length === 0 && <option value={userId}>No personas loaded</option>}
              {personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatLabel(p.role)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={onRefresh} disabled={busy || isLoading} className="btn-primary">
            {isLoading ? "Syncing…" : "Refresh"}
          </button>
        </div>
      </div>

      <div className="border-t border-slate-800 bg-slate-900/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2 sm:px-6 md:flex-row md:items-center md:justify-between">
          <nav className="flex gap-1 overflow-x-auto" aria-label="Workspace sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onTabChange(t.id)}
                disabled={busy}
                aria-current={tab === t.id ? "page" : undefined}
                className={`btn py-1.5 ${
                  tab === t.id
                    ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/50"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {activeUser && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{activeUser.email}</span>
              <span className="badge border-sky-500/40 bg-sky-500/10 text-sky-300">
                Role: {formatLabel(activeUser.role)}
              </span>
              <span className="badge border-emerald-500/40 bg-emerald-500/10 text-emerald-300">
                Dept: {formatLabel(activeUser.department)}
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
