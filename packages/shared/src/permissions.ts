export const ROLES = [
  "OWNER",
  "ADMIN",
  "ANALYST",
  "MEDIA_BUYER",
  "VIEWER",
  "CLIENT_VIEWER",
] as const;

export type MemberRole = (typeof ROLES)[number];

export const PERMISSIONS = [
  "workspace.manage",
  "integration.connect",
  "integration.disconnect",
  "integration.view_credentials_status",
  "ads.view",
  "ads.sync",
  "report.export",
  "alert.manage",
  "competitor.manage",
  "ai.ask",
  "billing.manage",
  "team.manage",
  "company.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL: Permission[] = [...PERMISSIONS];

export const ROLE_PERMISSIONS: Record<MemberRole, Permission[]> = {
  OWNER: ALL,
  ADMIN: ALL.filter((p) => p !== "billing.manage"),
  ANALYST: [
    "ads.view",
    "ads.sync",
    "report.export",
    "alert.manage",
    "competitor.manage",
    "ai.ask",
    "integration.view_credentials_status",
  ],
  MEDIA_BUYER: [
    "ads.view",
    "ads.sync",
    "report.export",
    "alert.manage",
    "ai.ask",
    "integration.connect",
    "integration.view_credentials_status",
  ],
  VIEWER: ["ads.view", "ai.ask", "integration.view_credentials_status"],
  CLIENT_VIEWER: ["ads.view"],
};

export function can(role: MemberRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission);
}
