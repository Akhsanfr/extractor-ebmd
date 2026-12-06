import { and, eq, isNull } from "drizzle-orm";
import { AlihStatusPersetujuanBupatiContract } from "./contract";
import { DbOrTx } from "../../baseDbOrTx";
import { alihStatusPersetujuanBupatiTable } from "@/drizzle/schema";
import { OperationalError } from "@/action/actionResponse";

export const AlihStatusPersetujuanBupatiRepository = {
    async findAll(db: DbOrTx, query: AlihStatusPersetujuanBupatiContract.QueryDTO): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO[]> {
        return await db.query.alihStatusPersetujuanBupatiTable.findMany({
            where: {
                alihStatusType: query.alihStatusType,
                tahun: query.tahun,
                deletedAt: { isNull: true },
            },
            orderBy: { id: "desc" }
        });
    },
    async findById(db: DbOrTx, id: number): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO> {
        const res = await db.query.alihStatusPersetujuanBupatiTable.findFirst({
            where: { id, deletedAt: { isNull: true } },
        });
        if (!res) {
            throw new OperationalError(`Data Persetujuan Bupati dengan ID ${id} tidak ditemukan`);
        }
        return res;
    },
    async findByIds(db: DbOrTx, ids: number[]): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO[]> {
        return await db.query.alihStatusPersetujuanBupatiTable.findMany({
            where: {
                id: {
                    in: ids
                },
                deletedAt: { isNull: true },
            }
        });
    },
    async findForAvailableBAST(db: DbOrTx, tahun: number): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO[]> {
        return await db.query.alihStatusPersetujuanBupatiTable.findMany({
            where: {
                tahun,
                deletedAt: { isNull: true },
                data: {
                    persetujuanBupatiId: {
                        isNotNull: true,
                    },
                    bastId: {
                        isNull: true,
                    },
                },
            }
        });
    },
    async insert(db: DbOrTx, data: AlihStatusPersetujuanBupatiContract.InsertDTO): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO> {
        return (await db.insert(alihStatusPersetujuanBupatiTable).values(data).returning())[0];
    },
    async update(db: DbOrTx, data: AlihStatusPersetujuanBupatiContract.UpdateDTO): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO> {
        const { id, ...updateData } = data;
        return (await db.update(alihStatusPersetujuanBupatiTable).set(updateData).where(and(eq(alihStatusPersetujuanBupatiTable.id, id), isNull(alihStatusPersetujuanBupatiTable.deletedAt))).returning())[0];
    },
    async softDelete(db: DbOrTx, data: AlihStatusPersetujuanBupatiContract.RemoveDTO): Promise<void> {
        const { id, ...values } = data;
        const res = await db
            .update(alihStatusPersetujuanBupatiTable)
            .set(values)
            .where(and(eq(alihStatusPersetujuanBupatiTable.id, id), isNull(alihStatusPersetujuanBupatiTable.deletedAt)))
            .returning({ id: alihStatusPersetujuanBupatiTable.id });

        // guard: sudah terhapus / tidak ada (mis. dobel klik atau dihapus user lain)
        if (res.length === 0) {
            throw new OperationalError(`Data Persetujuan Bupati dengan ID ${id} tidak ditemukan atau sudah dihapus`);
        }
    },
};