import { AlihStatusNodinRepository } from "./repository";
import { db } from "@/drizzle";
import { AlihStatusNodinContract } from "./contract";
import { verifyPermissions } from "@/lib/auth/auth";
import { AlihStatusDataRepository } from "../data/repository";
import { AlihStatusPermohonanRepository } from "../permohonan/repository";
import { AlihStatusBAPenelitianRepository } from "../ba-penelitian/repository";
import { AlihStatusSpkmbRepository } from "../spkmb/repository";
import { AlihStatusTrackingRepository } from "../tracking/repository";
import { AlihStatusTrackingSourceType } from "@/enum/alihStatus";
import { BerkasService } from "@/action/berkas/berkas.service";
import { AlihStatusTrackingContract } from "../tracking/contract";
const NodinBerkasScope = (id: number) =>
    ["alih-status", "nodin", id] as const;
const today = () => new Date().toISOString().slice(0, 10);

export const AlihStatusNodinService = {
    async getList(userId: string, tahun: number): Promise<AlihStatusNodinContract.SelectDTO[]> {
        await verifyPermissions(userId, {
            "alih-status": ["read"]
        });
        return AlihStatusNodinRepository.findAll(db, tahun);
    },
    async getDetailWithDetail(userId: string, id: number): Promise<AlihStatusNodinContract.SelectWithDetailDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["read"]
        });
        const nodin = await AlihStatusNodinRepository.findById(db, id);
        const data = await AlihStatusDataRepository.find(db, { nodinId: [id] });
        const spkmbIds = [...new Set(data.map(e => e.spkmbId))].filter((id): id is number => id !== null && id !== undefined);
        const spkmb = await AlihStatusSpkmbRepository.findByIds(db, spkmbIds);
        const BAPenelitianIds = [...new Set(data.map(e => e.BAPenelitianId))].filter((id): id is number => id !== null && id !== undefined);
        const BAPenelitian = await AlihStatusBAPenelitianRepository.findByIds(db, BAPenelitianIds);
        const permohonanIds = [...new Set(data.map(e => e.permohonanId))].filter((id): id is number => id !== null && id !== undefined);
        const permohonan = await AlihStatusPermohonanRepository.findByIds(db, permohonanIds);

        const tracking = await AlihStatusTrackingRepository.findBySource(db, {
            sourceId: id,
            sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_NODIN
        })
        return {
            tracking,
            spkmb,
            nodin,
            permohonan,
            data,
            BAPenelitian
        };
    },
    async getForAvailablePersetujuanBupati(userId: string, tahun: number): Promise<AlihStatusNodinContract.SelectDTO[]> {
        await verifyPermissions(userId, {
            "alih-status": ["read"]
        });
        return AlihStatusNodinRepository.findForAvailablePersetujuanBupati(db, tahun);
    },

    async insert(data: AlihStatusNodinContract.CreateDTO, userId: string): Promise<AlihStatusNodinContract.SelectDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["create"]
        });
        return await db.transaction(async tx => {
            const res = await AlihStatusNodinRepository.insert(tx, { ...data, createdAt: new Date(), createdBy: userId });
            await AlihStatusDataRepository.link(tx, data.dataIds, { nodinId: res.id })
            await AlihStatusTrackingRepository.create(tx, {
                date: new Date().toISOString().slice(0, 10),
                note: "Draft dibuat",
                position: "Staf PBMD",
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_NODIN,
                sourceId: res.id,
                createdAt: new Date(),
                createdBy: userId,
            })
            return res;
        })
    },

    async update(data: AlihStatusNodinContract.EditDTO, userId: string): Promise<AlihStatusNodinContract.SelectDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["update"]
        });
        return await AlihStatusNodinRepository.update(db, { ...data, updatedAt: new Date(), updatedBy: userId });
    },

    async remove(
        data: AlihStatusNodinContract.DeleteDTO,
        userId: string,
        userName: string,
    ): Promise<void> {
        await verifyPermissions(userId, { "alih-status": ["delete"] });

        await db.transaction(async (tx) => {
            // throw jika tidak ada / sudah terhapus
            await AlihStatusNodinRepository.findById(tx, data.id);

            // 1. snapshot ID data yang tertaut
            const linked = await AlihStatusDataRepository.find(tx, { nodinId: [data.id] });
            const sudahDiproses = linked.some((d) =>
                d.persetujuanBupatiId || d.bastId || d.permohonanPenghapusanId || d.SKHapusId,
            );
            const deletedDataIds = linked.map((d) => d.id);

            // 2. set deletedAt + deletedDataIds (+ deletedBy)
            await AlihStatusNodinRepository.softDelete(tx, {
                id: data.id,
                deletedDataIds,
                deletedAt: new Date(),
                deletedBy: userId,
            });

            // 3. lepaskan data dari nodin (nodinId -> null)
            await AlihStatusDataRepository.unlinkByNodin(tx, data.id);

            // 4. tracking
            await AlihStatusTrackingRepository.create(tx, {
                date: today(),
                note: `Berkas dihapus oleh ${userName}`,
                position: "Staf PBMD",
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_NODIN,
                sourceId: data.id,
                createdAt: new Date(),
                createdBy: userId,
            });
        });
        // file di storage sengaja TIDAK dihapus, supaya nodin masih bisa dipulihkan
    },

    async generatePresignedUrlBerkas(
        userId: string,
        id: number,
    ): Promise<{ url: string; key: string }> {
        await verifyPermissions(userId, { "alih-status": ["create"] });

        return BerkasService.generateUploadUrl(NodinBerkasScope(id), {
            extension: "pdf",
        });
    },

    async updateBerkas(
        userId: string,
        nodinId: number,
        key: string,
    ): Promise<AlihStatusNodinContract.ResultAddBerkasDTO> {
        await verifyPermissions(userId, { "alih-status": ["create"] });

        // Validasi key milik data ini + objek benar-benar ada di storage
        await BerkasService.confirmUpload(key, NodinBerkasScope(nodinId));

        const { tracking, oldKey }: { tracking: AlihStatusTrackingContract.SelectDTO, oldKey: string | null } = await db.transaction(async (tx) => {
            const nodin = await AlihStatusNodinRepository.findById(tx, nodinId);

            if (!nodin) {
                throw new Error("Nota Dinas tidak ditemukan");
            }

            const previousKey = nodin.keyBerkas;

            await AlihStatusNodinRepository.update(tx, {
                ...nodin,
                isDone: true,
                keyBerkas: key,
                updatedAt: new Date(),
                updatedBy: userId,
            });

            const tracking = await AlihStatusTrackingRepository.create(tx, {
                date: today(),
                note: "Nota Dinas telah diunggah",
                position: "Staf PBMD",
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_NODIN,
                sourceId: nodinId,
                createdAt: new Date(),
                createdBy: userId,
            });

            return { tracking, oldKey: previousKey };
        });

        await BerkasService.deleteReplaced(oldKey, key);

        return { tracking, isDone: true };

    },

    async getPreviewUrlBerkas(userId: string, id: number): Promise<string> {
        await verifyPermissions(userId, { "alih-status": ["read"] });

        const row = await AlihStatusNodinRepository.findById(db, id);

        if (!row) {
            throw new Error("Nodin tidak ditemukan");
        }

        // Melempar "Berkas belum diunggah" kalau key kosong,
        // dan "Berkas tidak ditemukan di storage" kalau objek hilang
        return BerkasService.getPreviewUrl(row.keyBerkas);
    },

    async deleteBerkas(userId: string, id: number): Promise<void> {
        await verifyPermissions(userId, {
            "alih-status": ["delete"]
        });

        const oldKey = await db.transaction(async (tx) => {
            const row = await AlihStatusNodinRepository.findById(tx, id);

            if (!row) {
                throw new Error("Nodin tidak ditemukan");
            }

            if (!row.keyBerkas) {
                throw new Error("Berkas belum diunggah");
            }

            const previousKey = row.keyBerkas;

            await AlihStatusNodinRepository.update(tx, {
                ...row,
                isDone: false,
                keyBerkas: null,
                updatedAt: new Date(),
                updatedBy: userId,
            });

            await AlihStatusTrackingRepository.create(tx, {
                date: today(),
                note: "File dihapus",
                position: "Staf PBMD",
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_NODIN,
                sourceId: id,
                createdAt: new Date(),
                createdBy: userId,
            });

            return previousKey;
        });

        // Hapus objek di storage hanya setelah transaksi DB sukses,
        // supaya kalau transaksi gagal file tidak hilang.
        await BerkasService.deleteQuietly(oldKey);
    },
};