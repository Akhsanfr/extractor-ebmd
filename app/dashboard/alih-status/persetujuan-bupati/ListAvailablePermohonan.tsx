"use client";

import type { Selection } from "@heroui/react";

import { Checkbox, Table } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@nanostores/react";
import { memo, useEffect, useMemo, useState } from "react";
import { $year } from "@/state/year.store";
import { AlihStatusNodinContract } from "@/action/alih-status/nodin/contract";
import { actionGetListAlihStatusPermohonanForAvailablePersetujuanBupati } from "@/action/alih-status/permohonan/action.read";


export default memo(function ListAvailablePermohonan({ onChange, tahun }: { onChange: (Nodins: AlihStatusNodinContract.SelectDTO[]) => void, tahun: number }) {
    const QUERY_KEY = ["alih-status", "data", "available", "permohonan", "for", "persetujuan-bupati", tahun];

    const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set());

    const query = useQuery({
        queryKey: QUERY_KEY,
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

    // normalisasi selectedKeys -> array id (number)
    const selectedIds = useMemo(() => {
        if (selectedKeys === "all") return data.map((row) => row.id);
        return Array.from(selectedKeys, (key) => Number(key));
    }, [selectedKeys, data]);

    // kirim hasil checked ke parent setiap kali seleksi berubah
    useEffect(() => {
        if (selectedIds.length === 0) {
            return;
        }
        onChange(query.data?.filter((row) => selectedIds.includes(row.id)) ?? []);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedIds]);

    // reset seleksi kalau tahun berganti
    useEffect(() => {
        setSelectedKeys(new Set());
    }, [tahun]);

    return (
        <Table className="min-h-0 flex-1 grid-rows-[minmax(0,1fr)]">
            <Table.ScrollContainer className="min-h-0 overflow-auto">
                <Table.Content /* props tetap */>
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
                        <Table.Column isRowHeader id="id">
                            ID
                        </Table.Column>
                        <Table.Column id="Perangkat Daerah Asal">
                            Perangkat Daerah Asal
                        </Table.Column>
                        <Table.Column id="Nomor Surat">
                            Nomor Surat
                        </Table.Column>
                        <Table.Column id="Tanggal Surat">
                            Tanggal Surat
                        </Table.Column>
                        <Table.Column id="Hal Surat">
                            Hal Surat
                        </Table.Column>
                    </Table.Header>
                    <Table.Body>
                        {data.map((item) => (
                            <Table.Row key={item.id} id={item.id}>
                                <Table.Cell className="pe-0">
                                    <Checkbox
                                        aria-label={`Pilih Nodin #${item.id}`}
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
                                    # {item.id}
                                </Table.Cell>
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
})