"use client";

import type { Selection } from "@heroui/react";

import { Checkbox, Table, Link } from "@heroui/react";
// import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@nanostores/react";
import { memo, useEffect, useMemo, useState } from "react";
import { $year } from "@/state/year.store";
import { actionGetListAlihStatusPermohonanPenghapusanForAvailableSKHapus } from "@/action/alih-status/permohonan-penghapusan/action.read";
import { actionGetListAlihStatusBASTForAvailableSKHapus } from "@/action/alih-status/bast/action.read";

export type SKHapusSource = "permohonan" | "bast";

// Bentuk baris yang sudah dinormalisasi, supaya satu tabel bisa dipakai kedua sumber
type AvailableRow = {
    id: number;
    perangkatDaerahAsal: string | null;
    // hanya terisi untuk BAST
    perangkatDaerahTujuan?: string | null;
    suratNomor: string | null;
    suratTanggal: string | null;
};

const SOURCE_TITLE: Record<SKHapusSource, string> = {
    permohonan: "Permohonan Penghapusan",
    bast: "BAST",
};

const SOURCE_DETAIL_PATH: Record<SKHapusSource, string> = {
    permohonan: "/dashboard/alih-status/permohonan-penghapusan",
    bast: "/dashboard/alih-status/bast",
};

async function fetchRows(source: SKHapusSource, tahun: number): Promise<AvailableRow[]> {
    if (source === "bast") {
        const res = await actionGetListAlihStatusBASTForAvailableSKHapus(tahun);
        if (!res.success) throw res.error;
        // TODO: sesuaikan mapping field dengan AlihStatusBASTContract.SelectDTO
        return res.data.map((d) => ({
            id: d.id,
            perangkatDaerahAsal: d.perangkatDaerahAsal ?? null,
            perangkatDaerahTujuan: d.perangkatDaerahTujuan ?? null,
            suratNomor: d.suratNomor ?? null,
            suratTanggal: d.suratTanggal ?? null,
        }));
    }

    const res =
        await actionGetListAlihStatusPermohonanPenghapusanForAvailableSKHapus(tahun);
    if (!res.success) throw res.error;
    return res.data.map((d) => ({
        id: d.id,
        perangkatDaerahAsal: d.perangkatDaerahAsal ?? null,
        suratNomor: d.suratNomor ?? null,
        suratTanggal: d.suratTanggal ?? null,
    })).sort((a, b) => a.perangkatDaerahAsal.localeCompare(b.perangkatDaerahAsal));
}

const SourceTable = memo(function SourceTable({
    source,
    onChange,
}: {
    source: SKHapusSource;
    onChange: (ids: number[]) => void;
}) {
    const tahun = useStore($year);
    const title = SOURCE_TITLE[source];

    const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set());

    const query = useQuery<AvailableRow[]>({
        queryKey: ["alih-status", "sk-hapus", "available", source, tahun],
        queryFn: async () => {
            if (!tahun) throw new Error("Tahun belum dipilih");
            return fetchRows(source, Number(tahun));
        },
        refetchOnMount: "always",
    });

    const data = useMemo(() => query.data ?? [], [query.data]);

    // normalisasi selectedKeys -> array id (number)
    const selectedIds = useMemo(() => {
        if (selectedKeys === "all") return data.map((row) => row.id);
        return Array.from(selectedKeys, (key) => Number(key));
    }, [selectedKeys, data]);

    // kirim id terpilih ke parent setiap seleksi berubah (termasuk saat kosong)
    useEffect(() => {
        onChange(selectedIds);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedIds]);

    // reset seleksi kalau tahun berganti
    useEffect(() => {
        setSelectedKeys(new Set());
    }, [tahun]);

    return (
        <section className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
                <h3 className="text-base font-semibold">{title}</h3>
                <span className="text-sm text-default-500">
                    {selectedIds.length} dipilih
                </span>
            </div>
            <div className="max-h-[45vh] overflow-y-auto">
                <Table aria-label={`Tabel ${title} tersedia`}>
                    <Table.ScrollContainer>
                        <Table.Content
                            aria-label={`Tabel ${title} tersedia`}
                            selectedKeys={selectedKeys}
                            selectionMode="multiple"
                            onSelectionChange={setSelectedKeys}
                        >
                            <Table.Header>
                                <Table.Column className="pe-0">
                                    <Checkbox aria-label={`Pilih semua ${title}`} slot="selection">
                                        <Checkbox.Content>
                                            <Checkbox.Control>
                                                <Checkbox.Indicator />
                                            </Checkbox.Control>
                                        </Checkbox.Content>
                                    </Checkbox>
                                </Table.Column>
                                <Table.Column isRowHeader id="id">
                                    ID
                                </Table.Column>
                                <Table.Column id="perangkat-daerah-asal">
                                    Perangkat Daerah Asal
                                </Table.Column>
                                {source === "bast" && (
                                    <Table.Column id="perangkat-daerah-tujuan">
                                        Perangkat Daerah Tujuan
                                    </Table.Column>
                                )}
                                <Table.Column id="nomor-surat">
                                    Nomor Surat
                                </Table.Column>
                                <Table.Column id="tanggal-surat">
                                    Tanggal Surat
                                </Table.Column>
                            </Table.Header>
                            <Table.Body>
                                {data.map((item) => (
                                    <Table.Row key={item.id} id={item.id}>
                                        <Table.Cell className="pe-0">
                                            <Checkbox
                                                aria-label={`Pilih ${title} #${item.id}`}
                                                slot="selection"
                                            >
                                                <Checkbox.Content>
                                                    <Checkbox.Control>
                                                        <Checkbox.Indicator />
                                                    </Checkbox.Control>
                                                </Checkbox.Content>
                                            </Checkbox>
                                        </Table.Cell>
                                        <Table.Cell className="font-medium">
                                            <Link
                                                href={`${SOURCE_DETAIL_PATH[source]}/${item.id}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                # {item.id}
                                            </Link>
                                        </Table.Cell>
                                        <Table.Cell>{item.perangkatDaerahAsal}</Table.Cell>
                                        {source === "bast" && (
                                            <Table.Cell>{item.perangkatDaerahTujuan}</Table.Cell>
                                        )}
                                        <Table.Cell>{item.suratNomor}</Table.Cell>
                                        <Table.Cell>{item.suratTanggal}</Table.Cell>
                                    </Table.Row>
                                ))}
                            </Table.Body>
                        </Table.Content>
                    </Table.ScrollContainer>
                </Table>
            </div>
        </section>
    );
});

export default memo(function ListAvailablePermohonanPenghapusan({
    onChangePermohonan,
    onChangeBast,
}: {
    onChangePermohonan: (ids: number[]) => void;
    onChangeBast: (ids: number[]) => void;
}) {
    return (
        <div className="flex flex-col gap-6">
            <SourceTable source="permohonan" onChange={onChangePermohonan} />
            <SourceTable source="bast" onChange={onChangeBast} />
        </div>
    );
});