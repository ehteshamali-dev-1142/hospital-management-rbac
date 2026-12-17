import type { Patient } from "@hms/shared-types";
import { Allergies, MrnTag } from "./PatientLine";

export function PatientList({ patients, query }: { patients: Patient[]; query: string }) {
  const q = query.trim().toLowerCase();
  const matches = patients.filter((p) =>
    [`${p.firstName} ${p.lastName}`, p.mrn, p.phone].some((v) => v.toLowerCase().includes(q))
  );

  return (
    <ul className="max-h-[32rem] overflow-y-auto">
      {matches.map((p) => (
        <li key={p.id} className="row space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              {p.firstName} {p.lastName}
            </p>
            <MrnTag patient={p} />
          </div>
          <p className="text-[13px] tabular-nums text-fg-3">
            DOB {p.dob} · {p.phone} · {p.insuranceProvider || "No insurer"}
          </p>
          <Allergies patient={p} />
          {p.allergies.length === 0 && <p className="text-[13px] text-fg-3">No allergies recorded</p>}
        </li>
      ))}
      {matches.length === 0 && <li className="row py-8 text-center text-sm text-fg-3">No patient matches “{query}”</li>}
    </ul>
  );
}
