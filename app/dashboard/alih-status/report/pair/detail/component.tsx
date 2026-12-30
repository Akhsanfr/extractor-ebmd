"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper, createPaginatedRowModel, rowPaginationFeature, tableFeatures, useTable } from "@tanstack/react-table";
import { Alert, Button, Card, Chip, EmptyState, ListBox, SearchField, Select, Skeleton, Table } from "@heroui/react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, FileText, Inbox } from "lucide-react";
import { AlihStatusReportDetailContract } from "@/action/alih-status/report/detail/contract";
import { actionGetAlihStatusReportPairDetail } from "@/action/alih-status/report/detail/action.read";


const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const angka = new Intl.NumberFormat("id-ID");
const tanggalFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "long" });
const PAGE_SIZES = [10, 25, 50, 100];
const EMPTY: AlihStatusReportDetailContract.SelectDTO[] = [];

type Item = AlihStatusReportDetailContract.SelectDTO["items"][number];

const features = tableFeatures({
    rowPaginationFeature,
    paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, Item>();

const columns = helper.columns([
    helper.accessor("namaBarangKategori", { header: "Nama Barang", cell: (info) => info.getValue() ?? "-" }),
    helper.accessor("kodeBarang", { header: "Kode Barang", cell: (info) => info.getValue() ?? "-" }),
    helper.accessor("kodeRegister", { header: "Register", cell: (info) => info.getValue() ?? "-" }),
    helper.accessor("tahunPerolehan", { header: "Tahun Perolehan", cell: (info) => info.getValue() ?? "-" }),
    helper.accessor("nilaiPerolehan", {
        header: "Nilai Perolehan",
        cell: (info) => <span className="whitespace-nowrap tabular-nums">{rupiah.format(info.getValue())}</span>,
    }),
]);

/** Tabel satu dokumen, masing-masing punya halaman sendiri. */
function ItemsTable({ label, items }: { label: string; items: Item[] }) {
    const table = useTable(
        {
            features,
            columns,
            data: items,
            getRowId: (item) => String(item.id),
            initialState: { pagination: { pageIndex: 0, pageSize: PAGE_SIZES[0] } },
        },
        (state) => state,
    );

    const { pageIndex, pageSize } = table.state.pagination;
    const start = pageIndex * pageSize + 1;
    const end = Math.min(start + pageSize - 1, items.length);

    return (
        <Table>
            <Table.ScrollContainer>
                <Table.Content aria-label={label} className="min-w-[700px]">
                    <Table.Header>
                        {table.getFlatHeaders().map((header) => (
                            <Table.Column
                                key={header.id}
                                id={header.column.id}
                                isRowHeader={header.column.id === "namaBarangKategori"}
                            >
                                <table.FlexRender header={header} />
                            </Table.Column>
                        ))}
                    </Table.Header>
                    <Table.Body>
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
            {items.length > PAGE_SIZES[0] && (
                <Table.Footer className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-muted">
                        {angka.format(start)}–{angka.format(end)} dari {angka.format(items.length)} barang
                    </span>
                    <div className="flex items-center gap-2">
                        <Select
                            aria-label="Jumlah baris per halaman"
                            className="w-24"
                            value={String(pageSize)}
                            onChange={(value) => table.setPageSize(Number(value))}
                        >
                            <Select.Trigger>
                                <Select.Value />
                                <Select.Indicator />
                            </Select.Trigger>
                            <Select.Popover>
                                <ListBox>
                                    {PAGE_SIZES.map((size) => (
                                        <ListBox.Item key={size} id={String(size)} textValue={String(size)}>
                                            {size}
                                            <ListBox.ItemIndicator />
                                        </ListBox.Item>
                                    ))}
                                </ListBox>
                            </Select.Popover>
                        </Select>
                        <Button isIconOnly size="sm" variant="tertiary" aria-label="Halaman sebelumnya" isDisabled={!table.getCanPreviousPage()} onPress={() => table.previousPage()}>
                            <ChevronLeft aria-hidden className="size-4" />
                        </Button>
                        <span className="text-sm tabular-nums text-muted">
                            {pageIndex + 1} / {table.getPageCount()}
                        </span>
                        <Button isIconOnly size="sm" variant="tertiary" aria-label="Halaman berikutnya" isDisabled={!table.getCanNextPage()} onPress={() => table.nextPage()}>
                            <ChevronRight aria-hidden className="size-4" />
                        </Button>
                    </div>
                </Table.Footer>
            )}
        </Table>
    );
}

export function AlihStatusReportPairDetail({ query }: { query: AlihStatusReportDetailContract.QueryDTO }) {
    const router = useRouter();
    const [search, setSearch] = useState("");

    const isFrom = query.type === "from";
    const dokumenLabel = isFrom ? "SK Hapus" : "BAST";
    const [asal, tujuan] = isFrom ? [query.perangkatDaerah, query.lawan] : [query.lawan, query.perangkatDaerah];

    const { data = EMPTY, error, isPending, refetch } = useQuery({
        queryKey: ["alih-status-report-pair-detail", query],
        queryFn: async () => {
            const res = await actionGetAlihStatusReportPairDetail(query);
            if (!res.success) throw res.error;
            return res.data ?? [];
        },
    });

    // memo agar referensi items stabil, halaman hanya kembali ke awal saat data atau pencarian berubah
    const groups = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return data;

        return data
            .map((group) => {
                if (group.nomor?.toLowerCase().includes(keyword)) return group;
                const items = group.items.filter((item) =>
                    [item.namaBarangKategori, item.kodeBarang, item.kodeRegister].some((value) => value?.toLowerCase().includes(keyword)),
                );
                return { ...group, items };
            })
            .filter((group) => group.items.length > 0);
    }, [data, search]);

    const total = data.reduce((sum, group) => sum + group.total, 0);
    const nilai = data.reduce((sum, group) => sum + group.nilaiPerolehan, 0);

    return (
        <section className="flex flex-col gap-6">
            <header className="flex flex-col gap-3">
                <Button size="sm" variant="tertiary" className="self-start" onPress={() => router.back()}>
                    <ArrowLeft aria-hidden className="size-4" />
                    Kembali
                </Button>
                <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
                    {asal}
                    <ArrowRight aria-label="ke" className="size-5 text-accent" />
                    {tujuan}
                </h1>
                <p className="text-sm text-muted">
                    Data BMD per {dokumenLabel} · {query.tahun ?? "Semua tahun"}
                    {!isPending && ` · ${angka.format(total)} barang · ${rupiah.format(nilai)}`}
                </p>
            </header>

            <SearchField aria-label="Cari data BMD" className="w-full sm:w-80" value={search} onChange={setSearch}>
                <SearchField.Group>
                    <SearchField.SearchIcon />
                    <SearchField.Input placeholder={`Cari nama, kode, register, nomor ${dokumenLabel}...`} />
                    <SearchField.ClearButton />
                </SearchField.Group>
            </SearchField>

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
            ) : groups.length === 0 ? (
                !error && (
                    <EmptyState className="flex flex-col items-center gap-2 py-12 text-muted">
                        <Inbox aria-hidden className="size-8" />
                        <span className="text-sm">{search ? "Data tidak ditemukan." : "Belum ada data BMD."}</span>
                    </EmptyState>
                )
            ) : (
                groups.map((group) => {
                    const title = group.dokumenId ? `${dokumenLabel} ${group.nomor ?? "tanpa nomor"}` : `Belum ada ${dokumenLabel}`;

                    return (
                        <Card key={group.dokumenId ?? "tanpa-dokumen"}>
                            <Card.Header className="flex flex-row flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <FileText aria-hidden className="size-5 text-accent" />
                                    <div>
                                        <Card.Title>{title}</Card.Title>
                                        {group.tanggal && <Card.Description>{tanggalFormat.format(new Date(group.tanggal))}</Card.Description>}
                                    </div>
                                </div>
                                <Chip variant="soft" color="accent">
                                    {angka.format(group.total)} barang · {rupiah.format(group.nilaiPerolehan)}
                                </Chip>
                            </Card.Header>
                            <Card.Content>
                                <ItemsTable label={title} items={group.items} />
                            </Card.Content>
                        </Card>
                    );
                })
            )}
        </section>
    );
}