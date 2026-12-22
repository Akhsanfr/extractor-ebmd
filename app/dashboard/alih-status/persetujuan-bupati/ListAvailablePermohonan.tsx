"use client";

import type { Selection } from "@heroui/react";

import { Checkbox, Table } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { memo, useEffect, useState } from "react";
import { AlihStatusNodinContract } from "@/action/alih-status/nodin/contract";
import { actionGetListAlihStatusPermohonanForAvailablePersetujuanBupati } from "@/action/alih-status/permohonan/action.read";

type Props = {
    onChange: (nodins: AlihStatusNodinContract.SelectDTO[]) => void;
    tahun: number;
};

export default memo(function ListAvailablePermohonan({ onChange, tahun }: Props) {
    const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set());

    const query = useQuery({
        queryKey: ["alih-status", "data", "available", "permohonan", "for", "persetujuan-bupati", tahun],
        queryFn: async () => {
            if (!tahun) throw new Error("Tahun belum dipilih");
            const res = await actionGetListAlihStatusPermohonanForAvailablePersetujuanBupati(Number(tahun));
            if (!res.success) {
                throw res.error;
            }
            return res.data;
        },
        refetchOnMount: "always",
    });

    const data = query.data ?? [];

    const handleSelectionChange = (keys: Selection) => {
        setSelectedKeys(keys);
        onChange(keys === "all" ? data : data.filter((row) => keys.has(row.id)));
    };

    // reset seleksi di child dan parent kalau tahun berganti
    useEffect(() => {
        setSelectedKeys(new Set());
        onChange([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tahun]);

    return (
        <Table className="min-h-0 flex-1 grid-rows-[minmax(0,1fr)]">
            <Table.ScrollContainer className="min-h-0 overflow-auto">
                <Table.Content
                    aria-label="Daftar permohonan alih status"
                    selectionMode="multiple"
                    selectedKeys={selectedKeys}
                    onSelectionChange={handleSelectionChange}
                >
                    <Table.Header className="sticky top-0 z-10">
                        <Table.Column className="pe-0">
                            <Checkbox aria-label="Pilih semua" slot="selection">
                                <Checkbox.Content>
                                    <Checkbox.Control>
                                        <Checkbox.Indicator />
                                    </Checkbox.Control>
                                </Checkbox.Content>
                            </Checkbox>
                        </Table.Column>
                        <Table.Column isRowHeader id="id">ID</Table.Column>
                        <Table.Column id="perangkatDaerahAsal">Perangkat Daerah Asal</Table.Column>
                        <Table.Column id="suratNomor">Nomor Surat</Table.Column>
                        <Table.Column id="suratTanggal">Tanggal Surat</Table.Column>
                        <Table.Column id="suratHal">Hal Surat</Table.Column>
                    </Table.Header>
                    <Table.Body
                        renderEmptyState={() => (
                            <div className="p-4 text-center">
                                {query.isPending && !query.isError
                                    ? "Memuat data..."
                                    : query.isError
                                        ? "Gagal memuat data"
                                        : "Tidak ada data"}
                            </div>
                        )}
                    >
                        {data.map((item) => (
                            <Table.Row key={item.id} id={item.id}>
                                <Table.Cell className="pe-0">
                                    <Checkbox aria-label={`Pilih Nodin #${item.id}`} slot="selection">
                                        <Checkbox.Content>
                                            <Checkbox.Control>
                                                <Checkbox.Indicator />
                                            </Checkbox.Control>
                                        </Checkbox.Content>
                                    </Checkbox>
                                </Table.Cell>
                                <Table.Cell className="font-medium"># {item.id}</Table.Cell>
                                <Table.Cell>{item.perangkatDaerahAsal}</Table.Cell>
                                <Table.Cell>{item.suratNomor}</Table.Cell>
                                <Table.Cell>{item.suratTanggal}</Table.Cell>
                                <Table.Cell>{item.suratHal}</Table.Cell>
                            </Table.Row>
                        ))}
                    </Table.Body>
                </Table.Content>
            </Table.ScrollContainer>
        </Table>
    );
});