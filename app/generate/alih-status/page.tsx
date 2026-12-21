"use client";
import { useCallback, useEffect, useState } from "react";
import { Button, ButtonGroup, Card, Chip, Input, Label, Table, TextField, toast } from "@heroui/react";
import { ArrowRight, CheckCircle2, Circle, Edit, FileText, Inbox, Plus, Printer, Repeat, Trash } from "lucide-react";
import { AlihStatusDataContract } from "@/action/alih-status/data/contract";
import { AlihStatusTabelData } from "@/app/dashboard/alih-status/_component/data/tableData";
import { LocalDataFormModal } from "./form";
import { AlihStatusDataFormValues } from "@/app/dashboard/alih-status/_component/data/dataFormFields";
import { DEFAULT_IDENTITAS_PD, IdentitasPD } from "./shared";

type Item = AlihStatusDataContract.SelectDTO;
type PrintType = "alih-status" | "penyerahan";

const KEY_DATA = "generate-surat:bmd";
const KEY_IDENTITAS = "generate-surat:identitas-pd";

function getErrorMessage(error: unknown, fallback = "Terjadi kesalahan"): string {
    return error instanceof Error ? error.message : fallback;
}

function useLocalStorageState<T>(key: string, initial: T) {
    const [value, setValue] = useState<T>(initial);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw) setValue(JSON.parse(raw));
        } catch {
            // data rusak / storage diblokir: pakai nilai awal
        }
        setHydrated(true);
    }, [key]);

    useEffect(() => {
        if (!hydrated) return;
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch {
            toast.danger("Gagal menyimpan ke browser (penyimpanan penuh / diblokir)");
        }
    }, [key, value, hydrated]);

    return [value, setValue, hydrated] as const;
}

const identitasFields: { field: keyof IdentitasPD; label: string; placeholder: string; className: string }[] = [
    { field: "namaPD", label: "Nama Perangkat Daerah", placeholder: "Contoh: Dinas Pendidikan", className: "md:col-span-2" },
    { field: "namaPimpinan", label: "Nama Pimpinan", placeholder: "Nama lengkap beserta gelar", className: "" },
    { field: "nipPimpinan", label: "NIP Pimpinan", placeholder: "18 digit NIP", className: "" },
    { field: "pangkatJabatan", label: "Pangkat/Jabatan", placeholder: "Contoh: Pembina Tk. I / Kepala Dinas", className: "md:col-span-2" },
];

const printOptions: {
    type: PrintType;
    title: string;
    docs: string[];
    icon: typeof Repeat;
    disabled?: boolean;
}[] = [
        {
            type: "alih-status",
            title: "Pengalihan Status Penggunaan",
            docs: ["Surat Permohonan", "SPKMB"],
            icon: Repeat,
            disabled: true, // belum tersedia
        },
        {
            type: "penyerahan",
            title: "Penyerahan ke Pengelola",
            docs: ["Surat Pengantar", "SPTMB"],
            icon: FileText,
        },
    ];

function CheckRow({ ok, children }: { ok: boolean; children: React.ReactNode }) {
    return (
        <li className="flex items-center gap-2 text-sm">
            {ok ? (
                <CheckCircle2 size={16} className="shrink-0 text-success" />
            ) : (
                <Circle size={16} className="shrink-0 text-muted" />
            )}
            <span className={ok ? "text-foreground" : "text-muted"}>{children}</span>
        </li>
    );
}

export default function GenerateSuratPage() {
    const [items, setItems, hydrated] = useLocalStorageState<Item[]>(KEY_DATA, []);
    const [identitas, setIdentitas] = useLocalStorageState<IdentitasPD>(KEY_IDENTITAS, DEFAULT_IDENTITAS_PD);

    const [formTarget, setFormTarget] = useState<Item | null | undefined>(undefined);
    const [generating, setGenerating] = useState<PrintType | null>(null);

    const identitasOk = identitas.namaPD.trim() !== "" && identitas.namaPimpinan.trim() !== "";
    const dataOk = items.length > 0;
    const canPrint = identitasOk && dataOk;

    const handleSubmit = useCallback(
        (values: AlihStatusDataFormValues) => {
            setItems((prev) => {
                const base = {
                    ...values,
                    permohonanId: 0,
                    masterId: 0,
                    perangkatDaerahAsal: (values as any).perangkatDaerahAsal ?? "",
                };
                if (formTarget) {
                    return prev.map((p) => (p.id === formTarget.id ? ({ ...p, ...base } as unknown as Item) : p));
                }
                return [...prev, { ...base, id: Date.now() } as unknown as Item];
            });
            toast.success("Data BMD disimpan di browser");
        },
        [formTarget, setItems],
    );

    const handleDelete = (id: number) => setItems((prev) => prev.filter((p) => p.id !== id));

    const generatePenyerahan = async () => {
        // Import dinamis: pizzip/docxtemplater mengakses `window` saat modul dievaluasi,
        // jadi tidak boleh di-import statis (halaman client tetap di-render di server / SSR).
        const { generateSPTMBMD } = await import("@/lib/generateDoc/alih-status/generateSPTMBMD");
        await generateSPTMBMD(items, identitas);
    };

    const handleGenerate = async (type: PrintType) => {
        if (generating || !canPrint) return;
        setGenerating(type);
        try {
            if (type === "penyerahan") {
                await generatePenyerahan();
            } else {
                return; // alih status belum tersedia
            }
            toast.success("Dokumen berhasil dibuat");
        } catch (error) {
            toast.danger("Gagal membuat dokumen", { description: getErrorMessage(error) });
        } finally {
            setGenerating(null);
        }
    };

    return (
        <>
            {/* Heading */}
            <div className="mb-8 flex flex-col gap-3">
                <Chip color="success" variant="soft" size="sm" className="w-fit">
                    <Chip.Label>Tersimpan di browser ini</Chip.Label>
                </Chip>
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Generate Surat BMD</h1>
                <p className="max-w-2xl text-muted">
                    Isi identitas perangkat daerah dan daftar BMD, lalu cetak surat sesuai kebutuhan. Data tidak
                    dikirim ke server dan akan hilang bila data situs browser dihapus.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Kolom kiri: identitas + daftar BMD */}
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <Card>
                        <Card.Header>
                            <Card.Title>Identitas Perangkat Daerah</Card.Title>
                            <Card.Description>Dipakai pada kop dan tanda tangan semua surat.</Card.Description>
                        </Card.Header>
                        <Card.Content>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {identitasFields.map(({ field, label, placeholder, className }) => (
                                    <TextField
                                        key={field}
                                        className={className}
                                        value={identitas[field]}
                                        onChange={(v) => setIdentitas((prev) => ({ ...prev, [field]: v }))}
                                    >
                                        <Label>{label}</Label>
                                        <Input placeholder={placeholder} />
                                    </TextField>
                                ))}
                            </div>
                        </Card.Content>
                    </Card>

                    <Card>
                        <Card.Header className="flex flex-row items-start justify-between gap-4">
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <Card.Title>Daftar BMD</Card.Title>
                                    <Chip size="sm" variant="soft">
                                        <Chip.Label>{items.length}</Chip.Label>
                                    </Chip>
                                </div>
                                <Card.Description>Barang yang akan dimuat dalam surat.</Card.Description>
                            </div>
                            <Button onPress={() => setFormTarget(null)}>
                                <Plus size={16} /> Tambah BMD
                            </Button>
                        </Card.Header>
                        <Card.Content>
                            {hydrated && items.length === 0 ? (
                                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-12 text-center">
                                    <span className="flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                                        <Inbox size={22} />
                                    </span>
                                    <div>
                                        <p className="font-medium">Belum ada data BMD</p>
                                        <p className="text-sm text-muted">
                                            Tambahkan barang pertama untuk mulai membuat surat.
                                        </p>
                                    </div>
                                    <Button variant="secondary" onPress={() => setFormTarget(null)}>
                                        <Plus size={16} /> Tambah BMD
                                    </Button>
                                </div>
                            ) : (
                                <AlihStatusTabelData
                                    isLoading={!hydrated}
                                    data={items}
                                    bodyAction={({ item }) => (
                                        <Table.Cell>
                                            <ButtonGroup>
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    aria-label="Edit"
                                                    onPress={() => setFormTarget(item)}
                                                >
                                                    <Edit />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="danger-soft"
                                                    aria-label="Hapus"
                                                    onPress={() => handleDelete(item.id)}
                                                >
                                                    <Trash />
                                                </Button>
                                            </ButtonGroup>
                                        </Table.Cell>
                                    )}
                                    headerAction={<Table.Column className="flex gap-2">Aksi</Table.Column>}
                                />
                            )}
                        </Card.Content>
                    </Card>
                </div>

                {/* Kolom kanan: panel cetak */}
                <div className="lg:col-span-1">
                    <div className="flex flex-col gap-4 lg:sticky lg:top-24">
                        <Card>
                            <Card.Header>
                                <Card.Title>Cetak Surat</Card.Title>
                                <Card.Description>Pilih jenis surat yang dibutuhkan.</Card.Description>
                            </Card.Header>
                            <Card.Content className="flex flex-col gap-4">
                                <ul className="flex flex-col gap-2 rounded-xl bg-default/50 p-3">
                                    <CheckRow ok={identitasOk}>Nama PD &amp; pimpinan terisi</CheckRow>
                                    <CheckRow ok={dataOk}>Minimal 1 data BMD</CheckRow>
                                </ul>

                                {printOptions.map(({ type, title, docs, icon: Icon, disabled }) => {
                                    const isBusy = generating === type;
                                    const isDisabled = !!disabled || !canPrint || generating !== null;
                                    return (
                                        <button
                                            key={type}
                                            type="button"
                                            disabled={isDisabled}
                                            onClick={() => handleGenerate(type)}
                                            className="group flex items-center gap-3 rounded-2xl border border-border p-4 text-left transition-all hover:border-accent hover:shadow-lg hover:shadow-accent/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:shadow-none"
                                        >
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                                                <Icon size={18} />
                                            </span>
                                            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                                                <span className="font-semibold">{title}</span>
                                                <span className="flex flex-wrap gap-1">
                                                    {disabled ? (
                                                        <Chip size="sm" variant="soft" color="warning">
                                                            <Chip.Label>Belum tersedia</Chip.Label>
                                                        </Chip>
                                                    ) : isBusy ? (
                                                        <Chip size="sm" variant="soft" color="accent">
                                                            <Chip.Label>Membuat dokumen...</Chip.Label>
                                                        </Chip>
                                                    ) : (
                                                        docs.map((d) => (
                                                            <Chip key={d} size="sm" variant="soft">
                                                                <Chip.Label>{d}</Chip.Label>
                                                            </Chip>
                                                        ))
                                                    )}
                                                </span>
                                            </span>
                                            <span className="flex shrink-0 items-center text-muted transition-transform group-enabled:group-hover:translate-x-0.5 group-enabled:group-hover:text-accent">
                                                <Printer size={18} />
                                                <ArrowRight size={14} className="ml-1" />
                                            </span>
                                        </button>
                                    );
                                })}
                            </Card.Content>
                        </Card>
                    </div>
                </div>
            </div>

            {formTarget !== undefined && (
                <LocalDataFormModal
                    key={formTarget?.id ?? "new"}
                    target={formTarget}
                    onClose={() => setFormTarget(undefined)}
                    onSubmit={handleSubmit}
                />
            )}
        </>
    );
}