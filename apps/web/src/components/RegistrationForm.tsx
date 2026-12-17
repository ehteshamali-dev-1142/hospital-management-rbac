"use client";

import { useState, type FormEvent } from "react";
import type { CreatePatientRequest, Role } from "@hms/shared-types";
import { RoleHint } from "./ui";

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

/** Stays mounted while hidden, so a half-typed entry is not lost. */
export function RegistrationForm({
  id,
  open,
  role,
  busy,
  onRegister,
  onInvalid,
  onSaved,
}: {
  id: string;
  open: boolean;
  role?: Role;
  busy: boolean;
  onRegister: (patient: CreatePatientRequest) => Promise<boolean>;
  onInvalid: (action: string, summary: string) => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(EMPTY_FORM);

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
    if (saved) {
      setForm(EMPTY_FORM);
      onSaved();
    }
  };

  return (
    <form id={id} onSubmit={submit} noValidate hidden={!open} className="row space-y-3 bg-raised/50">
      <RoleHint role={role} actions={["patient:create"]}>
        Your role does not usually register patients. You can still submit; the server decides.
      </RoleHint>
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map((f) => (
          <label key={f.name} className={`min-w-0 text-[13px] text-fg-2 ${f.wide ? "col-span-2" : ""}`}>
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
      <button type="submit" disabled={busy} className="btn-primary w-full">
        Save patient
      </button>
    </form>
  );
}
