import { describe, expect, it } from "vitest";
import {
  applicationTransitions,
  assertTransition,
  canTransitionApplication,
  canTransitionDocument,
  canTransitionLead,
  documentTransitions,
  leadStatusAfterCall,
  leadTransitions,
} from "@/lib/transitions";

describe("lead transitions", () => {
  it("allows only the defined forward transitions", () => {
    expect(canTransitionLead("NEW", "ASSIGNED")).toBe(true);
    expect(canTransitionLead("NEW", "CONTACTED")).toBe(false);
    expect(canTransitionLead("ASSIGNED", "CONTACTED")).toBe(true);
    expect(canTransitionLead("CONTACTED", "INTERESTED")).toBe(true);
    expect(canTransitionLead("CONTACTED", "NOT_INTERESTED")).toBe(true);
    expect(canTransitionLead("CONTACTED", "FOLLOW_UP")).toBe(true);
    expect(canTransitionLead("INTERESTED", "CONVERTED")).toBe(true);
    expect(canTransitionLead("CONVERTED", "CLOSED")).toBe(true);
  });

  it("treats CLOSED as terminal", () => {
    expect(leadTransitions.CLOSED).toHaveLength(0);
    expect(canTransitionLead("CLOSED", "CONTACTED")).toBe(false);
  });
});

describe("document transitions", () => {
  it("verifies/rejects only from UPLOADED and allows re-upload from REJECTED", () => {
    expect(canTransitionDocument("UPLOADED", "VERIFIED")).toBe(true);
    expect(canTransitionDocument("UPLOADED", "REJECTED")).toBe(true);
    expect(canTransitionDocument("PENDING", "VERIFIED")).toBe(false);
    expect(canTransitionDocument("VERIFIED", "REJECTED")).toBe(false);
    expect(canTransitionDocument("REJECTED", "UPLOADED")).toBe(true);
    expect(documentTransitions.VERIFIED).toHaveLength(0);
  });
});

describe("application transitions", () => {
  it("enforces the bank pipeline", () => {
    expect(canTransitionApplication("DOCUMENTS_PENDING", "SUBMITTED_TO_BANK")).toBe(true);
    expect(canTransitionApplication("SUBMITTED_TO_BANK", "UNDER_REVIEW")).toBe(true);
    expect(canTransitionApplication("UNDER_REVIEW", "APPROVED")).toBe(true);
    expect(canTransitionApplication("UNDER_REVIEW", "REJECTED")).toBe(true);
    expect(canTransitionApplication("APPROVED", "DISBURSED")).toBe(true);
    expect(canTransitionApplication("DISBURSED", "CLOSED")).toBe(true);
  });

  it("blocks invalid shortcuts and terminal exits", () => {
    expect(canTransitionApplication("DOCUMENTS_PENDING", "APPROVED")).toBe(false);
    expect(canTransitionApplication("APPROVED", "CLOSED")).toBe(false);
    expect(canTransitionApplication("CLOSED", "DOCUMENTS_PENDING")).toBe(false);
    expect(applicationTransitions.CLOSED).toHaveLength(0);
  });
});

describe("assertTransition", () => {
  it("does not throw for allowed transitions and throws otherwise", () => {
    expect(() => assertTransition("lead", "NEW", "ASSIGNED", leadTransitions.NEW)).not.toThrow();
    expect(() => assertTransition("lead", "NEW", "CONVERTED", leadTransitions.NEW)).toThrow(/Invalid lead transition/);
  });
});

describe("leadStatusAfterCall", () => {
  it("moves NEW/ASSIGNED to CONTACTED on a call", () => {
    expect(leadStatusAfterCall("CONNECTED", "ASSIGNED")).toBe("CONTACTED");
    expect(leadStatusAfterCall("NO_ANSWER", "NEW")).toBe("CONTACTED");
  });

  it("routes callback outcomes to FOLLOW_UP once the lead is contactable", () => {
    expect(leadStatusAfterCall("CALLBACK", "CONTACTED")).toBe("FOLLOW_UP");
    expect(leadStatusAfterCall("CALLBACK", "FOLLOW_UP")).toBe("FOLLOW_UP");
    // ASSIGNED must move through CONTACTED first per the lead state machine.
    expect(leadStatusAfterCall("CALLBACK", "ASSIGNED")).toBeNull();
  });

  it("never changes converted/closed leads", () => {
    expect(leadStatusAfterCall("CONNECTED", "CONVERTED")).toBeNull();
    expect(leadStatusAfterCall("CALLBACK", "CLOSED")).toBeNull();
  });
});
