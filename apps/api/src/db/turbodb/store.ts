import fs from "node:fs";
import path from "node:path";
import type {
  AuditLog,
  AuthUser,
  Claim,
  Encounter,
  Order,
  Patient,
  TriageRecord,
} from "@hms/shared-types";
import { env } from "../../config/env.js";

export interface DatabaseState {
  users: AuthUser[];
  patients: Patient[];
  triageRecords: TriageRecord[];
  encounters: Encounter[];
  orders: Order[];
  claims: Claim[];
  auditLogs: AuditLog[];
}

const DEFAULT_STATE: DatabaseState = {
  users: [],
  patients: [],
  triageRecords: [],
  encounters: [],
  orders: [],
  claims: [],
  auditLogs: [],
};

const DB_FILE = path.resolve(env.TURBODB_DATA_DIR, "hms-store.json");

function ensureDir() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export class TurboDbStore {
  private state: DatabaseState;

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (!fs.existsSync(DB_FILE)) return structuredClone(DEFAULT_STATE);
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() {
    ensureDir();
    fs.writeFileSync(DB_FILE, JSON.stringify(this.state, null, 2), "utf-8");
  }

  get data(): DatabaseState {
    return this.state;
  }

  reset(nextState: DatabaseState) {
    this.state = nextState;
    this.save();
  }

  appendAudit(entry: AuditLog) {
    this.state.auditLogs.unshift(entry);
    this.save();
  }
}

export const db = new TurboDbStore();
