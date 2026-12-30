"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    createColumnHelper,
    createExpandedRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    rowExpandingFeature,
    rowPaginationFeature,
    rowSortingFeature,
    sortFns,
    tableFeatures,
    useTable,
    type ExpandedState,
} from "@tanstack/react-table";
import { Alert, Button, Card, Chip, EmptyState, Label, ListBox, SearchField, Select, Skeleton, Table, Tabs, cn } from "@heroui/react";
import { ArrowRight, Boxes, Building2, ChevronLeft, ChevronRight, ChevronsDownUp, ChevronsUpDown, Inbox, RefreshCw, Wallet, type LucideIcon } from "lucide-react";

import { actionGetAlihStatusReportPair } from "@/action/alih-status/report/pair/action.read";
import { AlihStatusReportPairContract } from "@/action/alih-status/report/pair/contract";

type Data = AlihStatusReportPairContract.SelectDTO;
type Direction = AlihStatusReportPairContract.QueryDTO["type"];
/** Bentuk baris tabel: induk punya `pair`, sub row tidak. */
type Row = Data["pair"][number] & { pair?: Data["pair"] };

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const angka = new Intl.NumberFormat("id-ID");

const LABEL: Record<Direction, { main: string; pair: string }> = {
    from: { main: "Perangkat Daerah Asal", pair: "Tujuan" },
    to: { main: "Perangkat Daerah Tujuan", pair: "Asal" },
};

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => currentYear - i);

const features = tableFeatures({
    rowExpandingFeature,
    rowSortingFeature,
    rowPaginationFeature,
    sortedRowModel: createSortedRowModel(),
    expandedRowModel: createExpandedRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    sortFns,
});

const helper = createColumnHelper<typeof features, Row>();

function buildColumns(type: Direction) {
    return helper.columns([
        helper.accessor("perangkatDaerah", {
            id: "perangkatDaerah",
            header: `${LABEL[type].main} / ${LABEL[type].pair}`,
            sortFn: "text",
            cell: ({ row, getValue }) => {
                if (row.depth > 0) {
                    return (
                        <span className="flex items-center gap-2 pl-10">
                            <ArrowRight aria-hidden className={cn("size-4 shrink-0 text-accent", type === "to" && "rotate-180")} />
                            {getValue()}
                        </span>
                    );
                }

                return (
                    <span className="flex items-center gap-2">
                        <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            aria-label={`${row.getIsExpanded() ? "Tutup" : "Buka"} rincian ${getValue()}`}
                            aria-expanded={row.getIsExpanded()}
                            onPress={() => row.toggleExpanded()}
                        >
                            <ChevronRight aria-hidden className={cn("size-4 transition-transform", row.getIsExpanded() && "rotate-90")} />
                        </Button>
                        <span className="font-medium text-foreground">{getValue()}</span>
                        <span className="text-xs text-muted">
                            {angka.format(row.subRows.length)} {LABEL[type].pair.toLowerCase()}
                        </span>
                    </span>
                );
            },
        }),
        helper.accessor("total", {
            id: "total",
            header: "Barang",
            sortFn: "basic",
            cell: ({ row, getValue }) => (
                <Chip size="sm" variant="soft" color={row.depth > 0 ? "default" : "accent"}>
                    {angka.format(getValue())}
                </Chip>
            ),
        }),
        helper.accessor("nilaiPerolehan", {
            id: "nilaiPerolehan",
            header: "Nilai Perolehan",
            sortFn: "basic",
            cell: ({ row, getValue }) => (
                <span className={cn("whitespace-nowrap tabular-nums", row.depth === 0 ? "font-medium text-foreground" : "text-muted")}>
                    {rupiah.format(getValue())}
                </span>
            ),
        }),
    ]);
}

function StatCard({ icon: Icon, label, value, isLoading }: { icon: LucideIcon; label: string; value: string; isLoading: boolean }) {
    return (
        <Card>
            <Card.Content className="flex flex-row items-center gap-4">
                <div className="rounded-2xl bg-accent-soft p-3 text-accent-soft-foreground">
                    <Icon aria-hidden className="size-5" />
                </div>
                <div className="min-w-0">
                    <p className="text-sm text-muted">{label}</p>
                    {isLoading ? (
                        <Skeleton className="mt-1 h-7 w-32 rounded-lg" />
                    ) : (
                        <p className="truncate text-xl font-semibold tabular-nums text-foreground">{value}</p>
                    )}
                </div>
            </Card.Content>
        </Card>
    );
}

const EMPTY: Data[] = [];

/** Induk cocok: semua sub row tampil. Hanya anak cocok: induk tampil dengan anak yang cocok. */
function filterTree(data: Data[], search: string): Data[] {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return data;

    const match = (name: string) => name.toLowerCase().includes(keyword);

    return data.flatMap((row) => {
        if (match(row.perangkatDaerah)) return [row];
        const pair = row.pair.filter((child) => match(child.perangkatDaerah));
        return pair.length ? [{ ...row, pair }] : [];
    });
}

export function AlihStatusReportPair() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // arah dan tahun disimpan di URL agar tidak hilang saat kembali dari halaman data
    const [type, setType] = useState<Direction>(searchParams.get("type") === "to" ? "to" : "from");
    const [tahun, setTahun] = useState<number | undefined>(() => {
        const value = searchParams.get("tahun");
        if (value === "all") return undefined;
        return Number(value) || currentYear;
    });
    const [search, setSearch] = useState("");
    const [expanded, setExpanded] = useState<ExpandedState>({});

    const { data = EMPTY, error, isPending, isFetching, refetch } = useQuery({
        queryKey: ["alih-status-report-pair", { type, tahun }],
        queryFn: async () => {
            const res = await actionGetAlihStatusReportPair({ type, tahun });
            if (!res.success) throw res.error;
            return res.data ?? [];
        },
        placeholderData: keepPreviousData,
    });

    const columns = useMemo(() => buildColumns(type), [type]);
    const filtered = useMemo(() => filterTree(data, search), [data, search]);

    const table = useTable(
        {
            features,
            columns,
            data: filtered as Row[],
            getSubRows: (row) => row.pair,
            getRowId: (row, _index, parent) => (parent ? `${parent.id}/${row.perangkatDaerah}` : row.perangkatDaerah),
            state: { expanded },
            onExpandedChange: setExpanded,
            // halaman dihitung per PD induk, sub row tidak ikut memotong halaman
            paginateExpandedRows: false,
            autoResetPageIndex: false,
            initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
        },
        (state) => state,
    );

    // total diambil dari baris induk agar tidak terhitung dua kali
    const summary = useMemo(
        () => ({
            opd: data.length,
            barang: data.reduce((sum, row) => sum + row.total, 0),
            nilai: data.reduce((sum, row) => sum + row.nilaiPerolehan, 0),
        }),
        [data],
    );

    const sort = table.state.sorting[0];
    const rows = table.getRowModel().rows;
    const { pageIndex } = table.state.pagination;
    const isAllExpanded = table.getIsAllRowsExpanded();

    function syncUrl(nextType: Direction, nextTahun: number | undefined) {
        const params = new URLSearchParams({ type: nextType, tahun: String(nextTahun ?? "all") });
        window.history.replaceState(null, "", `${pathname}?${params}`);
    }

    function openDetail(perangkatDaerah: string, lawan: string) {
        const params = new URLSearchParams({ type, perangkatDaerah, lawan });
        if (tahun !== undefined) params.set("tahun", String(tahun));
        router.push(`${pathname}/detail?${params}`);
    }

    function resetView() {
        setExpanded(search.trim() ? true : {});
        table.setPageIndex(0);
    }

    return (
        <section className="flex flex-col gap-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">Laporan Alih Status</h1>
                    <p className="text-sm text-muted">Rekap perpindahan barang antar perangkat daerah.</p>
                </div>
                <div className="flex items-end gap-2">
                    <Select
                        className="w-40"
                        value={tahun === undefined ? "all" : String(tahun)}
                        onChange={(value) => {
                            const next = value === "all" ? undefined : Number(value);
                            setTahun(next);
                            syncUrl(type, next);
                            resetView();
                        }}
                    >
                        <Label>Tahun</Label>
                        <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                        </Select.Trigger>
                        <Select.Popover>
                            <ListBox>
                                <ListBox.Item id="all" textValue="Semua tahun">
                                    Semua tahun
                                    <ListBox.ItemIndicator />
                                </ListBox.Item>
                                {YEARS.map((year) => (
                                    <ListBox.Item key={year} id={String(year)} textValue={String(year)}>
                                        {year}
                                        <ListBox.ItemIndicator />
                                    </ListBox.Item>
                                ))}
                            </ListBox>
                        </Select.Popover>
                    </Select>
                    <Button isIconOnly variant="secondary" aria-label="Muat ulang" isPending={isFetching} onPress={() => void refetch()}>
                        <RefreshCw aria-hidden className={cn("size-4", isFetching && "animate-spin")} />
                    </Button>
                </div>
            </header>

            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard icon={Building2} label={LABEL[type].main} value={angka.format(summary.opd)} isLoading={isPending} />
                <StatCard icon={Boxes} label="Total Barang" value={angka.format(summary.barang)} isLoading={isPending} />
                <StatCard icon={Wallet} label="Total Nilai Perolehan" value={rupiah.format(summary.nilai)} isLoading={isPending} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs
                    selectedKey={type}
                    onSelectionChange={(key) => {
                        setType(key as Direction);
                        syncUrl(key as Direction, tahun);
                        resetView();
                    }}
                >
                    <Tabs.ListContainer>
                        <Tabs.List
                            aria-label="Arah alih status"
                            className="w-fit *:w-fit *:whitespace-nowrap"
                        >
                            <Tabs.Tab id="from">
                                Berdasarkan Asal
                                <Tabs.Indicator />
                            </Tabs.Tab>
                            <Tabs.Tab id="to">
                                Berdasarkan Tujuan
                                <Tabs.Indicator />
                            </Tabs.Tab>
                        </Tabs.List>
                    </Tabs.ListContainer>
                </Tabs>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                    <SearchField
                        aria-label="Cari perangkat daerah"
                        className="flex-1 sm:w-72"
                        value={search}
                        onChange={(value) => {
                            setSearch(value);
                            // saat mencari, buka semua agar sub row yang cocok terlihat
                            setExpanded(value.trim() ? true : {});
                            table.setPageIndex(0);
                        }}
                    >
                        <SearchField.Group>
                            <SearchField.SearchIcon />
                            <SearchField.Input placeholder="Cari perangkat daerah..." />
                            <SearchField.ClearButton />
                        </SearchField.Group>
                    </SearchField>
                    <Button
                        isIconOnly
                        variant="secondary"
                        aria-label={isAllExpanded ? "Tutup semua" : "Buka semua"}
                        onPress={() => setExpanded(isAllExpanded ? {} : true)}
                    >
                        {isAllExpanded ? <ChevronsDownUp aria-hidden className="size-4" /> : <ChevronsUpDown aria-hidden className="size-4" />}
                    </Button>
                </div>
            </div>

            {error && (
                <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                        <Alert.Title>Gagal memuat data</Alert.Title>
                        <Alert.Description>{error.message}</Alert.Description>
                    </Alert.Content>
                    <Button size="sm" variant="danger" onPress={() => void refetch()}>Coba lagi</Button>
                </Alert>
            )}

            {isPending ? (
                <div className="flex flex-col gap-2" aria-busy="true">
                    {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}
                </div>
            ) : (
                <Table>
                    <Table.ScrollContainer>
                        <Table.Content
                            aria-label="Laporan alih status per perangkat daerah"
                            className="min-w-[700px]"
                            sortDescriptor={sort ? { column: sort.id, direction: sort.desc ? "descending" : "ascending" } : undefined}
                            onSortChange={(next) => {
                                table.setSorting([{ id: String(next.column), desc: next.direction === "descending" }]);
                                table.setPageIndex(0);
                            }}
                        >
                            <Table.Header>
                                {table.getFlatHeaders().map((header) => (
                                    <Table.Column key={header.id} id={header.column.id} allowsSorting isRowHeader={header.column.id === "perangkatDaerah"}>
                                        {({ sortDirection }) => (
                                            <Table.SortableColumnHeader sortDirection={sortDirection}>
                                                <table.FlexRender header={header} />
                                            </Table.SortableColumnHeader>
                                        )}
                                    </Table.Column>
                                ))}
                            </Table.Header>
                            <Table.Body
                                renderEmptyState={() => (
                                    <EmptyState className="flex flex-col items-center gap-2 py-12 text-muted">
                                        <Inbox aria-hidden className="size-8" />
                                        <span className="text-sm">{search ? "Perangkat daerah tidak ditemukan." : "Belum ada data alih status."}</span>
                                    </EmptyState>
                                )}
                            >
                                {rows.map((row) => {
                                    // hanya baris pasangan yang membuka halaman data
                                    const parent = row.getParentRow();

                                    return (
                                        <Table.Row
                                            key={row.id}
                                            id={row.id}
                                            className={cn(parent && "cursor-pointer")}
                                            onAction={parent ? () => openDetail(parent.original.perangkatDaerah, row.original.perangkatDaerah) : undefined}
                                        >
                                            {row.getAllCells().map((cell) => (
                                                <Table.Cell key={cell.id}>
                                                    <table.FlexRender cell={cell} />
                                                </Table.Cell>
                                            ))}
                                        </Table.Row>
                                    );
                                })}
                            </Table.Body>
                        </Table.Content>
                    </Table.ScrollContainer>
                    <Table.Footer className="flex items-center justify-between gap-3">
                        <span className="text-sm text-muted">
                            {angka.format(filtered.length)} perangkat daerah · Halaman {filtered.length ? pageIndex + 1 : 0} dari {table.getPageCount()}
                        </span>
                        <div className="flex gap-2">
                            <Button isIconOnly size="sm" variant="tertiary" aria-label="Halaman sebelumnya" isDisabled={!table.getCanPreviousPage()} onPress={() => table.previousPage()}>
                                <ChevronLeft aria-hidden className="size-4" />
                            </Button>
                            <Button isIconOnly size="sm" variant="tertiary" aria-label="Halaman berikutnya" isDisabled={!table.getCanNextPage()} onPress={() => table.nextPage()}>
                                <ChevronRight aria-hidden className="size-4" />
                            </Button>
                        </div>
                    </Table.Footer>
                </Table>
            )}
        </section>
    );
}