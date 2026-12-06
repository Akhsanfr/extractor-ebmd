import { and, eq, isNull } from "drizzle-orm";
import { AlihStatusNodinContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusNodinTable } from "@/drizzle/schema";
import { OperationalError } from "@/action/actionResponse";

export const AlihStatusNodinRepository = {
    async findAll(db: DbOrTx, tahun: number): Promise<AlihStatusNodinContract.SelectDTO[]> {
        return await db.query.alihStatusNodinTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
            },
            orderBy: { id: "desc" }
        });
    },
    async findById(db: DbOrTx, id: number): Promise<AlihStatusNodinContract.SelectDTO> {
        const res = await db.query.alihStatusNodinTable.findFirst({
            where: { id, deletedAt: { isNull: true } },
        });
        if (!res) {
            throw new OperationalError(`Data Nota Dinas dengan ID ${id} tidak ditemukan`);
        }
        return res;
    },
    async findByIds(db: DbOrTx, ids: number[]): Promise<AlihStatusNodinContract.SelectDTO[]> {
        return await db.query.alihStatusNodinTable.findMany({
            where: {
                id: {
                    in: ids
                },
                deletedAt: { isNull: true },
            }
        });
    },
    async findForAvailablePersetujuanBupati(db: DbOrTx, tahun: number): Promise<AlihStatusNodinContract.SelectDTO[]> {
        return await db.query.alihStatusNodinTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
                data: {
                    nodinId: {
                        isNotNull: true,
                    },
                    persetujuanBupatiId: {
                        isNull: true,
                    },
                },
            }
        });
    },
    async insert(db: DbOrTx, data: AlihStatusNodinContract.InsertDTO): Promise<AlihStatusNodinContract.SelectDTO> {
        const res = await db.insert(alihStatusNodinTable).values(data).returning();
        return res[0];
    },
    async update(db: DbOrTx, data: AlihStatusNodinContract.UpdateDTO): Promise<AlihStatusNodinContract.SelectDTO> {
        const { id, ...updateData } = data;
        const result = await db.update(alihStatusNodinTable).set(updateData).where(and(eq(alihStatusNodinTable.id, id), isNull(alihStatusNodinTable.deletedAt))).returning();
        return result[0];
    },
    async softDelete(db: DbOrTx, data: AlihStatusNodinContract.RemoveDTO): Promise<void> {
        const { id, ...values } = data;
        const res = await db
            .update(alihStatusNodinTable)
            .set(values)
            .where(and(eq(alihStatusNodinTable.id, id), isNull(alihStatusNodinTable.deletedAt)))
            .returning({ id: alihStatusNodinTable.id });

        // guard: sudah terhapus / tidak ada (mis. dobel klik atau dihapus user lain)
        if (res.length === 0) {
            throw new OperationalError(`Data Nota Dinas dengan ID ${id} tidak ditemukan atau sudah dihapus`);
        }
    },
};