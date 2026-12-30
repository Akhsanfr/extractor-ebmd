import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import { AlihStatusReportPairContract } from "./contract";
import { DbOrTx } from "@/action/baseDbOrTx";
import { alihStatusDataTable } from "@/drizzle/schema";

export const AlihStatusReportPairRepository = {
    async find(db: DbOrTx, query: AlihStatusReportPairContract.QueryDTO): Promise<AlihStatusReportPairContract.SelectDTO[]> {
        const { perangkatDaerahAsal, perangkatDaerahTujuan, nilaiPerolehan, tahun } = alihStatusDataTable;

        const [utama, lawan] = query.type === "from"
            ? [perangkatDaerahAsal, perangkatDaerahTujuan]
            : [perangkatDaerahTujuan, perangkatDaerahAsal];

        // Tahap 1: agregat per pasangan (utama, lawan)
        const pasangan = db
            .select({
                utama: sql<string>`${utama}`.as("utama"),
                lawan: sql<string>`${lawan}`.as("lawan"),
                nilaiPerolehan: sql<number>`coalesce(sum(${nilaiPerolehan}), 0)`.as("nilai_perolehan"),
                total: sql<number>`count(*)`.as("total"),
            })
            .from(alihStatusDataTable)
            .where(and(query.tahun !== undefined ? eq(tahun, query.tahun) : undefined, isNotNull(alihStatusDataTable.permohonanId)))
            .groupBy(utama, lawan)
            .as("pasangan");

        // Tahap 2: satu baris per PD utama, lawan menjadi sub tree
        return db
            .select({
                perangkatDaerah: pasangan.utama,
                nilaiPerolehan: sql<number>`sum(${pasangan.nilaiPerolehan})`.mapWith(Number),
                total: sql<number>`sum(${pasangan.total})`.mapWith(Number),
                pair: sql<AlihStatusReportPairContract.SelectDTO["pair"]>`
                    json_agg(
                        json_build_object(
                            'perangkatDaerah', ${pasangan.lawan},
                            'nilaiPerolehan', ${pasangan.nilaiPerolehan},
                            'total', ${pasangan.total}
                        )
                        order by ${pasangan.lawan}
                    )
                `,
            })
            .from(pasangan)
            .groupBy(pasangan.utama)
            .orderBy(asc(pasangan.utama));
    },
};