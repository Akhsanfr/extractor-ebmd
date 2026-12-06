import { pgTable, serial, text, date, integer, timestamp, index, snakeCase, boolean } from "drizzle-orm/pg-core";
import { alihStatusTypeEnum, userTable } from "./../../schema";

export const alihStatusPersetujuanBupatiTable = snakeCase.table(
    "alih_status_persetujuan_bupati",
    {
        id: serial("id").primaryKey(),
        tahun: integer().notNull(),
        suratNomor: text("surat_nomor"),
        suratTanggal: date("surat_tanggal"),
        suratHal: text("surat_hal"),
        alihStatusType: alihStatusTypeEnum().notNull(),
        keyBerkas: text(),
        isDone: boolean().default(false).notNull(),
        deletedDataIds: integer("deleted_data_ids").array(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        createdBy: text("created_by").references(() => userTable.id),
        updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
        updatedBy: text("updated_by").references(() => userTable.id),
        deletedAt: timestamp("deleted_at", { withTimezone: true }),
        deletedBy: text("deleted_by").references(() => userTable.id),
    },
    (table) => [index().on(table.tahun)],
);
