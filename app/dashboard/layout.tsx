import { redirect } from "next/navigation";
import DashboardClientLayout from "./dashboardClientLayout"; import { headers } from "next/headers";

import { isRedirectError } from "next/dist/client/components/redirect-error";
import { actionGetUserWithDetail } from "@/action/user/user/user.action";
import { Alert } from "@heroui/react";
import { UserWithRole } from "better-auth/plugins";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const hd = await headers();
    const pathname = hd.get("x-pathname") ?? "/dashboard";
    const res = await actionGetUserWithDetail();

    if (!res.success || !res.data) {
        redirect(`/auth?last-url=${encodeURIComponent(pathname)}`);
    }

    return (
        <DashboardClientLayout user={res.data as UserWithRole}>
            {children}
        </DashboardClientLayout>
    );
}