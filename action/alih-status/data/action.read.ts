"use server";
import { ActionResponse, handleActionError, OperationalError } from "@/action/actionResponse";
import { AlihStatusDataContract } from "./contract";
import { AlihStatusDataService } from "./service";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";

export async function actionGetListAlihStatusDataByPermohonanId(permohonanId: number): Promise<
    ActionResponse<AlihStatusDataContract.SelectDTO[]>
> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const data = await AlihStatusDataService.getListByPermohonanId(session.user.id, permohonanId);
        return {
            success: true,
            data,
        };
    } catch (err) {
        return handleActionError(err, "actionGetListAlihStatusDataByPermohonanId");
    }
}

export async function actionGetListAlihStatusData(query: AlihStatusDataContract.QueryDTO): Promise<
    ActionResponse<AlihStatusDataContract.SelectDTO[]>
> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const data = await AlihStatusDataService.getListData(session.user.id, query);
        return {
            success: true,
            data,
        };
    } catch (err) {
        return handleActionError(err, "actionGetListAlihStatusData");
    }
}
export async function actionGetListAlihStatusDataWithDetail(tahun: number): Promise<
    ActionResponse<AlihStatusDataContract.SelectWithDetailDTO[]>
> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const data = await AlihStatusDataService.getListDataWithDetail(session.user.id, tahun);
        return {
            success: true,
            data,
        };
    } catch (err) {
        return handleActionError(err, "actionGetListAlihStatusDataWithDetail");
    }
}


export async function actionGetListAlihStatusDataPaged(
    input: AlihStatusDataContract.QueryPagedDTO
): Promise<ActionResponse<AlihStatusDataContract.SelectPagedDTO>> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const query = AlihStatusDataContract.queryPaged.parse(input);
        const data = await AlihStatusDataService.getListPaged(session.user.id, query);
        return { success: true, data };
    } catch (err) {
        return handleActionError(err, "actionGetListAlihStatusDataPaged");
    }
}

export async function actionGetListPairPerangkatDaerahByPersetujuanBupati(persetujuanBupatiIds: number[]): Promise<
    ActionResponse<AlihStatusDataContract.ListPairPerangkatDaerahDTO>
> {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const data = await AlihStatusDataService.getPairPerangkatDaerahByPersetujuanBupati(session.user.id, persetujuanBupatiIds);
        return {
            success: true,
            data,
        };
    } catch (err) {
        return handleActionError(err, "actionGetListPairPerangkatDaerahByPersetujuanBupati");
    }
}