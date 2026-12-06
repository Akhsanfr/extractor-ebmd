import { generateDocument } from ".."

export type BarangRow = {
    perangkatDaerah: string
    kb1: string
    kb2: string
    kb3: string
    namaBarang: string
    jumlah: string
    nilai: string
}

export const generatePermohonan = (perangkatDaerah: string, data: BarangRow[]) =>
    generateDocument("/template/penetapan-status-penggunaan/permohonan.docx", `Permohonan Pengalihan Status Penggunaan - ${perangkatDaerah}`, {
        pd: perangkatDaerah,
        data,
        "surat-tanggal": "{surat-tanggal}",
        "surat-nomor": "{surat-nomor}",
        "surat-ttd": "{surat-ttd}"
    })