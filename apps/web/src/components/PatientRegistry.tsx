"use client";

import { useState } from "react";
import type { CreatePatientRequest, Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/types";
import { PatientList } from "./PatientList";
import { RegistrationForm } from "./RegistrationForm";
import { ResourceView, SectionHeader } from "./ui";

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
  onRegister: (patient: CreatePatientRequest) => Promise<boolean>;
  onInvalid: (action: string, summary: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  return (
    <section className="panel overflow-hidden">
      <SectionHeader
        title="Patient registry"
        aside={
          <button
            type="button"
            aria-expanded={formOpen}
            aria-controls="register-form"
            onClick={() => setFormOpen((open) => !open)}
            className={formOpen ? "btn-secondary" : "btn-primary"}
          >
            {formOpen ? "Close form" : "Register patient"}
          </button>
        }
      />

      <RegistrationForm
        id="register-form"
        open={formOpen}
        role={role}
        busy={busy}
        onRegister={onRegister}
        onInvalid={onInvalid}
        onSaved={() => setFormOpen(false)}
      />

      <div className="row">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, MRN or phone"
          aria-label="Search patients"
          className="field"
        />
      </div>

      <ResourceView
        resource={patients}
        restricted="This role cannot view the patient registry."
        empty="No patients registered yet"
      >
        <PatientList patients={patients.items} query={query} />
      </ResourceView>
    </section>
  );
}
