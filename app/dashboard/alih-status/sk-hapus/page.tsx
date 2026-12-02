"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Button,
    toast,
    Modal,
    useOverlayState,
    ButtonGroup,
    ButtonGroupSeparator,
} from "@heroui/react";
import { Eye, Plus, RefreshCw, Trash } from "lucide-react";
import { AlihStatusSKHapusContract } from "@/action/alih-status/sk-hapus/contract";
import { actionDeleteAlihStatusSKHapus } from "@/action/alih-status/sk-hapus/action.delete";
import { actionGetListAlihStatusSKHapus } from "@/action/alih-status/sk-hapus/action.read";
import { actionCreateAlihStatusSKHapus } from "@/action/alih-status/sk-hapus/action.create";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TextFormField } from "../_component/formField";
import { useStore } from "@nanostores/react";
import { $year } from "@/state/year.store";
import { useForm } from "react-hook-form";
import ListAvailablePermohonanPenghapusan from "./ListAvailablePermohonanPenghapusan";
import ListAvailableData from "../_component/listAvailableData/listAvailableData";
import DetailSKHapus from "../_component/SKHapus";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import { joinDenganDan } from "@/lib/text";

const queryKey = ["alih-status", "sk-hapus"];
const STEPS = ["sumber", "data", "ba"] as const;
type FormStep = (typeof STEPS)[number];

type StatusFilter = "all" | "done" | "pending";

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
    { id: "all", label: "Semua" },
    { id: "done", label: "Selesai" },
    { id: "pending", label: "Belum Selesai" },
];

export default function SKHapus() {
    const tahun = useStore($year);
    const router = useRouter();
    const queryClient = useQueryClient();
    // sumber SK Hapus: permohonan penghapusan dan/atau BAST
    const [selectedPermohonanIds, setSelectedPermohonanIds] = useState<number[]>([]);
    const [selectedBastIds, setSelectedBastIds] = useState<number[]>([]);
    // data terpilih per sumber, digabung (dedupe by id) ke form.dataIds
    const [dataFromPermohonan, setDataFromPermohonan] = useState<AlihStatusDataContract.SelectDTO[]>([]);
    const [dataFromBast, setDataFromBast] = useState<AlihStatusDataContract.SelectDTO[]>([]);
    const [selectedData, setSelectedData] = useState<
        AlihStatusDataContract.SelectDTO[]
    >([]);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

    const [formSelected, setFormSelected] = useState<FormStep>("sumber")

    const form = useForm<AlihStatusSKHapusContract.CreateDTO>({
        defaultValues: {
            tahun: Number(tahun),
            suratHal: `PENGHAPUSAN BARANG MILIK DAERAH BERUPA xxx PADA xxx`,
            suratNomor: `000.2.3.2/     /013/${tahun}`,
        }
    });

    const stepIndex = STEPS.indexOf(formSelected);
    const isFirstStep = stepIndex === 0;
    const isLastStep = stepIndex === STEPS.length - 1;

    const query = useQuery({
        queryKey: queryKey,
        queryFn: async () => {
            if (!tahun) throw new Error("Tahun belum dipilih")
            const res = await actionGetListAlihStatusSKHapus(Number(tahun));
            if (!res.success) {
                throw res.error;
            }
            return res.data;
        },
    });

    // Filter status (Semua / Selesai / Belum Selesai) diterapkan di sini sebelum masuk ke tabel
    const filteredData = useMemo(() => {
        const rows = query.data ?? [];
        if (statusFilter === "all") return rows;
        return rows.filter((d) => d.isDone === (statusFilter === "done"));
    }, [query.data, statusFilter]);

    const handleDelete = async (id: number) => {
        try {
            const result = await actionDeleteAlihStatusSKHapus({ id });
            if (!result.success) {
                throw result.error;
            }
            toast.success("SK Hapus berhasil dihapus");
            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusSKHapusContract.SelectDTO[]) => {
                    if (!old) return old;

                    return old.filter(d => d.id !== id)
                },
            );
        } catch (error: any) {
            toast.danger("Gagal menghapus SK Hapus alih status", { description: error.message });
        }
    };

    // reset seluruh state wizard, dipanggil saat modal ditutup / dibuka ulang
    const resetWizard = () => {
        setFormSelected("sumber");
        setSelectedPermohonanIds([]);
        setSelectedBastIds([]);
        setDataFromPermohonan([]);
        setDataFromBast([]);
    };

    // gabungkan data terpilih dari kedua sumber
    useEffect(() => {
        const merged = Array.from(
            new Map([...dataFromPermohonan, ...dataFromBast].map((d) => [d.id, d])).values()
        );
        form.setValue("dataIds", merged.map((d) => d.id));
        setSelectedData(merged);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataFromPermohonan, dataFromBast]);

    const handleNext = () => {
        if (
            formSelected === "sumber" &&
            selectedPermohonanIds.length + selectedBastIds.length === 0
        ) {
            toast.warning("Pilih minimal satu permohonan penghapusan atau BAST terlebih dahulu");
            return;
        }
        if (formSelected === "data") {
            if (form.getValues("dataIds").length === 0) {
                toast.warning("Pilih minimal satu data terlebih dahulu");
                return;
            }

            const perangkatDaerahAsal = joinDenganDan([...new Set(selectedData.map((item) => item.perangkatDaerahAsal))].filter(item => item !== null).sort());
            const objek = joinDenganDan([...new Set(selectedData.map((item) => item.assetType))].filter(e => e !== null).sort());

            form.setValue(
                "suratHal",
                `Penghapusan Barang Milik Daerah Berupa ${objek} pada ${perangkatDaerahAsal}`
            );
        }
        const nextIndex = stepIndex + 1;
        if (nextIndex < STEPS.length) {
            setFormSelected(STEPS[nextIndex]);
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

    const state = useOverlayState();

    const onSubmit = async (values: AlihStatusSKHapusContract.CreateDTO) => {
        try {
            const result = await actionCreateAlihStatusSKHapus({ ...values, suratTanggal: values.suratTanggal === "" ? null : values.suratTanggal })
            if (!result.success) throw result.error;
            toast.success("SK Hapus berhasil ditambahkan")
            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusSKHapusContract.SelectDTO[]) => {
                    if (!old) return old;

                    return [...old, result.data]
                },
            );
            state.close();
        } catch (error: any) {
            toast.danger("Gagal menambahkan SK Hapus", { description: error.message });
        }
    };
    const onError = (formErrors: unknown) => {
        toast.danger("Gagal submit form", { description: JSON.stringify(formErrors) });
    };

    const refresh = () => {
        queryClient.refetchQueries({
            queryKey
        })
    }
    return (
        <>
            <DetailSKHapus
                action={
                    <div className="flex items-center gap-2">
                        <ButtonGroup aria-label="Filter status SK Hapus">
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
                        <ButtonGroup>
                            <Button variant="outline" isPending={query.isRefetching} onPress={refresh}>
                                <RefreshCw className={query.isRefetching ? "animate-spin" : ""} />
                            </Button>
                            <Button variant="outline" onPress={() => { resetWizard(); state.open(); }}>
                                <ButtonGroupSeparator />
                                <Plus />
                            </Button>
                        </ButtonGroup>
                    </div>}
                data={filteredData} isLoading={query.isLoading} shouldTable={true} rowAction={(row) =>
                    <ButtonGroup>
                        <Button
                            variant="secondary" size='sm'
                            onPress={() =>
                                router.push(
                                    `/dashboard/alih-status/sk-hapus/${row.id}`
                                )
                            }
                        >
                            <Eye />
                        </Button>
                        <Button
                            size="sm"
                            variant="danger"
                            onPress={() => handleDelete(row.id)}
                        >
                            <Trash />
                        </Button>
                    </ButtonGroup>
                }
            />
            <Modal state={state}>
                <Modal.Backdrop>
                    <Modal.Container scroll="inside" size={formSelected === "ba" ? "lg" : "cover"}>
                        <Modal.Dialog>
                            {/* contents: form tidak membuat box sendiri, Header/Body/Footer tetap jadi anak flex Dialog sehingga Body bisa scroll */}
                            <form className="contents" onSubmit={form.handleSubmit(onSubmit, onError)} noValidate>
                                <Modal.CloseTrigger onPress={handleCloseModal} />
                                <Modal.Header>
                                    <Modal.Heading>
                                        Tambah Surat SK Hapus
                                    </Modal.Heading>
                                </Modal.Header>
                                <Modal.Body>
                                    {
                                        formSelected === "sumber" ? (
                                            <ListAvailablePermohonanPenghapusan
                                                onChangePermohonan={(ids) => {
                                                    setSelectedPermohonanIds(ids);
                                                    setDataFromPermohonan([]);
                                                }}
                                                onChangeBast={(ids) => {
                                                    setSelectedBastIds(ids);
                                                    setDataFromBast([]);
                                                }}
                                            />
                                        ) : formSelected === "data" ? (
                                            <div className="flex flex-col gap-6">
                                                {selectedPermohonanIds.length > 0 && (
                                                    <section className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
                                                        <h3 className="text-base font-semibold">
                                                            Data dari Permohonan Penghapusan
                                                        </h3>
                                                        <ListAvailableData
                                                            column="permohonanPenghapusanId"
                                                            values={selectedPermohonanIds}
                                                            onChange={setDataFromPermohonan}
                                                        />
                                                    </section>
                                                )}
                                                {selectedBastIds.length > 0 && (
                                                    <section className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
                                                        <h3 className="text-base font-semibold">
                                                            Data dari BAST
                                                        </h3>
                                                        <ListAvailableData
                                                            column="bastId"
                                                            values={selectedBastIds}
                                                            onChange={setDataFromBast}
                                                        />
                                                    </section>
                                                )}
                                            </div>
                                        ) : (

                                            <div className="grid grid-cols-2 gap-4">
                                                <TextFormField label="Nomor Surat SK Hapus" type="text" control={form.control} errors={form.formState.errors} name="suratNomor" />
                                                <TextFormField label="Tanggal Surat SK Hapus" type="date" control={form.control} errors={form.formState.errors} name="suratTanggal" />
                                                <TextFormField label="Hal Surat SK Hapus" control={form.control} errors={form.formState.errors} name="suratHal" className="col-span-2" />

                                            </div>

                                        )
                                    }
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
            </Modal >
        </>
    );
}