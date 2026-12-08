"use client"

import { useEffect, useMemo, useState } from "react"
import { Button, Card, Checkbox, Chip, Input, Spinner } from "@heroui/react"
import {
    Building2,
    CheckCheck,
    FileText,
    FileDown,
    RefreshCw,
    Search,
    TriangleAlert,
    X,
} from "lucide-react"
import { generatePermohonan, type BarangRow } from "@/lib/generateDoc/penetapan-status-penggunaan/permohonan";

const SOURCE = "/data/penetapan-status-penggunaan/2026.json"

type Skpd = { kode: string; nama: string; jumlahBaris: number }
type Source = { skpd: Skpd[]; data: BarangRow[] }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Baris checkbox: seluruh area bisa diklik, checkbox sebaris dengan konten. */
function CheckRow({
    checked,
    indeterminate,
    disabled,
    onToggle,
    className = "",
    children,
}: {
    checked: boolean
    indeterminate?: boolean
    disabled?: boolean
    onToggle: () => void
    className?: string
    children: React.ReactNode
}) {
    return (
        <div
            role="checkbox"
            aria-checked={indeterminate ? "mixed" : checked}
            aria-disabled={disabled}
            tabIndex={disabled ? -1 : 0}
            onClick={() => !disabled && onToggle()}
            onKeyDown={(e) => {
                if (disabled) return
                if (e.key === " " || e.key === "Enter") {
                    e.preventDefault()
                    onToggle()
                }
            }}
            className={`flex w-full cursor-pointer select-none flex-row items-center gap-3 rounded-xl px-3 py-2 outline-none hover:bg-default focus-visible:ring-2 focus-visible:ring-focus aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${className}`}
        >
            {/* hanya visual; interaksi ditangani oleh baris */}
            <span aria-hidden className="pointer-events-none flex shrink-0">
                <Checkbox
                    isSelected={checked}
                    isIndeterminate={indeterminate}
                    isDisabled={disabled}
                    // tabIndex={-1}
                    aria-label="pilih"
                >
                    <Checkbox.Control>
                        <Checkbox.Indicator />
                    </Checkbox.Control>
                </Checkbox>
            </span>
            <div className="min-w-0 flex-1">{children}</div>
        </div>
    )
}

const formatJumlah = new Intl.NumberFormat("id-ID");

const formatNilai = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export default function PermohonanPage() {
    const [source, setSource] = useState<Source | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [query, setQuery] = useState("")
    const [selected, setSelected] = useState<Set<string>>(new Set())
    const [busy, setBusy] = useState(false)
    const [progress, setProgress] = useState(0)

    const load = async () => {
        setLoading(true)
        setError(null)
        try {
            const res = await fetch(SOURCE, { cache: "no-store" })
            if (!res.ok) throw new Error(`Gagal memuat data (${res.status})`)
            setSource(await res.json())
        } catch (e) {
            setError(e instanceof Error ? e.message : "Gagal memuat data")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        load()
    }, [])

    // Hanya SKPD yang memiliki data
    const available = useMemo(
        () => (source?.skpd ?? []).filter((s) => s.jumlahBaris > 0),
        [source],
    )

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()
        return q
            ? available.filter((s) => s.nama.toLowerCase().includes(q) || s.kode.includes(q))
            : available
    }, [available, query])

    const allSelected = available.length > 0 && selected.size === available.length
    const someSelected = selected.size > 0 && !allSelected

    const toggle = (kode: string, on: boolean) =>
        setSelected((prev) => {
            const next = new Set(prev)
            on ? next.add(kode) : next.delete(kode)
            return next
        })

    const toggleAll = (on: boolean) =>
        setSelected(on ? new Set(available.map((s) => s.kode)) : new Set())

    const handleGenerate = async () => {
        if (!source || selected.size === 0) return
        const targets = available.filter((s) => selected.has(s.kode))

        setBusy(true)
        setProgress(0)
        try {
            for (const [i, skpd] of targets.entries()) {
                const rows = source.data
                    .filter((d) => d.perangkatDaerah === skpd.nama
                        && d.namaBarang !== "KONSTRUKSI DALAM PENGERJAAN"
                        && d.namaBarang !== "PERSEDIAAN"
                    )
                    .map((d, i) => ({
                        ...d, nomor: i + 1,
                        jumlah: formatJumlah.format(Number(d.jumlah) || 0),
                        nilai: formatNilai.format(Number(d.nilai) || 0),
                    }))
                await generatePermohonan(skpd.nama, rows)
                setProgress(i + 1)
                // jeda agar browser tidak memblokir multi-download
                if (i < targets.length - 1) await sleep(400)
            }
        } finally {
            setBusy(false)
        }
    }

    return (
        <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 bg-background p-6 text-foreground">
            <header className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-soft-foreground">
                    <FileText className="size-5" />
                </div>
                <div>
                    <h1 className="text-xl font-semibold">Surat Permohonan</h1>
                    <p className="text-sm text-muted">
                        Penetapan status penggunaan 2026 — pilih satu atau beberapa perangkat
                        daerah untuk dibuatkan surat permohonan.
                    </p>
                </div>
            </header>

            <Card>
                <Card.Header className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                        <CheckRow
                            checked={allSelected}
                            indeterminate={someSelected}
                            disabled={loading || busy || available.length === 0}
                            onToggle={() => toggleAll(!allSelected)}
                            className="-ml-3 w-auto"
                        >
                            <span className="font-medium">Pilih semua</span>
                        </CheckRow>

                        <Chip color={selected.size ? "accent" : "default"} variant="soft">
                            {selected.size} / {available.length} dipilih
                        </Chip>
                    </div>

                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                        <Input
                            fullWidth
                            className="pl-9 pr-9"
                            placeholder="Cari nama atau kode SKPD…"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                        {query && (
                            <button
                                type="button"
                                aria-label="Hapus pencarian"
                                onClick={() => setQuery("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>
                </Card.Header>

                <Card.Content>
                    {loading ? (
                        <div className="flex items-center justify-center gap-2 py-12 text-muted">
                            <Spinner size="sm" /> Memuat data…
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center gap-3 py-12 text-center">
                            <TriangleAlert className="size-6 text-danger" />
                            <p className="text-sm text-danger">{error}</p>
                            <Button size="sm" variant="secondary" onPress={load}>
                                <RefreshCw className="size-4" /> Coba lagi
                            </Button>
                        </div>
                    ) : filtered.length === 0 ? (
                        <p className="py-12 text-center text-sm text-muted">
                            Tidak ada SKPD yang cocok.
                        </p>
                    ) : (
                        <ul className="flex max-h-[28rem] flex-col gap-1 overflow-y-auto">
                            {filtered.map((s) => (
                                <li key={s.kode}>
                                    <CheckRow
                                        checked={selected.has(s.kode)}
                                        disabled={busy}
                                        onToggle={() => toggle(s.kode, !selected.has(s.kode))}
                                    >
                                        <div className="flex items-center gap-2 font-medium">
                                            <Building2 className="size-4 shrink-0 text-muted" />
                                            <span className="truncate">{s.nama}</span>
                                        </div>
                                        <span className="text-xs text-muted">
                                            {s.kode} · {s.jumlahBaris} baris barang
                                        </span>
                                    </CheckRow>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card.Content>

                <Card.Footer className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-sm text-muted">
                        {busy ? (
                            <>
                                <Spinner size="sm" />
                                Membuat {progress} / {selected.size} surat…
                            </>
                        ) : progress > 0 && progress === selected.size ? (
                            <>
                                <CheckCheck className="size-4 text-success" />
                                {progress} surat berhasil dibuat
                            </>
                        ) : (
                            "Setiap SKPD akan diunduh sebagai file .docx terpisah"
                        )}
                    </span>

                    <Button
                        variant="primary"
                        onPress={handleGenerate}
                        isDisabled={busy || selected.size === 0}
                    >
                        <FileDown className="size-4" />
                        Generate Permohonan
                    </Button>
                </Card.Footer>
            </Card>
        </main>
    )
}