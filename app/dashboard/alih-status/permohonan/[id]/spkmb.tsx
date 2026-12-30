"use client";

import { useCallback, useMemo, useState } from "react";
import {
    Chip,
    Select,
    Button,
    Table,
    Label,
    ListBox,
    ButtonGroup,
    Checkbox,
    toast,
    Skeleton,
    Tooltip,
    ButtonGroupSeparator,
} from "@heroui/react";
import { AlihStatusSPKMBContract } from "@/action/alih-status/spkmb/contract";
import { EntityFormModal } from "../../_component/entityFormModal";
import { AutocompleteFormField, SelectFormField, TextFormField } from "../../_component/formField";
import { actionCreateAlihStatusSpkmb } from "@/action/alih-status/spkmb/action.create";
import { actionEditAlihStatusSpkmb } from "@/action/alih-status/spkmb/action.update";
import { Controller } from "react-hook-form";
import { Edit, Plus, Printer, Trash } from "lucide-react";
import { PegawaiPangkatGolongan } from "@/enum/user";
import { useQueryClient, UseQueryResult } from "@tanstack/react-query";
import { actionGetListAlihStatusSpkmbByIds } from "@/action/alih-status/spkmb/action.read";
import { AlihStatusPermohonanContract } from "@/action/alih-status/permohonan/contract";
import DetailSPKMB from "../../_component/spkmb";
import { generateSPKMB } from "@/lib/generateDoc/alih-status/generateSPKMB";
import { actionDeleteAlihStatusSpkmb } from "@/action/alih-status/spkmb/action.delete";
import { AlihStatusType } from "@/enum/alihStatus";
import { BerkasSPKMB } from "./berkasSpkmb";


export default function AlihStatusSpkmb({ query, queryKey }: { query: UseQueryResult<AlihStatusPermohonanContract.SelectWithDetailDTO>, queryKey: unknown[] }
) {

    const data = useMemo(() => {
        if (!query.data) return []
        return query.data.data
    }, [query.data])

    const [formTarget, setFormTarget] = useState<
        AlihStatusSPKMBContract.SelectDTO | null | undefined
    >(undefined); // undefined = closed, null = create, object = edit


    // kesediaan menerima : perangkat daerah asal, 
    // kesediaan menyerahkan : perangkat daerah tujuan
    const availablePerangkatDaerah: string[] = useMemo(() => {
        if (!query.data) return []
        if (query.data.permohonan.alihStatusType === AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA) {
            return [query.data.permohonan.perangkatDaerahAsal]
        }
        const list = new Set(query.data.data.map((item) => item.perangkatDaerahTujuan))
        if (list.size == 0) return []
        const listPerangkatDaerah = Array.from(list)
        return listPerangkatDaerah.filter((item) =>
            item === formTarget?.perangkatDaerah ||
            !query.data?.spkmb.find((spkmb) => spkmb.perangkatDaerah === item)
        )
    }, [query.data, formTarget])

    const queryClient = useQueryClient();
    const refresh = useCallback(async () => {
        try {
            if (!query.data) throw new Error("Data belum tersedia")
            const { data } = query.data
            if (!data.length) throw new Error("Data belum tersedia")
            const uniqueSpkmbId = Array.from(new Set(data.map((item) => item.spkmbId))).filter(i => i !== null)
            const res = await actionGetListAlihStatusSpkmbByIds(uniqueSpkmbId);
            if (!res.success) {
                throw res.error
            }
            queryClient.setQueryData(queryKey, (old: any) => {
                if (!old) return old;
                return {
                    ...old,
                    spkmb: res.data,
                };
            })
        } catch (error) {
            toast.danger("Gagal memperbarui data SPKMB", {
                description: (error as Error).message
            })
        }
    }, [query.data, queryClient, queryKey])
    const onSuccessMutation = async (result: unknown) => {
        const parsed = AlihStatusSPKMBContract.select.safeParse(result);

        if (!parsed.success) {
            // fallback: kalau shape-nya nggak sesuai SelectDTO, refetch aja biar aman
            await refresh();
            return;
        }

        const updated = parsed.data;

        queryClient.setQueryData(
            queryKey,
            (old: AlihStatusPermohonanContract.SelectWithDetailDTO) => {
                if (!old) return old;

                const existingIndex = old.spkmb.findIndex(
                    (item) => item.id === updated.id,
                );

                const nextSpkmb =
                    existingIndex === -1
                        ? [...old.spkmb, updated]
                        : old.spkmb.map((item) =>
                            item.id === updated.id ? updated : item,
                        );



                const nextData = old.data.map((item) => {
                    if (query.data && query.data.permohonan.alihStatusType === AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA) {
                        if (item.perangkatDaerahAsal === updated.perangkatDaerah) {
                            return item.spkmbId === updated.id
                                ? item
                                : { ...item, spkmbId: updated.id };
                        }
                    } else {
                        // data yang perangkatDaerahTujuan-nya cocok -> link ke spkmb ini
                        if (item.perangkatDaerahTujuan === updated.perangkatDaerah) {
                            return item.spkmbId === updated.id
                                ? item
                                : { ...item, spkmbId: updated.id };
                        }
                    }
                    // data lama yang sebelumnya terhubung ke spkmb ini tapi
                    // perangkatDaerahTujuan-nya udah nggak match (edit case) -> unlink
                    if (item.spkmbId === updated.id) {
                        return { ...item, spkmbId: null };
                    }
                    return item;
                });

                return { ...old, spkmb: nextSpkmb, data: nextData };
            },
        );
    }
    const spkmbDefaultValues = useMemo(() => ({
        dataIds: data
            .filter((item) => item.spkmbId === formTarget?.id)
            .map((item) => item.id),
        isDone: formTarget?.isDone ?? false,
        suratNomor: formTarget?.suratNomor ?? `000.2.3.2/     /     /${new Date().getFullYear()}`,
        suratTanggal: formTarget?.suratTanggal ?? null,
        perangkatDaerah: formTarget?.perangkatDaerah ?? "",
        penggunaBarangNama: formTarget?.penggunaBarangNama ?? "",
        penggunaBarangPangkat: formTarget?.penggunaBarangPangkat ?? "",
        penggunaBarangNIP: formTarget?.penggunaBarangNIP ?? "",
    }), [data, formTarget])
    // 1. Cetak
    const handlePrint = useCallback((spkmbId: number) => {
        if (!query.data) {
            toast.danger("Gagal mencetak draft SPKMB", {
                description: "Data belum tersedia",
            });
            return;
        }
        generateSPKMB(query.data, spkmbId);
    }, [query.data]);

    // 2. Edit
    const handleEdit = useCallback((spkmb: AlihStatusSPKMBContract.SelectDTO) => {
        setFormTarget(spkmb);
    }, []);
    const handleDelete = useCallback(async (spkmbId: number) => {
        try {
            const result = await actionDeleteAlihStatusSpkmb({ id: spkmbId });

            if (!result.success) {
                throw result.error;
            }

            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusPermohonanContract.SelectWithDetailDTO) => {
                    if (!old) return old;

                    return {
                        ...old,
                        spkmb: old.spkmb.filter((item) => item.id !== spkmbId),
                        data: old.data.map((item) =>
                            item.spkmbId === spkmbId ? { ...item, spkmbId: null } : item,
                        ),
                    };
                },
            );

            toast.success("SPKMB berhasil dihapus");
        } catch (error) {
            toast.danger("Gagal menghapus SPKMB", {
                description: (error as Error).message,
            });
        }
    }, [queryClient, queryKey]);



    // Get Data ID BMD yang dirujuk
    // Untuk Penyerahan : Data yang akan diserahkan (perangkatDaerahAsal)
    // Untuk Pemindahtanganan : Data yang akan dipindahtangankan (perangkatDaerahTujuan)
    const getDataIds = useCallback((perangkatDaerah: string) => {
        const isPengelola =
            query.data?.permohonan.alihStatusType === AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA;

        return data
            .filter((item) =>
                (isPengelola ? item.perangkatDaerahAsal : item.perangkatDaerahTujuan) === perangkatDaerah
            )
            .map((item) => item.id);
    }, [data, query.data]);
    const handleBerkasChange = useCallback((spkmbId: number, berkas: string | null) => {
        queryClient.setQueryData(
            queryKey,
            (old: AlihStatusPermohonanContract.SelectWithDetailDTO | undefined) =>
                old && {
                    ...old,
                    spkmb: old.spkmb.map((item) =>
                        item.id === spkmbId ? { ...item, berkas } : item,
                    ),
                },
        );
    }, [queryClient, queryKey]);
    return (
        <>
            <DetailSPKMB
                data={query.data?.spkmb ?? []}
                renderBerkas={(row) => (
                    <BerkasSPKMB key={row.id} row={row} queryKey={queryKey} />
                )}
                rowAction={(row) => (
                    <ButtonGroup>
                        <Button variant="secondary" size="sm" onPress={() => handlePrint(row.id)}>
                            <Printer />
                        </Button>
                        <Button variant="secondary" size="sm" onPress={() => handleEdit(row)}>
                            <Edit />
                        </Button>
                        {!row.isDone && (
                            <Button variant="danger-soft" size="sm" onPress={() => handleDelete(row.id)}>
                                <Trash />
                            </Button>
                        )}
                    </ButtonGroup>
                )}

                isLoading={query.isLoading} action={
                    <ButtonGroup>
                        <Tooltip>
                            <Tooltip.Trigger>
                                <Button variant="secondary" onPress={() => setFormTarget(null)}><Plus /></Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content>
                                <Tooltip.Arrow />
                                Tambah SPKMB
                            </Tooltip.Content>
                        </Tooltip>
                        {query.data?.spkmb.length === 1 && (
                            <Tooltip>
                                <Tooltip.Trigger>
                                    <Button
                                        variant="secondary"
                                        onPress={() => {
                                            const data = query.data;

                                            if (!data) {
                                                toast.danger("Gagal mengedit SPKMB", {
                                                    description: "Data belum tersedia",
                                                });
                                                return;
                                            }

                                            setFormTarget(data.spkmb[0]);
                                        }}
                                    >
                                        <ButtonGroup.Separator />
                                        <Edit />
                                    </Button>
                                </Tooltip.Trigger>

                                <Tooltip.Content>
                                    <Tooltip.Arrow />
                                    Edit SPKMB
                                </Tooltip.Content>
                            </Tooltip>
                        )}

                        {query.data?.spkmb.length === 1 && (
                            <Tooltip>
                                <Tooltip.Trigger>
                                    <Button
                                        variant="secondary"
                                        onPress={() => {
                                            const data = query.data;

                                            if (!data) {
                                                toast.danger("Gagal mencetak draft SPKMB", {
                                                    description: "Data belum tersedia",
                                                });
                                                return;
                                            }

                                            generateSPKMB(data, data.spkmb[0].id);
                                        }}
                                    >
                                        <ButtonGroup.Separator />
                                        <Printer />
                                    </Button>
                                </Tooltip.Trigger>

                                <Tooltip.Content>
                                    <Tooltip.Arrow />
                                    Cetak Draft SPKMB
                                </Tooltip.Content>
                            </Tooltip>
                        )}
                    </ButtonGroup>
                } />
            {formTarget !== undefined && (
                <EntityFormModal<AlihStatusSPKMBContract.CreateDTO>
                    target={formTarget as (AlihStatusSPKMBContract.CreateDTO & { id: number }) | null}
                    defaultValues={spkmbDefaultValues}
                    schema={AlihStatusSPKMBContract.create}
                    createAction={actionCreateAlihStatusSpkmb}
                    editAction={actionEditAlihStatusSpkmb}
                    label="SPKMB"
                    onClose={async () => {
                        setFormTarget(undefined)
                    }}
                    onSuccess={onSuccessMutation}
                >
                    {(form) => (
                        <>
                            <AutocompleteFormField
                                onChange={(value) => {
                                    form.setValue("dataIds", getDataIds(value as string), {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                    });
                                }}
                                control={form.control}
                                errors={form.formState.errors}
                                name="perangkatDaerah"
                                label="Tujuan Perangkat Daerah"
                                options={availablePerangkatDaerah.map((perangkatDaerah) => ({
                                    value: perangkatDaerah,
                                    label: perangkatDaerah,
                                }))}
                            />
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
                            <Controller
                                name="isDone"
                                control={form.control}
                                render={({ field }) => (
                                    <Checkbox name={field.name} isSelected={field.value} onChange={field.onChange}>
                                        <Checkbox.Content>
                                            <Checkbox.Control>
                                                <Checkbox.Indicator />
                                            </Checkbox.Control>
                                            Sudah Lengkap
                                        </Checkbox.Content>
                                    </Checkbox>
                                )}
                            />

                            <TextFormField
                                control={form.control}
                                errors={form.formState.errors}
                                name="penggunaBarangNama"
                                label="Nama Pengguna Barang"
                            />

                            <SelectFormField
                                control={form.control}
                                errors={form.formState.errors}
                                name="penggunaBarangPangkat"
                                label="Jabatan Pengguna Barang"
                                options={Object.values(PegawaiPangkatGolongan).map((item) => ({
                                    value: item,
                                    label: item,
                                }))}
                                description="Jabatan Pengguna Barang"
                                placeholder="Pilih Jabatan Pengguna Barang"
                            />
                            <TextFormField
                                control={form.control}
                                errors={form.formState.errors}
                                name="penggunaBarangNIP"
                                label="NIP Pengguna Barang"
                                format="nip"
                            />
                        </>
                    )}
                </EntityFormModal >
            )
            }
        </>
    );
}