import { and, eq, isNull } from "drizzle-orm";
import { AlihStatusBASTContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusBASTTable } from "@/drizzle/schema";
import { OperationalError } from "@/action/actionResponse";
import { AlihStatusType } from "@/enum/alihStatus";

export const AlihStatusBASTRepository = {
    async findAll(db: DbOrTx, tahun: number): Promise<AlihStatusBASTContract.SelectDTO[]> {
        return await db.query.alihStatusBASTTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
            },
            orderBy: { id: "desc" }
        });
    },
    async findById(db: DbOrTx, id: number): Promise<AlihStatusBASTContract.SelectDTO> {
        const res = await db.query.alihStatusBASTTable.findFirst({
            where: { id, deletedAt: { isNull: true } },
        });
        if (!res) {
            throw new OperationalError(`Data BAST ID ${id} tidak ditemukan`);
        }
        return res;
    },
    async findByIds(db: DbOrTx, ids: number[]): Promise<AlihStatusBASTContract.SelectDTO[]> {
        return await db.query.alihStatusBASTTable.findMany({
            where: {
                id: {
                    in: ids
                },
                deletedAt: { isNull: true },
            }
        });
    },
    async findForAvailablePermohonanPenghapusan(db: DbOrTx, tahun: number): Promise<AlihStatusBASTContract.SelectDTO[]> {
        return await db.query.alihStatusBASTTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
                data: {
                    bastId: {
                        isNotNull: true,
                    },
                    permohonanPenghapusanId: {
                        isNull: true,
                    },
                },
            }
        });
    },
    async findForAvailableSKHapus(db: DbOrTx, tahun: number): Promise<AlihStatusBASTContract.SelectDTO[]> {
        return await db.query.alihStatusBASTTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
                data: {
                    bastId: {
                        isNotNull: true,
                    },
                    SKHapusId: {
                        isNull: true,
                    },
                    permohonan: {
                        alihStatusType: AlihStatusType.PENGALIHAN_STATUS_PENGGUNAAN_DARI_PENGELOLA,
                    }
                },
            }
        });
    },
    async insert(
        db: DbOrTx,
        data: AlihStatusBASTContract.InsertDTO,
    ): Promise<AlihStatusBASTContract.SelectDTO> {
        const normalizedData = {
            ...data,
            suratTanggal: data.suratTanggal === "" ? null : data.suratTanggal,
        };

        return (
            await db
                .insert(alihStatusBASTTable)
                .values(normalizedData)
                .returning()
        )[0];
    },
    async update(
        db: DbOrTx,
        data: AlihStatusBASTContract.UpdateDTO,
    ): Promise<AlihStatusBASTContract.SelectDTO> {
        const { id, ...updateData } = data;

        const normalizedData = {
            ...updateData,
            suratTanggal: updateData.suratTanggal === "" ? null : updateData.suratTanggal,
        };

        return (
            await db
                .update(alihStatusBASTTable)
                .set(normalizedData)
                .where(and(eq(alihStatusBASTTable.id, id), isNull(alihStatusBASTTable.deletedAt)))
                .returning()
        )[0];
    },
    async softDelete(db: DbOrTx, data: AlihStatusBASTContract.RemoveDTO): Promise<void> {
        const { id, ...values } = data;
        const res = await db
            .update(alihStatusBASTTable)
            .set(values)
            .where(and(eq(alihStatusBASTTable.id, id), isNull(alihStatusBASTTable.deletedAt)))
            .returning({ id: alihStatusBASTTable.id });

        // guard: sudah terhapus / tidak ada (mis. dobel klik atau dihapus user lain)
        if (res.length === 0) {
            throw new OperationalError(`Data BAST dengan ID ${id} tidak ditemukan atau sudah dihapus`);
        }
    },
};