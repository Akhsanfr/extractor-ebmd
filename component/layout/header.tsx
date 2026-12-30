"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@heroui/react";
import { Moon, Sun } from "lucide-react";

export type NavLink = {
    href: string;
    label: string;
};

export type HeaderBrand = {
    name: string;
    icon?: ReactNode;
    href?: string;
};

type HeaderProps = {
    brand: HeaderBrand;
    links?: NavLink[];
    /** Konten di sisi kanan, setelah tombol ganti tema */
    actions?: ReactNode;
};

function ThemeToggle() {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        setDark(document.documentElement.classList.contains("dark"));
    }, []);

    const toggle = () => {
        const next = !dark;
        setDark(next);
        const root = document.documentElement;
        root.classList.toggle("dark", next);
        root.classList.toggle("light", !next);
        root.setAttribute("data-theme", next ? "dark" : "light");
    };

    return (
        <Button
            isIconOnly
            variant="ghost"
            aria-label="Ganti tema"
            onPress={toggle}
            className="transition-transform hover:rotate-12"
        >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
        </Button>
    );
}

export default function Header({ brand, links = [], actions }: HeaderProps) {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <header
            className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled
                ? "border-b border-border bg-background/80 backdrop-blur-xl"
                : "bg-transparent"
                }`}
        >
            <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
                <a href={brand.href ?? "#top"} className="flex items-center gap-2.5 font-semibold">
                    {brand.icon && (
                        <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-lg shadow-accent/30">
                            {brand.icon}
                        </span>
                    )}
                    <span className="tracking-tight">{brand.name}</span>
                </a>

                <div className="hidden items-center gap-8 md:flex">
                    {links.map((l) => (
                        <a
                            key={l.href}
                            href={l.href}
                            className="group relative text-sm text-muted transition-colors hover:text-foreground"
                        >
                            {l.label}
                            <span className="absolute -bottom-1 left-0 h-0.5 w-0 rounded-full bg-accent transition-all duration-300 group-hover:w-full" />
                        </a>
                    ))}
                </div>

                <div className="flex items-center gap-1">
                    <ThemeToggle />
                    {actions}
                </div>
            </nav>
        </header>
    );
}