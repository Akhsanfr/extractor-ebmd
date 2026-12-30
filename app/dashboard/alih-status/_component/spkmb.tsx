import { Description } from "@/component/description";
import { Alert, Chip, Label, Table } from "@heroui/react";
import { createColumnHelper, flexRender, tableFeatures, useTable } from "@tanstack/react-table";
import { ReactNode, useMemo } from "react";
import { TableCellStack } from "./data/tableCellStack";
import Loading from "@/component/loading";
import { AlihStatusSPKMBContract } from "@/action/alih-status/spkmb/contract";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, AlihStatusSPKMBContract.SelectDTO>();

export default function DetailSPKMB({
    data,
    isLoading,
    action,
    rowAction,
    renderBerkas,
    shouldTable = false,
}: {
    data: AlihStatusSPKMBContract.SelectDTO[],
    isLoading: boolean,
    action?: ReactNode,
    rowAction?: (row: AlihStatusSPKMBContract.SelectDTO) => ReactNode;
    renderBerkas?: (row: AlihStatusSPKMBContract.SelectDTO) => ReactNode;
    shouldTable?: boolean
}) {

    const isJamak = (data?.length ?? 0) > 1;
    const isKosong = !data || data.length === 0;

    return (
        <>
            <div className="flex justify-between items-center">
                <Label>Surat Pernyataan Kesediaan Menerima Barang</Label>
                {action}
            </div>
            {
                isLoading ? <Loading /> :
                    isKosong ? (
                        <Alert status="warning">
                            <Alert.Indicator />
                            <Alert.Content>
                                <Alert.Title>Belum ada dokumen Surat Pernyataan Kesediaan Menerima Barang</Alert.Title>
                                {
                                    action &&
                                    <Alert.Description>Buat Surat Pernyataan Kesediaan Menerima Barang dengan klik tombol tambah diatas</Alert.Description>}
                            </Alert.Content>
                        </Alert>
                    ) : isJamak || shouldTable ? (
                        <RenderTable data={data} rowAction={rowAction} renderBerkas={renderBerkas} />
                    ) : (
                        <>
                            <Description
                                items={[
                                    {
                                        label: "ID",
                                        value: `# ${data[0].id}`,
                                    },
                                    [
                                        {
                                            label: "Nomor Surat",
                                            value: data[0].suratNomor,
                                        },
                                        {
                                            label: "Tanggal Surat",
                                            value: data[0].suratTanggal,
                                        },
                                    ],
                                    // {
                                    //     label: "Perangkat Daerah Asal",
                                    //     value: data[0].perangkatDaerahTujuan,
                                    // },
                                    // [
                                    //     {
                                    //         label: "Pengguna Barang Asal",
                                    //         value: data[0].penggunaBarangTujuanNama,
                                    //     },
                                    //     {
                                    //         label: "Pangkat Pengguna Barang Tujuan",
                                    //         value: data[0].penggunaBarangTujuanPangkat,
                                    //     }
                                    // ],
                                    // {
                                    //     label: "NIP Pengguna Barang Tujuan",
                                    //     value: data[0].penggunaBarangTujuanNIP,
                                    // },
                                ]}
                            />
                            {renderBerkas && (
                                <div className="flex items-center justify-between gap-2">
                                    <Label>Berkas SPKMB</Label>
                                    {renderBerkas(data[0])}
                                </div>
                            )}
                        </>
                    )}
        </>
    );
}

function RenderTable({
    data,
    rowAction,
    renderBerkas,
}: {
    data: AlihStatusSPKMBContract.SelectDTO[];
    rowAction?: (row: AlihStatusSPKMBContract.SelectDTO) => ReactNode;
    renderBerkas?: (row: AlihStatusSPKMBContract.SelectDTO) => ReactNode;
}) {
    const hasBerkasColumn = Boolean(renderBerkas);

    const columns = useMemo(() => {
        const cols = columnHelper.columns([
            columnHelper.accessor("id", { header: "ID", cell: (ctx) => `# ${ctx.row.original.id}` }),
            columnHelper.display({
                id: "no",
                header: "No",
                cell: ({ row }) => row.index + 1,
            }),
            columnHelper.accessor("perangkatDaerah", {
                header: "Perangkat Daerah",
                cell: ({ row }) => (
                    <TableCellStack columns={[row.original.perangkatDaerah]} />
                ),
            }),
            columnHelper.accessor("penggunaBarangNama", {
                header: "Jabatan",
                cell: ({ row }) => (
                    <TableCellStack columns={[row.original.penggunaBarangNama, row.original.penggunaBarangNIP, row.original.penggunaBarangPangkat]} />
                ),
            }),
            columnHelper.accessor("isDone", {
                header: "Status",
                cell: ({ row }) => (
                    <TableCellStack columns={[row.original.isDone ? <Chip>Lengkap</Chip> : <Chip variant="soft">Belum Lengkap</Chip>]} />
                ),
            }),
        ]);

        // isi sel berkas dirender langsung di Table.Cell, bukan lewat flexRender
        if (hasBerkasColumn) {
            cols.push(columnHelper.display({ id: "berkas", header: "Berkas" }));
        }

        if (rowAction) {
            cols.push(
                columnHelper.display({
                    id: "aksi",
                    header: "Aksi",
                    cell: (ctx) => rowAction(ctx.row.original),
                })
            );
        }

        return cols;
    }, [rowAction, hasBerkasColumn]);

    const table = useTable({ features, columns, data });
    const rows = table.getRowModel().rows;

    return (
        <Table aria-label="Tabel data alih status">
            <Table.ScrollContainer>
                <Table.Content>
                    <Table.Header className="sticky top-0 z-10">
                        {table.getFlatHeaders().map((header) => (
                            <Table.Column key={header.id} isRowHeader={header.column.id === "perangkatDaerah"}>
                                {header.isPlaceholder
                                    ? null
                                    : flexRender(header.column.columnDef.header, header.getContext())}
                            </Table.Column>
                        ))}
                    </Table.Header>
                    <Table.Body>
                        {rows.map((row) => (
                            <Table.Row key={row.id}>
                                {row.getAllCells().map((cell) => (
                                    <Table.Cell key={cell.id}>
                                        {cell.column.id === "berkas"
                                            ? renderBerkas?.(row.original)
                                            : flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </Table.Cell>
                                ))}
                            </Table.Row>
                        ))}
                    </Table.Body>
                </Table.Content>
            </Table.ScrollContainer>
        </Table>
    );
}