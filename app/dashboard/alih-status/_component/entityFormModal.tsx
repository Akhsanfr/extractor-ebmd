"use client";

import { ReactNode, ComponentProps, useEffect, useRef, useState } from "react";
import { useForm, UseFormReturn, FieldValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ZodType } from "zod";
import { Modal, Button, Spinner, toast } from "@heroui/react";
import { OperationalError } from "@/action/actionResponse";

function getErrorMessage(error: any, fallback = "Terjadi kesalahan"): string {
    console.log("error", error)
    return error?.message ?? fallback;
}

type ActionResponse<T> =
    | { success: true; data: T; message?: string }
    | { success: false; error: unknown };

type FormModalState = {
    /** Data awal / opsi masih dimuat. */
    isLoading: boolean;
    /** Sedang menyimpan (termasuk menunggu onSuccess & onClose). */
    isPending: boolean;
};

/**
 * Generic create/edit modal shell.
 *
 * This component owns: form state (react-hook-form + zod), the create/edit
 * submit branch, loading/pending states, toast feedback, and modal chrome
 * (header/body/footer, open/close). It deliberately knows nothing about which
 * fields exist — the caller supplies field markup via `children`, a
 * render-prop that receives the live `form` instance, so any future entity
 * (surat, aset, pegawai, ...) can reuse this shell with a completely
 * different set of fields without touching this file.
 *
 * Usage:
 *   <EntityFormModal<MyContract.CreateDTO>
 *     target={editTarget}
 *     defaultValues={{ ... }}
 *     fixedValues={{ groupId }}   // values the form can't override
 *     schema={MyContract.create}
 *     createAction={actionCreate}
 *     editAction={actionEdit}
 *     isLoading={query.isLoading} // optional
 *     ...
 *   >
 *     {(form, { isPending }) => (
 *       <>
 *         <TextFormField control={form.control} errors={form.formState.errors} name="fieldA" label="Field A" />
 *         <MyCustomPicker control={form.control} name="fieldB" isDisabled={isPending} />
 *       </>
 *     )}
 *   </EntityFormModal>
 */
export function EntityFormModal<TValues extends FieldValues>({
    target,
    defaultValues,
    fixedValues,
    schema,
    createAction,
    editAction,
    label,
    onSuccess,
    onClose,
    children,
    containerSize,
    bodyClassName = "flex flex-col gap-4",
    formatValue,
    isLoading = false,
}: {
    /** null = create mode. An object (must include `id`) = edit mode. */
    target: (TValues & { id: number }) | null;
    /** Initial values for the editable fields. */
    defaultValues: TValues;
    /**
     * Values injected from context (e.g. `groupId`) that are never rendered
     * as an editable field. Applied both as part of the initial values and
     * re-applied at submit time, so a stale or tampered form value can never
     * override them.
     */
    fixedValues?: Partial<TValues>;
    schema: ZodType<TValues>;
    createAction: (values: TValues) => Promise<ActionResponse<unknown>>;
    editAction: (values: TValues & { id: number }) => Promise<ActionResponse<unknown>>;
    label: string;
    onClose: () => void | Promise<void>;
    /** Field markup. Receives the form instance and the loading/pending state. */
    children: (form: UseFormReturn<TValues>, state: FormModalState) => ReactNode;
    /** `Modal.Container` size — e.g. "sm" | "lg" | "cover". Forms with many fields want "lg". */
    containerSize?: ComponentProps<typeof Modal.Container>["size"];
    /**
     * ClassName for `Modal.Body`. Defaults to a single-column stack; pass a
     * grid class (e.g. "grid grid-cols-12 gap-2") for forms whose fields
     * need to lay out side by side.
     */
    bodyClassName?: string;
    onSuccess?: (data: unknown) => Promise<void>;
    formatValue?: (data: TValues) => TValues;
    /** True selama data yang dibutuhkan form masih di-fetch. */
    isLoading?: boolean;
}) {
    const isEdit = target !== null;

    const buildValues = () => ({
        ...defaultValues,
        ...(target ?? {}),
        ...fixedValues,
    }) as never;

    const form = useForm<TValues>({
        resolver: zodResolver(schema as any),
        defaultValues: buildValues(),
    });

    // defaultValues hanya dibaca saat mount, jadi isi ulang form
    // begitu data yang di-fetch sudah tersedia.
    const wasLoading = useRef(isLoading);
    useEffect(() => {
        if (wasLoading.current && !isLoading) form.reset(buildValues());
        wasLoading.current = isLoading;
    }, [isLoading]);

    const [isClosing, setIsClosing] = useState(false);
    // Ref berubah seketika (tidak menunggu re-render), untuk menahan submit ganda.
    const submitLock = useRef(false);

    const { isSubmitting } = form.formState;
    const isPending = isSubmitting || isClosing;

    const handleClose = async () => {
        if (submitLock.current) return;
        setIsClosing(true);
        try {
            await onClose();
        } finally {
            setIsClosing(false);
        }
    };

    const onSubmit = async (values: TValues) => {
        if (submitLock.current) return;
        submitLock.current = true;

        try {
            let data: unknown;

            try {
                const merged = {
                    ...values,
                    ...fixedValues,
                } as TValues;

                const payload = formatValue ? formatValue(merged) : merged;

                const result = isEdit
                    ? await editAction({ ...payload, id: target.id })
                    : await createAction(payload);

                if (!result.success) throw result.error;
                data = result.data;
                toast.success(label + (isEdit ? " berhasil diupdate" : " berhasil ditambahkan"), {
                    description: result.message,
                });
            } catch (error) {
                toast.danger(label + (isEdit ? " gagal diupdate" : " gagal ditambahkan"), { description: getErrorMessage(error) });
                return;
            }

            // Data sudah tersimpan: error di sini bukan berarti simpan gagal.
            try {
                await onSuccess?.(data);
            } catch (error) {
                toast.danger("Data tersimpan, tetapi gagal memperbarui tampilan", { description: getErrorMessage(error) });
            }
            await onClose();
        } finally {
            submitLock.current = false;
        }
    };

    const onError = (formErrors: unknown) => {
        toast.danger("Gagal submit form", { description: JSON.stringify(formErrors) });
    };

    return (
        <Modal isOpen onOpenChange={(open) => !open && handleClose()}>
            <Modal.Backdrop isDismissable={!isPending} isKeyboardDismissDisabled={isPending}>
                <Modal.Container size={containerSize}>
                    <Modal.Dialog>
                        <form onSubmit={form.handleSubmit(onSubmit, onError)} noValidate aria-busy={isLoading || isPending}>
                            <Modal.CloseTrigger onPress={handleClose} isDisabled={isPending} />
                            <Modal.Header>
                                <Modal.Heading>{label + (isEdit ? " Edit" : " Tambah")}</Modal.Heading>
                            </Modal.Header>
                            <Modal.Body className={isLoading ? "flex justify-center items-center py-10" : bodyClassName}>
                                {isLoading ? (
                                    <Spinner aria-label="Memuat data" />
                                ) : (
                                    // "contents" menjaga layout flex/grid milik Modal.Body
                                    <fieldset disabled={isPending} className="contents">
                                        {children(form, { isLoading, isPending })}
                                    </fieldset>
                                )}
                            </Modal.Body>
                            <Modal.Footer>
                                <Button onPress={handleClose} isDisabled={isPending}>
                                    Batal
                                </Button>
                                <Button type="submit" isPending={isSubmitting} isDisabled={isLoading || isClosing}>
                                    {({ isPending }) => (
                                        <>
                                            {isPending && <Spinner color="current" size="sm" />}
                                            {isPending ? "Menyimpan..." : "Simpan"}
                                        </>
                                    )}
                                </Button>
                            </Modal.Footer>
                        </form>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </Modal>
    );
}