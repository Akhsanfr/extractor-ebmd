
import {
    parseDate,
    getDayOfWeek,
    getLocalTimeZone,
    type CalendarDate,
} from "@internationalized/date";
import { angkaKeKata } from "./number";

export const daftarBulan = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
]

export const parseTanggalSuratKeKata = (value: string): { hari: string, tanggal: string, bulan: string, tahun: string } => {

    console.log("tanggal", value)
    const date = parseDate(value)
    const hariIndex = getDayOfWeek(date, "id-ID");

    const hari = [
        "Minggu",
        "Senin",
        "Selasa",
        "Rabu",
        "Kamis",
        "Jumat",
        "Sabtu",
    ][hariIndex];

    const bulan = daftarBulan[date.month - 1];

    return {
        hari,
        tanggal: angkaKeKata(date.day),
        bulan,
        tahun: angkaKeKata(date.year),
    };
};
export const formatTanggalSurat = (tanggal: string | null, fallback: string) =>
    tanggal
        ? new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        }).format(new Date(`${tanggal}T00:00:00`))
        : fallback;