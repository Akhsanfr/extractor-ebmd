"use client";

import { Suspense, useMemo, useState } from "react";
import {
    Button,
    toast,
    ButtonGroup,
    ButtonGroupSeparator,
    Tabs,
} from "@heroui/react";
import { Eye, Plus, RefreshCw, Trash } from "lucide-react";
import { AlihStatusPermohonanContract } from "@/action/alih-status/permohonan/contract";
import { actionDeleteAlihStatusPermohonan } from "@/action/alih-status/permohonan/action.delete";
import { actionGetListAlihStatusPermohonan } from "@/action/alih-status/permohonan/action.read";
import { actionCreateAlihStatusPermohonan } from "@/action/alih-status/permohonan/action.create";
import { actionEditAlihStatusPermohonan } from "@/action/alih-status/permohonan/action.update";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { EntityFormModal } from "../_component/entityFormModal";
import { AutocompleteFormField, SelectFormField, TextFormField } from "../_component/formField";
import { AlihStatusType } from "@/enum/alihStatus";
import { useStore } from "@nanostores/react";
import { $year } from "@/state/year.store";
import { PegawaiPangkatGolongan } from "@/enum/user";
import DetailPermohonan from "../_component/permohonan";
import { PerangkatDaerah } from "@/enum/perangkatDaerah";


const DEFAULT_TYPE = AlihStatusType.PENGALIHAN_STATUS_PENGGUNAAN;
const DEFAULT_STATUS: StatusFilter = "all";

const parseType = (value: string | null): AlihStatusType =>
    Object.values(AlihStatusType).find((t) => t === value) ?? DEFAULT_TYPE;

const parseStatus = (value: string | null): StatusFilter =>
    STATUS_OPTIONS.find((o) => o.id === value)?.id ?? DEFAULT_STATUS;
type StatusFilter = "all" | "done" | "pending";

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
    { id: "all", label: "Semua" },
    { id: "done", label: "Selesai" },
    { id: "pending", label: "Belum Selesai" },
];

function PageGroupAlihStatusContent() {
    const tahun = useStore($year);
    const queryClient = useQueryClient();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const alihStatusType = parseType(searchParams.get("jenis"));
    const statusFilter = parseStatus(searchParams.get("status"));

    const setParam = (key: string, value: string, defaultValue: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value === defaultValue) params.delete(key);
        else params.set(key, value);

        const qs = params.toString();
        // Update URL tanpa request ke server; useSearchParams tetap ikut berubah
        window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    };

    const setAlihStatusType = (value: AlihStatusType) =>
        setParam("jenis", value, DEFAULT_TYPE);

    const setStatusFilter = (value: StatusFilter) =>
        setParam("status", value, DEFAULT_STATUS);

    const queryKey = ["alih-status", "permohonan", tahun, alihStatusType];

    const query = useQuery({
        queryKey,
        queryFn: async () => {
            if (!tahun) throw new Error("Tahun belum dipilih");
            const res = await actionGetListAlihStatusPermohonan({
                alihStatusType,
                tahun: Number(tahun),
            });
            if (!res.success) throw res.error;
            return res.data;
        },
    });

    // Filter status (Semua / Selesai / Belum Selesai) diterapkan di sini sebelum masuk ke tabel
    const filteredData = useMemo(() => {
        const rows = query.data ?? [];
        if (statusFilter === "all") return rows;
        return rows.filter((d) => d.isDone === (statusFilter === "done"));
    }, [query.data, statusFilter]);

    const [formTarget, setFormTarget] = useState<
        AlihStatusPermohonanContract.SelectDTO | null | undefined
    >(undefined); // undefined = closed, null = create, object = edit

    const handleDelete = async (id: number) => {
        try {
            const result = await actionDeleteAlihStatusPermohonan({ id });
            if (!result.success) {
                throw result.error;
            }
            toast.success("Permohonan alih status berhasil dihapus");
            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusPermohonanContract.SelectDTO[]) => {
                    if (!old) return old;

                    return old.filter(d => d.id !== id)
                },
            );
        } catch (error: any) {
            toast.danger("Gagal permohonan alih status", { description: error.message });
        }
    };
    const refresh = () => {
        queryClient.refetchQueries({ queryKey })
    }

    return (<>
        <Tabs
            selectedKey={alihStatusType}
            onSelectionChange={(key) => setAlihStatusType(String(key) as AlihStatusType)}
        >
            <Tabs.ListContainer>
                <Tabs.List aria-label="Jenis alih status">
                    {Object.values(AlihStatusType).map((t) => (
                        <Tabs.Tab key={t} id={t}>
                            {t}
                            <Tabs.Indicator />
                        </Tabs.Tab>
                    ))}
                </Tabs.List>
            </Tabs.ListContainer>
        </Tabs>
        <DetailPermohonan
            action={
                <div className="flex items-center gap-2">
                    <ButtonGroup aria-label="Filter status permohonan">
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
                        <Button variant="outline" onPress={() => { setFormTarget(null) }}>
                            <ButtonGroupSeparator />
                            <Plus />
                        </Button>
                    </ButtonGroup>
                </div>
            }
            data={filteredData}
            isLoading={query.isLoading}
            shouldTable={true}
            rowAction={(row) =>
                <ButtonGroup>
                    <Button
                        variant="secondary" size='sm'
                        onPress={() =>
                            router.push(
                                `/dashboard/alih-status/permohonan/${row.id}`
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
                        <ButtonGroupSeparator />
                        <Trash />
                    </Button>
                </ButtonGroup>
            }
        />

        {formTarget !== undefined && (
            <EntityFormModal<AlihStatusPermohonanContract.CreateDTO>
                target={
                    formTarget as
                    | (AlihStatusPermohonanContract.CreateDTO & { id: number })
                    | null
                }
                defaultValues={{
                    perangkatDaerahAsal: formTarget?.perangkatDaerahAsal ?? "",
                    alihStatusType: formTarget?.alihStatusType ?? alihStatusType,
                    suratHal: formTarget?.suratHal ?? "Permohonan Pengalihan Status Penggunaan Barang Milik Daerah",
                    suratTanggal: formTarget?.suratTanggal ?? "",
                    suratNomor:
                        formTarget?.suratNomor ??
                        (alihStatusType === AlihStatusType.PENGALIHAN_STATUS_PENGGUNAAN
                            ? `000.2.3.2/     /     /${new Date().getFullYear()}`
                            : ""),
                    alasan: formTarget?.alasan ?? "",
                    tahun: formTarget?.tahun ?? Number(tahun) ?? new Date().getFullYear(),
                }}
                fixedValues={{}}
                schema={AlihStatusPermohonanContract.create}
                createAction={actionCreateAlihStatusPermohonan}
                editAction={actionEditAlihStatusPermohonan}
                label="Permohonan Alih Status"
                formatValue={(data) => {
                    return {
                        ...data,
                        suratTanggal: data.suratTanggal === "" ? null : data.suratTanggal
                    }
                }}
                onClose={async () => {
                    setFormTarget(undefined);
                }}
                onSuccess={async (data) => {
                    queryClient.setQueryData(
                        queryKey,
                        (old: AlihStatusPermohonanContract.SelectDTO[]) => {
                            if (!old) return old;

                            return [...old, data]
                        },
                    );
                }}
            >
                {(form) => (
                    <>
                        <div className="grid grid-cols-2 gap-4">
                            <AutocompleteFormField
                                className="col-span-2"
                                control={form.control}
                                errors={form.formState.errors}
                                name="perangkatDaerahAsal"
                                label="Asal Perangkat Daerah"
                                options={PerangkatDaerah.map((perangkatDaerah) => ({
                                    value: perangkatDaerah,
                                    label: perangkatDaerah,
                                }))}
                            />
                            <SelectFormField
                                className="col-span-2"
                                control={form.control}
                                errors={form.formState.errors}
                                name="alihStatusType"
                                label="Jenis Alih Status"
                                options={Object.values(AlihStatusType).map((item) => ({
                                    value: item,
                                    label: item,
                                }))}
                                description="Jenis Alih Status"
                                placeholder="Pilih jenis alih status"
                            /> {
                                alihStatusType === AlihStatusType.PENGALIHAN_STATUS_PENGGUNAAN && <>
                                    <TextFormField
                                        control={form.control}
                                        errors={form.formState.errors}
                                        name="suratNomor"
                                        label="Nomor Surat"
                                    />
                                    <TextFormField
                                        control={form.control}
                                        errors={form.formState.errors}
                                        name="suratTanggal"
                                        label="Tanggal Surat"
                                        type="date"
                                    />
                                    <TextFormField
                                        className="col-span-2"
                                        control={form.control}
                                        errors={form.formState.errors}
                                        name="suratHal"
                                        label="Hal Surat"
                                    />
                                    <TextFormField
                                        className="col-span-2"
                                        control={form.control}
                                        errors={form.formState.errors}
                                        name="alasan"
                                        label="Alasan"
                                    />
                                    <TextFormField
                                        className="col-span-2"
                                        control={form.control}
                                        errors={form.formState.errors}
                                        name="penggunaBarangAsalNama"
                                        label="Nama Pengguna Barang"
                                    />
                                    <TextFormField
                                        control={form.control}
                                        errors={form.formState.errors}
                                        name="penggunaBarangAsalNIP"
                                        label="NIP Pengguna Barang"
                                        format="nip"
                                    />
                                    <SelectFormField
                                        control={form.control}
                                        errors={form.formState.errors}
                                        name="penggunaBarangAsalPangkat"
                                        label="Pangkat Pengguna Barang"
                                        options={
                                            Object.entries(PegawaiPangkatGolongan).map(([key, value]) => ({ label: value, value: value }))
                                        }
                                    />
                                </>
                            }
                        </div>
                    </>
                )}
            </EntityFormModal>
        )}
    </>
    );
}
export default function PageGroupAlihStatus() {
    return (
        <Suspense fallback={null}>
            <PageGroupAlihStatusContent />
        </Suspense>
    );
}