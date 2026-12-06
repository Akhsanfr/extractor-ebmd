import { alihStatusPermohonanTable } from "@/drizzle/schema";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { AlihStatusDataContract } from "../data/contract";
import { AlihStatusSPKMBContract } from "../spkmb/contract";
import { AlihStatusType } from "@/enum/alihStatus";
import { AlihStatusTrackingContract } from "../tracking/contract";

export const AlihStatusPermohonanContract = {
    query: z.object({
        alihStatusType: z.enum(AlihStatusType),
        tahun: z.number(),
    }),
    select: createSelectSchema(alihStatusPermohonanTable).extend({
        alihStatusType: z.enum(AlihStatusType),
    }),
    selectWithDetail: z.object({
        data: AlihStatusDataContract.select.array(),
        spkmb: AlihStatusSPKMBContract.select.array(),
        permohonan: createSelectSchema(alihStatusPermohonanTable).extend({
            alihStatusType: z.enum(AlihStatusType)
        }),
        tracking: AlihStatusTrackingContract.select.array()
    }),

    create: createInsertSchema(alihStatusPermohonanTable).extend({
        alihStatusType: z.enum(AlihStatusType)
    })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true }),
    import: createInsertSchema(alihStatusPermohonanTable)
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true })
        .array(),

    insert: createInsertSchema(alihStatusPermohonanTable).extend({
        alihStatusType: z.enum(AlihStatusType)
    }).omit({ deletedDataIds: true, deletedAt: true, deletedBy: true }),

    edit: createInsertSchema(alihStatusPermohonanTable)
        .extend({ id: z.number().int().positive(), alihStatusType: z.enum(AlihStatusType) })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true }),
    update: createInsertSchema(alihStatusPermohonanTable)
        .extend({ id: z.number().int().positive(), createdBy: z.string(), updatedAt: z.date(), updatedBy: z.string(), alihStatusType: z.enum(AlihStatusType) })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true }),

    delete: z.object({ id: z.number().int().positive() }),
    remove: z.object({
        id: z.number().int().positive(),
        deletedDataIds: z.number().int().positive().array(),
        deletedAt: z.date(),
        deletedBy: z.string(),
    }),
    resultAddBerkas: z.object({
        tracking: AlihStatusTrackingContract.select,
        isDone: z.boolean()
    })
};

export namespace AlihStatusPermohonanContract {
    export type QueryDTO = z.infer<typeof AlihStatusPermohonanContract.query>;
    export type SelectDTO = z.infer<typeof AlihStatusPermohonanContract.select>;
    export type SelectWithDetailDTO = z.infer<typeof AlihStatusPermohonanContract.selectWithDetail>;
    export type CreateDTO = z.infer<typeof AlihStatusPermohonanContract.create>;
    export type InsertDTO = z.infer<typeof AlihStatusPermohonanContract.insert>;
    export type EditDTO = z.infer<typeof AlihStatusPermohonanContract.edit>;
    export type UpdateDTO = z.infer<typeof AlihStatusPermohonanContract.update>;
    export type DeleteDTO = z.infer<typeof AlihStatusPermohonanContract.delete>;
    export type RemoveDTO = z.infer<typeof AlihStatusPermohonanContract.remove>;
    export type ResultAddBerkasDTO = z.infer<typeof AlihStatusPermohonanContract.resultAddBerkas>;
}