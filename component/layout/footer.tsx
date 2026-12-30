export default function Footer() {
    return (
        <footer className="border-t border-border">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-muted sm:flex-row">
                <p>© {new Date().getFullYear()} SI PANDU — Sistem Pendukung Pengelolaan BMD Terpadu</p>
                <p>BKAD Kabupaten Pasuruan</p>
            </div>
        </footer>
    );
}