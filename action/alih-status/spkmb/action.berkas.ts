"use server";
import { headers } from "next/headers";
import { ActionResponse, handleActionError, OperationalError } from "@/action/actionResponse";
import { AlihStatusSpkmbService } from "./service";
import { auth } from "@/lib/auth/auth";
import { AlihStatusSPKMBContract } from "./contract";

export async function actionGetPresignedUrlBerkasAlihStatusSpkmb(
    SpkmbId: number,
): Promise<ActionResponse<{ url: string; key: string }>> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const result = await AlihStatusSpkmbService.generatePresignedUrlBerkas(session.user.id, SpkmbId);
        return {
            success: true,
            data: result,
            message: "URL upload berkas berhasil dibuat.",
        };
    } catch (err) {
        return handleActionError(err, "actionGetPresignedUrlBerkasAlihStatusSpkmb");
    }
}

export async function actionUpdateBerkasAlihStatusSpkmb(
    SpkmbId: number,
    key: string,
): Promise<ActionResponse<undefined>> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const result = await AlihStatusSpkmbService.updateBerkas(session.user.id, SpkmbId, key);
        return {
            success: true,
            data: undefined,
            message: "Berkas berhasil disimpan.",
        };
    } catch (err) {
        return handleActionError(err, "actionUpdateBerkasAlihStatusSpkmb");
    }
}

export async function actionGetPreviewUrlBerkasAlihStatusSpkmb(
    SpkmbId: number,
): Promise<ActionResponse<string>> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const result = await AlihStatusSpkmbService.getPreviewUrlBerkas(session.user.id, SpkmbId);
        return {
            success: true,
            data: result,
            message: "URL preview berkas berhasil dibuat.",
        };
    } catch (err) {
        return handleActionError(err, "actionGetPreviewUrlBerkasAlihStatusSpkmb");
    }
}

export async function actionDeleteBerkasAlihStatusSpkmb(
    SpkmbId: number,
): Promise<ActionResponse<void>> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        await AlihStatusSpkmbService.deleteBerkas(session.user.id, SpkmbId);
        return {
            success: true,
            data: undefined,
            message: "Berkas berhasil dihapus.",
        };
    } catch (err) {
        return handleActionError(err, "actionDeleteBerkasAlihStatusSpkmb");
    }
}