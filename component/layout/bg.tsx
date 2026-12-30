"use client";

import type { ComponentPropsWithoutRef, MouseEvent } from "react";

type AppBackgroundProps = ComponentPropsWithoutRef<"div"> & {
    /** garis kotak-kotak yang memudar ke tepi */
    grid?: boolean;
    /** cahaya yang mengikuti kursor */
    spotlight?: boolean;
    /** dua gumpalan warna yang melayang */
    blobs?: boolean;
};

const GRID_MASK = "radial-gradient(ellipse at center, black 30%, transparent 75%)";

export default function AppBackground({
    grid = true,
    spotlight = true,
    blobs = true,
    className = "",
    style,
    onMouseMove,
    children,
    ...props
}: AppBackgroundProps) {
    const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
        onMouseMove?.(e);
        if (!spotlight) return;

        const el = e.currentTarget;
        // Layer latar menempel di viewport, jadi pakai koordinat viewport.
        el.style.setProperty("--mx", `${e.clientX}px`);
        el.style.setProperty("--my", `${e.clientY}px`);
    };

    return (
        // `isolate` menjaga layer -z-10 tetap di atas bg-background dan di bawah konten.
        <div
            {...props}
            onMouseMove={handleMouseMove}
            style={{ ["--mx" as string]: "50%", ["--my" as string]: "45%", ...style }}
            className={`relative isolate min-h-dvh bg-background text-foreground ${className}`}
        >
            <style>{`
        @keyframes bg-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-14px) } }
        .animate-bg-float { animation: bg-float 6s ease-in-out infinite }
        .animate-bg-float-slow { animation: bg-float 9s ease-in-out infinite }
        @media (prefers-reduced-motion: reduce) {
          .animate-bg-float, .animate-bg-float-slow { animation: none }
        }
      `}</style>

            <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
                {grid && (
                    <div
                        className="absolute inset-0 opacity-[0.35]"
                        style={{
                            backgroundImage:
                                "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
                            backgroundSize: "56px 56px",
                            maskImage: GRID_MASK,
                            WebkitMaskImage: GRID_MASK,
                        }}
                    />
                )}
                {spotlight && (
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                "radial-gradient(520px circle at var(--mx) var(--my), color-mix(in oklab, var(--accent) 22%, transparent), transparent 65%)",
                        }}
                    />
                )}
                {blobs && (
                    <>
                        <div className="animate-bg-float absolute -left-24 top-24 size-80 rounded-full bg-accent/20 blur-3xl" />
                        <div className="animate-bg-float-slow absolute -right-20 bottom-10 size-96 rounded-full bg-success/15 blur-3xl" />
                    </>
                )}
            </div>

            {children}
        </div>
    );
}