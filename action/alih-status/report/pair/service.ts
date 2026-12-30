import { db } from "@/drizzle";
import { verifyPermissions } from "@/lib/auth/auth";
import { AlihStatusReportPairContract } from "./contract";
import { AlihStatusReportPairRepository } from "./repository";

export const AlihStatusReportPairService = {
    async getData(query: AlihStatusReportPairContract.QueryDTO): Promise<AlihStatusReportPairContract.SelectDTO[]> {
        // await verifyPermissions(userId, {
        //     "alih-status": ["read"]
        // });
        return AlihStatusReportPairRepository.find(db, query);
    },
};
