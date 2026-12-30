import AppBackground from "@/component/layout/bg";
import Footer from "@/component/layout/footer";
import Header, { NavLink } from "@/component/layout/header";
import { Button } from "@heroui/react";
import { Building2 } from "lucide-react";
import { ReactNode } from "react";

const NAV_LINKS: NavLink[] = [
    { href: "/dashboard", label: "Dashboard" },
];

export default function ({ children }: { children: ReactNode }) {
    return <AppBackground>
        <div className="flex flex-col gap-4 p-16">
            <Header
                brand={{ name: "SI PANDU", icon: <Building2 size={18} /> }}
                links={NAV_LINKS}
                actions={
                    <Button variant="primary" className="hidden sm:inline-flex">
                        Masuk
                    </Button>
                }
            />
            {children}
            <Footer />
        </div>
    </AppBackground>
}