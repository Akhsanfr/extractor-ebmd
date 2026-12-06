import { and, asc, Column, count, eq, getColumns, getColumnTable, inArray, isNotNull, isNull, SQL, sql } from "drizzle-orm";
import { AlihStatusDataContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusBAPenelitianTable, alihStatusDataTable, alihStatusPermohonanTable } from "@/drizzle/schema";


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
    ): Promise<void> {
        if (ids.length === 0) {
            return;
        }

        const conditions = [
            inArray(alihStatusDataTable.id, ids),
        ];

        if (data.spkmbId !== undefined) {
            conditions.push(
                isNull(alihStatusDataTable.spkmbId),
            );
        }

        if (data.permohonanId !== undefined) {
            conditions.push(
                isNull(alihStatusDataTable.permohonanId),
            );
        }

        if (data.BAPenelitianId !== undefined) {
            conditions.push(
                isNull(alihStatusDataTable.BAPenelitianId),
            );
        }

        if (data.nodinId !== undefined) {
            conditions.push(
                isNull(alihStatusDataTable.nodinId),
            );
        }

        if (data.persetujuanBupatiId !== undefined) {
            conditions.push(
                isNull(alihStatusDataTable.persetujuanBupatiId),
            );
        }

        if (data.bastId !== undefined) {
            conditions.push(
                isNull(alihStatusDataTable.bastId),
            );
        }

        if (data.permohonanPenghapusanId !== undefined) {
            conditions.push(
                isNull(
                    alihStatusDataTable.permohonanPenghapusanId,
                ),
            );
        }

        if (data.SKHapusId !== undefined) {
            conditions.push(
                isNull(alihStatusDataTable.SKHapusId),
            );
        }

        await db
            .update(alihStatusDataTable)
            .set(data)
            .where(and(...conditions));
    },
    async unlink(
        db: DbOrTx,
        ids: number[],
        data: AlihStatusDataContract.UnlinkDTO,
    ): Promise<void> {
        if (ids.length === 0) {
            return;
        }

        const conditions = [
            inArray(alihStatusDataTable.id, ids),
        ];

        const updateData: Partial<AlihStatusDataContract.SelectDTO> = {};

        if (data.spkmbId !== undefined) {
            conditions.push(
                isNotNull(alihStatusDataTable.spkmbId),
            );
            updateData.spkmbId = null;
        }

        if (data.permohonanId !== undefined) {
            conditions.push(
                isNotNull(alihStatusDataTable.permohonanId),
            );
            updateData.permohonanId = null;
        }

        if (data.BAPenelitianId !== undefined) {
            conditions.push(
                isNotNull(alihStatusDataTable.BAPenelitianId),
            );
            updateData.BAPenelitianId = null;
        }

        if (data.nodinId !== undefined) {
            conditions.push(
                isNotNull(alihStatusDataTable.nodinId),
            );
            updateData.nodinId = null;
        }

        if (data.persetujuanBupatiId !== undefined) {
            conditions.push(
                isNotNull(alihStatusDataTable.persetujuanBupatiId),
            );
            updateData.persetujuanBupatiId = null;
        }

        if (data.bastId !== undefined) {
            conditions.push(
                isNotNull(alihStatusDataTable.bastId),
            );
            updateData.bastId = null;
        }

        if (data.permohonanPenghapusanId !== undefined) {
            conditions.push(
                isNotNull(
                    alihStatusDataTable.permohonanPenghapusanId,
                ),
            );
            updateData.permohonanPenghapusanId = null;
        }

        if (data.SKHapusId !== undefined) {
            conditions.push(
                isNotNull(alihStatusDataTable.SKHapusId),
            );
            updateData.SKHapusId = null;
        }

        if (Object.keys(updateData).length === 0) {
            return;
        }

        await db
            .update(alihStatusDataTable)
            .set(updateData)
            .where(and(...conditions));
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
            })
            .from(alihStatusDataTable)
            .leftJoin(alihStatusPermohonanTable, eq(alihStatusPermohonanTable.id, alihStatusDataTable.permohonanId))
            .leftJoin(alihStatusBAPenelitianTable, eq(alihStatusBAPenelitianTable.id, alihStatusDataTable.BAPenelitianId))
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
    async unlinkBySPKMB(db: DbOrTx, permohonanId: number): Promise<void> {
        await db
            .update(alihStatusDataTable)
            .set({ SKHapusId: null })
            .where(eq(alihStatusDataTable.permohonanId, permohonanId));
    },
    async unlinkByPermohonan(db: DbOrTx, permohonanId: number): Promise<void> {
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
