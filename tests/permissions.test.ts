import { describe, expect, it } from "vitest";
import {
  canAccessAdminArea,
  canAccessLead,
  canAccessStaffArea,
  canManageApplication,
  canViewDocument,
  isAdmin,
  isStaff,
} from "@/lib/permissions";

const admin = { id: "admin-1", role: "ADMIN" as const };
const staff = { id: "staff-1", role: "STAFF" as const };
const otherStaff = { id: "staff-2", role: "STAFF" as const };

describe("role guards", () => {
  it("restricts the admin area to admins and staff area to staff", () => {
    expect(canAccessAdminArea("ADMIN")).toBe(true);
    expect(canAccessAdminArea("STAFF")).toBe(false);
    expect(canAccessStaffArea("STAFF")).toBe(true);
    expect(canAccessStaffArea("ADMIN")).toBe(false);
  });

  it("identifies roles", () => {
    expect(isAdmin(admin)).toBe(true);
    expect(isAdmin(staff)).toBe(false);
    expect(isStaff(staff)).toBe(true);
  });
});

describe("lead access", () => {
  it("lets admins see any lead", () => {
    expect(canAccessLead(admin, { currentAssigneeId: otherStaff.id })).toBe(true);
    expect(canAccessLead(admin, { currentAssigneeId: null })).toBe(true);
  });

  it("lets staff see only their assigned leads", () => {
    expect(canAccessLead(staff, { currentAssigneeId: staff.id })).toBe(true);
    expect(canAccessLead(staff, { currentAssigneeId: otherStaff.id })).toBe(false);
    expect(canAccessLead(staff, { currentAssigneeId: null })).toBe(false);
  });
});

describe("application access", () => {
  it("lets admins manage any application", () => {
    expect(canManageApplication(admin, { assignedToId: otherStaff.id })).toBe(true);
  });

  it("lets staff manage only their own applications", () => {
    expect(canManageApplication(staff, { assignedToId: staff.id })).toBe(true);
    expect(canManageApplication(staff, { assignedToId: otherStaff.id })).toBe(false);
  });
});

describe("document access", () => {
  it("allows admin, uploader, or current lead owner", () => {
    const doc = { uploadedById: otherStaff.id, lead: { currentAssigneeId: staff.id } };
    expect(canViewDocument(admin, doc)).toBe(true);
    expect(canViewDocument({ id: otherStaff.id, role: "STAFF" }, doc)).toBe(true);
    expect(canViewDocument(staff, doc)).toBe(true);
    expect(canViewDocument(otherStaff, { uploadedById: "someone-else", lead: { currentAssigneeId: staff.id } })).toBe(false);
  });
});
