import { AlihStatusReportDetailContract } from "@/action/alih-status/report/detail/contract";
import { AlihStatusReportPairDetail } from "@/app/dashboard/alih-status/report/pair/detail/component";
import { notFound } from "next/navigation";
import { Suspense } from "react";


export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const query = AlihStatusReportDetailContract.query.safeParse(await searchParams);
    if (!query.success) notFound();

    return <Suspense><AlihStatusReportPairDetail query={query.data} /></Suspense>;
}