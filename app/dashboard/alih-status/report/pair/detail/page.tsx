import { AlihStatusReportDetailContract } from "@/action/alih-status/report/detail/contract";
import { notFound } from "next/navigation";
import { AlihStatusReportPairDetail } from "./component";


export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const query = AlihStatusReportDetailContract.query.safeParse(await searchParams);
    if (!query.success) notFound();

    return <AlihStatusReportPairDetail query={query.data} />;
}