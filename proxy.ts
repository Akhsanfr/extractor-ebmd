import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";

const PUBLIC_PATHS = ["/", "/auth", "/generate/alih-status"];
const DEFAULT_REDIRECT = "/dashboard"; // sesuaikan

function safeLastUrl(raw: string | null): string {
    if (!raw) return DEFAULT_REDIRECT;
    if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
        return DEFAULT_REDIRECT;
    }
    return raw;
}

export async function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    const fullPath = pathname + search;

    const session = await auth.api.getSession({ headers: request.headers });

    // Sudah login tapi buka /auth -> arahkan ke last-url atau dashboard
    if (pathname === "/auth") {
        if (session) {
            const target = safeLastUrl(request.nextUrl.searchParams.get("last-url"));
            return NextResponse.redirect(new URL(target, request.url));
        }
        return NextResponse.next();
    }

    // Halaman publik lain (landing)
    if (PUBLIC_PATHS.includes(pathname)) {
        return NextResponse.next();
    }

    // Selebihnya wajib login
    if (!session) {
        const url = new URL("/auth", request.url);
        url.searchParams.set("last-url", fullPath);
        return NextResponse.redirect(url);
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-pathname", fullPath);

    return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
    // Kecualikan api (termasuk /api/auth milik better-auth), aset Next, dan file statis
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};