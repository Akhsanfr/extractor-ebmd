import { alihStatusDataTable } from "@/drizzle/schema";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod";
z.config(z.locales.id());
const item = createSelectSchema(alihStatusDataTable)
    .pick({
        id: true,
        kodeBarang: true,
        namaBarangKategori: true,
        kodeRegister: true,
        tahunPerolehan: true,
        nilaiPerolehan: true,
    })
    .extend({ nilaiPerolehan: z.number() });

const dokumen = z.object({
    dokumenId: z.number().nullable(),
    nomor: z.string().nullable(),
    tanggal: z.string().nullable(),
});

export const AlihStatusReportDetailContract = {
    query: z.object({
        type: z.enum(["from", "to"]),
        perangkatDaerah: z.string().min(1),
        lawan: z.string().min(1),
        tahun: z.coerce.number().int().optional(),
    }),
    row: item.extend(dokumen.shape),
    select: dokumen.extend({
        total: z.number(),
        nilaiPerolehan: z.number(),
        items: z.array(item),
    }),
};

export namespace AlihStatusReportDetailContract {
    export type QueryDTO = z.infer<typeof AlihStatusReportDetailContract.query>;
    export type RowDTO = z.infer<typeof AlihStatusReportDetailContract.row>;
    export type SelectDTO = z.infer<typeof AlihStatusReportDetailContract.select>;
}