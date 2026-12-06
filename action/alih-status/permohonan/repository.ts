import { and, eq, isNull } from "drizzle-orm";
import { AlihStatusPermohonanContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusPermohonanTable } from "@/drizzle/schema";
import { OperationalError } from "@/action/actionResponse";
import { AlihStatusType } from "@/enum/alihStatus";

export const AlihStatusPermohonanRepository = {
    async findById(db: DbOrTx, id: number): Promise<AlihStatusPermohonanContract.SelectDTO> {
        const res = await db.query.alihStatusPermohonanTable.findFirst({
            where: {
                id,
                deletedAt: { isNull: true },
            }
        });
        if (!res) {
            throw new OperationalError(`Permohonan dengan ID ${id} tidak ditemukan`);
        }
        return res;
    },
    async findByIds(db: DbOrTx, ids: number[]): Promise<AlihStatusPermohonanContract.SelectDTO[]> {
        return await db.query.alihStatusPermohonanTable.findMany({
            where: {
                id: {
                    in: ids
                },
                deletedAt: { isNull: true },
            }
        });
    },
    async find(
        db: DbOrTx,
        query: AlihStatusPermohonanContract.QueryDTO,
    ): Promise<AlihStatusPermohonanContract.SelectDTO[]> {
        return await db.query.alihStatusPermohonanTable.findMany({
            where: {
                tahun: query.tahun,
                alihStatusType: query.alihStatusType,
                deletedAt: { isNull: true },
            },
            orderBy: {
                id: "desc",
            },
        });
    },
    async findForAvailableBaPenelitian(db: DbOrTx, tahun: number): Promise<AlihStatusPermohonanContract.SelectDTO[]> {
        return await db.query.alihStatusPermohonanTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
                alihStatusType: {
                    ne: AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA
                },
                data: {
                    BAPenelitianId: {
                        isNull: true,
                    },
                },
            }
        });
    },
    async findForAvailablePersetujuanBupati(db: DbOrTx, tahun: number): Promise<AlihStatusPermohonanContract.SelectDTO[]> {
        return await db.query.alihStatusPermohonanTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
                alihStatusType: {
                    eq: AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA
                },
                data: {
                    persetujuanBupatiId: {
                        isNull: true,
                    },
                },
            }
        });
    },

    async insert(db: DbOrTx, data: AlihStatusPermohonanContract.InsertDTO): Promise<AlihStatusPermohonanContract.SelectDTO> {
        const res = await db.insert(alihStatusPermohonanTable).values(data).returning();
        return res[0];
    },
    async update(db: DbOrTx, data: AlihStatusPermohonanContract.UpdateDTO): Promise<AlihStatusPermohonanContract.SelectDTO> {
        const { id, ...updateData } = data;
        const res = await db.update(alihStatusPermohonanTable).set(updateData).where(and(eq(alihStatusPermohonanTable.id, id), isNull(alihStatusPermohonanTable.deletedAt))).returning();
        return res[0];
    },
    async softDelete(db: DbOrTx, data: AlihStatusPermohonanContract.RemoveDTO): Promise<void> {
        const { id, ...values } = data;
        const res = await db
            .update(alihStatusPermohonanTable)
            .set(values)
            .where(and(eq(alihStatusPermohonanTable.id, id), isNull(alihStatusPermohonanTable.deletedAt)))
            .returning({ id: alihStatusPermohonanTable.id });

        // guard: sudah terhapus / tidak ada (mis. dobel klik atau dihapus user lain)
        if (res.length === 0) {
            throw new OperationalError(`Permohonan dengan ID ${id} tidak ditemukan atau sudah dihapus`);
        }
    },
};