"use client";

import { useCallback, useMemo, useState } from "react";
import {
    Button,
    toast,
    Modal,
    useOverlayState,
    ButtonGroup,
    ButtonGroupSeparator,
    Select,
    ListBox,
} from "@heroui/react";
import { ArrowDownAZ, ArrowUpAZ, Eye, Plus, RefreshCw, Trash } from "lucide-react";
import { AlihStatusBASTContract } from "@/action/alih-status/bast/contract";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import { AlihStatusPersetujuanBupatiContract } from "@/action/alih-status/persetujuan-bupati/contract";
import { actionDeleteAlihStatusBAST } from "@/action/alih-status/bast/action.delete";
import {
    actionGetListAlihStatusBAST,
    actionGetListPenggunaBarangForBAST,
} from "@/action/alih-status/bast/action.read";
import { actionCreateAlihStatusBAST } from "@/action/alih-status/bast/action.create";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TextFormField } from "../_component/formField";
import { useStore } from "@nanostores/react";
import { $year } from "@/state/year.store";
import { useForm } from "react-hook-form";
import ListAvailableNodin from "./ListAvailablePersetujuanBupati";
import DetailBAST from "../_component/bast";
import ListAvailableData from "../_component/listAvailableData/listAvailableData";
import PilihPerangkatDaerahAsal, {
    isSamePair,
    type PerangkatDaerahPair,
} from "./pilihPerangkatDaerahAsal";
import Loading from "@/component/loading";

import { PEJABAT_PENGELOLA } from "@/config";

const getQueryKey = (tahun: number) => ["alih-status", "bast", tahun] as const;

const getDefaultValues = (tahun: number) => ({
    tahun,
    suratNomor: `000.2.3.2/     /     /${tahun}`,
});

// urutan: permohonan -> pasangan PD -> data -> form BAST
const STEPS = ["permohonan", "asal", "data", "ba"] as const;
type FormStep = (typeof STEPS)[number];

type StatusFilter = "all" | "done" | "pending";

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
    { id: "all", label: "Semua" },
    { id: "done", label: "Selesai" },
    { id: "pending", label: "Belum Selesai" },
];

type SortKey = "perangkatDaerahAsal" | "perangkatDaerahTujuan" | "suratNomor" | "suratTanggal";
type SortDirection = "asc" | "desc";

const SORT_OPTIONS: { id: SortKey; label: string }[] = [
    { id: "perangkatDaerahAsal", label: "PD Asal" },
    { id: "perangkatDaerahTujuan", label: "PD Tujuan" },
    { id: "suratNomor", label: "Nomor BAST" },
    { id: "suratTanggal", label: "Tanggal BAST" },
];

const toSortValue = (value: string | Date | null | undefined) =>
    value instanceof Date ? value.toISOString() : (value ?? "");

const compareText = (a: string, b: string) =>
    a.localeCompare(b, "id", { numeric: true, sensitivity: "base" });

export default function BAST() {
    const tahun = useStore($year);
    const router = useRouter();
    const queryClient = useQueryClient();
    const state = useOverlayState();

    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [sortBy, setSortBy] = useState<SortKey>("perangkatDaerahAsal");
    const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
    const [formSelected, setFormSelected] = useState<FormStep>("permohonan");

    // step 1: permohonan (persetujuan bupati) terpilih
    const [selectedPersetujuanBupatiIds, setSelectedPersetujuanBupatiIds] = useState<number[]>([]);
    // step 2: pasangan Perangkat Daerah Asal + Tujuan
    const [selectedPerangkatDaerahPair, setSelectedPerangkatDaerahPair] =
        useState<PerangkatDaerahPair | null>(null);
    // step 3: data terpilih (sudah pasti satu pasangan, tidak perlu difilter ulang)
    const [selectedData, setSelectedData] = useState<AlihStatusDataContract.SelectDTO[]>([]);

    const [isFetchingPenggunaBarang, setIsFetchingPenggunaBarang] = useState(false);

    const queryKey = getQueryKey(Number(tahun));

    const form = useForm<AlihStatusBASTContract.CreateDTO>({
        defaultValues: getDefaultValues(Number(tahun)),
    });

    const stepIndex = STEPS.indexOf(formSelected);
    const isFirstStep = stepIndex === 0;
    const isLastStep = stepIndex === STEPS.length - 1;

    const query = useQuery({
        queryKey,
        enabled: !!tahun,
        queryFn: async () => {
            const res = await actionGetListAlihStatusBAST(Number(tahun));
            if (!res.success) {
                throw res.error;
            }
            return res.data;
        },
    });

    // Filter status lalu urutkan, sebelum masuk ke tabel
    const filteredData = useMemo(() => {
        const rows = query.data ?? [];
        const filtered =
            statusFilter === "all"
                ? rows
                : rows.filter((d) => d.isDone === (statusFilter === "done"));

        // toSorted tidak mengubah array asli milik cache
        return filtered.toSorted((a, b) => {
            const valueA = toSortValue(a[sortBy]);
            const valueB = toSortValue(b[sortBy]);

            // nilai kosong selalu di bawah
            if (!valueA || !valueB) return Number(!valueA) - Number(!valueB);

            const result = compareText(valueA, valueB);
            return sortDirection === "asc" ? result : -result;
        });
    }, [query.data, statusFilter, sortBy, sortDirection]);

    const handleDelete = async (id: number) => {
        try {
            const result = await actionDeleteAlihStatusBAST({ id });
            if (!result.success) {
                throw result.error;
            }
            toast.success("BAST berhasil dihapus");
            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusBASTContract.SelectDTO[] | undefined) => {
                    if (!old) return old;
                    return old.filter((d) => d.id !== id);
                },
            );
        } catch (error: any) {
            toast.danger("Gagal menghapus BAST", { description: error.message });
        }
    };

    // reset seluruh state wizard, dipanggil saat modal ditutup / dibuka ulang
    const resetWizard = () => {
        form.reset(getDefaultValues(Number(tahun)));
        setFormSelected("permohonan");
        setSelectedPersetujuanBupatiIds([]);
        setSelectedPerangkatDaerahPair(null);
        setSelectedData([]);
    };

    // ---- handler per step (reset berantai: ubah step awal -> step setelahnya dikosongkan) ----

    // step 1 berubah -> pasangan & data sebelumnya tidak valid lagi.
    // dipanggil juga dengan [] saat semua centang dilepas.
    const handlePermohonanChange = useCallback(
        (permohonans: AlihStatusPersetujuanBupatiContract.SelectDTO[]) => {
            setSelectedPersetujuanBupatiIds(permohonans.map((e) => e.id));
            setSelectedPerangkatDaerahPair(null);
            setSelectedData([]);
        },
        [],
    );

    // step 2: hanya menyimpan pilihan. Pindah step lewat tombol "Selanjutnya".
    const handleSelectPerangkatDaerahPair = useCallback(
        (pair: PerangkatDaerahPair) => {
            if (isSamePair(selectedPerangkatDaerahPair, pair)) return;
            setSelectedPerangkatDaerahPair(pair);
            setSelectedData([]); // data lama tidak valid untuk pasangan baru
        },
        [selectedPerangkatDaerahPair],
    );

    // step 3: stabilkan identitas onChange supaya tidak memicu infinite loop
    // di effect ListAvailableData ("Maximum update depth exceeded")
    const handleAvailableDataChange = useCallback(
        (rows: AlihStatusDataContract.SelectDTO[]) => {
            setSelectedData(rows);
        },
        [],
    );

    // ambil pengguna barang asal & tujuan berdasarkan permohonanId + spkmbId
    // dari satu data, lalu isi field form pengguna barang
    const fillPenggunaBarang = async (row: AlihStatusDataContract.SelectDTO | undefined) => {
        if (!row) return;

        const isTujuanPengelola =
            selectedPerangkatDaerahPair?.perangkatDaerahTujuan === "Pengelola Barang Milik Daerah";
        const isDariPengelola =
            selectedPerangkatDaerahPair?.perangkatDaerahAsal === "Pengelola Barang Milik Daerah";

        const { permohonanId, spkmbId } = row;
        if (permohonanId == null || spkmbId == null) {
            toast.warning("Permohonan/SPKMB tidak ditemukan pada data terpilih", {
                description: "Data pengguna barang perlu diisi manual",
            });
            return;
        }

        setIsFetchingPenggunaBarang(true);
        try {
            const res = await actionGetListPenggunaBarangForBAST(permohonanId, spkmbId);
            if (!res.success) throw res.error;

            const { asal, tujuan } = res.data;

            if (isDariPengelola) {
                form.setValue("penggunaBarangAsalNama", PEJABAT_PENGELOLA.nama);
                form.setValue("penggunaBarangAsalNIP", PEJABAT_PENGELOLA.nip);
                form.setValue("penggunaBarangAsalPangkat", PEJABAT_PENGELOLA.pangkat);
            } else {
                form.setValue("penggunaBarangAsalNama", asal.nama ?? "");
                form.setValue("penggunaBarangAsalNIP", asal.nip ?? "");
                form.setValue("penggunaBarangAsalPangkat", asal.pangkat ?? "");
            }

            if (isTujuanPengelola) {
                form.setValue("penggunaBarangTujuanNama", PEJABAT_PENGELOLA.nama);
                form.setValue("penggunaBarangTujuanNIP", PEJABAT_PENGELOLA.nip);
                form.setValue("penggunaBarangTujuanPangkat", PEJABAT_PENGELOLA.pangkat);
            } else {
                form.setValue("penggunaBarangTujuanNama", tujuan.nama);
                form.setValue("penggunaBarangTujuanNIP", tujuan.nip);
                form.setValue("penggunaBarangTujuanPangkat", tujuan.pangkat);
            }
            form.setValue("penggunaBarangTujuanJabatan", tujuan.jabatan ?? "");
        } catch (error: any) {
            toast.warning("Gagal mengambil data pengguna barang", {
                description: error?.message ?? "Silakan isi manual",
            });
        } finally {
            setIsFetchingPenggunaBarang(false);
        }
    };

    const handleNext = () => {
        if (formSelected === "permohonan") {
            if (selectedPersetujuanBupatiIds.length === 0) {
                toast.warning("Pilih minimal satu permohonan terlebih dahulu");
                return;
            }
            setFormSelected("asal");
            return;
        }

        if (formSelected === "asal") {
            if (!selectedPerangkatDaerahPair) {
                toast.warning("Pilih Perangkat Daerah Asal dan Tujuan terlebih dahulu");
                return;
            }
            form.setValue("perangkatDaerahAsal", selectedPerangkatDaerahPair.perangkatDaerahAsal);
            form.setValue("perangkatDaerahTujuan", selectedPerangkatDaerahPair.perangkatDaerahTujuan);
            setFormSelected("data");
            return;
        }

        if (formSelected === "data") {
            if (selectedData.length === 0) {
                toast.warning("Pilih minimal satu data terlebih dahulu");
                return;
            }
            // data sudah final di titik ini -> dataIds & pengguna barang diisi di sini
            form.setValue("dataIds", selectedData.map((d) => d.id));
            setFormSelected("ba");
            void fillPenggunaBarang(selectedData[0]);
        }
    };

    const handlePrev = () => {
        const prevIndex = stepIndex - 1;
        if (prevIndex >= 0) {
            setFormSelected(STEPS[prevIndex]);
        }
    };

    const handleCloseModal = () => {
        state.close();
        resetWizard();
    };

    const onSubmit = async (values: AlihStatusBASTContract.CreateDTO) => {
        try {
            const result = await actionCreateAlihStatusBAST({
                ...values,
                suratTanggal: values.suratTanggal === "" ? null : values.suratTanggal,
            });
            if (!result.success) throw result.error;
            toast.success("BA Penelitian berhasil ditambahkan");
            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusBASTContract.SelectDTO[] | undefined) => {
                    if (!old) return old;
                    return [...old, result.data];
                },
            );
            state.close();
        } catch (error: any) {
            toast.danger("Gagal menambahkan BA Penelitian", { description: error.message });
        }
    };

    const onError = (formErrors: unknown) => {
        toast.danger("Gagal submit form", { description: JSON.stringify(formErrors) });
    };

    const refresh = () => {
        queryClient.refetchQueries({ queryKey });
    };

    return (
        <>
            <DetailBAST
                action={
                    <div className="flex flex-wrap items-center gap-2">
                        <ButtonGroup aria-label="Filter status BAST">
                            {STATUS_OPTIONS.map((opt) => (
                                <Button
                                    key={opt.id}
                                    size="sm"
                                    variant={statusFilter === opt.id ? "primary" : "outline"}
                                    onPress={() => setStatusFilter(opt.id)}
                                >
                                    {opt.label}
                                </Button>
                            ))}
                        </ButtonGroup>
                        <Select
                            aria-label="Urutkan berdasarkan"
                            className="w-44"
                            value={sortBy}
                            onChange={(value) => setSortBy(value as SortKey)}
                        >
                            <Select.Trigger>
                                <Select.Value />
                                <Select.Indicator />
                            </Select.Trigger>
                            <Select.Popover>
                                <ListBox>
                                    {SORT_OPTIONS.map((opt) => (
                                        <ListBox.Item key={opt.id} id={opt.id} textValue={opt.label}>
                                            {opt.label}
                                            <ListBox.ItemIndicator />
                                        </ListBox.Item>
                                    ))}
                                </ListBox>
                            </Select.Popover>
                        </Select>
                        <Button
                            isIconOnly
                            variant="outline"
                            aria-label={sortDirection === "asc" ? "Urutan naik" : "Urutan turun"}
                            onPress={() => setSortDirection((d) => (d === "asc" ? "desc" : "asc"))}
                        >
                            {sortDirection === "asc" ? <ArrowUpAZ /> : <ArrowDownAZ />}
                        </Button>
                        <ButtonGroup>
                            <Button variant="outline" isPending={query.isRefetching} onPress={refresh}>
                                <RefreshCw className={query.isRefetching ? "animate-spin" : ""} />
                            </Button>
                            <Button
                                variant="outline"
                                onPress={() => {
                                    resetWizard();
                                    state.open();
                                }}
                            >
                                <ButtonGroupSeparator />
                                <Plus />
                            </Button>
                        </ButtonGroup>
                    </div>
                }
                data={filteredData}
                isLoading={query.isLoading}
                shouldTable={true}
                rowAction={(row) => (
                    <ButtonGroup>
                        <Button
                            variant="secondary"
                            size="sm"
                            onPress={() => router.push(`/dashboard/alih-status/bast/${row.id}`)}
                        >
                            <Eye />
                        </Button>
                        <Button size="sm" variant="danger" onPress={() => handleDelete(row.id)}>
                            <Trash />
                        </Button>
                    </ButtonGroup>
                )}
            />
            <Modal state={state}>
                <Modal.Backdrop>
                    <Modal.Container
                        size={formSelected === "ba" || formSelected === "asal" ? "lg" : "cover"}
                    >
                        <Modal.Dialog>
                            <form onSubmit={form.handleSubmit(onSubmit, onError)} noValidate>
                                <Modal.CloseTrigger onPress={handleCloseModal} />
                                <Modal.Header>
                                    <Modal.Heading>Tambah BAST</Modal.Heading>
                                </Modal.Header>
                                <Modal.Body>
                                    {formSelected === "permohonan" ? (
                                        <ListAvailableNodin onChange={handlePermohonanChange} />
                                    ) : formSelected === "asal" ? (
                                        <PilihPerangkatDaerahAsal
                                            persetujuanBupatiIds={selectedPersetujuanBupatiIds}
                                            selected={selectedPerangkatDaerahPair}
                                            onSelect={handleSelectPerangkatDaerahPair}
                                        />
                                    ) : formSelected === "data" && selectedPerangkatDaerahPair ? (
                                        <ListAvailableData
                                            column="persetujuanBupatiId"
                                            values={selectedPersetujuanBupatiIds}
                                            perangkatDaerahAsal={selectedPerangkatDaerahPair.perangkatDaerahAsal}
                                            perangkatDaerahTujuan={selectedPerangkatDaerahPair.perangkatDaerahTujuan}
                                            onChange={handleAvailableDataChange}
                                        />
                                    ) : (
                                        <div className="grid grid-cols-2 gap-4">
                                            <TextFormField label="Nomor BAST" control={form.control} errors={form.formState.errors} name="suratNomor" />
                                            <TextFormField label="Tanggal BAST" type="date" control={form.control} errors={form.formState.errors} name="suratTanggal" />
                                            <TextFormField className="col-span-2" label="Perangkat Daerah Asal" control={form.control} errors={form.formState.errors} name="perangkatDaerahAsal" />
                                            {isFetchingPenggunaBarang ? (
                                                <Loading />
                                            ) : (
                                                <>
                                                    <TextFormField label="Nama Pengguna Barang Asal" control={form.control} errors={form.formState.errors} name="penggunaBarangAsalNama" />
                                                    <TextFormField label="NIP Pengguna Barang Asal" control={form.control} errors={form.formState.errors} name="penggunaBarangAsalNIP" />
                                                    <TextFormField label="Pangkat Pengguna Barang Asal" control={form.control} errors={form.formState.errors} name="penggunaBarangAsalPangkat" />
                                                    <TextFormField label="Jabatan Pengguna Barang Asal" control={form.control} errors={form.formState.errors} name="penggunaBarangAsalJabatan" />
                                                </>
                                            )}
                                            <TextFormField className="col-span-2" label="Perangkat Daerah Tujuan" control={form.control} errors={form.formState.errors} name="perangkatDaerahTujuan" />
                                            {isFetchingPenggunaBarang ? (
                                                <Loading />
                                            ) : (
                                                <>
                                                    <TextFormField label="Nama Pengguna Barang Tujuan" control={form.control} errors={form.formState.errors} name="penggunaBarangTujuanNama" />
                                                    <TextFormField label="NIP Pengguna Barang Tujuan" control={form.control} errors={form.formState.errors} name="penggunaBarangTujuanNIP" />
                                                    <TextFormField label="Pangkat Pengguna Barang Tujuan" control={form.control} errors={form.formState.errors} name="penggunaBarangTujuanPangkat" />
                                                    <TextFormField label="Jabatan Pengguna Barang Tujuan" control={form.control} errors={form.formState.errors} name="penggunaBarangTujuanJabatan" />
                                                </>
                                            )}
                                        </div>
                                    )}
                                </Modal.Body>
                                <Modal.Footer>
                                    <Button
                                        type="button"
                                        variant="tertiary"
                                        onPress={handlePrev}
                                        isDisabled={isFirstStep}
                                    >
                                        Sebelumnya
                                    </Button>
                                    {isLastStep ? (
                                        <Button
                                            type="button"
                                            onClick={form.handleSubmit(onSubmit, onError)}
                                            isPending={isFetchingPenggunaBarang}
                                        >
                                            Simpan
                                        </Button>
                                    ) : (
                                        <Button type="button" onPress={handleNext}>
                                            Selanjutnya
                                        </Button>
                                    )}
                                </Modal.Footer>
                            </form>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </>
    );
}