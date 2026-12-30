import { DbOrTx } from "@/action/baseDbOrTx";
import { AlihStatusReportDetailContract } from "./contract";
import { AlihStatusReportDetailRepository } from "./repository";
import { verifyPermissions } from "@/lib/auth/auth";
import { db } from "@/drizzle";

export const AlihStatusReportDetailService = {
    async find(query: AlihStatusReportDetailContract.QueryDTO): Promise<AlihStatusReportDetailContract.SelectDTO[]> {
        // await verifyPermissions(userId, {
        //     "alih-status": ["read"]
        // });
        const rows = await AlihStatusReportDetailRepository.find(db, query);
        // Map menjaga urutan dari query
        const groups = new Map<
            AlihStatusReportDetailContract.SelectDTO["dokumenId"],
            AlihStatusReportDetailContract.SelectDTO
        >();

        for (const { dokumenId, nomor, tanggal, ...item } of rows) {
            let group = groups.get(dokumenId);
            if (!group) {
                group = { dokumenId, nomor, tanggal, total: 0, nilaiPerolehan: 0, items: [] };
                groups.set(dokumenId, group);
            }

            const nilaiPerolehan = Number(item.nilaiPerolehan ?? 0);
            group.items.push({ ...item, nilaiPerolehan });
            group.total += 1;
            group.nilaiPerolehan += nilaiPerolehan;
        }

        return [...groups.values()];
    },
};