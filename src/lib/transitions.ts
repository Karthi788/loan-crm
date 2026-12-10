import type { LeadStatus, CallOutcome, DocumentStatus, ApplicationStatus } from "@prisma/client";

export const leadTransitions: Record<LeadStatus, LeadStatus[]> = {
  NEW: ["ASSIGNED"],
  ASSIGNED: ["CONTACTED"],
  CONTACTED: ["INTERESTED", "NOT_INTERESTED", "FOLLOW_UP"],
  FOLLOW_UP: ["CONTACTED", "INTERESTED", "NOT_INTERESTED", "CONVERTED", "CLOSED"],
  INTERESTED: ["FOLLOW_UP", "CONVERTED", "CLOSED"],
  NOT_INTERESTED: ["FOLLOW_UP", "CLOSED"],
  CONVERTED: ["CLOSED"],
  CLOSED: [],
};

export const documentTransitions: Record<DocumentStatus, DocumentStatus[]> = {
  PENDING: ["UPLOADED"],
  UPLOADED: ["VERIFIED", "REJECTED"],
  VERIFIED: [],
  REJECTED: ["UPLOADED"],
};

export const applicationTransitions: Record<ApplicationStatus, ApplicationStatus[]> = {
  DOCUMENTS_PENDING: ["SUBMITTED_TO_BANK"],
  SUBMITTED_TO_BANK: ["UNDER_REVIEW"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: ["DISBURSED"],
  REJECTED: ["DOCUMENTS_PENDING", "CLOSED"],
  DISBURSED: ["CLOSED"],
  CLOSED: [],
};

export function canTransitionLead(from: LeadStatus, to: LeadStatus) {
  return leadTransitions[from]?.includes(to) ?? false;
}
export function canTransitionDocument(from: DocumentStatus, to: DocumentStatus) {
  return documentTransitions[from]?.includes(to) ?? false;
}
export function canTransitionApplication(from: ApplicationStatus, to: ApplicationStatus) {
  return applicationTransitions[from]?.includes(to) ?? false;
}

export function assertTransition<T extends string>(kind: string, from: T, to: T, allowed: readonly T[]) {
  if (!allowed.includes(to)) {
    throw new Error(`Invalid ${kind} transition: ${from} -> ${to}`);
  }
}

export function leadStatusAfterCall(outcome: CallOutcome, current: LeadStatus): LeadStatus | null {
  if (current === "CONVERTED" || current === "CLOSED") return null;
  if (outcome === "CALLBACK") {
    if (canTransitionLead(current, "FOLLOW_UP")) return "FOLLOW_UP";
    if (current === "FOLLOW_UP") return "FOLLOW_UP";
    return null;
  }
  if (current === "NEW" || current === "ASSIGNED") return "CONTACTED";
  if (current === "FOLLOW_UP" && outcome === "CONNECTED") return "CONTACTED";
  return null;
}
