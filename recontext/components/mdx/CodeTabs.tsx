"use client";

import { useState } from "react";
import clsx from "clsx";

interface CodeTabsProps {
    children: React.ReactElement[];
    labels?: string[];
}

export function CodeTabs({ children, labels }: CodeTabsProps) {
    const [activeTab, setActiveTab] = useState(0);

    // If children isn't an array (single child), wrap it
    const tabs = Array.isArray(children) ? children : [children];
    // Default labels if not provided
    const tabLabels = labels || tabs.map((_, i) => `Tab ${i + 1}`);

    return (
        <div className="my-6 border border-border/50 rounded-lg bg-card overflow-hidden">
            <div className="flex border-b border-border/50 bg-secondary/30">
                {tabLabels.map((label, i) => (
                    <button
                        key={i}
                        onClick={() => setActiveTab(i)}
                        className={clsx(
                            "px-4 py-2 text-sm font-medium transition-colors border-r border-border/50 last:border-r-0",
                            activeTab === i
                                ? "bg-primary/10 text-primary border-b-2 border-b-primary -mb-[1px]"
                                : "text-muted-foreground hover:text-white hover:bg-white/5"
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="p-0 [&>div]:my-0 [&_pre]:rounded-none [&_pre]:border-none">
                {tabs[activeTab]}
            </div>
        </div>
    );
}
