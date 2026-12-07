"use client";

import { authClient } from "@/lib/auth/auth-client";
import { DEFAULT_ROLE, roles } from "@/lib/auth/permissions";
import {
    AlertDialog,
    Avatar,
    Button,
    Chip,
    Dropdown,
    EmptyState,
    Input,
    InputGroup,
    Label,
    ListBox,
    Pagination,
    Select,
    Skeleton,
    Table,
    TextField,
    type SortDescriptor,
} from "@heroui/react";
import {
    Ban,
    Check,
    KeyRound,
    LogIn,
    MoreVertical,
    Search,
    ShieldAlert,
    ShieldCheck,
    Trash2,
    UserCog,
    Users,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { UserRole } from "@/enum/user";

// ---------------------------------------------------------------------------
// Types & constants
// ---------------------------------------------------------------------------

type AdminUser = {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    /** Bisa multi-role dipisah koma, mis. "admin,user" (format better-auth). */
    role?: string | null;
    banned?: boolean | null;
    banReason?: string | null;
    banExpires?: string | Date | null;
    createdAt: string | Date;
};

type QuickFilter =
    | "all"
    | "role-admin"
    | "role-admin-opd"
    | "role-user"
    | "status-active"
    | "status-banned";

type ConfirmAction =
    | { type: "ban"; user: AdminUser }
    | { type: "unban"; user: AdminUser }
    | { type: "delete"; user: AdminUser }
    | { type: "set-password"; user: AdminUser }
    | { type: "set-role"; user: AdminUser; role: UserRole }
    | null;

type MutationResult = { error: { message?: string } | null };
type CheckArgs = Parameters<typeof authClient.admin.checkRolePermission>[0];

const ROLE_LABEL: Record<UserRole, string> = {
    [UserRole.ADMIN]: "Admin",
    [UserRole.ADMIN_OPD]: "Admin OPD",
    [UserRole.USER]: "User",
};

const ROLE_CHIP_COLOR: Record<UserRole, "accent" | "warning" | "default"> = {
    [UserRole.ADMIN]: "accent",
    [UserRole.ADMIN_OPD]: "warning",
    [UserRole.USER]: "default",
};

/** Daftar role yang bisa di-assign diambil dari konfigurasi access control, bukan dari enum. */
const ASSIGNABLE_ROLES = Object.keys(roles) as UserRole[];

const PAGE_SIZE = 10;
const MIN_PASSWORD_LENGTH = 8;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Parse kolom role (format better-auth: "a" atau "a,b"). Kosong => defaultRole. */
const getRoles = (r?: string | null): string[] => {
    const parsed = (r ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    return parsed.length ? parsed : [DEFAULT_ROLE];
};

const roleLabel = (r: string) => ROLE_LABEL[r as UserRole] ?? r;
const roleColor = (r: string) => ROLE_CHIP_COLOR[r as UserRole] ?? "default";
const rolesLabel = (r?: string | null) => getRoles(r).map(roleLabel).join(", ");

/** Ban dianggap aktif hanya jika belum kedaluwarsa. */
const isBanned = (user: AdminUser): boolean => {
    if (!user.banned) return false;
    if (!user.banExpires) return true;
    return new Date(user.banExpires).getTime() > Date.now();
};

const initials = (name: string) =>
    name
        .split(" ")
        .filter(Boolean)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "?";

const formatDate = (value: string | Date) =>
    new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(value));

const getPageItems = (page: number, total: number): (number | string)[] => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const items: (number | string)[] = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(total - 1, page + 1);
    if (start > 2) items.push("e1");
    for (let i = start; i <= end; i++) items.push(i);
    if (end < total - 1) items.push("e2");
    items.push(total);
    return items;
};

function DialogError({ message }: { message: string | null }) {
    if (!message) return null;
    return (
        <div
            role="alert"
            className="mt-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger-soft-foreground"
        >
            {message}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function UserManagementTable() {
    const { data: session, isPending: isSessionPending } = authClient.useSession();
    const currentUserId = session?.user?.id;
    const currentRole = (session?.user as { role?: string | null } | undefined)?.role ?? DEFAULT_ROLE;

    /**
     * Cek permission lewat access control better-auth (sinkron, berdasarkan role
     * session saat ini). Hanya untuk UI; penegakan sebenarnya tetap di server.
     */
    const can = (permissions: CheckArgs["permissions"]): boolean =>
        !!session &&
        authClient.admin.checkRolePermission({
            role: currentRole as CheckArgs["role"],
            permissions,
        } as CheckArgs);

    const canList = can({ user: ["list"] });
    const canSetRole = can({ user: ["set-role"] });
    const canSetPassword = can({ user: ["set-password"] });
    const canImpersonate = can({ user: ["impersonate"] });
    const canBan = can({ user: ["ban"] }); // juga mencakup unban
    const canDelete = can({ user: ["delete"] });
    const hasAnyRowAction = canSetRole || canSetPassword || canImpersonate || canBan || canDelete;

    const [users, setUsers] = useState<AdminUser[]>([]);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isMutating, setIsMutating] = useState(false);

    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
    const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
        column: "createdAt",
        direction: "descending",
    });

    const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
    const [displayAction, setDisplayAction] = useState<ConfirmAction>(null);
    const [newPassword, setNewPassword] = useState("");

    const [actionError, setActionError] = useState<string | null>(null);
    const [dialogError, setDialogError] = useState<string | null>(null);

    const requestId = useRef(0);

    const openConfirm = (action: Exclude<ConfirmAction, null>) => {
        setDialogError(null);
        setNewPassword("");
        setDisplayAction(action);
        setConfirmAction(action);
    };

    const closeConfirm = () => {
        setConfirmAction(null);
        setNewPassword("");
        setDialogError(null);
    };

    useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(t);
    }, [searchInput]);

    const fetchUsers = useCallback(async () => {
        const id = ++requestId.current;
        setIsLoading(true);
        setActionError(null);

        try {
            let filter: {
                filterField?: string;
                filterValue?: string | boolean;
                filterOperator?: "eq" | "contains";
            } = {};

            // Role memakai "contains" karena kolom role bisa multi-role ("admin,user").
            switch (quickFilter) {
                case "role-admin":
                    filter = { filterField: "role", filterValue: UserRole.ADMIN, filterOperator: "contains" };
                    break;
                case "role-admin-opd":
                    filter = { filterField: "role", filterValue: UserRole.ADMIN_OPD, filterOperator: "contains" };
                    break;
                case "role-user":
                    filter = { filterField: "role", filterValue: UserRole.USER, filterOperator: "contains" };
                    break;
                // Pastikan kolom `banned` NOT NULL DEFAULT false agar filter "Aktif" lengkap.
                case "status-active":
                    filter = { filterField: "banned", filterValue: false, filterOperator: "eq" };
                    break;
                case "status-banned":
                    filter = { filterField: "banned", filterValue: true, filterOperator: "eq" };
                    break;
            }

            const { data, error } = await authClient.admin.listUsers({
                query: {
                    ...(search
                        ? {
                            searchValue: search,
                            searchField: search.includes("@") ? "email" : "name",
                            searchOperator: "contains",
                        }
                        : {}),
                    ...(filter.filterField ? filter : {}),
                    limit: PAGE_SIZE,
                    offset: (page - 1) * PAGE_SIZE,
                    sortBy: String(sortDescriptor.column),
                    sortDirection: sortDescriptor.direction === "descending" ? "desc" : "asc",
                },
            });

            if (id !== requestId.current) return;

            if (error) {
                setActionError(error.message ?? "Gagal memuat data pengguna");
                return;
            }

            setUsers((data?.users ?? []) as AdminUser[]);
            setTotal(data?.total ?? 0);
        } catch {
            if (id === requestId.current) setActionError("Gagal memuat data pengguna");
        } finally {
            if (id === requestId.current) setIsLoading(false);
        }
    }, [search, page, sortDescriptor, quickFilter]);

    // Jangan memanggil listUsers bila role saat ini tidak punya permission `user:list`.
    useEffect(() => {
        if (canList) fetchUsers();
    }, [canList, fetchUsers]);

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    useEffect(() => {
        if (!isLoading && page > totalPages) setPage(totalPages);
    }, [isLoading, page, totalPages]);

    // -- Mutations -----------------------------------------------------------

    const runMutation = async (
        fn: () => Promise<MutationResult>,
        fallbackMessage: string,
        opts: { inDialog: boolean; refetch?: boolean } = { inDialog: true },
    ): Promise<boolean> => {
        const report = (msg: string) => (opts.inDialog ? setDialogError(msg) : setActionError(msg));

        setIsMutating(true);
        setActionError(null);
        setDialogError(null);
        try {
            const { error } = await fn();
            if (error) {
                report(error.message ?? fallbackMessage);
                return false;
            }
            if (opts.refetch !== false) await fetchUsers();
            if (opts.inDialog) closeConfirm();
            return true;
        } catch {
            report(fallbackMessage);
            return false;
        } finally {
            setIsMutating(false);
        }
    };

    // `role` bertipe union key dari `roles` karena adminClient({ ac, roles }) sudah dikonfigurasi.
    const handleSetRole = (user: AdminUser, role: UserRole) =>
        runMutation(() => authClient.admin.setRole({ userId: user.id, role }), "Gagal mengubah role");

    const handleBan = (user: AdminUser) =>
        runMutation(
            () => authClient.admin.banUser({ userId: user.id, banReason: "Dinonaktifkan oleh admin" }),
            "Gagal menonaktifkan pengguna",
        );

    const handleUnban = (user: AdminUser) =>
        runMutation(() => authClient.admin.unbanUser({ userId: user.id }), "Gagal mengaktifkan kembali pengguna");

    const handleDelete = (user: AdminUser) =>
        runMutation(() => authClient.admin.removeUser({ userId: user.id }), "Gagal menghapus pengguna");

    const handleSetPassword = (user: AdminUser) => {
        if (newPassword.length < MIN_PASSWORD_LENGTH) {
            setDialogError(`Password minimal ${MIN_PASSWORD_LENGTH} karakter`);
            return;
        }
        return runMutation(
            () => authClient.admin.setUserPassword({ userId: user.id, newPassword }),
            "Gagal mengubah password",
            { inDialog: true, refetch: false },
        );
    };

    const handleImpersonate = async (user: AdminUser) => {
        const ok = await runMutation(
            () => authClient.admin.impersonateUser({ userId: user.id }),
            "Gagal impersonate pengguna",
            { inDialog: false, refetch: false },
        );
        if (ok) window.location.href = "/dashboard";
    };

    // -- Handlers ------------------------------------------------------------

    const handleFilterChange = (key: React.Key | null) => {
        if (!key) return;
        setQuickFilter(key as QuickFilter);
        setPage(1);
    };

    const handleSortChange = (descriptor: SortDescriptor) => {
        setSortDescriptor(descriptor);
        setPage(1);
    };

    // -- Derived -------------------------------------------------------------

    const dialogUserName = displayAction?.user.name ?? "";
    const showInitialSkeleton = isLoading && users.length === 0;

    // -- Guard akses halaman (setelah semua hook) ----------------------------

    if (isSessionPending) {
        return (
            <div className="flex flex-col gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full rounded-md" />
                ))}
            </div>
        );
    }

    if (!canList) {
        return (
            <EmptyState className="flex w-full flex-col items-center justify-center gap-3 py-12 text-center">
                <ShieldAlert className="size-6 text-muted" />
                <span className="text-sm text-muted">Anda tidak memiliki izin untuk mengelola pengguna.</span>
            </EmptyState>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                    <Users className="size-5 text-muted" />
                    <h2 className="text-base font-semibold">Manajemen Pengguna</h2>
                    <Chip size="sm">{total} pengguna</Chip>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <InputGroup className="w-full sm:w-64">
                        <InputGroup.Prefix>
                            <Search className="size-4 text-muted" />
                        </InputGroup.Prefix>
                        <Input
                            placeholder="Cari nama atau email..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />
                    </InputGroup>

                    <Select
                        className="w-full sm:w-48"
                        selectedKey={quickFilter}
                        onSelectionChange={handleFilterChange}
                    >
                        <Label className="sr-only">Filter</Label>
                        <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                        </Select.Trigger>
                        <Select.Popover>
                            <ListBox>
                                <ListBox.Item id="all" textValue="Semua pengguna">
                                    <Label>Semua pengguna</Label>
                                </ListBox.Item>
                                <ListBox.Item id="role-admin" textValue="Role: Admin">
                                    <Label>Role: Admin</Label>
                                </ListBox.Item>
                                <ListBox.Item id="role-admin-opd" textValue="Role: Admin OPD">
                                    <Label>Role: Admin OPD</Label>
                                </ListBox.Item>
                                <ListBox.Item id="role-user" textValue="Role: User">
                                    <Label>Role: User</Label>
                                </ListBox.Item>
                                <ListBox.Item id="status-active" textValue="Status: Aktif">
                                    <Label>Status: Aktif</Label>
                                </ListBox.Item>
                                <ListBox.Item id="status-banned" textValue="Status: Dinonaktifkan">
                                    <Label>Status: Dinonaktifkan</Label>
                                </ListBox.Item>
                            </ListBox>
                        </Select.Popover>
                    </Select>
                </div>
            </div>

            {actionError && (
                <div
                    role="alert"
                    className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger-soft-foreground"
                >
                    {actionError}
                </div>
            )}

            {/* Table */}
            <div
                aria-busy={isLoading}
                className={isLoading && users.length > 0 ? "opacity-60 transition-opacity" : "transition-opacity"}
            >
                <Table>
                    <Table.ScrollContainer>
                        <Table.Content
                            aria-label="Tabel pengguna"
                            sortDescriptor={sortDescriptor}
                            onSortChange={handleSortChange}
                        >
                            <Table.Header>
                                <Table.Column id="name" allowsSorting isRowHeader>
                                    {({ sortDirection }) => (
                                        <Table.SortableColumnHeader sortDirection={sortDirection}>
                                            Pengguna
                                        </Table.SortableColumnHeader>
                                    )}
                                </Table.Column>
                                <Table.Column id="role">Role</Table.Column>
                                <Table.Column id="status">Status</Table.Column>
                                <Table.Column id="createdAt" allowsSorting>
                                    {({ sortDirection }) => (
                                        <Table.SortableColumnHeader sortDirection={sortDirection}>
                                            Bergabung
                                        </Table.SortableColumnHeader>
                                    )}
                                </Table.Column>
                                <Table.Column id="actions">
                                    <span className="sr-only">Aksi</span>
                                </Table.Column>
                            </Table.Header>

                            <Table.Body
                                items={users}
                                renderEmptyState={() =>
                                    isLoading ? null : (
                                        <EmptyState className="flex h-full w-full flex-col items-center justify-center gap-4 text-center">
                                            <Users className="size-6 text-muted" />
                                            <span className="text-sm text-muted">Tidak ada pengguna ditemukan</span>
                                        </EmptyState>
                                    )
                                }
                            >
                                {(user) => {
                                    const userRoles = getRoles(user.role);
                                    const banned = isBanned(user);
                                    const isSelf = user.id === currentUserId;

                                    return (
                                        <Table.Row id={user.id}>
                                            <Table.Cell>
                                                <div className="flex items-center gap-3">
                                                    <Avatar>
                                                        <Avatar.Image src={user.image ?? undefined} alt={user.name} />
                                                        <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
                                                    </Avatar>
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">
                                                            {user.name}
                                                            {isSelf && (
                                                                <span className="ms-2 text-xs text-muted">(Anda)</span>
                                                            )}
                                                        </span>
                                                        <span className="text-sm text-muted">{user.email}</span>
                                                    </div>
                                                </div>
                                            </Table.Cell>
                                            <Table.Cell>
                                                <div className="flex flex-wrap gap-1">
                                                    {userRoles.map((r) => (
                                                        <Chip key={r} size="sm" color={roleColor(r)}>
                                                            {roleLabel(r)}
                                                        </Chip>
                                                    ))}
                                                </div>
                                            </Table.Cell>
                                            <Table.Cell>
                                                <Chip size="sm" color={banned ? "danger" : "success"}>
                                                    {banned ? "Dinonaktifkan" : "Aktif"}
                                                </Chip>
                                            </Table.Cell>
                                            <Table.Cell>{formatDate(user.createdAt)}</Table.Cell>
                                            <Table.Cell>
                                                {hasAnyRowAction && (
                                                    <Dropdown>
                                                        <Button
                                                            isIconOnly
                                                            size="sm"
                                                            variant="tertiary"
                                                            aria-label={`Aksi untuk ${user.name}`}
                                                            isDisabled={isMutating}
                                                        >
                                                            <MoreVertical className="size-4" />
                                                        </Button>
                                                        <Dropdown.Popover>
                                                            <Dropdown.Menu
                                                                onAction={(key) => {
                                                                    switch (key) {
                                                                        case "set-password":
                                                                            openConfirm({ type: "set-password", user });
                                                                            break;
                                                                        case "impersonate":
                                                                            handleImpersonate(user);
                                                                            break;
                                                                        case "ban":
                                                                            openConfirm({ type: "ban", user });
                                                                            break;
                                                                        case "unban":
                                                                            openConfirm({ type: "unban", user });
                                                                            break;
                                                                        case "delete":
                                                                            openConfirm({ type: "delete", user });
                                                                            break;
                                                                    }
                                                                }}
                                                            >
                                                                {canSetRole && (
                                                                    <Dropdown.SubmenuTrigger>
                                                                        <Dropdown.Item
                                                                            id="change-role"
                                                                            textValue="Ubah role"
                                                                            isDisabled={isSelf}
                                                                        >
                                                                            <UserCog className="size-4 text-muted" />
                                                                            <Label>Ubah role</Label>
                                                                            <Dropdown.SubmenuIndicator className="ms-auto" />
                                                                        </Dropdown.Item>
                                                                        <Dropdown.Popover>
                                                                            <Dropdown.Menu
                                                                                selectionMode="single"
                                                                                disallowEmptySelection
                                                                                selectedKeys={new Set(userRoles)}
                                                                                onSelectionChange={(keys) => {
                                                                                    const next = [...keys][0] as
                                                                                        | UserRole
                                                                                        | undefined;
                                                                                    if (next && !(userRoles.length === 1 && userRoles[0] === next)) {
                                                                                        openConfirm({
                                                                                            type: "set-role",
                                                                                            user,
                                                                                            role: next,
                                                                                        });
                                                                                    }
                                                                                }}
                                                                            >
                                                                                {ASSIGNABLE_ROLES.map((r) => (
                                                                                    <Dropdown.Item
                                                                                        key={r}
                                                                                        id={r}
                                                                                        textValue={roleLabel(r)}
                                                                                    >
                                                                                        <Label>{roleLabel(r)}</Label>
                                                                                        <Dropdown.ItemIndicator>
                                                                                            <Check className="size-4" />
                                                                                        </Dropdown.ItemIndicator>
                                                                                    </Dropdown.Item>
                                                                                ))}
                                                                            </Dropdown.Menu>
                                                                        </Dropdown.Popover>
                                                                    </Dropdown.SubmenuTrigger>
                                                                )}
                                                                {canSetPassword && (
                                                                    <Dropdown.Item
                                                                        id="set-password"
                                                                        textValue="Atur Ulang Password"
                                                                    >
                                                                        <KeyRound className="size-4 text-muted" />
                                                                        <Label>Atur ulang password</Label>
                                                                    </Dropdown.Item>
                                                                )}
                                                                {canImpersonate && (
                                                                    <Dropdown.Item
                                                                        id="impersonate"
                                                                        textValue="Login sebagai pengguna ini"
                                                                        isDisabled={isSelf}
                                                                    >
                                                                        <LogIn className="size-4 text-muted" />
                                                                        <Label>Login sebagai pengguna ini</Label>
                                                                    </Dropdown.Item>
                                                                )}
                                                                {canBan &&
                                                                    (banned ? (
                                                                        <Dropdown.Item
                                                                            id="unban"
                                                                            textValue="Aktifkan Kembali"
                                                                        >
                                                                            <ShieldCheck className="size-4 text-muted" />
                                                                            <Label>Aktifkan kembali</Label>
                                                                        </Dropdown.Item>
                                                                    ) : (
                                                                        <Dropdown.Item
                                                                            id="ban"
                                                                            textValue="Nonaktifkan"
                                                                            variant="danger"
                                                                            isDisabled={isSelf}
                                                                        >
                                                                            <Ban className="size-4" />
                                                                            <Label>Nonaktifkan</Label>
                                                                        </Dropdown.Item>
                                                                    ))}
                                                                {canDelete && (
                                                                    <Dropdown.Item
                                                                        id="delete"
                                                                        textValue="Hapus"
                                                                        variant="danger"
                                                                        isDisabled={isSelf}
                                                                    >
                                                                        <Trash2 className="size-4" />
                                                                        <Label>Hapus pengguna</Label>
                                                                    </Dropdown.Item>
                                                                )}
                                                            </Dropdown.Menu>
                                                        </Dropdown.Popover>
                                                    </Dropdown>
                                                )}
                                            </Table.Cell>
                                        </Table.Row>
                                    );
                                }}
                            </Table.Body>
                        </Table.Content>
                    </Table.ScrollContainer>

                    <Table.Footer>
                        {showInitialSkeleton ? (
                            <div className="flex w-full flex-col gap-2 py-1">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Skeleton key={i} className="h-10 w-full rounded-md" />
                                ))}
                            </div>
                        ) : (
                            <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-sm text-muted">
                                    {total === 0
                                        ? "0 hasil"
                                        : `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} dari ${total} hasil`}
                                </span>

                                {totalPages > 1 && (
                                    <Pagination size="sm">
                                        <Pagination.Content>
                                            <Pagination.Item>
                                                <Pagination.Previous
                                                    isDisabled={page <= 1 || isLoading}
                                                    onPress={() => setPage((p) => Math.max(1, p - 1))}
                                                >
                                                    <Pagination.PreviousIcon />
                                                    <span>Sebelumnya</span>
                                                </Pagination.Previous>
                                            </Pagination.Item>

                                            {getPageItems(page, totalPages).map((item) =>
                                                typeof item === "number" ? (
                                                    <Pagination.Item key={item}>
                                                        <Pagination.Link
                                                            isActive={item === page}
                                                            onPress={() => setPage(item)}
                                                        >
                                                            {item}
                                                        </Pagination.Link>
                                                    </Pagination.Item>
                                                ) : (
                                                    <Pagination.Item key={item}>
                                                        <Pagination.Ellipsis />
                                                    </Pagination.Item>
                                                ),
                                            )}

                                            <Pagination.Item>
                                                <Pagination.Next
                                                    isDisabled={page >= totalPages || isLoading}
                                                    onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                                                >
                                                    <span>Berikutnya</span>
                                                    <Pagination.NextIcon />
                                                </Pagination.Next>
                                            </Pagination.Item>
                                        </Pagination.Content>
                                    </Pagination>
                                )}
                            </div>
                        )}
                    </Table.Footer>
                </Table>
            </div>

            {/* Confirm: Set role */}
            <AlertDialog
                isOpen={confirmAction?.type === "set-role"}
                onOpenChange={(open) => !open && closeConfirm()}
            >
                <AlertDialog.Container>
                    <AlertDialog.Dialog>
                        <AlertDialog.Header>
                            <AlertDialog.Icon status="warning" />
                            <AlertDialog.Heading>Ubah role pengguna?</AlertDialog.Heading>
                        </AlertDialog.Header>
                        <AlertDialog.Body>
                            <p>
                                Role <strong>{dialogUserName}</strong> akan diubah dari{" "}
                                <strong>{displayAction ? rolesLabel(displayAction.user.role) : ""}</strong> menjadi{" "}
                                <strong>
                                    {displayAction?.type === "set-role" ? roleLabel(displayAction.role) : ""}
                                </strong>
                                . Hak akses akan berubah sesuai role baru.
                            </p>
                            <DialogError message={dialogError} />
                        </AlertDialog.Body>
                        <AlertDialog.Footer>
                            <Button variant="tertiary" onPress={closeConfirm}>
                                Batal
                            </Button>
                            <Button
                                variant="primary"
                                isDisabled={isMutating}
                                onPress={() =>
                                    confirmAction?.type === "set-role" &&
                                    handleSetRole(confirmAction.user, confirmAction.role)
                                }
                            >
                                Ubah Role
                            </Button>
                        </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                </AlertDialog.Container>
            </AlertDialog>

            {/* Confirm: Ban */}
            <AlertDialog isOpen={confirmAction?.type === "ban"} onOpenChange={(open) => !open && closeConfirm()}>
                <AlertDialog.Container>
                    <AlertDialog.Dialog>
                        <AlertDialog.Header>
                            <AlertDialog.Icon status="danger" />
                            <AlertDialog.Heading>Nonaktifkan pengguna ini?</AlertDialog.Heading>
                        </AlertDialog.Header>
                        <AlertDialog.Body>
                            <p>
                                <strong>{dialogUserName}</strong> tidak akan bisa masuk lagi dan semua sesi aktifnya
                                akan dicabut.
                            </p>
                            <DialogError message={dialogError} />
                        </AlertDialog.Body>
                        <AlertDialog.Footer>
                            <Button variant="tertiary" onPress={closeConfirm}>
                                Batal
                            </Button>
                            <Button
                                variant="danger"
                                isDisabled={isMutating}
                                onPress={() => confirmAction?.type === "ban" && handleBan(confirmAction.user)}
                            >
                                Nonaktifkan
                            </Button>
                        </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                </AlertDialog.Container>
            </AlertDialog>

            {/* Confirm: Unban */}
            <AlertDialog isOpen={confirmAction?.type === "unban"} onOpenChange={(open) => !open && closeConfirm()}>
                <AlertDialog.Container>
                    <AlertDialog.Dialog>
                        <AlertDialog.Header>
                            <AlertDialog.Icon status="accent" />
                            <AlertDialog.Heading>Aktifkan kembali pengguna ini?</AlertDialog.Heading>
                        </AlertDialog.Header>
                        <AlertDialog.Body>
                            <p>
                                <strong>{dialogUserName}</strong> akan bisa masuk kembali ke aplikasi.
                            </p>
                            <DialogError message={dialogError} />
                        </AlertDialog.Body>
                        <AlertDialog.Footer>
                            <Button variant="tertiary" onPress={closeConfirm}>
                                Batal
                            </Button>
                            <Button
                                variant="primary"
                                isDisabled={isMutating}
                                onPress={() => confirmAction?.type === "unban" && handleUnban(confirmAction.user)}
                            >
                                Aktifkan
                            </Button>
                        </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                </AlertDialog.Container>
            </AlertDialog>

            {/* Confirm: Delete */}
            <AlertDialog isOpen={confirmAction?.type === "delete"} onOpenChange={(open) => !open && closeConfirm()}>
                <AlertDialog.Container>
                    <AlertDialog.Dialog>
                        <AlertDialog.Header>
                            <AlertDialog.Icon status="danger" />
                            <AlertDialog.Heading>Hapus pengguna secara permanen?</AlertDialog.Heading>
                        </AlertDialog.Header>
                        <AlertDialog.Body>
                            <p>
                                Tindakan ini akan menghapus <strong>{dialogUserName}</strong> beserta seluruh datanya
                                dan tidak dapat dibatalkan.
                            </p>
                            <DialogError message={dialogError} />
                        </AlertDialog.Body>
                        <AlertDialog.Footer>
                            <Button variant="tertiary" onPress={closeConfirm}>
                                Batal
                            </Button>
                            <Button
                                variant="danger"
                                isDisabled={isMutating}
                                onPress={() => confirmAction?.type === "delete" && handleDelete(confirmAction.user)}
                            >
                                Hapus Permanen
                            </Button>
                        </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                </AlertDialog.Container>
            </AlertDialog>

            {/* Set password */}
            <AlertDialog
                isOpen={confirmAction?.type === "set-password"}
                onOpenChange={(open) => !open && closeConfirm()}
            >
                <AlertDialog.Container>
                    <AlertDialog.Dialog>
                        <AlertDialog.Header>
                            <AlertDialog.Icon status="accent" />
                            <AlertDialog.Heading>Atur ulang password</AlertDialog.Heading>
                        </AlertDialog.Header>
                        <AlertDialog.Body>
                            <p className="mb-3 text-sm text-muted">
                                Password baru untuk <strong>{dialogUserName}</strong>
                            </p>
                            <TextField
                                type="password"
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={(v) => setNewPassword(v)}
                                autoFocus
                            >
                                <Label>Password baru</Label>
                                <Input placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`} />
                            </TextField>
                            <DialogError message={dialogError} />
                        </AlertDialog.Body>
                        <AlertDialog.Footer>
                            <Button variant="tertiary" onPress={closeConfirm}>
                                Batal
                            </Button>
                            <Button
                                variant="primary"
                                isDisabled={isMutating || newPassword.length < MIN_PASSWORD_LENGTH}
                                onPress={() =>
                                    confirmAction?.type === "set-password" && handleSetPassword(confirmAction.user)
                                }
                            >
                                Simpan
                            </Button>
                        </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                </AlertDialog.Container>
            </AlertDialog>
        </div>
    );
}