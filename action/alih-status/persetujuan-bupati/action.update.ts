"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { ActionResponse, handleActionError, OperationalError } from "@/action/actionResponse";
import { AlihStatusPersetujuanBupatiContract } from "./contract";
import { AlihStatusPersetujuanBupatiService } from "./service";
import { auth } from "@/lib/auth/auth";

export async function actionEditAlihStatusPersetujuanBupati(
    input: AlihStatusPersetujuanBupatiContract.EditDTO,
): Promise<ActionResponse<AlihStatusPersetujuanBupatiContract.SelectDTO>> {

    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const validated = AlihStatusPersetujuanBupatiContract.edit.parse(input);

        const res = await AlihStatusPersetujuanBupatiService.update(validated, session.user.id);

        return {
            success: true,
            data: res,
            message: "Persetujuan bupati alih status berhasil diperbarui.",
        };
    } catch (err) {
        return handleActionError(err, "actionEditAlihStatusPersetujuanBupati");
    }
}
export async function actionEditIsDoneAlihStatusPersetujuanBupati(
    bastId: number,
    isDone: boolean
): Promise<ActionResponse<undefined>> {

    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        await AlihStatusPersetujuanBupatiService.setIsDone(bastId, isDone, session.user.id)
        return {
            success: true,
            data: undefined,
            message: "Persetujuan Bupati alih status berhasil diperbarui.",
        };
    } catch (err) {
        return handleActionError(err, "actionEditIsDoneAlihStatusPersetujuanBupati");
    }
}

export async function actionEditAlihStatusPersetujuanBupatiAttachData(data: AlihStatusPersetujuanBupatiContract.AttachDTO): Promise<ActionResponse<undefined>> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        await AlihStatusPersetujuanBupatiService.attachData(data, session.user.id)
        return {
            success: true,
            data: undefined,
            message: "Permohonan berhasil ditambahkan ke persetujuan bupati alih status.",
        };
    } catch (error) {
        return handleActionError(error, "actionEditAlihStatusPersetujuanBupatiAttachData");
    }
}
export async function actionEditAlihStatusPersetujuanBupatiDetachData(data: AlihStatusPersetujuanBupatiContract.DetachDTO): Promise<ActionResponse<undefined>> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        await AlihStatusPersetujuanBupatiService.detachData(data, session.user.id)
        return {
            success: true,
            data: undefined,
            message: "Permohonan berhasil dihapus dari persetujuan bupati alih status.",
        };
    } catch (error) {
        return handleActionError(error, "actionEditAlihStatusPersetujuanBupatiDetachData");
    }
}
