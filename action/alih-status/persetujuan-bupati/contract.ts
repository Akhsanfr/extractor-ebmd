import { alihStatusPersetujuanBupatiTable } from "@/drizzle/schema";
import { AlihStatusType } from "@/enum/alihStatus";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { AlihStatusDataContract } from "../data/contract";
import { AlihStatusBAPenelitianContract } from "../ba-penelitian/contract";
import { AlihStatusPermohonanContract } from "../permohonan/contract";
import { AlihStatusNodinContract } from "../nodin/contract";
import { AlihStatusTrackingContract } from "../tracking/contract";
import { AlihStatusSPKMBContract } from "../spkmb/contract";

export const AlihStatusPersetujuanBupatiContract = {
    query: z.object({
        alihStatusType: z.enum(AlihStatusType),
        tahun: z.number(),
    }),
    select: createSelectSchema(alihStatusPersetujuanBupatiTable).extend({ alihStatusType: z.enum(AlihStatusType) }),

    selectWithDetail: z.object({
        persetujuanBupati: createSelectSchema(alihStatusPersetujuanBupatiTable).extend({ alihStatusType: z.enum(AlihStatusType) }),
        nodin: AlihStatusNodinContract.select.array(),
        data: AlihStatusDataContract.select.array(),
        BAPenelitian: AlihStatusBAPenelitianContract.select.array(),
        permohonan: AlihStatusPermohonanContract.select.array(),
        spkmb: AlihStatusSPKMBContract.select.array(),
        tracking: AlihStatusTrackingContract.select.array()
    }),


    create: createInsertSchema(alihStatusPersetujuanBupatiTable).extend({
        alihStatusType: z.enum(AlihStatusType),
        dataIds: z.number().array(),
    })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true }),
    import: createInsertSchema(alihStatusPersetujuanBupatiTable)
        .extend({
            alihStatusType: z.enum(AlihStatusType),
        })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true })
        .array(),

    insert: createInsertSchema(alihStatusPersetujuanBupatiTable).extend({
        alihStatusType: z.enum(AlihStatusType),
    }).omit({ deletedDataIds: true, deletedAt: true, deletedBy: true }),

    edit: createInsertSchema(alihStatusPersetujuanBupatiTable)
        .extend({ id: z.number().int().positive(), alihStatusType: z.enum(AlihStatusType) })
        .omit({ createdAt: true, createdBy: true, deletedDataIds: true, deletedAt: true, deletedBy: true }),
    update: createInsertSchema(alihStatusPersetujuanBupatiTable)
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
    }),
    attach: z.object({
        persetujuanId: z.number().int().positive(),
        dataIds: z.number().int().positive().array(),
    }),
    detach: z.object({
        persetujuanId: z.number().int().positive(),
        dataIds: z.number().int().positive().array(),
    }),
};

export namespace AlihStatusPersetujuanBupatiContract {
    export type QueryDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.query>;
    export type SelectDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.select>;
    export type SelectWithDetailDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.selectWithDetail>;
    export type CreateDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.create>;
    export type InsertDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.insert>;
    export type EditDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.edit>;
    export type UpdateDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.update>;
    export type DeleteDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.delete>;
    export type RemoveDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.remove>;
    export type ResultAddBerkasDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.resultAddBerkas>;
    export type AttachDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.attach>;
    export type DetachDTO = z.infer<typeof AlihStatusPersetujuanBupatiContract.detach>;
}