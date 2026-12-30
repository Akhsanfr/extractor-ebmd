"use client";

import { useState } from "react";
import { Button, Chip, Modal } from "@heroui/react";
import { CircleAlert, CircleCheck, Eye, Upload } from "lucide-react";
import { PreviewBerkas } from "@/component/berkas/previewBerkas";
import {
    actionDeleteBerkasAlihStatusSpkmb,
    actionGetPresignedUrlBerkasAlihStatusSpkmb,
    actionGetPreviewUrlBerkasAlihStatusSpkmb,
    actionUpdateBerkasAlihStatusSpkmb,
} from "@/action/alih-status/spkmb/action.berkas"; // sesuaikan nama file action
import { AlihStatusSPKMBContract } from "@/action/alih-status/spkmb/contract";
import { useQueryClient, UseQueryResult } from "@tanstack/react-query";
import { AlihStatusPermohonanContract } from "@/action/alih-status/permohonan/contract";

export function BerkasSPKMB({
    row,
    queryKey
}: {
    row: AlihStatusSPKMBContract.SelectDTO;
    queryKey: unknown[]
}) {
    const [isOpen, setOpen] = useState(false);
    const hasBerkas = Boolean(row.keyBerkas); // sesuaikan nama field key berkas
    const queryClient = useQueryClient()
    return (
        <>
            <div className="flex flex-wrap items-center gap-2">
                <Chip color={hasBerkas ? "success" : "warning"} variant="soft">
                    {hasBerkas ? <CircleCheck className="size-3.5" /> : <CircleAlert className="size-3.5" />}
                    <Chip.Label>{hasBerkas ? "Sudah diunggah" : "Belum diunggah"}</Chip.Label>
                </Chip>
                <Button size="sm" variant={hasBerkas ? "secondary" : "primary"} onPress={() => setOpen(true)}>
                    {hasBerkas ? <Eye /> : <Upload />}
                    {hasBerkas ? "Lihat" : "Unggah"}
                </Button>
            </div>

            <Modal.Backdrop isOpen={isOpen} onOpenChange={setOpen}>
                <Modal.Container size="lg" scroll="inside">
                    <Modal.Dialog>
                        <Modal.CloseTrigger />
                        <Modal.Header>
                            <Modal.Heading>
                                SPKMB #{row.id} - {row.perangkatDaerah}
                            </Modal.Heading>
                        </Modal.Header>
                        <Modal.Body>
                            <PreviewBerkas
                                title="Berkas SPKMB"
                                fileKey={row.keyBerkas}
                                isLoading={false}
                                isError={false}
                                errorMessage={undefined}
                                onRetry={() => { }}
                                getPreviewUrl={() => actionGetPreviewUrlBerkasAlihStatusSpkmb(row.id)}
                                getPresignedUrl={() => actionGetPresignedUrlBerkasAlihStatusSpkmb(row.id)}
                                updateBerkas={(key) => actionUpdateBerkasAlihStatusSpkmb(row.id, key)}
                                deleteBerkas={() => actionDeleteBerkasAlihStatusSpkmb(row.id)}
                                // onChange={(key) => onChange(row.id, key ?? null)}
                                onChange={(key, result) =>
                                    queryClient.setQueryData<AlihStatusPermohonanContract.SelectWithDetailDTO>(
                                        queryKey,
                                        (old) => {
                                            if (!old) return old;
                                            return {
                                                ...old,
                                                spkmb: old.spkmb.map((item) =>
                                                    item.id === row.id
                                                        ? {
                                                            ...item,
                                                            keyBerkas: key ?? null,
                                                            ...(result ? { isDone: true } : {}),
                                                        }
                                                        : item,
                                                ),
                                            };
                                        },
                                    )
                                }
                            />
                        </Modal.Body>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </>
    );
}