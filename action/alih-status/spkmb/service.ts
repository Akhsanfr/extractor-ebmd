import { AlihStatusSpkmbRepository } from "./repository";
import { db } from "@/drizzle";
import { AlihStatusSPKMBContract } from "./contract";
import { verifyPermissions } from "@/lib/auth/auth";
import { AlihStatusDataRepository } from "../data/repository";
import { OperationalError } from "@/action/actionResponse";
import { BerkasService } from "@/action/berkas/berkas.service";
const SPKMBBerkasScope = (id: number) =>
    ["alih-status", "spkmb", id] as const;

export const AlihStatusSpkmbService = {
    async getList(userId: string, ids: number[]): Promise<AlihStatusSPKMBContract.SelectDTO[]> {
        await verifyPermissions(userId, {
            "alih-status": ["read"]
        });
        return AlihStatusSpkmbRepository.findByIds(db, ids);
    },

    async insert(userId: string, data: AlihStatusSPKMBContract.InsertDTO): Promise<AlihStatusSPKMBContract.SelectDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["create"]
        });
        return await db.transaction(async (tx) => {
            if (data.dataIds.length === 0) { throw new OperationalError("Data BMD kosong") }
            const res = await AlihStatusSpkmbRepository.insert(tx, { ...data, createdAt: new Date(), createdBy: userId });
            if (res.id === undefined) throw new Error("Gagal membuat data SPKMB")
            await AlihStatusDataRepository.link(tx, data.dataIds, { spkmbId: res.id })
            return res;
        })
    },

    async update(data: AlihStatusSPKMBContract.EditDTO, userId: string): Promise<AlihStatusSPKMBContract.SelectDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["update"]
        });
        return await AlihStatusSpkmbRepository.update(db, { ...data, updatedAt: new Date(), updatedBy: userId });
    },

    async remove(data: AlihStatusSPKMBContract.DeleteDTO, userId: string): Promise<void> {
        await verifyPermissions(userId, { "alih-status": ["delete"] });

        await db.transaction(async (tx) => {
            // throw jika tidak ada / sudah terhapus
            await AlihStatusSpkmbRepository.findById(tx, data.id);

            // 1. snapshot ID data yang tertaut
            const linked = await AlihStatusDataRepository.find(tx, { spkmbId: [data.id] });
            const deletedDataIds = linked.map((d) => d.id);

            // 2. set deletedAt + deletedDataIds (+ deletedBy)
            await AlihStatusSpkmbRepository.softDelete(tx, {
                id: data.id,
                deletedDataIds,
                deletedAt: new Date(),
                deletedBy: userId,
            });

            // 3. lepaskan data dari SPKMB (spkmbId -> null)
            await AlihStatusDataRepository.unlinkBySPKMB(tx, data.id);
        });
    },
    async generatePresignedUrlBerkas(
        userId: string,
        id: number,
    ): Promise<{ url: string; key: string }> {
        await verifyPermissions(userId, { "alih-status": ["create"] });

        return BerkasService.generateUploadUrl(SPKMBBerkasScope(id), {
            extension: "pdf",
        });
    },

    async updateBerkas(
        userId: string,
        spkmbId: number,
        key: string,
    ): Promise<void> {
        await verifyPermissions(userId, { "alih-status": ["create"] });

        // Validasi key milik data ini + objek benar-benar ada di storage
        await BerkasService.confirmUpload(key, SPKMBBerkasScope(spkmbId));

        const { oldKey }: { oldKey: string | null } = await db.transaction(async (tx) => {
            const spkmb = await AlihStatusSpkmbRepository.findById(tx, spkmbId);

            if (!spkmb) {
                throw new Error("SPKMB tidak ditemukan");
            }

            const previousKey = spkmb.keyBerkas;

            await AlihStatusSpkmbRepository.update(tx, {
                ...spkmb,
                isDone: true,
                keyBerkas: key,
                updatedAt: new Date(),
                updatedBy: userId,
            });

            return { oldKey: previousKey };
        });

        await BerkasService.deleteReplaced(oldKey, key);
    },

    async getPreviewUrlBerkas(userId: string, id: number): Promise<string> {
        await verifyPermissions(userId, { "alih-status": ["read"] });

        const row = await AlihStatusSpkmbRepository.findById(db, id);

        if (!row) {
            throw new Error("SPKMB tidak ditemukan");
        }

        // Melempar "Berkas belum diunggah" kalau key kosong,
        // dan "Berkas tidak ditemukan di storage" kalau objek hilang
        return BerkasService.getPreviewUrl(row.keyBerkas);
    },

    async deleteBerkas(userId: string, id: number): Promise<void> {
        await verifyPermissions(userId, { "alih-status": ["delete"] });

        const oldKey = await db.transaction(async (tx) => {
            const row = await AlihStatusSpkmbRepository.findById(tx, id);

            if (!row) {
                throw new Error("SPKMB tidak ditemukan");
            }

            if (!row.keyBerkas) {
                throw new Error("Berkas belum diunggah");
            }

            const previousKey = row.keyBerkas;

            await AlihStatusSpkmbRepository.update(tx, {
                ...row,
                isDone: false,
                keyBerkas: null,
                updatedAt: new Date(),
                updatedBy: userId,
            });

            return previousKey;
        });

        // Hapus objek di storage hanya setelah transaksi DB sukses,
        // supaya kalau transaksi gagal file tidak hilang.
        await BerkasService.deleteQuietly(oldKey);
    },
};