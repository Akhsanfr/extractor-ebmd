import { generateDocument } from "..";
import { replaceNullWithDash } from "@/lib/array";
import { formatRupiah, sumDecimal } from "@/lib/number";
import { getPerangkatDaerahJabatan } from "@/enum/perangkatDaerah";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import { AlihStatusPermohonanContract } from "@/action/alih-status/permohonan/contract";

export const generateSPTMBMD = (permohonan: AlihStatusPermohonanContract.SelectDTO, data: AlihStatusDataContract.SelectDTO[]) => {
    if (!data) throw new Error("Permohonan belum tersedia");
    generateDocument("/template/alih-status/surat-pengantar.docx", `Surat Pengantar - ${permohonan.perangkatDaerahAsal} ke Pengelola Barang Milik Daerah`, {
        "permohonan-surat-nomor": permohonan.suratNomor,
        "permohonan-surat-tanggal": permohonan.suratTanggal
            ? new Date(`${permohonan.suratTanggal}T00:00:00`).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
            })
            : `               ${new Date().getFullYear()}`,
        "perangkat-daerah-asal-c": permohonan.perangkatDaerahAsal.toUpperCase(),
        "pengguna-barang-asal-nama": permohonan.penggunaBarangAsalNama,
        "pengguna-barang-asal-nip": permohonan.penggunaBarangAsalNIP,
        "pengguna-barang-asal-pangkat": permohonan.penggunaBarangAsalPangkat,
        "pengguna-barang-asal-jabatan": getPerangkatDaerahJabatan(permohonan.penggunaBarangAsalJabatan),
        "pengguna-barang-asal-jabatan-c": getPerangkatDaerahJabatan(permohonan.penggunaBarangAsalPangkat).toUpperCase(),
    });
    generateDocument("/template/alih-status/sptmbmd.docx", `SPTMBMD - ${permohonan.perangkatDaerahAsal} ke Pengelola Barang Milik Daerah`, {
        "permohonan-surat-tanggal": permohonan.suratTanggal
            ? new Date(`${permohonan.suratTanggal}T00:00:00`).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
            })
            : `               ${new Date().getFullYear()}`,
        "perangkat-daerah-asal": permohonan.perangkatDaerahAsal,
        "perangkat-daerah-asal-c": permohonan.perangkatDaerahAsal.toUpperCase(),
        "data": data.map((item, index) => (replaceNullWithDash({
            ...item,
            no: index + 1,
            nilaiPerolehan: formatRupiah(item.nilaiPerolehan),
            akumulasiPenyusutan: formatRupiah(item.akumulasiPenyusutan),
            nilaiBuku: formatRupiah(item.nilaiBuku),
        }))),
        "pengguna-barang-asal-nama": permohonan.penggunaBarangAsalNama,
        "pengguna-barang-asal-nip": permohonan.penggunaBarangAsalNIP,
        "pengguna-barang-asal-pangkat": permohonan.penggunaBarangAsalPangkat,
        "pengguna-barang-asal-jabatan": getPerangkatDaerahJabatan(permohonan.penggunaBarangAsalJabatan),
        "pengguna-barang-asal-jabatan-c": getPerangkatDaerahJabatan(permohonan.penggunaBarangAsalPangkat).toUpperCase(),
        "total-data": data.length,
        "total-perolehan": formatRupiah(sumDecimal(data.map(d => d.nilaiPerolehan))),
        "total-penyusutan": formatRupiah(sumDecimal(data.map(d => d.akumulasiPenyusutan))),
        "total-buku": formatRupiah(sumDecimal(data.map(d => d.nilaiBuku))),
    });
}