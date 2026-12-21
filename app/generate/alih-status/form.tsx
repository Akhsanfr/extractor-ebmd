"use client";
import { Button, Modal } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import {
    ALIH_STATUS_DATA_FORM_BODY_CLASS,
    AlihStatusDataFormFields,
    AlihStatusDataFormValues,
    getAlihStatusDataDefaultValues,
} from "@/app/dashboard/alih-status/_component/data/dataFormFields";

/**
 * Modal form data BMD tanpa server action: hasil submit dikembalikan lewat
 * onSubmit (dipakai halaman generate surat yang menyimpan data di browser).
 * `target` null = tambah baru, objek = edit.
 */
export function LocalDataFormModal({
    target,
    onClose,
    onSubmit,
}: {
    target: AlihStatusDataContract.SelectDTO | null;
    onClose: () => void;
    onSubmit: (values: AlihStatusDataFormValues) => void;
}) {
    const form = useForm<AlihStatusDataFormValues>({
        resolver: zodResolver(AlihStatusDataContract.create as any) as any,
        defaultValues: getAlihStatusDataDefaultValues(target, 0),
    });

    const submit = form.handleSubmit((values) => {
        onSubmit(values);
        onClose();
    });

    return (
        <Modal isOpen onOpenChange={(open) => !open && onClose()}>
            <Modal.Backdrop>
                <Modal.Container size="lg">
                    <Modal.Dialog>
                        <Modal.Header>
                            <Modal.Heading>{target ? "Edit" : "Tambah"} Data BMD</Modal.Heading>
                        </Modal.Header>
                        <Modal.Body>
                            <form onSubmit={submit} className={ALIH_STATUS_DATA_FORM_BODY_CLASS}>
                                <AlihStatusDataFormFields form={form} />
                            </form>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="ghost" onPress={onClose}>
                                Batal
                            </Button>
                            <Button onPress={() => submit()}>Simpan</Button>
                        </Modal.Footer>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </Modal>
    );
}