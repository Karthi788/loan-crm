import type { Role } from "@prisma/client";

/**
 * Pure permission helpers. These are intentionally free of database access so
 * they can be unit-tested and safely reused across server actions/routes.
 */

export type Actor = { id: string; role: Role };

export function isAdmin(user: Pick<Actor, "role">) {
  return user.role === "ADMIN";
}

export function isStaff(user: Pick<Actor, "role">) {
  return user.role === "STAFF";
}

/** Admin portal (desktop + mobile admin) is restricted to ADMIN. */
export function canAccessAdminArea(role: Role) {
  return role === "ADMIN";
}

/** Staff portal is restricted to STAFF. */
export function canAccessStaffArea(role: Role) {
  return role === "STAFF";
}

/** Admins may view any lead; staff may only view leads currently assigned to them. */
export function canAccessLead(user: Actor, lead: { currentAssigneeId: string | null }) {
  return isAdmin(user) || lead.currentAssigneeId === user.id;
}

/** Admins may manage any application; staff only their own applications. */
export function canManageApplication(user: Actor, application: { assignedToId: string }) {
  return isAdmin(user) || application.assignedToId === user.id;
}

/** Admins may view any document; staff may view documents on their leads or ones they uploaded. */
export function canViewDocument(
  user: Actor,
  document: { uploadedById: string; lead: { currentAssigneeId: string | null } },
) {
  return (
    isAdmin(user) ||
    document.uploadedById === user.id ||
    document.lead.currentAssigneeId === user.id
  );
}
