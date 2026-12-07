// src/lib/auth/permissions.ts
//
// Sumber tunggal (single source of truth) untuk role & permission.
// Dipakai oleh:
//   - server : admin({ ac, roles, adminRoles, defaultRole })
//   - client : adminClient({ ac, roles })
//   - UI     : authClient.admin.checkRolePermission(...)
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";
import { UserRole } from "@/enum/user";

/**
 * defaultStatements dari plugin admin sudah memuat:
 *   user   : create, list, set-role, ban, impersonate, delete, set-password, get, update
 *   session: list, revoke, delete
 * Tambahkan resource aplikasi di bawah bila ingin diatur lewat mekanisme yang sama.
 */
export const statement = {
    ...defaultStatements,
    // contoh resource aplikasi:
    // bmd: ["read", "create", "update", "delete"],
} as const;

export const ac = createAccessControl(statement);

/** ADMIN: seluruh permission manajemen user & session bawaan plugin admin. */
export const adminRole = ac.newRole({
    ...adminAc.statements,
    // bmd: ["read", "create", "update", "delete"],
});

/**
 * ADMIN_OPD: tidak punya akses ke endpoint manajemen user.
 * Tambahkan permission resource aplikasi di sini sesuai kebutuhan OPD.
 */
export const adminOpdRole = ac.newRole({
    // bmd: ["read", "create", "update"],
});

/** USER: tanpa permission admin. */
export const userRole = ac.newRole({});

/** Key HARUS sama persis dengan nilai string enum UserRole (dan nilai di kolom `role`). */
export const roles = {
    [UserRole.ADMIN]: adminRole,
    [UserRole.ADMIN_OPD]: adminOpdRole,
    [UserRole.USER]: userRole,
};

export const DEFAULT_ROLE = UserRole.USER;
export const ADMIN_ROLES = [UserRole.ADMIN];