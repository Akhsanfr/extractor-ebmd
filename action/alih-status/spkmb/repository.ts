import { and, eq, isNull } from "drizzle-orm";
import { AlihStatusSPKMBContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusSpkmbTable } from "@/drizzle/schema";
import { OperationalError } from "@/action/actionResponse";

export const AlihStatusSpkmbRepository = {
    async findById(db: DbOrTx, id: number): Promise<AlihStatusSPKMBContract.SelectDTO> {
        const res = await db.query.alihStatusSpkmbTable.findFirst({
            where: { id, deletedAt: { isNull: true } },
        });
        if (!res) {
            throw new OperationalError(`Data SPKMB dengan ID ${id} tidak ditemukan`);
        }
        return res;
    },
    async findByIds(db: DbOrTx, ids: number[]): Promise<AlihStatusSPKMBContract.SelectDTO[]> {
        return await db.query.alihStatusSpkmbTable.findMany({
            where: {
                id: {
                    in: ids
                },
                deletedAt: { isNull: true },
            }
        });
    },
    async insert(db: DbOrTx, data: AlihStatusSPKMBContract.InsertDTO): Promise<AlihStatusSPKMBContract.SelectDTO> {
        const result = await db.insert(alihStatusSpkmbTable).values(data).returning();
        return result[0];
    },
    async update(db: DbOrTx, data: AlihStatusSPKMBContract.UpdateDTO): Promise<AlihStatusSPKMBContract.SelectDTO> {
        const { id, ...updateData } = data;
        const result = await db.update(alihStatusSpkmbTable).set(updateData).where(and(eq(alihStatusSpkmbTable.id, id), isNull(alihStatusSpkmbTable.deletedAt))).returning();
        return result[0];
    },
    async softDelete(db: DbOrTx, data: AlihStatusSPKMBContract.RemoveDTO): Promise<void> {
        const { id, ...values } = data;
        const res = await db
            .update(alihStatusSpkmbTable)
            .set(values)
            .where(and(eq(alihStatusSpkmbTable.id, id), isNull(alihStatusSpkmbTable.deletedAt)))
            .returning({ id: alihStatusSpkmbTable.id });

        // guard: sudah terhapus / tidak ada (mis. dobel klik atau dihapus user lain)
        if (res.length === 0) {
            throw new OperationalError(`Data SPKMB dengan ID ${id} tidak ditemukan atau sudah dihapus`);
        }
    },
};