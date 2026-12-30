"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { ActionResponse, handleActionError, OperationalError } from "@/action/actionResponse";

import { auth } from "@/lib/auth/auth";
import { AlihStatusReportPairContract } from "./contract";
import { AlihStatusReportPairService } from "./service";

export async function actionGetAlihStatusReportPair(
    input: AlihStatusReportPairContract.QueryDTO
): Promise<ActionResponse<AlihStatusReportPairContract.SelectDTO[]>> {

    try {
        // const session = await auth.api.getSession({ headers: await headers() });
        // if (!session) throw new OperationalError("Maaf, Kamu harus login dahulu.");
        const validated = AlihStatusReportPairContract.query.parse(input);

        const data = await AlihStatusReportPairService.getData(validated);
        return {
            success: true,
            data,
            message: "Data alih status berhasil diperbarui.",
        };
    } catch (err) {
        return handleActionError(err, "actionEditAlihStatusData");
    }
}