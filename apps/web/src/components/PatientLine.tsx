import type { Patient } from "@hms/shared-types";

/** The MRN set like a wristband label; the edge turns red when an allergy is on file. */
export function MrnTag({ patient }: { patient: Patient }) {
  return (
    <span
      className={`whitespace-nowrap rounded border border-l-4 border-fg/15 bg-raised px-2 py-0.5 font-mono text-xs text-fg-2 ${
        patient.allergies.length ? "border-l-danger" : "border-l-fg/30"
      }`}
    >
      {patient.mrn}
    </span>
  );
}

export function Allergies({ patient }: { patient: Patient }) {
  if (!patient.allergies.length) return null;
  return <p className="text-[13px] font-medium text-danger">Allergy: {patient.allergies.join(", ")}</p>;
}

/** Identity band: the same name, MRN, date of birth and allergies on every record. */
export function PatientLine({ patients, patientId }: { patients: Patient[]; patientId: string }) {
  const patient = patients.find((p) => p.id === patientId);
  if (!patient) return <p className="text-sm text-fg-2">Patient ID: {patientId}</p>;
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm font-medium">
          {patient.firstName} {patient.lastName}
        </span>
        <MrnTag patient={patient} />
        <span className="text-[13px] tabular-nums text-fg-3">DOB {patient.dob}</span>
      </div>
      <Allergies patient={patient} />
    </div>
  );
}
