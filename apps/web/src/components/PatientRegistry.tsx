"use client";

import { useState, type FormEvent } from "react";
import type { Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/useWorkbench";
import type { NewPatient } from "@/lib/api-client";
import { ResourceView, RoleHint, SectionHeader } from "./ui";

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  dob: "",
  phone: "",
  insuranceProvider: "",
  policyNumber: "",
  allergies: "",
};

const FIELDS: {
  name: keyof typeof EMPTY_FORM;
  label: string;
  type?: string;
  required?: boolean;
  wide?: boolean;
}[] = [
  { name: "firstName", label: "First name", required: true },
  { name: "lastName", label: "Last name", required: true },
  { name: "dob", label: "Date of birth", type: "date", required: true },
  { name: "phone", label: "Phone", type: "tel", required: true },
  { name: "insuranceProvider", label: "Insurer (optional)" },
  { name: "policyNumber", label: "Policy # (optional)" },
  { name: "allergies", label: "Allergies (comma-separated)", wide: true },
];

export function PatientRegistry({
  patients,
  role,
  busy,
  onRegister,
  onInvalid,
}: {
  patients: Resource<Patient>;
  role?: Role;
  busy: boolean;
  onRegister: (patient: NewPatient) => Promise<boolean>;
  onInvalid: (action: string, summary: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const q = query.trim().toLowerCase();
  const matches = patients.items.filter((p) =>
    [`${p.firstName} ${p.lastName}`, p.mrn, p.phone].some((v) => v.toLowerCase().includes(q))
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (![form.firstName, form.lastName, form.dob, form.phone].every((v) => v.trim())) {
      onInvalid("POST /api/patients", "First name, last name, date of birth and phone are required.");
      return;
    }
    const allergies = form.allergies.split(",").map((a) => a.trim()).filter(Boolean);
    const saved = await onRegister({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      dob: form.dob,
      phone: form.phone.trim(),
      insuranceProvider: form.insuranceProvider.trim() || undefined,
      policyNumber: form.policyNumber.trim() || undefined,
      allergies,
    });
    if (saved) setForm(EMPTY_FORM);
  };

  return (
    <section className="panel">
      <SectionHeader
        title="Patient Registry"
        description="Search by name, MRN or phone"
        aside={
          patients.state === "ready" && (
            <span className="badge border-slate-700 bg-slate-800 text-slate-300">
              {matches.length} of {patients.items.length}
            </span>
          )
        }
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search patients…"
        aria-label="Search patients"
        className="field mb-4"
      />

      <ResourceView
        resource={patients}
        restricted="This role cannot view the patient registry."
        empty="No patients registered yet."
      >
        <ul className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
          {matches.map((p) => (
            <li key={p.id} className="card">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-white">
                  {p.firstName} {p.lastName}
                </p>
                <span className="font-mono text-xs text-sky-300">{p.mrn}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                DOB {p.dob} · {p.phone}
              </p>
              <p className="text-xs text-slate-400">Insurer: {p.insuranceProvider || "None recorded"}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.allergies.length > 0 ? (
                  p.allergies.map((a) => (
                    <span key={a} className="badge border-rose-500/40 bg-rose-500/10 text-rose-200">
                      Allergy: {a}
                    </span>
                  ))
                ) : (
                  <span className="badge border-slate-700 bg-slate-800 text-slate-400">
                    No allergies recorded
                  </span>
                )}
              </div>
            </li>
          ))}
          {matches.length === 0 && (
            <li className="py-6 text-center text-sm text-slate-400">No patient matches “{query}”.</li>
          )}
        </ul>
      </ResourceView>

      <form onSubmit={submit} noValidate className="mt-4 space-y-3 border-t border-slate-800 pt-4">
        <h3 className="text-sm font-semibold text-white">Register New Patient</h3>
        <RoleHint role={role} action="patient:create" />
        <div className="grid grid-cols-2 gap-2">
          {FIELDS.map((f) => (
            <label key={f.name} className={`min-w-0 text-xs text-slate-400 ${f.wide ? "col-span-2" : ""}`}>
              {f.label}
              <input
                type={f.type ?? "text"}
                required={f.required}
                value={form[f.name]}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.name]: e.target.value }))}
                className="field mt-1"
              />
            </label>
          ))}
        </div>
        <button type="submit" disabled={busy} className="btn-success w-full">
          Register Patient
        </button>
      </form>
    </section>
  );
}
