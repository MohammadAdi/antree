import type { StaffSession } from "../domain/staff-session";

export type StaffCredentials = { email: string; password: string };

export interface StaffAccess {
  readSession(): Promise<StaffSession | null>;
  signIn(credentials: StaffCredentials): Promise<StaffSession>;
  signOut(): Promise<void>;
}

export class StaffAccessError extends Error {
  constructor(readonly status: number) {
    super(`Staff access returned HTTP ${status}.`);
  }
}
