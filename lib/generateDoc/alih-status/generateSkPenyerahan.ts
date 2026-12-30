import { generateDocument } from "..";
import { formatRupiah, sumDecimal } from "@/lib/number";
import { replaceNullWithDash } from "@/lib/array";
import { AlihStatusPersetujuanBupatiContract } from "@/action/alih-status/persetujuan-bupati/contract";
import { joinDenganDan } from "@/lib/text";
import { PerangkatDaerah, PerangkatDaerahJabatan } from "@/enum/perangkatDaerah";
import { formatTanggalSurat } from "@/lib/date";

export const generateSkPenyerahan = ({
    persetujuanBupati,
    spkmb,
    data,
}: AlihStatusPersetujuanBupatiContract.SelectWithDetailDTO) => {
    if (data.length === 0) throw new Error("Data barang belum dipilih");



    const unik = (values: (string | null)[]) =>
        new Set(values.filter((v): v is string => !!v));
    const asalUnik = [...unik(data.map((d) => d.perangkatDaerahAsal))].sort();
    const perangkatDaerahAsal =
        asalUnik.length > 1
            ? joinDenganDan(asalUnik)
            : asalUnik[0] ?? "";

    const persetujuanNomor = persetujuanBupati.suratNomor !== ""
        ? persetujuanBupati.suratNomor
        : `000.2.3.2/     /HK/424.013/${new Date().getFullYear()}`;

    const formatList = (items: string[]): string => {
        if (items.length <= 1) return items[0] ?? "";
        if (items.length === 2) return `${items[0]} dan ${items[1]}`;
        return `${items.slice(0, -1).join(", ")}, dan ${items[items.length - 1]}`;
    };

    // Ambil nilai unik, buang null/undefined/string kosong, dan rapikan spasi
    const uniqueNonEmpty = (values: Array<string | null | undefined>): string[] =>
        Array.from(
            new Set(
                values
                    .map((v) => v?.trim())
                    .filter((v): v is string => !!v)
            )
        );

    const uniqueAssetType = uniqueNonEmpty(
        data.map((d) => d.assetType)
    );
    const jenisAset = uniqueAssetType.length
        ? `${formatList(uniqueAssetType)}`
        : "";

    const tembusan = [
        ...new Set([
            "Inspektorat Daerah",
            "Badan Keuangan dan Aset Daerah",
            ...asalUnik,
        ]),
    ];

    const spkmbBertanggal = spkmb.map((p) => {
        if (!p.suratTanggal) throw new Error(`Tanggal pada permohonan ID #${p.id} belum`);
        return { ...p, suratTanggal: p.suratTanggal };
    });

    const byTanggal = (
        a: { suratTanggal: Date | string },
        b: { suratTanggal: Date | string },
    ) => new Date(a.suratTanggal).getTime() - new Date(b.suratTanggal).getTime();

    const items: string[] = [
        ...spkmbBertanggal
            .sort(byTanggal)
            .map((p) => `Surat Pernyataan Nomor ${p.suratNomor} Tanggal ${formatTanggalSurat(p.suratTanggal, ``)}`)
    ];

    const memperhatikan: string[] = items.map((text, i) =>
        i === items.length - 2 ? `${text}; dan` : `${text}.`,
    );
    generateDocument(
        "/template/alih-status/sk-penyerahan.docx",
        `SK PENYERAHAN - ${persetujuanBupati.suratHal}`,
        {
            "sk-penyerahan-nomor": persetujuanNomor,

            "objek": jenisAset,

            "sk-penyerahan-tanggal": formatTanggalSurat(persetujuanBupati.suratTanggal, `                    ${new Date().getFullYear()}`),

            "sk-penyerahan-hal": persetujuanBupati.suratHal,
            "sk-penyerahan-hal-c": persetujuanBupati.suratHal?.toUpperCase(),


            "perangkat-daerah-asal": perangkatDaerahAsal,
            "perangkat-daerah-asal-c": perangkatDaerahAsal.toUpperCase(),
            "perangkat-daerah-tujuan-c": "PENGELOLA BARANG",

            "memperhatikan": memperhatikan,

            "data": data.sort((a, b) => a.perangkatDaerahAsal.localeCompare(b.perangkatDaerahAsal)).map((item, index) =>
                replaceNullWithDash({
                    ...item,
                    no: index + 1,
                    nilaiPerolehan: formatRupiah(item.nilaiPerolehan),
                    akumulasiPenyusutan: formatRupiah(item.akumulasiPenyusutan),
                    nilaiBuku: formatRupiah(item.nilaiBuku),
                }),
            ),
            "tembusan": tembusan.map(
                (e, i) => `${PerangkatDaerahJabatan[e as PerangkatDaerah]}${i === tembusan.length - 1 ? "." : ";"}`
            ),

            "total-data": data.length,
            "total-perolehan": formatRupiah(
                sumDecimal(data.map((d) => d.nilaiPerolehan)),
            ),
            "total-penyusutan": formatRupiah(
                sumDecimal(data.map((d) => d.akumulasiPenyusutan)),
            ),
            "total-buku": formatRupiah(
                sumDecimal(data.map((d) => d.nilaiBuku)),
            ),
        },
    );
    generateDocument(
        "/template/alih-status/npknd-persetujuan-bupati.docx",
        `NPKND SK Penyerahan - ${perangkatDaerahAsal}`,
        {
            "persetujuan-bupati-tahun": persetujuanBupati.tahun,
            "persetujuan-bupati-hal": persetujuanBupati.suratHal
        },
    );
};