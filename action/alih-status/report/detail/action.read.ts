"use server";


import { ActionResponse, handleActionError, OperationalError } from "@/action/actionResponse";
import { AlihStatusReportDetailContract } from "./contract";
import { AlihStatusReportDetailService } from "./service";
import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";

export async function actionGetAlihStatusReportPairDetail(
    query: AlihStatusReportDetailContract.QueryDTO,
): Promise<ActionResponse<AlihStatusReportDetailContract.SelectDTO[]>> {
    try {
        // const session = await auth.api.getSession({ headers: await headers() });
        // if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const validated = AlihStatusReportDetailContract.query.parse(query);

        const data = await AlihStatusReportDetailService.find(validated);
        return { success: true, data };
    } catch (err) {
        return handleActionError(err, "actionGetAlihStatusReportPairDetail");
    }
}