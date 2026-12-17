import { z } from "zod";
import { ClaimStatusSchema, EncounterStatusSchema, OrderStatusSchema } from "./models";
import { DepartmentSchema } from "./roles";

/** Request bodies accepted by the API. */

const requiredText = (max: number) => z.string().trim().min(1, "Required").max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();

function isPastOrPresentDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(value)) return false;
  // The furthest-ahead time zone is UTC+14, so "today" there is still accepted.
  return value <= new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10);
}

export const CreatePatientSchema = z.object({
  firstName: requiredText(100),
  lastName: requiredText(100),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .refine(isPastOrPresentDate, "Must be a real date that is not in the future"),
  phone: requiredText(30),
  insuranceProvider: optionalText(100),
  policyNumber: optionalText(50),
  allergies: z.array(requiredText(100)).max(20).default([]),
});
export type CreatePatientRequest = z.input<typeof CreatePatientSchema>;

export const CreateEncounterSchema = z.object({
  patientId: requiredText(64),
  department: DepartmentSchema,
  notes: z.string().trim().max(2000).default(""),
});

export const UpdateEncounterStatusSchema = z.object({ status: EncounterStatusSchema });

export const DispenseOrderSchema = z.object({ resultOrDispenseNote: requiredText(2000) });

export const FulfillOrderSchema = DispenseOrderSchema.extend({ status: OrderStatusSchema });

export const UpdateClaimStatusSchema = z.object({ status: ClaimStatusSchema });
