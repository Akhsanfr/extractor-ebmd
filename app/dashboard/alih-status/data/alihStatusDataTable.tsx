"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    columnFacetingFeature,
    columnFilteringFeature,
    createColumnHelper,
    rowPaginationFeature,
    tableFeatures,
    useTable,
    type Column,
    type ColumnFiltersState,
    type PaginationState,
} from "@tanstack/react-table";
import {
    Button,
    Checkbox,
    CheckboxGroup,
    Input,
    ListBox,
    ListBoxItem,
    Pagination,
    Popover,
    Select,
    Table,
    type Key,
} from "@heroui/react";
import { Filter, X } from "lucide-react";
import { AlihStatusDataContract, PAGE_SIZE_OPTIONS } from "@/action/alih-status/data/contract";
import { actionGetListAlihStatusDataPaged } from "@/action/alih-status/data/action.read";
import { useStore } from "@nanostores/react";
import { $year } from "@/state/year.store";

type Row = AlihStatusDataContract.SelectPagedDTO["rows"][number];
type FacetMap = Map<string | null, number>;
type TableMeta = { serverFacets?: Record<string, FacetMap> };

const FACET_COLUMNS = ["permohonan", "BAPenelitian"] as const;
const EMPTY_FACET: FacetMap = new Map();
const EMPTY_ROWS: Row[] = [];

// Fitur + slot row model. Faceting dari server: factory membaca options.meta.
const features = tableFeatures({
    columnFilteringFeature,
    columnFacetingFeature,
    rowPaginationFeature,
    facetedUniqueValues: (table, columnId) => () =>
        (table.options.meta as TableMeta | undefined)?.serverFacets?.[columnId] ?? EMPTY_FACET,
});

const columnHelper = createColumnHelper<typeof features, Row>();

export function AlihStatusDataTable() {
    const tahun = useStore($year);
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

    const filterOf = (id: string) =>
        (columnFilters.find((f) => f.id === id)?.value as string[] | undefined) ?? undefined;

    const query = useQuery({
        queryKey: ["alih-status-data-paged", tahun, pagination, columnFilters],
        queryFn: async () => {
            if (!tahun) throw new Error("Tahun belum dipilih")
            const tahunNumber = Number(tahun)
            if (!tahunNumber) throw new Error("Tahun tidak valid");
            const res = await actionGetListAlihStatusDataPaged({
                tahun: tahunNumber,
                pageIndex: pagination.pageIndex,
                pageSize: pagination.pageSize as 10 | 25 | 50 | 100,
                permohonanNomor: filterOf("permohonan"),
                BAPenelitianNomor: filterOf("BAPenelitian"),
            });
            if (!res.success) throw new Error("Gagal memuat data alih status");
            return res.data;
        },
        placeholderData: keepPreviousData,
    });

    const rowCount = query.data?.rowCount ?? 0;

    // facet dari server -> Map<nomor, jumlah> per column id
    const serverFacets = useMemo<Record<string, FacetMap>>(
        () => ({
            permohonan: new Map(query.data?.facets.permohonan.map((f) => [f.value, f.count])),
            BAPenelitian: new Map(query.data?.facets.BAPenelitian.map((f) => [f.value, f.count])),
        }),
        [query.data?.facets]
    );

    const columns = useMemo(
        () =>
            columnHelper.columns([
                columnHelper.display({
                    id: "no",
                    header: "No",
                    cell: (info) => pagination.pageIndex * pagination.pageSize + info.row.index + 1,
                }),
                // ---- Data BMD (tambah kolom lain sesuai skema) ----
                columnHelper.accessor("nibar", { header: "NIBAR" }),
                columnHelper.accessor("tahun", { header: "Tahun" }),
                // ---- Permohonan ----
                columnHelper.accessor((r) => r.permohonan?.nomor ?? null, {
                    id: "permohonan",
                    header: "Permohonan",
                    cell: (info) => <SuratCell s={info.row.original.permohonan} />,
                }),
                // ---- BA Penelitian ----
                columnHelper.accessor((r) => r.BAPenelitian?.nomor ?? null, {
                    id: "BAPenelitian",
                    header: "BA Penelitian",
                    cell: (info) => <SuratCell s={info.row.original.BAPenelitian} />,
                }),
            ]),
        [pagination.pageIndex, pagination.pageSize]
    );

    const table = useTable(
        {
            features,
            columns,
            data: query.data?.rows ?? EMPTY_ROWS,
            rowCount,
            getRowId: (row) => String(row.id),
            meta: { serverFacets } satisfies TableMeta,
            state: { pagination, columnFilters },
            onPaginationChange: setPagination,
            onColumnFiltersChange: (updater) => {
                setColumnFilters(updater);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
            },
            manualPagination: true,
            manualFiltering: true,
        },
        (state) => state
    );

    const { pageIndex, pageSize } = table.state.pagination;
    const pageCount = table.getPageCount();
    const pageItems = getPageItems(pageIndex, pageCount);
    const start = rowCount === 0 ? 0 : pageIndex * pageSize + 1;
    const end = Math.min((pageIndex + 1) * pageSize, rowCount);

    const headers = table.getHeaderGroups()[0]?.headers ?? [];
    const facetColumns = headers
        .map((h) => h.column)
        .filter((c) => (FACET_COLUMNS as readonly string[]).includes(c.id));

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
                {facetColumns.map((col) => (
                    <FacetFilter
                        key={col.id}
                        label={col.id === "permohonan" ? "Permohonan" : "BA Penelitian"}
                        column={col}
                    />
                ))}
                {columnFilters.length > 0 && (
                    <Button
                        size="sm"
                        variant="ghost"
                        onPress={() => {
                            setColumnFilters([]);
                            setPagination((p) => ({ ...p, pageIndex: 0 }));
                        }}
                    >
                        <X size={14} /> Reset filter
                    </Button>
                )}
            </div>

            <Table className="overflow-hidden rounded-lg border border-border">
                <Table.ScrollContainer>
                    <Table.Content aria-label="Daftar BMD alih status" className="min-w-[760px]">
                        <Table.Header>
                            {headers.map((header) => (
                                <Table.Column
                                    key={header.id}
                                    id={header.column.id}
                                    isRowHeader={header.column.id === "nibar"}
                                >
                                    <table.FlexRender header={header} />
                                </Table.Column>
                            ))}
                        </Table.Header>
                        <Table.Body
                            renderEmptyState={() => (
                                <div className="py-10 text-center text-sm text-muted">
                                    {query.isLoading ? "Memuat data..." : "Tidak ada data."}
                                </div>
                            )}
                        >
                            {table.getRowModel().rows.map((row) => (
                                <Table.Row key={row.id} id={row.id}>
                                    {row.getAllCells().map((cell) => (
                                        <Table.Cell key={cell.id}>
                                            <table.FlexRender cell={cell} />
                                        </Table.Cell>
                                    ))}
                                </Table.Row>
                            ))}
                        </Table.Body>
                    </Table.Content>
                </Table.ScrollContainer>

                <Table.Footer className="flex flex-col gap-3 border-t border-border p-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="text-sm text-muted">
                        {start.toLocaleString()}–{end.toLocaleString()} dari {rowCount.toLocaleString()} data
                        {query.isFetching ? " · memuat..." : ""}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                        <Select
                            aria-label="Baris per halaman"
                            className="w-24"
                            selectedKey={String(pageSize)}
                            onSelectionChange={(key: Key | null) => {
                                if (key == null) return;
                                table.setPageSize(Number(key));
                                table.setPageIndex(0);
                            }}
                        >
                            <Select.Trigger>
                                <Select.Value />
                                <Select.Indicator />
                            </Select.Trigger>
                            <Select.Popover>
                                <ListBox>
                                    {PAGE_SIZE_OPTIONS.map((n) => (
                                        <ListBoxItem key={n} id={String(n)} textValue={String(n)}>
                                            {n}
                                        </ListBoxItem>
                                    ))}
                                </ListBox>
                            </Select.Popover>
                        </Select>
                        <Pagination size="sm">
                            <Pagination.Content>
                                <Pagination.Item>
                                    <Pagination.Previous
                                        isDisabled={!table.getCanPreviousPage()}
                                        onPress={() => table.previousPage()}
                                    >
                                        <Pagination.PreviousIcon />
                                        Prev
                                    </Pagination.Previous>
                                </Pagination.Item>
                                {pageItems.map((page, i) =>
                                    page === "ellipsis" ? (
                                        <Pagination.Item key={`e-${i}`}>
                                            <Pagination.Ellipsis />
                                        </Pagination.Item>
                                    ) : (
                                        <Pagination.Item key={page}>
                                            <Pagination.Link
                                                isActive={page === pageIndex + 1}
                                                onPress={() => table.setPageIndex(page - 1)}
                                            >
                                                {page}
                                            </Pagination.Link>
                                        </Pagination.Item>
                                    )
                                )}
                                <Pagination.Item>
                                    <Pagination.Next
                                        isDisabled={!table.getCanNextPage()}
                                        onPress={() => table.nextPage()}
                                    >
                                        Next
                                        <Pagination.NextIcon />
                                    </Pagination.Next>
                                </Pagination.Item>
                            </Pagination.Content>
                        </Pagination>
                    </div>
                </Table.Footer>
            </Table>
        </div>
    );
}

function getPageItems(pageIndex: number, pageCount: number) {
    const current = pageIndex + 1;
    return Array.from(new Set([1, pageCount, current - 1, current, current + 1]))
        .filter((p) => p >= 1 && p <= pageCount)
        .sort((a, b) => a - b)
        .reduce<Array<number | "ellipsis">>((items, p) => {
            const prev = items[items.length - 1];
            if (typeof prev === "number" && p - prev > 1) items.push("ellipsis");
            items.push(p);
            return items;
        }, []);
}

function SuratCell({ s }: { s: { nomor: string | null; tanggal: string | null } | null }) {
    if (!s?.nomor) return <span className="text-muted">-</span>;
    return (
        <div className="flex flex-col">
            <span>{s.nomor}</span>
            {s.tanggal && <span className="text-xs text-muted">{s.tanggal}</span>}
        </div>
    );
}

function FacetFilter({
    label,
    column,
}: {
    label: string;
    column: Column<typeof features, Row>;
}) {
    const [search, setSearch] = useState("");
    const selected = (column.getFilterValue() as string[] | undefined) ?? [];

    // nilai + jumlah dari faceting (hasil server)
    const items = Array.from(column.getFacetedUniqueValues().entries())
        .map(([v, c]) => [String(v), c as number] as const)
        .filter(([v]) => v.toLowerCase().includes(search.toLowerCase()));

    return (
        <Popover>
            <Popover.Trigger>
                <Button size="sm" variant="outline">
                    <Filter size={14} /> {label}
                    {selected.length > 0 && (
                        <span className="rounded-full bg-accent px-1.5 text-xs text-accent-foreground">
                            {selected.length}
                        </span>
                    )}
                </Button>
            </Popover.Trigger>
            <Popover.Content className="w-80">
                <Popover.Dialog className="flex flex-col gap-2 p-3">
                    <Input
                        aria-label={`Cari nomor ${label}`}
                        placeholder={`Cari nomor ${label}...`}
                        value={search}
                        onChange={(e) => setSearch(e.currentTarget.value)}
                    />
                    <div className="max-h-64 overflow-y-auto">
                        {items.length === 0 ? (
                            <span className="text-sm text-muted">Tidak ada nomor.</span>
                        ) : (
                            <CheckboxGroup
                                aria-label={`Nomor ${label}`}
                                value={selected}
                                onChange={(v: string[]) => column.setFilterValue(v.length ? v : undefined)}
                            >
                                {items.map(([v, c]) => (
                                    <Checkbox key={v} value={v}>
                                        <Checkbox.Content>
                                            <Checkbox.Control>
                                                <Checkbox.Indicator />
                                            </Checkbox.Control>
                                            <span className="flex w-full justify-between gap-2 text-sm">
                                                <span className="truncate">{v}</span>
                                                <span className="text-muted">{c}</span>
                                            </span>
                                        </Checkbox.Content>
                                    </Checkbox>
                                ))}
                            </CheckboxGroup>
                        )}
                    </div>
                    {selected.length > 0 && (
                        <Button size="sm" variant="ghost" onPress={() => column.setFilterValue(undefined)}>
                            Bersihkan
                        </Button>
                    )}
                </Popover.Dialog>
            </Popover.Content>
        </Popover>
    );
}