"use client"

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button, Modal, toast } from "@heroui/react";
import { ArrowLeft, ArrowRight, PlusIcon } from "lucide-react";

import { actionEditAlihStatusPersetujuanBupatiAttachData } from "@/action/alih-status/persetujuan-bupati/action.update";
import { AlihStatusPersetujuanBupatiContract } from "@/action/alih-status/persetujuan-bupati/contract";
import { AlihStatusType } from "@/enum/alihStatus";
import ListAvailablePermohonan from "../ListAvailablePermohonan";
// ASUMSI: komponen pilihan nodin dengan props sama seperti ListAvailablePermohonan
import ListAvailableNodin from "../ListAvailableNodin";
import ListAvailableData from "../../_component/listAvailableData/listAvailableData";

type Persetujuan = AlihStatusPersetujuanBupatiContract.SelectWithDetailDTO["persetujuanBupati"];

interface Props {
    persetujuanId: number;
    persetujuan: Persetujuan;
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    onSuccess: () => Promise<unknown>;
}

export default function ModalTambahData({
    persetujuanId,
    persetujuan,
    isOpen,
    onOpenChange,
    onSuccess,
}: Props) {
    // Kunci sinkron: isPending baru berubah setelah render berikutnya
    const isSubmitting = useRef(false);

    const attachData = useMutation({
        mutationFn: async (dataIds: number[]) => {
            const res = await actionEditAlihStatusPersetujuanBupatiAttachData({ persetujuanId, dataIds });
            if (!res.success) {
                throw new Error(typeof res.error === "string" ? res.error : "Gagal menambahkan data");
            }
            return dataIds.length;
        },
        onSuccess: async (jumlah) => {
            toast.success(`${jumlah} data berhasil ditambahkan`);
            onOpenChange(false);
            await onSuccess();
        },
        onError: (error) => {
            toast.danger(error.message || "Gagal menambahkan data");
        },
        onSettled: () => {
            isSubmitting.current = false;
        },
    });

    const submit = (dataIds: number[]) => {
        if (isSubmitting.current) return;
        if (dataIds.length === 0) {
            toast.warning("Pilih minimal satu data");
            return;
        }
        isSubmitting.current = true;
        attachData.mutate([...new Set(dataIds)]);
    };

    const isPending = attachData.isPending;
    const isPenyerahan = persetujuan.alihStatusType === AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA;

    return (
        <Modal>
            <Modal.Backdrop
                isOpen={isOpen}
                onOpenChange={(open) => {
                    if (!isPending) onOpenChange(open);
                }}
                isDismissable={!isPending}
                isKeyboardDismissDisabled={isPending}
            >
                <Modal.Container size="cover">
                    <Modal.Dialog>
                        {!isPending && <Modal.CloseTrigger />}
                        <Modal.Header>
                            <Modal.Icon className="bg-default text-foreground">
                                <PlusIcon />
                            </Modal.Icon>
                            <Modal.Heading>
                                Tambah Data dari {isPenyerahan ? "Permohonan" : "Nota Dinas"}
                            </Modal.Heading>
                        </Modal.Header>
                        {/* State pilihan ada di sini, jadi otomatis reset saat modal ditutup */}
                        <FormTambahData persetujuan={persetujuan} isPending={isPending} onSubmit={submit} />
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </Modal>
    );
}

function FormTambahData({
    persetujuan,
    isPending,
    onSubmit,
}: {
    persetujuan: Persetujuan;
    isPending: boolean;
    onSubmit: (dataIds: number[]) => void;
}) {
    const [step, setStep] = useState<"source" | "data">("source");
    const [sourceIds, setSourceIds] = useState<number[]>([]);
    const [dataIds, setDataIds] = useState<number[]>([]);

    const isPenyerahan = persetujuan.alihStatusType === AlihStatusType.PENYERAHAN_KEPADA_PENGELOLA;
    const SourceList = isPenyerahan ? ListAvailablePermohonan : ListAvailableNodin;

    const next = () => {
        if (sourceIds.length === 0) {
            toast.warning(`Pilih minimal satu ${isPenyerahan ? "permohonan" : "nota dinas"}`);
            return;
        }
        setStep("data");
    };

    const back = () => {
        // ListAvailableData di-unmount, jadi pilihannya ikut dikosongkan
        setDataIds([]);
        setStep("source");
    };

    return (
        <>
            <Modal.Body>
                {/* Tetap ter-mount agar pilihan tidak hilang saat "Kembali" */}
                <div hidden={step !== "source"}>
                    <SourceList
                        tahun={persetujuan.tahun}
                        onChange={(ids) => {
                            setSourceIds(ids);
                            setDataIds([]);
                        }}
                    />
                </div>
                {step === "data" && (
                    // inert: pilihan tidak bisa diubah selama proses simpan
                    <div inert={isPending}>
                        <ListAvailableData
                            column={isPenyerahan ? "permohonanId" : "nodinId"}
                            values={sourceIds}
                            onChange={(rows) => setDataIds(rows.map((row) => row.id))}
                        />
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer>
                {step === "source" ? (
                    <Button isDisabled={sourceIds.length === 0} onPress={next}>
                        Selanjutnya
                        <ArrowRight />
                    </Button>
                ) : (
                    <>
                        <Button variant="outline" isDisabled={isPending} onPress={back}>
                            <ArrowLeft />
                            Kembali
                        </Button>
                        <Button
                            isDisabled={dataIds.length === 0}
                            isPending={isPending}
                            onPress={() => onSubmit(dataIds)}
                        >
                            {isPending ? "Menyimpan..." : `Tambah (${dataIds.length})`}
                        </Button>
                    </>
                )}
            </Modal.Footer>
        </>
    );
}