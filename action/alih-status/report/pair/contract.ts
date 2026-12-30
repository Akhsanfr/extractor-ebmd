import { z } from "zod";
z.config(z.locales.id());

const baseSelect = {
    perangkatDaerah: z.string(),
    nilaiPerolehan: z.number(),
    total: z.number(),
};

// Pasangan antar OPD
export const AlihStatusReportPairContract = {
    query: z.object({
        tahun: z.number().optional(),
        type: z.enum(["from", "to"]),
    }),
    select: z.object({
        ...baseSelect,
        pair: z.array(z.object(baseSelect)),
    }),
};

export namespace AlihStatusReportPairContract {
    export type QueryDTO = z.infer<typeof AlihStatusReportPairContract.query>;
    export type SelectDTO = z.infer<typeof AlihStatusReportPairContract.select>;
}