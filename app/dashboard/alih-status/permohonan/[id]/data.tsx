"use client";
import { useMemo, useState } from "react";
import {
    Button,
    Label,
    Modal,
    Alert,
    Table,
    toast,
    useOverlayState,
    ButtonGroup,
    ButtonGroupSeparator,
} from "@heroui/react";
import { useMutation, useQueryClient, UseQueryResult } from "@tanstack/react-query";
import { Edit, Import, Plus, Trash } from "lucide-react";
import { actionCreateAlihStatusData, actionImportAlihStatusData } from "@/action/alih-status/data/action.create";
import { actionEditAlihStatusData } from "@/action/alih-status/data/action.update";
import { actionDeleteAlihStatusData } from "@/action/alih-status/data/action.delete";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import { AlihStatusDataFormat } from "@/action/alih-status/data/format";
import ImportExcel from "@/component/import";
import { AlihStatusTabelData } from "../../_component/data/tableData";
import { EntityFormModal } from "../../_component/entityFormModal";
import {
    ALIH_STATUS_DATA_FORM_BODY_CLASS,
    AlihStatusDataFormFields,
    getAlihStatusDataDefaultValues,
} from "../../_component/data/dataFormFields";
import { AlihStatusPermohonanContract } from "@/action/alih-status/permohonan/contract";

function getErrorMessage(error: unknown, fallback = "Terjadi kesalahan"): string {
    return error instanceof Error ? error.message : fallback;
}

export default function AlihStatusData({
    permohonanId,
    tahun,
    query,
    queryKey,
}: {
    permohonanId: number;
    tahun: number | undefined;
    query: UseQueryResult<AlihStatusPermohonanContract.SelectWithDetailDTO>;
    queryKey: unknown[];
}) {
    const queryClient = useQueryClient();

    // Sumber data tunggal: list "data BMD" diambil dari query detail permohonan yang sama
    // dipakai oleh AlihStatusPermohonan & AlihStatusSpkmb. Tidak fetch terpisah lagi.
    const data = useMemo(() => query.data?.data ?? [], [query.data]);

    const [formTarget, setFormTarget] = useState<AlihStatusDataContract.SelectDTO | null | undefined>(undefined);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const onSuccessMutation = async (result: unknown) => {
        try {
            const parsed = AlihStatusDataContract.select.parse(result);

            queryClient.setQueryData(queryKey, (old: AlihStatusPermohonanContract.SelectWithDetailDTO) => {
                if (!old) return old;

                const existingIndex = old.data.findIndex((item) => item.id === parsed.id);
                const nextData =
                    existingIndex === -1
                        ? [...old.data, parsed]
                        : old.data.map((item) => (item.id === parsed.id ? parsed : item));

                return { ...old, data: nextData };
            });
        } catch (error: any) {
            toast.danger("Gagal menampilkan data terbaru. Muat ulang halaman ini.", { description: error.message });
        }
    };

    const handleDelete = async (id: number) => {
        setDeletingId(id);
        try {
            const result = await actionDeleteAlihStatusData({ id });
            if (!result.success) throw result.error;

            queryClient.setQueryData(queryKey, (old: AlihStatusPermohonanContract.SelectWithDetailDTO) => {
                if (!old) return old;
                return { ...old, data: old.data.filter((item) => item.id !== id) };
            });

            toast.success("Data Alih Status berhasil dihapus");
        } catch (error) {
            toast.danger("Gagal menghapus data alih status", {
                description: getErrorMessage(error),
            });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <>
            {tahun === undefined && (
                <Alert status="warning">
                    <Alert.Indicator />
                    <Alert.Content>
                        <Alert.Title>Tahun belum ditentukan</Alert.Title>
                        <Alert.Description>
                            Tahun permohonan belum terisi, jadi import data BMD belum bisa dilakukan.
                            Lengkapi tahun pada data permohonan terlebih dahulu.
                        </Alert.Description>
                    </Alert.Content>
                </Alert>
            )}
            <div className="flex justify-between items-center">
                <Label>Data BMD Alih Status</Label>
                <ButtonGroup>
                    <DataImportModal tahun={tahun} permohonanId={permohonanId} queryKey={queryKey} />
                    <Button variant="secondary" onPress={() => setFormTarget(null)}>
                        <ButtonGroupSeparator />
                        <Plus />
                    </Button>
                </ButtonGroup>
            </div>

            <AlihStatusTabelData
                isLoading={query.isLoading}
                data={data}
                bodyAction={(e) => {
                    const { item } = e;
                    const isDeletingThis = deletingId === item.id;
                    return (
                        <Table.Cell>
                            <ButtonGroup>
                                <Button variant="secondary" size="sm" onPress={() => setFormTarget(item)}>
                                    <Edit />
                                </Button>
                                <Button
                                    size="sm"
                                    variant="danger-soft"
                                    isDisabled={isDeletingThis}
                                    onPress={() => handleDelete(item.id)}
                                >
                                    <Trash />
                                </Button>
                            </ButtonGroup>
                        </Table.Cell>
                    );
                }}
                headerAction={<Table.Column className="flex gap-2">Aksi</Table.Column>}
            />

            {formTarget !== undefined && (
                <EntityFormModal<AlihStatusDataContract.CreateDTO>
                    target={formTarget as (AlihStatusDataContract.CreateDTO & { id: number }) | null}
                    defaultValues={getAlihStatusDataDefaultValues(formTarget, permohonanId)}
                    fixedValues={{ permohonanId }}
                    schema={AlihStatusDataContract.create}
                    createAction={actionCreateAlihStatusData}
                    editAction={actionEditAlihStatusData}
                    label="Data Master"
                    containerSize="lg"
                    bodyClassName={ALIH_STATUS_DATA_FORM_BODY_CLASS}
                    onClose={async () => {
                        setFormTarget(undefined);
                    }}
                    onSuccess={onSuccessMutation}
                >
                    {(form) => <AlihStatusDataFormFields form={form} />}
                </EntityFormModal>
            )}
        </>
    );
}

function DataImportModal({
    permohonanId,
    tahun,
    queryKey,
}: {
    permohonanId: number;
    tahun: number | undefined;
    queryKey: unknown[];
}) {
    const queryClient = useQueryClient();
    const modal = useOverlayState();
    const [previewData, setPreviewData] = useState<AlihStatusDataContract.ImportItemDTO>([]);
    const [file, setFile] = useState<File | null>(null);
    const importMutation = useMutation({
        mutationFn: async () => {
            if (!file) {
                throw new Error("Berkas belum dipilih");
            }
            if (tahun === undefined) {
                throw new Error("Tahun belum ditentukan");
            }
            const res = await actionImportAlihStatusData({
                data: file,
                permohonanId,
                tahun,
            });
            // Lempar di mutationFn supaya masuk ke onError (sebelumnya throw di onSuccess
            // tidak ditangkap oleh onError).
            if (!res.success) throw res.error;
            return res;
        },
        onSuccess: async () => {
            toast.success(`${previewData.length} baris berhasil diimport`);
            // Import bisa insert banyak baris sekaligus — lebih aman refetch
            // query utama daripada mencoba merge manual ke cache.
            await queryClient.invalidateQueries({ queryKey });
            handleModalOpenChange(false);
        },
        onError: (error: unknown) => {
            toast.danger("Gagal import", { description: getErrorMessage(error) });
        },
    });

    const resetImportState = () => {
        setPreviewData([]);
        setFile(null);
    };

    const handleModalOpenChange = (open: boolean) => {
        modal.setOpen(open);
        if (!open) resetImportState();
    };

    const previewRows = previewData.map((item, key) => ({
        ...item,
        id: key,
        permohonanId: key,
        perangkatDaerahAsal: "",
        masterId: 0,
        tahun: tahun ?? 0,
    }));

    return (
        <>
            <Button variant="secondary" onPress={() => handleModalOpenChange(true)}>
                <Import />
            </Button>
            <Modal isOpen={modal.isOpen} onOpenChange={handleModalOpenChange}>
                <Modal.Backdrop>
                    <Modal.Container size={previewData.length > 0 ? "cover" : "sm"}>
                        <Modal.Dialog>
                            <Modal.Header>
                                <Modal.Heading>Import data</Modal.Heading>
                            </Modal.Header>
                            <Modal.Body>
                                <div className="flex flex-col gap-4">
                                    {previewData.length === 0 ? (
                                        <div className="flex flex-col gap-1">
                                            <Label>File Excel</Label>
                                            <ImportExcel
                                                validation={AlihStatusDataContract.importItem}
                                                format={AlihStatusDataFormat.import}
                                                onSuccess={(rows, importedFile) => {
                                                    setPreviewData(rows);
                                                    setFile(importedFile);
                                                    toast.success(`${rows.length} baris siap diimport`);
                                                }}
                                                sheetName="Alih Status"
                                            />
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-1">
                                            <Label>Preview {previewData.length} baris</Label>
                                            <AlihStatusTabelData isLoading={false} data={previewRows} />
                                        </div>
                                    )}
                                </div>
                            </Modal.Body>
                            <Modal.Footer>
                                <Button variant="ghost" onPress={() => handleModalOpenChange(false)}>
                                    Batal
                                </Button>
                                {previewData.length > 0 && (
                                    <Button variant="ghost" onPress={resetImportState}>
                                        Ulangi
                                    </Button>
                                )}
                                <Button
                                    isDisabled={importMutation.isPending || previewData.length === 0}
                                    onPress={() => importMutation.mutate()}
                                >
                                    {importMutation.isPending ? "Menyimpan..." : "Simpan"}
                                </Button>
                            </Modal.Footer>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>
        </>
    );
}