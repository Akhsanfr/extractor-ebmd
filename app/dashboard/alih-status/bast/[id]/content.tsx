"use client"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, toast } from "@heroui/react";
import AlihStatusBAST from "./bast";
import { actionGetListBASTWithDetail } from "@/action/alih-status/bast/action.read";
import {
    actionDeleteBerkasAlihStatusBAST,
    actionGetPresignedUrlBerkasAlihStatusBAST,
    actionGetPreviewUrlBerkasAlihStatusBAST,
    actionUpdateBerkasAlihStatusBAST,
} from "@/action/alih-status/bast/action.berkas";
import DetailPersetujuanBupati from "../../_component/persetujuanBupati";
import DetailNodin from "../../_component/nodin";
import DetailBAPenelitian from "../../_component/baPenelitian";
import DetailPermohonan from "../../_component/permohonan";
import DetailData from "../../_component/data";
import AlihStatusTrackingTimeline from "../../_component/tracking";
import { PreviewBerkas } from "@/component/berkas/previewBerkas";
import { AlihStatusTrackingSourceType } from "@/enum/alihStatus";
import { actionEditIsDoneAlihStatusBAST } from "@/action/alih-status/bast/action.update";
import { AlihStatusBASTContract } from "@/action/alih-status/bast/contract";


export default function Content({ bastId }: { bastId: number }) {
    const queryKey = ["alih-status", "bast", bastId]
    const query = useQuery({
        queryKey,
        queryFn: async () => {
            const res = await actionGetListBASTWithDetail(bastId)
            if (!res.success) throw res.error
            return res.data
        }
    })
    const queryClient = useQueryClient()

    const setIsDone = useMutation({
        mutationFn: async (isDone: boolean) => {
            const res = await actionEditIsDoneAlihStatusBAST(bastId, isDone);
            if (!res.success) {
                throw new Error(
                    typeof res.error === "string" ? res.error : "Gagal mengubah status data",
                );
            }
            return isDone;
        },
        onSuccess: (isDone) => {
            queryClient.setQueryData(
                queryKey,
                (old: AlihStatusBASTContract.SelectWithDetailDTO | undefined) =>
                    old ? { ...old, bast: { ...old.bast, isDone } } : old,
            );
            // opsional, agar sinkron dengan server:
            // queryClient.invalidateQueries({ queryKey });
        },
        onError: (error) => {
            toast.danger(error.message || "Gagal mengubah status data");
        },
    });

    const isDone = !!query.data?.bast.isDone;

    return <>
        <Alert status={isDone ? "accent" : "warning"}>
            <Alert.Indicator />
            <Alert.Content>
                <Alert.Title>
                    BAST {isDone ? "telah selesai" : "belum selesai"}
                </Alert.Title>
            </Alert.Content>
            <Button
                size="sm"
                isPending={setIsDone.isPending}
                onPress={() => setIsDone.mutate(!isDone)}
            >
                {isDone ? "Batalkan Selesai" : "Set Sudah Selesai"}
            </Button>
        </Alert>
        <div className="flex gap-4">
            <div className="flex flex-col gap-4">
                <AlihStatusBAST query={query} queryKey={queryKey} />
                <DetailPersetujuanBupati
                    data={query.data?.persetujuanBupati ?? []}
                    isLoading={query.isLoading}
                />
                <DetailNodin
                    data={query.data?.nodin ?? []}
                    isLoading={query.isLoading}
                />
                <DetailBAPenelitian
                    data={query.data?.BAPenelitian ?? []}
                    isLoading={query.isLoading}
                />
                <DetailPermohonan
                    data={query.data?.permohonan ?? []}
                    isLoading={query.isLoading}
                />
                <DetailData
                    data={query.data?.data ?? []}
                    isLoading={query.isLoading}
                />
            </div>
            <div className="flex flex-col gap-4">
                <PreviewBerkas
                    title="Berkas BAST"
                    fileKey={query.data?.bast.keyBerkas}
                    isLoading={query.isLoading}
                    isError={query.isError}
                    errorMessage={query.error?.message}
                    onRetry={() => query.refetch()}
                    getPreviewUrl={() => actionGetPreviewUrlBerkasAlihStatusBAST(bastId)}
                    getPresignedUrl={() => actionGetPresignedUrlBerkasAlihStatusBAST(bastId)}
                    updateBerkas={(key) => actionUpdateBerkasAlihStatusBAST(bastId, key)}
                    deleteBerkas={() => actionDeleteBerkasAlihStatusBAST(bastId)}
                    onChange={(key, result) =>
                        queryClient.setQueryData<typeof query.data>(queryKey, (old) => {
                            if (!old) return old
                            return {
                                ...old,
                                bast: {
                                    ...old.bast,
                                    keyBerkas: key,
                                    // isDone hanya diubah bila ada hasil dari update (upload)
                                    ...(result ? { isDone: result.isDone } : {}),
                                },
                                // tracking baru ditaruh paling depan
                                tracking: result
                                    ? [result.tracking, ...(old.tracking ?? [])]
                                    : old.tracking,
                            }
                        })
                    }
                />
                <AlihStatusTrackingTimeline
                    sourceType={AlihStatusTrackingSourceType.ALIH_STATUS_BAST}
                    sourceId={bastId}
                    data={query.data?.tracking ?? []}
                    isLoading={query.isLoading}
                    queryKey={queryKey}
                />
            </div>
        </div>
    </>
}