import { AlihStatusPersetujuanBupatiRepository } from "./repository";
import { db } from "@/drizzle";
import { AlihStatusPersetujuanBupatiContract } from "./contract";
import { verifyPermissions } from "@/lib/auth/auth";
import { AlihStatusDataRepository } from "../data/repository";
import { AlihStatusPermohonanRepository } from "../permohonan/repository";
import { AlihStatusBAPenelitianRepository } from "../ba-penelitian/repository";
import { AlihStatusNodinRepository } from "../nodin/repository";
import { AlihStatusTrackingRepository } from "../tracking/repository";
import { AlihStatusTrackingSourceType, AlihStatusType } from "@/enum/alihStatus";
import { BerkasService } from "@/action/berkas/berkas.service";
import { AlihStatusTrackingContract } from "../tracking/contract";
import { OperationalError } from "@/action/actionResponse";
import { AlihStatusSpkmbRepository } from "../spkmb/repository";
import { AlihStatusSPKMBContract } from "../spkmb/contract";
import { AlihStatusPermohonanContract } from "../permohonan/contract";
const persetujuanBupatiBerkasScope = (id: number) =>
    ["alih-status", "persetujuan-bupati", id] as const;
const today = () => new Date().toISOString().slice(0, 10);

export const AlihStatusPersetujuanBupatiService = {
    async getList(userId: string, query: AlihStatusPersetujuanBupatiContract.QueryDTO): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO[]> {
        await verifyPermissions(userId, {
            "alih-status": ["read"]
        });
        return AlihStatusPersetujuanBupatiRepository.findAll(db, query);
    },
    async getDetailWithDetail(userId: string, id: number): Promise<AlihStatusPersetujuanBupatiContract.SelectWithDetailDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["read"]
        });


        const persetujuanBupati = await AlihStatusPersetujuanBupatiRepository.findById(db, id);

        const data = await AlihStatusDataRepository.find(db, { persetujuanBupatiId: [id] });


        // Pilih salah satu
        // Penyerahan : SPKMB
        // ALih Status : Permohonan
        let spkmb: AlihStatusSPKMBContract.SelectDTO[] = [];
        if (persetujuanBupati.alihStatusType === AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA) {
            const spkmbIds = [...new Set(data.map(e => e.spkmbId))].filter((id): id is number => id !== null && id !== undefined);
            spkmb = await AlihStatusSpkmbRepository.findByIds(db, spkmbIds);
        }
        const permohonanIds = [...new Set(data.map(e => e.permohonanId))].filter((id): id is number => id !== null && id !== undefined);
        const permohonan = await AlihStatusPermohonanRepository.findByIds(db, permohonanIds);



        const BAPenelitianIds = [...new Set(data.map(e => e.BAPenelitianId))].filter((id): id is number => id !== null && id !== undefined);
        const BAPenelitian = await AlihStatusBAPenelitianRepository.findByIds(db, BAPenelitianIds);

        const nodinIds = [...new Set(data.map(e => e.nodinId))].filter((id): id is number => id !== null && id !== undefined);
        const nodin = await AlihStatusNodinRepository.findByIds(db, nodinIds);

        const tracking = await AlihStatusTrackingRepository.findBySource(db, {
            sourceId: id,
            sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_PERSETUJUAN_BUPATI
        })


        return {
            tracking,
            persetujuanBupati,
            permohonan,
            data,
            BAPenelitian,
            nodin,
            spkmb
        };
    },
    async getForAvailableBAST(userId: string, tahun: number): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO[]> {
        await verifyPermissions(userId, {
            "alih-status": ["read"]
        });
        return AlihStatusPersetujuanBupatiRepository.findForAvailableBAST(db, tahun);
    },
    async insert(data: AlihStatusPersetujuanBupatiContract.CreateDTO, userId: string): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["create"]
        });
        return await db.transaction(async tx => {
            const res = await AlihStatusPersetujuanBupatiRepository.insert(tx, { ...data, createdAt: new Date(), createdBy: userId });
            await AlihStatusDataRepository.link(tx, data.dataIds, { persetujuanBupatiId: res.id })
            await AlihStatusTrackingRepository.create(tx, {
                date: new Date().toISOString().slice(0, 10),
                note: "Draft dibuat",
                position: "Staf PBMD",
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_PERSETUJUAN_BUPATI,
                sourceId: res.id,
                createdAt: new Date(),
                createdBy: userId,
            })
            return res;
        })
    },

    async update(data: AlihStatusPersetujuanBupatiContract.EditDTO, userId: string): Promise<AlihStatusPersetujuanBupatiContract.SelectDTO> {
        await verifyPermissions(userId, {
            "alih-status": ["update"]
        });
        return await AlihStatusPersetujuanBupatiRepository.update(db, { ...data, updatedAt: new Date(), updatedBy: userId });
    },

    async attachData(data: AlihStatusPersetujuanBupatiContract.AttachDTO, userId: string) {
        await verifyPermissions(userId, {
            "alih-status": ["update"]
        });
        return await db.transaction(async tx => {
            const updatedDataIds = await AlihStatusDataRepository.link(tx, data.dataIds, { persetujuanBupatiId: data.persetujuanId })
            if (updatedDataIds.length < data.dataIds.length) {
                console.error(`Attach Data Failed :: Gagal menambahkan Persetujuan Bupati :: Data ID:${data.dataIds.filter(id => !updatedDataIds.includes(id))}`)
                throw new OperationalError("Gagal memperbarui data, beberapa data mungkin sudah terhapus atau sedang dalam proses lain")
            }
        })
    },
    async detachData(data: AlihStatusPersetujuanBupatiContract.DetachDTO, userId: string) {
        await verifyPermissions(userId, {
            "alih-status": ["update"]
        });
        return await db.transaction(async tx => {
            const updatedDataIds = await AlihStatusDataRepository.unlink(tx, data.dataIds, { persetujuanBupatiId: data.persetujuanId })
            if (updatedDataIds.length < data.dataIds.length) {
                console.error(`Detach Data Failed :: Gagal melepas Persetujuan Bupati :: Data ID:${data.dataIds.filter(id => !updatedDataIds.includes(id))}`)
                throw new OperationalError("Gagal memperbarui data, beberapa data mungkin sudah terhapus atau sedang dalam proses lain")
            }
        })
    },

    async remove(
        data: AlihStatusPersetujuanBupatiContract.DeleteDTO,
        userId: string,
        userName: string,
    ): Promise<void> {
        await verifyPermissions(userId, { "alih-status": ["delete"] });

        await db.transaction(async (tx) => {
            // throw jika tidak ada / sudah terhapus
            await AlihStatusPersetujuanBupatiRepository.findById(tx, data.id);

            // 1. snapshot ID data yang tertaut
            const linked = await AlihStatusDataRepository.find(tx, { persetujuanBupatiId: [data.id] });
            const sudahDiproses = linked.some((d) =>
                d.bastId || d.permohonanPenghapusanId || d.SKHapusId,
            );
            const deletedDataIds = linked.map((d) => d.id);

            // 2. set deletedAt + deletedDataIds (+ deletedBy)
            await AlihStatusPersetujuanBupatiRepository.softDelete(tx, {
                id: data.id,
                deletedDataIds,
                deletedAt: new Date(),
                deletedBy: userId,
            });

            // 3. lepaskan data dari persetujuan bupati (persetujuanBupatiId -> null)
            await AlihStatusDataRepository.unlinkByPersetujuanBupati(tx, data.id);

            // 4. tracking
            await AlihStatusTrackingRepository.create(tx, {
                date: today(),
                note: `Berkas dihapus oleh ${userName}`,
                position: "Staf PBMD",
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_PERSETUJUAN_BUPATI,
                sourceId: data.id,
                createdAt: new Date(),
                createdBy: userId,
            });
        });
        // file di storage sengaja TIDAK dihapus, supaya persetujuan bupati masih bisa dipulihkan
    },

    async generatePresignedUrlBerkas(
        userId: string,
        id: number,
    ): Promise<{ url: string; key: string }> {
        await verifyPermissions(userId, { "alih-status": ["create"] });

        return BerkasService.generateUploadUrl(persetujuanBupatiBerkasScope(id), {
            extension: "pdf",
        });
    },

    async updateBerkas(
        userId: string,
        persetujuanBupatiId: number,
        key: string,
    ): Promise<AlihStatusPersetujuanBupatiContract.ResultAddBerkasDTO> {
        await verifyPermissions(userId, { "alih-status": ["create"] });

        // Validasi key milik data ini + objek benar-benar ada di storage
        await BerkasService.confirmUpload(key, persetujuanBupatiBerkasScope(persetujuanBupatiId));

        const { tracking, oldKey }: { tracking: AlihStatusTrackingContract.SelectDTO, oldKey: string | null } = await db.transaction(async (tx) => {
            const persetujuanBupati = await AlihStatusPersetujuanBupatiRepository.findById(tx, persetujuanBupatiId);

            if (!persetujuanBupati) {
                throw new Error("Persetujuan Bupati tidak ditemukan");
            }

            const previousKey = persetujuanBupati.keyBerkas;

            await AlihStatusPersetujuanBupatiRepository.update(tx, {
                ...persetujuanBupati,
                isDone: true,
                keyBerkas: key,
                updatedAt: new Date(),
                updatedBy: userId,
            });

            const tracking = await AlihStatusTrackingRepository.create(tx, {
                date: today(),
                note: "Persetujuan Bupati telah diunggah",
                position: "Bupati",
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_PERSETUJUAN_BUPATI,
                sourceId: persetujuanBupatiId,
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

        const row = await AlihStatusPersetujuanBupatiRepository.findById(db, id);

        if (!row) {
            throw new Error("Persetujuan Bupati tidak ditemukan");
        }

        // Melempar "Berkas belum diunggah" kalau key kosong,
        // dan "Berkas tidak ditemukan di storage" kalau objek hilang
        return BerkasService.getPreviewUrl(row.keyBerkas);
    },

    async deleteBerkas(userId: string, id: number): Promise<void> {
        await verifyPermissions(userId, { "alih-status": ["delete"] });

        const oldKey = await db.transaction(async (tx) => {
            const row = await AlihStatusPersetujuanBupatiRepository.findById(tx, id);

            if (!row) {
                throw new Error("Persetujuan Bupati tidak ditemukan");
            }

            if (!row.keyBerkas) {
                throw new Error("Berkas belum diunggah");
            }

            const previousKey = row.keyBerkas;

            await AlihStatusPersetujuanBupatiRepository.update(tx, {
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
                sourceType: AlihStatusTrackingSourceType.ALIH_STATUS_PERSETUJUAN_BUPATI,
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
    async setIsDone(bastId: number, isDone: boolean, userId: string): Promise<void> {
        const row = await AlihStatusPersetujuanBupatiRepository.findById(db, bastId);

        if (!row) {
            throw new Error("BAST tidak ditemukan");
        }
        await AlihStatusPersetujuanBupatiRepository.update(db, {
            ...row,
            isDone,
            updatedAt: new Date(),
            updatedBy: userId,
        });
    }
};