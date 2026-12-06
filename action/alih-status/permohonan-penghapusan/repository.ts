import { and, eq, isNull } from "drizzle-orm";
import { AlihStatusPermohonanPenghapusanContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusPermohonanPenghapusanTable } from "@/drizzle/schema";
import { OperationalError } from "@/action/actionResponse";

export const AlihStatusPermohonanPenghapusanRepository = {
    async findAll(db: DbOrTx, tahun: number): Promise<AlihStatusPermohonanPenghapusanContract.SelectDTO[]> {
        return await db.query.alihStatusPermohonanPenghapusanTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
            },
            orderBy: { id: "desc" }
        });
    },
    async findById(db: DbOrTx, id: number): Promise<AlihStatusPermohonanPenghapusanContract.SelectDTO> {
        const res = await db.query.alihStatusPermohonanPenghapusanTable.findFirst({
            where: { id, deletedAt: { isNull: true } },
        });
        if (!res) {
            throw new OperationalError(`Data Permohonan Penghapusan dengan ID ${id} tidak ditemukan`);
        }
        return res;
    },
    async findByIds(db: DbOrTx, ids: number[]): Promise<AlihStatusPermohonanPenghapusanContract.SelectDTO[]> {
        return await db.query.alihStatusPermohonanPenghapusanTable.findMany({
            where: {
                id: {
                    in: ids
                },
                deletedAt: { isNull: true },
            }
        });
    },
    async findForAvailableSKHapus(db: DbOrTx, tahun: number): Promise<AlihStatusPermohonanPenghapusanContract.SelectDTO[]> {
        return await db.query.alihStatusPermohonanPenghapusanTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
                data: {
                    permohonanPenghapusanId: {
                        isNotNull: true,
                    },
                    SKHapusId: {
                        isNull: true,
                    },
                },
            }
        });
    },
    async insert(db: DbOrTx, data: AlihStatusPermohonanPenghapusanContract.InsertDTO): Promise<AlihStatusPermohonanPenghapusanContract.SelectDTO> {
        const result = await db.insert(alihStatusPermohonanPenghapusanTable).values(data).returning();
        return result[0];
    },
    async update(db: DbOrTx, data: AlihStatusPermohonanPenghapusanContract.UpdateDTO): Promise<AlihStatusPermohonanPenghapusanContract.SelectDTO> {
        const { id, ...updateData } = data;
        return (await db.update(alihStatusPermohonanPenghapusanTable).set(updateData).where(and(eq(alihStatusPermohonanPenghapusanTable.id, id), isNull(alihStatusPermohonanPenghapusanTable.deletedAt))).returning())[0];
    },
    async softDelete(db: DbOrTx, data: AlihStatusPermohonanPenghapusanContract.RemoveDTO): Promise<void> {
        const { id, ...values } = data;
        const res = await db
            .update(alihStatusPermohonanPenghapusanTable)
            .set(values)
            .where(and(eq(alihStatusPermohonanPenghapusanTable.id, id), isNull(alihStatusPermohonanPenghapusanTable.deletedAt)))
            .returning({ id: alihStatusPermohonanPenghapusanTable.id });

        // guard: sudah terhapus / tidak ada (mis. dobel klik atau dihapus user lain)
        if (res.length === 0) {
            throw new OperationalError(`Data Permohonan Penghapusan dengan ID ${id} tidak ditemukan atau sudah dihapus`);
        }
    },
};