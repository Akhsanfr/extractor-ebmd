"use client";

import { memo, useEffect, useMemo } from "react";
import { Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { actionGetListPairPerangkatDaerahByPersetujuanBupati } from "@/action/alih-status/data/action.read"; // sesuaikan path bila berbeda
import Loading from "@/component/loading";

export type PerangkatDaerahPair = {
    perangkatDaerahAsal: string;
    perangkatDaerahTujuan: string;
};

export const isSamePair = (
    a: PerangkatDaerahPair | null | undefined,
    b: PerangkatDaerahPair | null | undefined,
) =>
    !!a &&
    !!b &&
    a.perangkatDaerahAsal === b.perangkatDaerahAsal &&
    a.perangkatDaerahTujuan === b.perangkatDaerahTujuan;

export default memo(function PilihPerangkatDaerahAsal({
    persetujuanBupatiIds,
    selected,
    onSelect,
}: {
    persetujuanBupatiIds: number[];
    selected: PerangkatDaerahPair | null;
    onSelect: (pair: PerangkatDaerahPair) => void;
}) {
    const query = useQuery({
        queryKey: [
            "alih-status",
            "bast",
            "pair-perangkat-daerah",
            [...persetujuanBupatiIds].sort((a, b) => a - b),
        ],
        queryFn: async () => {
            const res = await actionGetListPairPerangkatDaerahByPersetujuanBupati(
                persetujuanBupatiIds,
            );
            if (!res.success) throw res.error;
            return res.data;
        },
        enabled: persetujuanBupatiIds.length > 0,
        refetchOnMount: "always",
    });

    // kolom di contract nullable -> buang pasangan yang tidak lengkap
    const options = useMemo(() => {
        const result: PerangkatDaerahPair[] = [];
        for (const row of query.data ?? []) {
            if (!row.perangkatDaerahAsal || !row.perangkatDaerahTujuan) continue;
            result.push({
                perangkatDaerahAsal: row.perangkatDaerahAsal,
                perangkatDaerahTujuan: row.perangkatDaerahTujuan,
            });
        }
        return result;
    }, [query.data]);

    // hanya satu pasangan -> pilih otomatis, tanpa pindah step
    // (user tetap menekan "Selanjutnya" dan tetap bisa mundur)
    useEffect(() => {
        if (options.length === 1 && !selected) {
            onSelect(options[0]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [options, selected]);

    if (query.isLoading) return <Loading />;

    if (query.isError) {
        return (
            <p className="text-danger text-sm">
                Gagal memuat pasangan Perangkat Daerah: {(query.error as Error)?.message}
            </p>
        );
    }

    if (options.length === 0) {
        return (
            <p className="text-muted-foreground text-sm">
                Tidak ditemukan pasangan Perangkat Daerah Asal/Tujuan pada permohonan yang dipilih.
            </p>
        );
    }

   return (
        <div className="flex min-h-0 flex-col gap-2">
            <p className="text-sm text-muted-foreground">
                {options.length > 1
                    ? "Permohonan yang dipilih memiliki beberapa pasangan Perangkat Daerah Asal - Tujuan. Pilih salah satu:"
                    : "Pasangan Perangkat Daerah Asal - Tujuan:"}
            </p>

            {/* hanya area ini yang scroll */}
            <div className="flex max-h-[50dvh] flex-col gap-2 overflow-y-auto overscroll-contain p-1">
                {options.map((option) => {
                    const key = `${option.perangkatDaerahAsal}|||${option.perangkatDaerahTujuan}`;
                    return (
                        <Button
                            key={key}
                            type="button"
                            variant={isSamePair(selected, option) ? "primary" : "outline"}
                            className="h-auto min-h-10 w-full shrink-0 justify-start whitespace-normal py-2 text-left"
                            onPress={() => onSelect(option)}
                        >
                            {option.perangkatDaerahAsal} → {option.perangkatDaerahTujuan}
                        </Button>
                    );
                })}
            </div>
        </div>
    );
});