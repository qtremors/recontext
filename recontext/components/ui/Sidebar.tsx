"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Code2, Database, Box, LayoutGrid } from "lucide-react";
import clsx from "clsx";

export function Sidebar() {
    return (
        <aside className="fixed top-0 left-0 h-screen w-64 bg-[#0B1120] border-r border-white/5 hidden md:flex flex-col z-50">
            <div className="p-6 border-b border-white/5 bg-white/2 backdrop-blur-xl">
                <Link href="/" className="flex items-center gap-2.5 font-bold text-xl tracking-tight text-white group">
                    <div className="bg-primary/20 p-1.5 rounded-lg text-primary group-hover:scale-110 transition-transform duration-300">
                        <Code2 className="w-5 h-5" />
                    </div>
                    <span>ReConText</span>
                </Link>
            </div>

            <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
                <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-4 px-2 mt-2">Platform</div>
                <nav className="space-y-1">
                    <SidebarItem href="/" icon={<LayoutGrid />} label="Overview" exact />
                    <SidebarItem href="/python" icon={<Box />} label="Python" />
                    <SidebarItem href="/django" icon={<Database />} label="Django" />
                    <SidebarItem href="/react" icon={<Code2 />} label="React" />
                </nav>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/2">
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <input
                        type="text"
                        placeholder="Search..."
                        className="w-full bg-[#1e293b]/50 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:bg-[#1e293b] transition-all"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                        <kbd className="hidden group-focus-within:inline-flex h-5 items-center gap-1 rounded border border-white/10 bg-white/5 px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                            <span className="text-xs">⌘</span>K
                        </kbd>
                    </div>
                </div>
            </div>
        </aside>
    );
}

function SidebarItem({ href, icon, label, exact = false }: { href: string; icon: React.ReactNode; label: string; exact?: boolean }) {
    const pathname = usePathname();
    const isActive = exact ? pathname === href : pathname.startsWith(href);

    return (
        <Link
            href={href}
            className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative overflow-hidden",
                isActive
                    ? "text-white bg-primary/10 shadow-[0_0_20px_rgba(59,130,246,0.1)] border border-primary/20"
                    : "text-muted-foreground hover:text-white hover:bg-white/5"
            )}
        >
            {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-3 bg-primary rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
            )}
            <span className={clsx("w-5 h-5 transition-transform duration-200 group-hover:scale-110", isActive && "text-primary")}>{icon}</span>
            {label}
        </Link>
    );
}
