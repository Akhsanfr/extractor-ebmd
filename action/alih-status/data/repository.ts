import { and, asc, Column, count, eq, getColumns, getColumnTable, inArray, isNotNull, isNull, SQL, sql } from "drizzle-orm";
import { AlihStatusDataContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusBAPenelitianTable, alihStatusBASTTable, alihStatusDataTable, alihStatusNodinTable, alihStatusPermohonanPenghapusanTable, alihStatusPermohonanTable, alihStatusPersetujuanBupatiTable, alihStatusSKHapusTable } from "@/drizzle/schema";


const { createdAt, createdBy, updatedAt, updatedBy, ...bmdColumns } = getColumns(alihStatusDataTable);

function buildWhere(
    q: AlihStatusDataContract.QueryPagedDTO,
    skip?: "permohonan" | "BAPenelitian"
) {
    return and(
        eq(alihStatusDataTable.tahun, q.tahun),
        skip !== "permohonan" && q.permohonanNomor?.length
            ? inArray(alihStatusPermohonanTable.suratNomor, q.permohonanNomor)
            : undefined,
        skip !== "BAPenelitian" && q.BAPenelitianNomor?.length
            ? inArray(alihStatusBAPenelitianTable.suratNomor, q.BAPenelitianNomor)
            : undefined,
    );
}

// helper join dipakai ulang oleh semua query
const baseFrom = (db: DbOrTx) => ({
    join: <T extends { leftJoin: Function }>(qb: T) => qb, // placeholder, lihat query di bawah
});

const RELATION_KEYS = [
    "spkmbId",
    "permohonanId",
    "BAPenelitianId",
    "nodinId",
    "persetujuanBupatiId",
    "bastId",
    "permohonanPenghapusanId",
    "SKHapusId",
] as const;



const numberFilter = (
    column: Column,
    value: number | number[],
) => {
    return Array.isArray(value)
        ? inArray(column, value)
        : eq(column, value);
};

export const AlihStatusDataRepository = {

    async findByPermohonanId(db: DbOrTx, permohonanId: number): Promise<AlihStatusDataContract.SelectDTO[]> {
        return await db.query.alihStatusDataTable.findMany({
            where: {
                permohonanId
            }
        });
    },
    async findWithDetail(
        db: DbOrTx,
        tahun: number
    ): Promise<AlihStatusDataContract.SelectWithDetailDTO[]> {
        return await db
            .select({
                nibar: alihStatusDataTable.nibar,
                tahun: alihStatusDataTable.tahun,
                permohonan: {
                    nomor: alihStatusPermohonanTable.suratNomor,
                    tanggal: alihStatusPermohonanTable.suratTanggal,
                },
                BAPenelitian: {
                    nomor: alihStatusBAPenelitianTable.suratNomor,
                    tanggal: alihStatusBAPenelitianTable.suratTanggal,
                },
            })
            .from(alihStatusDataTable)
            .leftJoin(
                alihStatusPermohonanTable,
                eq(alihStatusPermohonanTable.id, alihStatusDataTable.permohonanId)
            )
            .leftJoin(
                alihStatusBAPenelitianTable,
                eq(alihStatusBAPenelitianTable.id, alihStatusDataTable.BAPenelitianId)
            )
            .where(eq(alihStatusDataTable.tahun, tahun));
    },
    async find(
        db: DbOrTx,
        query: AlihStatusDataContract.QueryDTO,
    ): Promise<AlihStatusDataContract.SelectDTO[]> {
        const conditions: SQL[] = [];

        if (query.tahun !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.tahun,
                    query.tahun,
                ),
            );
        }

        if (query.spkmbId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.spkmbId,
                    query.spkmbId,
                ),
            );
        }

        if (query.permohonanId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.permohonanId,
                    query.permohonanId,
                ),
            );
        }

        if (query.BAPenelitianId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.BAPenelitianId,
                    query.BAPenelitianId,
                ),
            );
        }

        if (query.nodinId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.nodinId,
                    query.nodinId,
                ),
            );
        }

        if (query.persetujuanBupatiId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.persetujuanBupatiId,
                    query.persetujuanBupatiId,
                ),
            );
        }

        if (query.bastId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.bastId,
                    query.bastId,
                ),
            );
        }

        if (query.permohonanPenghapusanId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.permohonanPenghapusanId,
                    query.permohonanPenghapusanId,
                ),
            );
        }

        if (query.SKHapusId !== undefined) {
            conditions.push(
                numberFilter(
                    alihStatusDataTable.SKHapusId,
                    query.SKHapusId,
                ),
            );
        }

        return db
            .select()
            .from(alihStatusDataTable)
            .where(and(...conditions));
    },
    async insert(db: DbOrTx, data: AlihStatusDataContract.InsertDTO[]): Promise<AlihStatusDataContract.SelectDTO> {
        return (await db.insert(alihStatusDataTable).values(data).returning())[0];
    },
    async update(db: DbOrTx, data: AlihStatusDataContract.UpdateDTO): Promise<AlihStatusDataContract.SelectDTO> {
        const { id, ...updateData } = data;
        return (await db.update(alihStatusDataTable).set(updateData).where(eq(alihStatusDataTable.id, id)).returning())[0];
    },
    async link(
        db: DbOrTx,
        ids: number[],
        data: AlihStatusDataContract.LinkDTO,
    ): Promise<number[]> {
        const keys = RELATION_KEYS.filter((key) => data[key] !== undefined);
        if (ids.length === 0 || keys.length === 0) return [];

        const updateData: Partial<AlihStatusDataContract.SelectDTO> = {};
        for (const key of keys) {
            updateData[key] = data[key];
        }

        const rows = await db
            .update(alihStatusDataTable)
            .set(updateData)
            .where(
                and(
                    inArray(alihStatusDataTable.id, ids),
                    ...keys.map((key) => isNull(alihStatusDataTable[key])),
                ),
            )
            .returning({ id: alihStatusDataTable.id });

        return rows.map((row) => row.id);
    },

    async unlink(
        db: DbOrTx,
        ids: number[],
        data: AlihStatusDataContract.UnlinkDTO,
    ): Promise<number[]> {
        console.log("ids", ids, data)
        const keys = RELATION_KEYS.filter((key) => data[key] !== undefined);
        if (ids.length === 0 || keys.length === 0) return [];

        const updateData: Partial<AlihStatusDataContract.SelectDTO> = {};
        for (const key of keys) {
            updateData[key] = null;
        }

        const rows = await db
            .update(alihStatusDataTable)
            .set(updateData)
            .where(
                and(
                    inArray(alihStatusDataTable.id, ids),
                    ...keys.map((key) => {
                        const value = data[key];
                        return typeof value === "number"
                            ? eq(alihStatusDataTable[key], value)
                            : isNotNull(alihStatusDataTable[key]);
                    }),
                ),
            )
            .returning({ id: alihStatusDataTable.id });

        console.log("rows", rows)

        return rows.map((row) => row.id);
    },
    async remove(db: DbOrTx, data: AlihStatusDataContract.RemoveDTO): Promise<void> {
        const { id } = data;
        await db
            .delete(alihStatusDataTable)
            .where(eq(alihStatusDataTable.id, id));
    },
    async getPairPerangkatDaerahByPersetujuanBupati(db: DbOrTx, persetujuanBupatiIds: number[]): Promise<AlihStatusDataContract.ListPairPerangkatDaerahDTO> {
        if (persetujuanBupatiIds.length === 0) return [];
        return db
            .selectDistinct({
                perangkatDaerahAsal: alihStatusDataTable.perangkatDaerahAsal,
                perangkatDaerahTujuan: alihStatusDataTable.perangkatDaerahTujuan,
            })
            .from(alihStatusDataTable)
            .where(
                and(
                    inArray(alihStatusDataTable.persetujuanBupatiId, persetujuanBupatiIds),
                    isNotNull(alihStatusDataTable.perangkatDaerahAsal),
                    isNotNull(alihStatusDataTable.perangkatDaerahTujuan),
                    isNull(alihStatusDataTable.bastId)
                ),
            )
            .orderBy(
                alihStatusDataTable.perangkatDaerahAsal,
                alihStatusDataTable.perangkatDaerahTujuan,
            );
    },



    // GET DETAILED DATA
    async findPaged(db: DbOrTx, q: AlihStatusDataContract.QueryPagedDTO) {
        return await db
            .select({
                ...bmdColumns,
                permohonan: {
                    nomor: alihStatusPermohonanTable.suratNomor,
                    tanggal: alihStatusPermohonanTable.suratTanggal,
                },
                BAPenelitian: {
                    nomor: alihStatusBAPenelitianTable.suratNomor,
                    tanggal: alihStatusBAPenelitianTable.suratTanggal,
                },
                nodin: {
                    nomor: alihStatusNodinTable.suratNomor,
                    tanggal: alihStatusNodinTable.suratTanggal,
                },
                persetujuanBupati: {
                    nomor: alihStatusPersetujuanBupatiTable.suratNomor,
                    tanggal: alihStatusPersetujuanBupatiTable.suratTanggal,
                },
                bast: {
                    nomor: alihStatusBASTTable.suratNomor,
                    tanggal: alihStatusBASTTable.suratTanggal,
                },
                permohonanPenghapusan: {
                    nomor: alihStatusPermohonanPenghapusanTable.suratNomor,
                    tanggal: alihStatusPermohonanPenghapusanTable.suratTanggal,
                },
                SKHapus: {
                    nomor: alihStatusSKHapusTable.suratNomor,
                    tanggal: alihStatusSKHapusTable.suratTanggal,
                },
            })
            .from(alihStatusDataTable)
            .leftJoin(alihStatusPermohonanTable, eq(alihStatusPermohonanTable.id, alihStatusDataTable.permohonanId))
            .leftJoin(alihStatusBAPenelitianTable, eq(alihStatusBAPenelitianTable.id, alihStatusDataTable.BAPenelitianId))
            .leftJoin(alihStatusNodinTable, eq(alihStatusNodinTable.id, alihStatusDataTable.nodinId))
            .leftJoin(alihStatusPersetujuanBupatiTable, eq(alihStatusPersetujuanBupatiTable.id, alihStatusDataTable.persetujuanBupatiId))
            .leftJoin(alihStatusBASTTable, eq(alihStatusBASTTable.id, alihStatusDataTable.bastId))
            .leftJoin(alihStatusPermohonanPenghapusanTable, eq(alihStatusPermohonanPenghapusanTable.id, alihStatusDataTable.permohonanPenghapusanId))
            .leftJoin(alihStatusSKHapusTable, eq(alihStatusSKHapusTable.id, alihStatusDataTable.SKHapusId))
            .where(buildWhere(q))
            .orderBy(asc(alihStatusDataTable.id))
            .limit(q.pageSize)
            .offset(q.pageIndex * q.pageSize);
    },

    async countPaged(db: DbOrTx, q: AlihStatusDataContract.QueryPagedDTO): Promise<number> {
        const [r] = await db
            .select({ total: count() })
            .from(alihStatusDataTable)
            .leftJoin(alihStatusPermohonanTable, eq(alihStatusPermohonanTable.id, alihStatusDataTable.permohonanId))
            .leftJoin(alihStatusBAPenelitianTable, eq(alihStatusBAPenelitianTable.id, alihStatusDataTable.BAPenelitianId))
            .where(buildWhere(q));
        return r?.total ?? 0;
    },

    // facet permohonan: filter BA Penelitian tetap berlaku, filter permohonan sendiri diabaikan
    async facetPermohonan(db: DbOrTx, q: AlihStatusDataContract.QueryPagedDTO): Promise<{ value: string | null; count: number }[]> {
        return await db
            .select({ value: alihStatusPermohonanTable.suratNomor, count: count() })
            .from(alihStatusDataTable)
            .innerJoin(alihStatusPermohonanTable, eq(alihStatusPermohonanTable.id, alihStatusDataTable.permohonanId))
            .leftJoin(alihStatusBAPenelitianTable, eq(alihStatusBAPenelitianTable.id, alihStatusDataTable.BAPenelitianId))
            .where(and(buildWhere(q, "permohonan"), isNotNull(alihStatusPermohonanTable.suratNomor)))
            .groupBy(alihStatusPermohonanTable.suratNomor)
            .orderBy(asc(alihStatusPermohonanTable.suratNomor));
    },

    async facetBAPenelitian(db: DbOrTx, q: AlihStatusDataContract.QueryPagedDTO): Promise<{ value: string | null; count: number }[]> {
        return await db
            .select({ value: alihStatusBAPenelitianTable.suratNomor, count: count() })
            .from(alihStatusDataTable)
            .leftJoin(alihStatusPermohonanTable, eq(alihStatusPermohonanTable.id, alihStatusDataTable.permohonanId))
            .innerJoin(alihStatusBAPenelitianTable, eq(alihStatusBAPenelitianTable.id, alihStatusDataTable.BAPenelitianId))
            .where(and(buildWhere(q, "BAPenelitian"), isNotNull(alihStatusBAPenelitianTable.suratNomor)))
            .groupBy(alihStatusBAPenelitianTable.suratNomor)
            .orderBy(asc(alihStatusBAPenelitianTable.suratNomor));
    },
    async unlinkByPermohonan(db: DbOrTx, permohonanId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ SKHapusId: null })
            .where(eq(alihStatusDataTable.permohonanId, permohonanId));
    },
    async unlinkBySPKMB(db: DbOrTx, permohonanId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ SKHapusId: null })
            .where(eq(alihStatusDataTable.permohonanId, permohonanId));
    },
    async unlinkByBAPenelitian(db: DbOrTx, BAPenelitianId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ BAPenelitianId: null })
            .where(eq(alihStatusDataTable.BAPenelitianId, BAPenelitianId));
    },
    async unlinkByNodin(db: DbOrTx, NodinId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ nodinId: null })
            .where(eq(alihStatusDataTable.nodinId, NodinId));
    },
    async unlinkByPersetujuanBupati(db: DbOrTx, PersetujuanBupatiId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ persetujuanBupatiId: null })
            .where(eq(alihStatusDataTable.persetujuanBupatiId, PersetujuanBupatiId));
    },
    async unlinkByBAST(db: DbOrTx, bastId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ bastId: null })
            .where(eq(alihStatusDataTable.bastId, bastId));
    },
    async unlinkByPermohonanPenghapusan(db: DbOrTx, PermohonanPenghapusanId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ permohonanPenghapusanId: null })
            .where(eq(alihStatusDataTable.permohonanPenghapusanId, PermohonanPenghapusanId));
    },
    async unlinkBySKHapus(db: DbOrTx, SKHapusId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ SKHapusId: null })
            .where(eq(alihStatusDataTable.SKHapusId, SKHapusId));
    }
};
