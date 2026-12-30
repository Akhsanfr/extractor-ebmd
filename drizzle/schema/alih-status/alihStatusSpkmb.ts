import { serial, integer, text, timestamp, index, date, snakeCase, boolean } from "drizzle-orm/pg-core";
import { userTable } from "./../../schema";
// surat pernyataan kesediaan menerima / menyerahkan barang
export const alihStatusSpkmbTable = snakeCase.table(
    "alih_status_spkmb",
    {
        id: serial("id").primaryKey(),
        tahun: integer(),
        suratTanggal: date("surat_tanggal"),
        suratNomor: text("surat_nomor").notNull(),
        scanSurat: text("scan_surat"),
        keyBerkas: text(),
        perangkatDaerah: text().notNull(),
        penggunaBarangNama: text().notNull(),
        penggunaBarangNIP: text().notNull(),
        penggunaBarangPangkat: text().notNull(),
        penggunaBarangJabatan: text(),
        deletedDataIds: integer("deleted_data_ids").array(),
        isDone: boolean().default(false).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        createdBy: text("created_by").references(() => userTable.id),
        updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
        updatedBy: text("updated_by").references(() => userTable.id),
        deletedAt: timestamp("deleted_at", { withTimezone: true }),
        deletedBy: text("deleted_by").references(() => userTable.id),
    },
    (table) => [index().on(table.tahun)],
);