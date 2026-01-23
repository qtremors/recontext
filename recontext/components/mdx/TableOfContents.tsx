"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import clsx from "clsx";

interface Heading {
    text: string;
    slug: string;
}

interface TableOfContentsProps {
    headings: Heading[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
    const [activeId, setActiveId] = useState<string>("");

    useEffect(() => {
        const handleScroll = () => {
            const offset = 150; // Reading line offset from top
            let currentActiveId = "";

            // Find the last heading that is above the reading line
            for (const heading of headings) {
                const element = document.getElementById(heading.slug);
                if (element) {
                    const rect = element.getBoundingClientRect();
                    if (rect.top <= offset) {
                        currentActiveId = heading.slug;
                    } else {
                        // Once we find a heading below the line, we stop (assuming DOM order)
                        break;
                    }
                }
            }

            // If we are at the very bottom of the page, highlight the last item
            if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 50) {
                if (headings.length > 0) {
                    currentActiveId = headings[headings.length - 1].slug;
                }
            }

            setActiveId(currentActiveId);
        };

        // Initial check
        handleScroll();

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [headings]);

    if (headings.length === 0) return null;

    return (
        <div className="sticky top-24 space-y-8">
            <div className="p-1 rounded-xl bg-card border border-border/50">
                <div className="px-4 py-3 border-b border-border/50 flex items-center gap-2">
                    <div className="p-1 bg-primary/10 rounded">
                        <FileText className="w-4 h-4 text-primary" />
                    </div>
                    <h3 className="font-bold text-sm text-white">Table of Contents</h3>
                </div>
                <nav className="p-2 max-h-[calc(100vh-200px)] overflow-y-auto custom-scrollbar">
                    <ul className="space-y-1">
                        {headings.map((heading) => (
                            <li key={heading.slug}>
                                <a
                                    href={`#${heading.slug}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        const element = document.getElementById(heading.slug);
                                        if (element) {
                                            // Manual scroll with offset adjustment
                                            const y = element.getBoundingClientRect().top + window.scrollY - 100;
                                            window.scrollTo({ top: y, behavior: 'smooth' });
                                            // Immediate UI update
                                            setActiveId(heading.slug);
                                        }
                                    }}
                                    className={clsx(
                                        "block px-3 py-1.5 text-sm transition-all truncate border-l-2 max-w-[250px]",
                                        activeId === heading.slug
                                            ? "font-medium text-primary border-primary bg-primary/5 rounded-r-md"
                                            : "text-muted-foreground hover:text-white border-transparent hover:border-border"
                                    )}
                                >
                                    {heading.text}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </div>
    );
}
