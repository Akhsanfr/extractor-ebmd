import { and, asc, eq } from "drizzle-orm";
import { DbOrTx } from "@/action/baseDbOrTx";
// SESUAIKAN: nama tabel dokumen di schema Anda
import { alihStatusDataTable, alihStatusBASTTable, alihStatusSKHapusTable } from "@/drizzle/schema";
import { AlihStatusReportDetailContract } from "./contract";

const data = alihStatusDataTable;

// // SESUAIKAN: nama kolom data BMD
const itemColumns = {
    id: data.id,
    kodeBarang: data.kodeBarang,
    namaBarangKategori: data.namaBarangKategori,
    kodeRegister: data.kodeRegister,
    tahunPerolehan: data.tahunPerolehan,
    nilaiPerolehan: data.nilaiPerolehan,
}

export const AlihStatusReportDetailRepository = {
    async find(db: DbOrTx, query: AlihStatusReportDetailContract.QueryDTO) {
        const [utama, lawan] = query.type === "from"
            ? [data.perangkatDaerahAsal, data.perangkatDaerahTujuan]
            : [data.perangkatDaerahTujuan, data.perangkatDaerahAsal];

        const where = and(
            eq(utama, query.perangkatDaerah),
            eq(lawan, query.lawan),
            query.tahun !== undefined ? eq(data.tahun, query.tahun) : undefined,
        );

        // dari asal: dikelompokkan per SK Hapus
        if (query.type === "from") {
            const sk = alihStatusSKHapusTable;

            return db
                .select({ ...itemColumns, dokumenId: sk.id, nomor: sk.suratNomor, tanggal: sk.suratTanggal })
                .from(data)
                .leftJoin(sk, eq(data.SKHapusId, sk.id)) // SESUAIKAN: relasi ke SK Hapus
                .where(where)
                .orderBy(asc(sk.suratTanggal), asc(sk.suratNomor), asc(sk.id), asc(data.kodeBarang), asc(data.kodeRegister));
        }

        // dari tujuan: dikelompokkan per BAST
        const bast = alihStatusBASTTable;

        return db
            .select({ ...itemColumns, dokumenId: bast.id, nomor: bast.suratNomor, tanggal: bast.suratTanggal })
            .from(data)
            .leftJoin(bast, eq(data.bastId, bast.id)) // SESUAIKAN: relasi ke BAST
            .where(where)
            .orderBy(asc(bast.suratTanggal), asc(bast.suratNomor), asc(bast.id), asc(data.kodeBarang), asc(data.kodeRegister));
    },
};