import { generateDocument } from "..";
import { replaceNullWithDash } from "@/lib/array";
import { formatRupiah, sumDecimal } from "@/lib/number";
import { getPerangkatDaerahJabatan } from "@/enum/perangkatDaerah";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import { IdentitasPD } from "@/app/generate/alih-status/shared";

export const generateSPTMBMD = (data: AlihStatusDataContract.SelectDTO[], identitas: IdentitasPD) => {
    if (!data) throw new Error("Permohonan belum tersedia");
    if (!identitas) throw new Error("Identitas belum diisi")
    generateDocument("/template/alih-status/sptmbmd.docx", `SPTMBMD - ${identitas.namaPD} ke Pengelola Barang Milik Daerah`, {
        "perangkat-daerah-asal": identitas.namaPD,
        "perangkat-daerah-asal-c": identitas.namaPD.toUpperCase(),
        "data": data.map((item, index) => (replaceNullWithDash({
            ...item,
            no: index + 1,
            nilaiPerolehan: formatRupiah(item.nilaiPerolehan),
            akumulasiPenyusutan: formatRupiah(item.akumulasiPenyusutan),
            nilaiBuku: formatRupiah(item.nilaiBuku),
        }))),
        "pengguna-barang-asal-nama": identitas.namaPimpinan,
        "pengguna-barang-asal-nip": identitas.nipPimpinan,
        "pengguna-barang-asal-pangkat": identitas.pangkatJabatan,
        "pengguna-barang-asal-jabatan": getPerangkatDaerahJabatan(identitas.pangkatJabatan),
        "pengguna-barang-asal-jabatan-c": getPerangkatDaerahJabatan(identitas.pangkatJabatan).toUpperCase(),
        "total-data": data.length,
        "total-perolehan": formatRupiah(sumDecimal(data.map(d => d.nilaiPerolehan))),
        "total-penyusutan": formatRupiah(sumDecimal(data.map(d => d.akumulasiPenyusutan))),
        "total-buku": formatRupiah(sumDecimal(data.map(d => d.nilaiBuku))),
    });
}