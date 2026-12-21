"use client";
import { Label, ListBox, Select } from "@heroui/react";
import Decimal from "decimal.js";
import { Controller, UseFormReturn } from "react-hook-form";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import { BmdAssetType, BmdAssetTypeLabel } from "@/enum/bmd";
import { PerangkatDaerah } from "@/enum/perangkatDaerah";
import { AutocompleteFormField, NumberFormField, SelectFormField, TextFormField } from "../formField";

export type AlihStatusDataFormValues = AlihStatusDataContract.CreateDTO;

/**
 * Default values form data BMD. Dipakai bersama oleh halaman permohonan
 * (permohonanId asli) dan halaman generate surat (permohonanId = 0).
 */
export function getAlihStatusDataDefaultValues(
    target: AlihStatusDataContract.SelectDTO | null | undefined,
    permohonanId: number,
): AlihStatusDataFormValues {
    return {
        permohonanId,
        assetType: target?.assetType ?? BmdAssetType.TANAH,
        kodeBarang: target?.kodeBarang ?? "",
        kodeRegister: target?.kodeRegister ?? "",
        namaBarangKategori: target?.namaBarangKategori ?? "",
        merkTipe: target?.merkTipe ?? "",
        nomorPolisi: target?.nomorPolisi ?? "",
        nomorRangka: target?.nomorRangka ?? "",
        nomorMesin: target?.nomorMesin ?? "",
        kondisi: target?.kondisi ?? "",
        lokasi: target?.lokasi ?? "",
        tahun: target?.tahun ?? 0,
        asalUsul: target?.asalUsul ?? "",
        jumlah: target?.jumlah ?? undefined,
        nilaiPerolehan: target?.nilaiPerolehan ?? "0",
        akumulasiPenyusutan: target?.akumulasiPenyusutan ?? "0",
        nilaiBuku: target?.nilaiBuku ?? "0",
        perangkatDaerahTujuan: target?.perangkatDaerahTujuan ?? "",
    } as AlihStatusDataFormValues;
}

export const ALIH_STATUS_DATA_FORM_BODY_CLASS = "grid grid-cols-12 gap-2";

const pdOptions = Object.values(PerangkatDaerah).map((item) => ({ value: item, label: item }));
const kondisiOptions = ["Baik", "Rusak Ringan", "Rusak Berat"].map((k) => ({ label: k, value: k }));

/**
 * Isi field form data BMD (tanpa modal / tanpa submit).
 * Letakkan di dalam container ber-class `grid grid-cols-12 gap-2`
 * (lihat ALIH_STATUS_DATA_FORM_BODY_CLASS).
 */
export function AlihStatusDataFormFields({ form }: { form: UseFormReturn<AlihStatusDataFormValues> }) {
    const { control, formState } = form;
    const errors = formState.errors;

    const recalcNilaiBuku = (perolehanRaw: unknown, penyusutanRaw: unknown) => {
        const perolehan = new Decimal((perolehanRaw as any) || 0);
        const penyusutan = new Decimal((penyusutanRaw as any) || 0);
        form.setValue("nilaiBuku", perolehan.minus(penyusutan).toString(), { shouldValidate: true });
    };

    return (
        <>
            <TextFormField className="col-span-12" control={control} errors={errors} name="nibar" label="NIBAR" />
            <TextFormField className="col-span-12" control={control} errors={errors} name="kodeRegister" label="Kode Register" />
            <TextFormField className="col-span-6" control={control} errors={errors} name="kodeBarang" label="Kode Barang" />
            <TextFormField className="col-span-6" control={control} errors={errors} name="namaBarangKategori" label="Nama / Kategori Barang" />
            <TextFormField className="col-span-12" control={control} errors={errors} name="merkTipe" label="Merk / Tipe" />
            <TextFormField className="col-span-3" format="nopol" control={control} errors={errors} name="nomorPolisi" label="Nomor Polisi" />
            <TextFormField className="col-span-5" control={control} errors={errors} name="nomorRangka" label="Nomor Rangka" />
            <TextFormField className="col-span-4" control={control} errors={errors} name="nomorMesin" label="Nomor Mesin" />
            <TextFormField className="col-span-2" control={control} errors={errors} name="tahun" label="Tahun" />
            <TextFormField className="col-span-4" control={control} errors={errors} name="asalUsul" label="Asal Usul" />
            <NumberFormField className="col-span-2" control={control} errors={errors} name="jumlah" label="Jumlah" />
            <NumberFormField className="col-span-4" control={control} errors={errors} name="luas" label="Luas" />

            <NumberFormField
                className="col-span-4"
                control={control}
                errors={errors}
                name="nilaiPerolehan"
                label="Nilai Perolehan"
                onChange={(v) => recalcNilaiBuku(v, form.getValues("akumulasiPenyusutan"))}
            />
            <NumberFormField
                className="col-span-4"
                control={control}
                errors={errors}
                name="akumulasiPenyusutan"
                label="Akumulasi Penyusutan"
                onChange={(v) => recalcNilaiBuku(form.getValues("nilaiPerolehan"), v)}
            />
            <NumberFormField
                className="col-span-4"
                control={control}
                errors={errors}
                name="nilaiBuku"
                label="Nilai Buku"
                readOnly
                placeholder="Otomatis terhitung"
            />

            <SelectFormField
                options={kondisiOptions}
                className="col-span-5"
                control={control}
                errors={errors}
                name="kondisi"
                label="Kondisi"
            />
            <TextFormField className="col-span-7" control={control} errors={errors} name="lokasi" label="Lokasi" />

            <AutocompleteFormField
                className="col-span-6"
                control={control}
                errors={errors}
                name="perangkatDaerahAsal"
                label="Perangkat Daerah Asal"
                options={pdOptions}
            />
            <AutocompleteFormField
                className="col-span-6"
                control={control}
                errors={errors}
                name="perangkatDaerahTujuan"
                label="Perangkat Daerah Tujuan"
                options={pdOptions}
            />

            <Controller
                name="assetType"
                control={control}
                render={({ field }) => (
                    <Select className="col-span-12" defaultValue={field.value} onChange={(key) => field.onChange(key)}>
                        <Label>Jenis BMD</Label>
                        <Select.Trigger>
                            <Select.Value />
                            <Select.Indicator />
                        </Select.Trigger>
                        <Select.Popover>
                            <ListBox>
                                {Object.values(BmdAssetType).map((item) => (
                                    <ListBox.Item key={item} id={item}>
                                        <Label>{BmdAssetTypeLabel[item]}</Label>
                                        <ListBox.ItemIndicator />
                                    </ListBox.Item>
                                ))}
                            </ListBox>
                        </Select.Popover>
                    </Select>
                )}
            />
        </>
    );
}