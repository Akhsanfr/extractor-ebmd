import type { ReactNode } from "react";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";

export type BmdItem = AlihStatusDataContract.SelectDTO;

export type IdentitasPD = {
    namaPD: string;
    namaPimpinan: string;
    nipPimpinan: string;
    pangkatJabatan: string;
};

export const DEFAULT_IDENTITAS_PD: IdentitasPD = {
    namaPD: "",
    namaPimpinan: "",
    nipPimpinan: "",
    pangkatJabatan: "",
};

export const KOTA = "Pasuruan";
export const PENGELOLA = "Sekretaris Daerah Kabupaten Pasuruan selaku Pengelola Barang";

const dots = (v: string, fallback = "......................") => (v?.trim() ? v : fallback);
export { dots };

export const rupiah = (v: unknown) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
        Number(v ?? 0),
    );

export const tanggalHariIni = () =>
    new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export const daftarPDTujuan = (data: BmdItem[]) =>
    [...new Set(data.map((d) => d.perangkatDaerahTujuan).filter(Boolean))].join("; ");

/** Satu lembar A4. Setiap dokumen = satu atau lebih <Halaman>. */
export function Halaman({ children }: { children: ReactNode }) {
    return (
        <section
            className="mx-auto w-[210mm] bg-white p-[20mm] font-serif text-[12px] leading-relaxed text-black"
            style={{ breakAfter: "page" }}
        >
            {children}
        </section>
    );
}

export function Kop({ identitas }: { identitas: IdentitasPD }) {
    return (
        <div className="mb-4 border-b-2 border-black pb-2 text-center">
            <div className="text-sm font-bold uppercase">Pemerintah Kabupaten Pasuruan</div>
            <div className="text-base font-bold uppercase">{dots(identitas.namaPD, "Perangkat Daerah")}</div>
        </div>
    );
}

export function TandaTangan({ identitas, tanggal = true }: { identitas: IdentitasPD; tanggal?: boolean }) {
    return (
        <div className="mt-8 ml-auto w-[75mm] text-center" style={{ breakInside: "avoid" }}>
            {tanggal && (
                <div>
                    {KOTA}, {tanggalHariIni()}
                </div>
            )}
            <div>{dots(identitas.pangkatJabatan)}</div>
            <div className="h-20" />
            <div className="font-semibold underline">{dots(identitas.namaPimpinan)}</div>
            <div>NIP. {dots(identitas.nipPimpinan)}</div>
        </div>
    );
}

export function BmdTable({ rows }: { rows: BmdItem[] }) {
    const total = rows.reduce((sum, r) => sum + Number(r.nilaiBuku ?? 0), 0);
    const th = "border border-black px-1.5 py-1 text-center font-semibold";
    const td = "border border-black px-1.5 py-1 align-top";
    return (
        <table className="w-full border-collapse text-[11px]">
            <thead>
                <tr>
                    <th className={th}>No</th>
                    <th className={th}>Kode Barang</th>
                    <th className={th}>Nama Barang / Merk / Tipe</th>
                    <th className={th}>Register</th>
                    <th className={th}>Tahun</th>
                    <th className={th}>Kondisi</th>
                    <th className={th}>Nilai Perolehan</th>
                    <th className={th}>Nilai Buku</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((r, i) => (
                    <tr key={r.id} style={{ breakInside: "avoid" }}>
                        <td className={`${td} text-center`}>{i + 1}</td>
                        <td className={td}>{r.kodeBarang}</td>
                        <td className={td}>
                            {r.namaBarangKategori}
                            {r.merkTipe ? ` / ${r.merkTipe}` : ""}
                            {r.nomorPolisi ? ` (${r.nomorPolisi})` : ""}
                        </td>
                        <td className={td}>{r.kodeRegister}</td>
                        <td className={`${td} text-center`}>{r.tahun || "-"}</td>
                        <td className={td}>{r.kondisi}</td>
                        <td className={`${td} text-right`}>{rupiah(r.nilaiPerolehan)}</td>
                        <td className={`${td} text-right`}>{rupiah(r.nilaiBuku)}</td>
                    </tr>
                ))}
                <tr>
                    <td className={`${td} text-right font-semibold`} colSpan={7}>
                        Total Nilai Buku
                    </td>
                    <td className={`${td} text-right font-semibold`}>{rupiah(total)}</td>
                </tr>
            </tbody>
        </table>
    );
}

export function BlokIdentitas({ identitas }: { identitas: IdentitasPD }) {
    return (
        <table className="mb-3 ml-8 text-[12px]">
            <tbody>
                <tr>
                    <td className="pr-4">Nama</td>
                    <td className="pr-2">:</td>
                    <td>{dots(identitas.namaPimpinan)}</td>
                </tr>
                <tr>
                    <td className="pr-4">NIP</td>
                    <td className="pr-2">:</td>
                    <td>{dots(identitas.nipPimpinan)}</td>
                </tr>
                <tr>
                    <td className="pr-4">Pangkat/Jabatan</td>
                    <td className="pr-2">:</td>
                    <td>{dots(identitas.pangkatJabatan)}</td>
                </tr>
                <tr>
                    <td className="pr-4">Perangkat Daerah</td>
                    <td className="pr-2">:</td>
                    <td>{dots(identitas.namaPD)}</td>
                </tr>
            </tbody>
        </table>
    );
}