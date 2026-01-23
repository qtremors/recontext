"use client";

import Link from "next/link";
import { Search, Code2, Menu, Share2, Command } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";

export function Navbar() {
    return (
        <nav className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#0B1120]/80 backdrop-blur-md">
            <div className="container flex h-16 items-center justify-between px-4 md:px-8 max-w-7xl mx-auto">
                <div className="flex items-center gap-8">
                    <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-white group">
                        <Code2 className="w-6 h-6 text-primary" />
                        <span>ReConText</span>
                    </Link>

                    <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
                        <Link href="/" className="hover:text-white transition-colors">All Sheets</Link>
                        <Link href="/" className="hover:text-white transition-colors">Categories</Link>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative hidden md:block w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search..."
                            className="w-full bg-[#1e293b]/50 border border-white/10 rounded-lg pl-9 pr-12 py-1.5 text-sm text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:bg-[#1e293b] transition-all"
                        />
                        <div className="absolute right-2 top-1/2 -translate-y-1/2">
                            <Badge variant="outline" className="text-[10px] py-0 h-5 border-white/10 bg-white/5 text-muted-foreground">⌘K</Badge>
                        </div>
                    </div>

                    <Button variant="ghost" size="sm" className="md:hidden">
                        <Search className="w-5 h-5" />
                    </Button>

                    <Button variant="ghost" size="sm" className="md:hidden">
                        <Menu className="w-5 h-5" />
                    </Button>
                </div>
            </div>
        </nav>
    );
}
