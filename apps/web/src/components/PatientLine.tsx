import type { Patient } from "@hms/shared-types";

/** Identifies the patient on any record; shows allergies where they matter. */
export function PatientLine({
  patients,
  patientId,
  showAllergies = false,
}: {
  patients: Patient[];
  patientId: string;
  showAllergies?: boolean;
}) {
  const patient = patients.find((p) => p.id === patientId);
  if (!patient) return <p className="text-xs text-slate-400">Patient ID: {patientId}</p>;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-white">
        {patient.firstName} {patient.lastName}
      </span>
      <span className="font-mono text-xs text-sky-300">{patient.mrn}</span>
      {showAllergies &&
        patient.allergies.map((a) => (
          <span key={a} className="badge border-rose-500/40 bg-rose-500/10 text-rose-200">
            Allergy: {a}
          </span>
        ))}
    </div>
  );
}
