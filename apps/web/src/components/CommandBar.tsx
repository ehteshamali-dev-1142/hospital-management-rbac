import type { AuthUser } from "@hms/shared-types";
import type { WorkspaceTab } from "@/hooks/types";
import { canOpenTab } from "@/lib/access";
import { formatLabel } from "@/lib/format";
import { ThemeToggle } from "./ThemeToggle";

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: "clinical", label: "Clinical desk" },
  { id: "billing", label: "Billing & claims" },
  { id: "audit", label: "Audit trail" },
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
    <header className="border-b border-fg/10 bg-surface md:sticky md:top-0 md:z-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-base font-semibold">St. Jude General Hospital</h1>
          <p className="text-[13px] text-fg-3">ClinicalOps HMS</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Active staff persona"
            value={userId}
            onChange={(e) => onPersonaChange(e.target.value)}
            disabled={busy || personas.length === 0}
            className="field min-w-0 flex-1 md:w-72"
          >
            {personas.length === 0 && <option value={userId}>No personas loaded</option>}
            {personas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {formatLabel(p.role)}
              </option>
            ))}
          </select>
          <button type="button" onClick={onRefresh} disabled={busy || isLoading} className="btn-secondary w-24 shrink-0">
            {isLoading ? "Syncing" : "Refresh"}
          </button>
          <ThemeToggle />
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-x-4 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
        <nav className="flex gap-6 overflow-x-auto" aria-label="Workspace sections">
          {TABS.filter((t) => canOpenTab(activeUser?.role, t.id)).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              disabled={busy}
              aria-current={tab === t.id ? "page" : undefined}
              className={`h-10 whitespace-nowrap border-b-2 text-sm font-medium transition-colors ${
                tab === t.id ? "border-accent text-fg" : "border-transparent text-fg-3 hover:text-fg"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        {activeUser && (
          <p className="py-2 text-[13px] text-fg-3">
            {activeUser.email} · Role: <span className="text-fg-2">{formatLabel(activeUser.role)}</span> · Department:{" "}
            <span className="text-fg-2">{formatLabel(activeUser.department)}</span>
          </p>
        )}
      </div>
    </header>
  );
}
