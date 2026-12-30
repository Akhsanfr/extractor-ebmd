"use client"

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, AlertDialog, Button, Surface, toast, useOverlayState } from "@heroui/react";
import { PlusIcon, UnlinkIcon } from "lucide-react";

import { actionGetListPersetujuanBupatiWithDetail } from "@/action/alih-status/persetujuan-bupati/action.read";
import {
    actionDeleteBerkasAlihStatusPersetujuanBupati,
    actionGetPresignedUrlBerkasAlihStatusPersetujuanBupati,
    actionGetPreviewUrlBerkasAlihStatusPersetujuanBupati,
    actionUpdateBerkasAlihStatusPersetujuanBupati,
} from "@/action/alih-status/persetujuan-bupati/action.berkas";
import {
    actionEditAlihStatusPersetujuanBupatiDetachData,
    actionEditIsDoneAlihStatusPersetujuanBupati,
} from "@/action/alih-status/persetujuan-bupati/action.update";
import { AlihStatusPersetujuanBupatiContract } from "@/action/alih-status/persetujuan-bupati/contract";
import { PreviewBerkas } from "@/component/berkas/previewBerkas";
import Loading from "@/component/loading";
import { AlihStatusTrackingSourceType, AlihStatusType } from "@/enum/alihStatus";

import AlihStatusPersetujuanBupati from "./persetujuan-bupati";
import ModalTambahData from "./modalTambahData";
import DetailNodin from "../../_component/nodin";
import DetailBAPenelitian from "../../_component/baPenelitian";
import DetailPermohonan from "../../_component/permohonan";
import DetailData from "../../_component/data";
import AlihStatusTrackingTimeline from "../../_component/tracking";

const toMessage = (error: unknown, fallback: string) =>
    typeof error === "string" && error ? error : fallback;

export default function Content({ persetujuanId }: { persetujuanId: number }) {
    console.log("persetujuan bupati :: ", persetujuanId)
    const queryKey = ["alih-status", "persetujuanBupati", persetujuanId];
    const queryClient = useQueryClient();

    const query = useQuery({
        queryKey,
        queryFn: async () => {
            const res = await actionGetListPersetujuanBupatiWithDetail(persetujuanId);
            if (!res.success) throw new Error(toMessage(res.error, "Gagal memuat data"));
            return res.data;
        },
    });

    const modalTambah = useOverlayState();
    const konfirmasiStatus = useOverlayState();
    const isToggling = useRef(false);
    const [detachIds, setDetachIds] = useState<number[]>([]);
    const isDetaching = useRef(false);

    const setIsDone = useMutation({
        mutationFn: async (isDone: boolean) => {
            const res = await actionEditIsDoneAlihStatusPersetujuanBupati(persetujuanId, isDone);
            if (!res.success) throw new Error(toMessage(res.error, "Gagal mengubah status data"));
            return isDone;
        },
        onSuccess: async (isDone) => {
            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusPersetujuanBupatiContract.SelectWithDetailDTO | undefined) =>
                    old ? { ...old, persetujuanBupati: { ...old.persetujuanBupati, isDone } } : old,
            );
            konfirmasiStatus.close();
            toast.success(isDone ? "Persetujuan ditandai selesai" : "Status selesai dibatalkan");
            await queryClient.invalidateQueries({ queryKey });
        },
        onError: (error) => {
            toast.danger(error.message || "Gagal mengubah status data");
        },
        onSettled: () => {
            isToggling.current = false;
        },
    });

    const detach = useMutation({
        mutationFn: async (dataIds: number[]) => {
            const res = await actionEditAlihStatusPersetujuanBupatiDetachData({ persetujuanId, dataIds });
            if (!res.success) throw new Error(toMessage(res.error, "Gagal melepas data"));
        },
        onSuccess: async () => {
            setDetachIds([]);
            toast.success("Data berhasil dilepas");
            await queryClient.invalidateQueries({ queryKey });
        },
        onError: (error) => {
            toast.danger(error.message || "Gagal melepas data");
        },
        onSettled: () => {
            isDetaching.current = false;
        },
    });

    if (query.isLoading) return <Loading />;

    if (query.isError && !query.data) {
        return (
            <Alert status="danger">
                <Alert.Indicator />
                <Alert.Content>
                    <Alert.Title>Gagal memuat data</Alert.Title>
                    <Alert.Description>{query.error.message}</Alert.Description>
                </Alert.Content>
                <Button size="sm" isPending={query.isFetching} onPress={() => query.refetch()}>
                    Coba lagi
                </Button>
            </Alert>
        );
    }

    if (!query.data) {
        return (
            <Surface className="flex min-w-[320px] flex-col gap-3 rounded-3xl p-6" variant="default">
                <h3 className="text-base font-semibold text-foreground">Data tidak ditemukan</h3>
                <p className="text-sm text-muted">Persetujuan bupati tidak ditemukan.</p>
            </Surface>
        );
    }

    const { persetujuanBupati } = query.data;
    const isDone = !!persetujuanBupati.isDone;
    const isPenyerahan = persetujuanBupati.alihStatusType === AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA;

    const toggleStatus = () => {
        if (isToggling.current) return;
        isToggling.current = true;
        setIsDone.mutate(!isDone);
    };

    const confirmDetach = () => {
        if (!detachIds.length || isDone || isDetaching.current) return;
        isDetaching.current = true;
        detach.mutate(detachIds);
    };

    return (
        <>
            <Alert status={isDone ? "accent" : "warning"}>
                <Alert.Indicator />
                <Alert.Content>
                    <Alert.Title>Persetujuan Bupati {isDone ? "telah selesai" : "belum selesai"}</Alert.Title>
                </Alert.Content>
                <Button
                    size="sm"
                    isPending={setIsDone.isPending}
                    isDisabled={detach.isPending}
                    onPress={konfirmasiStatus.open}
                >
                    {isDone ? "Batalkan Selesai" : "Set Sudah Selesai"}
                </Button>
            </Alert>

            <div className="flex flex-col gap-4 lg:flex-row">
                <div className="flex min-w-0 flex-1 flex-col gap-4">
                    <AlihStatusPersetujuanBupati query={query} queryKey={queryKey} />
                    {!isPenyerahan && (
                        <>
                            <DetailNodin data={query.data.nodin ?? []} isLoading={query.isLoading} />
                            <DetailBAPenelitian data={query.data.BAPenelitian ?? []} isLoading={query.isLoading} />
                        </>
                    )}
                    <DetailPermohonan
                        data={query.data.permohonan ?? []}
                        isLoading={query.isLoading}
                        action={
                            <Button
                                isIconOnly
                                aria-label="Tambah data"
                                variant="outline"
                                isDisabled={isDone || setIsDone.isPending || query.isFetching}
                                onPress={modalTambah.open}
                            >
                                <PlusIcon />
                            </Button>
                        }
                        rowAction={(row) => (
                            <Button
                                isIconOnly
                                size="sm"
                                variant="danger-soft"
                                aria-label="Lepas data"
                                isDisabled={isDone || setIsDone.isPending || detach.isPending || query.isFetching}
                                onPress={() => {
                                    console.log(row);
                                    setDetachIds([row.id])
                                }}
                            >
                                <UnlinkIcon className="size-4" />
                            </Button>
                        )}
                    />
                    <DetailData data={query.data.data ?? []} isLoading={query.isLoading} />
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <PreviewBerkas
                        title="Berkas Persetujuan Bupati"
                        fileKey={persetujuanBupati.keyBerkas}
                        isLoading={query.isLoading}
                        isError={query.isError}
                        errorMessage={query.error?.message}
                        onRetry={() => query.refetch()}
                        getPreviewUrl={() => actionGetPreviewUrlBerkasAlihStatusPersetujuanBupati(persetujuanId)}
                        getPresignedUrl={() => actionGetPresignedUrlBerkasAlihStatusPersetujuanBupati(persetujuanId)}
                        updateBerkas={(key) => actionUpdateBerkasAlihStatusPersetujuanBupati(persetujuanId, key)}
                        deleteBerkas={() => actionDeleteBerkasAlihStatusPersetujuanBupati(persetujuanId)}
                        onChange={(key, result) =>
                            queryClient.setQueryData<typeof query.data>(queryKey, (old) => {
                                if (!old) return old;
                                return {
                                    ...old,
                                    persetujuanBupati: {
                                        ...old.persetujuanBupati,
                                        keyBerkas: key,
                                        // isDone hanya diubah bila ada hasil dari update (upload)
                                        ...(result ? { isDone: result.isDone } : {}),
                                    },
                                    // tracking baru ditaruh paling depan
                                    tracking: result ? [result.tracking, ...(old.tracking ?? [])] : old.tracking,
                                };
                            })
                        }
                    />
                    <AlihStatusTrackingTimeline
                        sourceType={AlihStatusTrackingSourceType.ALIH_STATUS_PERSETUJUAN_BUPATI}
                        sourceId={persetujuanId}
                        data={query.data.tracking ?? []}
                        isLoading={query.isLoading}
                        queryKey={queryKey}
                    />
                </div>
            </div>

            <ModalTambahData
                persetujuanId={persetujuanId}
                persetujuan={persetujuanBupati}
                isOpen={modalTambah.isOpen && !isDone}
                onOpenChange={modalTambah.setOpen}
                onSuccess={() => queryClient.invalidateQueries({ queryKey })}
            />

            <AlertDialog>
                <AlertDialog.Backdrop
                    isOpen={konfirmasiStatus.isOpen}
                    onOpenChange={(open) => {
                        if (!setIsDone.isPending) konfirmasiStatus.setOpen(open);
                    }}
                >
                    <AlertDialog.Container>
                        <AlertDialog.Dialog className="sm:max-w-[400px]">
                            <AlertDialog.Header>
                                <AlertDialog.Icon status="warning" />
                                <AlertDialog.Heading>
                                    {isDone ? "Batalkan status selesai?" : "Tandai sudah selesai?"}
                                </AlertDialog.Heading>
                            </AlertDialog.Header>
                            <AlertDialog.Body>
                                {isDone
                                    ? "Data akan kembali berstatus belum selesai dan bisa ditambah lagi."
                                    : "Setelah selesai, data tidak bisa ditambah atau dilepas sampai status dibatalkan."}
                            </AlertDialog.Body>
                            <AlertDialog.Footer>
                                <Button
                                    variant="tertiary"
                                    isDisabled={setIsDone.isPending}
                                    onPress={konfirmasiStatus.close}
                                >
                                    Batal
                                </Button>
                                <Button isPending={setIsDone.isPending} onPress={toggleStatus}>
                                    Ya, lanjutkan
                                </Button>
                            </AlertDialog.Footer>
                        </AlertDialog.Dialog>
                    </AlertDialog.Container>
                </AlertDialog.Backdrop>
            </AlertDialog>

            <AlertDialog>
                <AlertDialog.Backdrop
                    isOpen={detachIds.length > 0 && !isDone}
                    onOpenChange={(open) => {
                        if (!open && !detach.isPending) setDetachIds([]);
                    }}
                >
                    <AlertDialog.Container>
                        <AlertDialog.Dialog className="sm:max-w-[400px]">
                            <AlertDialog.Header>
                                <AlertDialog.Icon status="danger" />
                                <AlertDialog.Heading>Lepas data ini?</AlertDialog.Heading>
                            </AlertDialog.Header>
                            <AlertDialog.Body>Data akan dilepas dari persetujuan bupati ini.</AlertDialog.Body>
                            <AlertDialog.Footer>
                                <Button
                                    variant="tertiary"
                                    isDisabled={detach.isPending}
                                    onPress={() => setDetachIds([])}
                                >
                                    Batal
                                </Button>
                                <Button variant="danger" isPending={detach.isPending} onPress={confirmDetach}>
                                    Ya, lepas
                                </Button>
                            </AlertDialog.Footer>
                        </AlertDialog.Dialog>
                    </AlertDialog.Container>
                </AlertDialog.Backdrop>
            </AlertDialog>
        </>
    );
}