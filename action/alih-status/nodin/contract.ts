import { alihStatusNodinTable } from "@/drizzle/schema";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { AlihStatusDataContract } from "../data/contract";
import { AlihStatusPermohonanContract } from "../permohonan/contract";
import { AlihStatusBAPenelitianContract } from "../ba-penelitian/contract";
import { AlihStatusSPKMBContract } from "../spkmb/contract";
import { AlihStatusTrackingContract } from "../tracking/contract";

export const AlihStatusNodinContract = {
    select: createSelectSchema(alihStatusNodinTable),

    selectWithDetail: z.object({
        nodin: createSelectSchema(alihStatusNodinTable),
        data: AlihStatusDataContract.select.array(),
        BAPenelitian: AlihStatusBAPenelitianContract.select.array(),
        permohonan: AlihStatusPermohonanContract.select.array(),
        spkmb: AlihStatusSPKMBContract.select.array(),
        tracking: AlihStatusTrackingContract.select.array()
    }),


    create: createInsertSchema(alihStatusNodinTable).extend({
        dataIds: z.number().array()
    })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true }),
    import: createInsertSchema(alihStatusNodinTable)
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true })
        .array(),

    insert: createInsertSchema(alihStatusNodinTable).omit({ deletedDataIds: true, deletedAt: true, deletedBy: true }),

    edit: createInsertSchema(alihStatusNodinTable)
        .extend({ id: z.number().int().positive() })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true }),
    update: createInsertSchema(alihStatusNodinTable)
        .extend({ id: z.number().int().positive(), createdBy: z.string(), updatedAt: z.date(), updatedBy: z.string() })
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

export namespace AlihStatusNodinContract {
    export type SelectDTO = z.infer<typeof AlihStatusNodinContract.select>;
    export type SelectWithDetailDTO = z.infer<typeof AlihStatusNodinContract.selectWithDetail>;
    export type CreateDTO = z.infer<typeof AlihStatusNodinContract.create>;
    export type InsertDTO = z.infer<typeof AlihStatusNodinContract.insert>;
    export type EditDTO = z.infer<typeof AlihStatusNodinContract.edit>;
    export type UpdateDTO = z.infer<typeof AlihStatusNodinContract.update>;
    export type DeleteDTO = z.infer<typeof AlihStatusNodinContract.delete>;
    export type RemoveDTO = z.infer<typeof AlihStatusNodinContract.remove>;
    export type ResultAddBerkasDTO = z.infer<typeof AlihStatusNodinContract.resultAddBerkas>;
}