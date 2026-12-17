import type { Action, AuthUser } from "@hms/shared-types";

export interface PolicyRecord {
  permission: Action;
  allowed: boolean;
  reason: string;
}

export type AppEnv = {
  Variables: {
    user: AuthUser;
    /** Set by requirePermission, written to the audit log afterwards. */
    policy?: PolicyRecord;
  };
};
