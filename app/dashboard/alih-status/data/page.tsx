import { AlihStatusDataTable } from "./alihStatusDataTable";

// app/(dashboard)/alih-status/data/[tahun]/page.tsx
export default async function Page({ params }: { params: Promise<{ tahun: string }> }) {
    const { tahun } = await params;
    return <AlihStatusDataTable />;
}