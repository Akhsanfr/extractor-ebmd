import { and, eq, isNull } from "drizzle-orm";
import { AlihStatusSKHapusContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusSKHapusTable } from "@/drizzle/schema";
import { OperationalError } from "@/action/actionResponse";

export const AlihStatusSKHapusRepository = {
    async findAll(db: DbOrTx, tahun: number): Promise<AlihStatusSKHapusContract.SelectDTO[]> {
        return await db.query.alihStatusSKHapusTable.findMany({
            where: { tahun, deletedAt: { isNull: true } },
        });
    },
    async findById(db: DbOrTx, id: number): Promise<AlihStatusSKHapusContract.SelectDTO> {
        const res = await db.query.alihStatusSKHapusTable.findFirst({
            where: { id, deletedAt: { isNull: true } },
        });
        if (!res) {
            throw new OperationalError(`Data SK Hapus dengan ID ${id} tidak ditemukan`);
        }
        return res;
    },
    async findByIds(db: DbOrTx, ids: number[]): Promise<AlihStatusSKHapusContract.SelectDTO[]> {
        return await db.query.alihStatusSKHapusTable.findMany({
            where: { id: { in: ids }, deletedAt: { isNull: true } },
        });
    },
    async insert(db: DbOrTx, data: AlihStatusSKHapusContract.InsertDTO): Promise<AlihStatusSKHapusContract.SelectDTO> {

        return (await db.insert(alihStatusSKHapusTable).values(data).returning())[0];
    },
    async update(db: DbOrTx, data: AlihStatusSKHapusContract.UpdateDTO): Promise<AlihStatusSKHapusContract.SelectDTO> {
        const { id, ...updateData } = data;
        return (await db.update(alihStatusSKHapusTable).set(updateData).where(eq(alihStatusSKHapusTable.id, id)).returning())[0];
    },
    async softDelete(
        db: DbOrTx,
        data: { id: number; deletedDataIds: number[]; deletedAt: Date; deletedBy: string },
    ): Promise<void> {
        const { id, ...values } = data;
        const res = await db
            .update(alihStatusSKHapusTable)
            .set(values)
            .where(and(eq(alihStatusSKHapusTable.id, id), isNull(alihStatusSKHapusTable.deletedAt)))
            .returning({ id: alihStatusSKHapusTable.id });

        // guard: sudah terhapus / tidak ada (mis. dobel klik atau dihapus user lain)
        if (res.length === 0) {
            throw new OperationalError(`Data SK Hapus dengan ID ${id} tidak ditemukan atau sudah dihapus`);
        }
    },

};