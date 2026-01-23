"use client";

import { motion } from "framer-motion";
import clsx from "clsx";
import Link from "next/link";

interface CardProps {
    children: React.ReactNode;
    className?: string;
    href?: string;
}

export function Card({ children, className, href }: CardProps) {
    const content = (
        <div className={clsx("h-full", className)}>
            {children}
        </div>
    );

    const wrapperClasses = "group relative block h-full rounded-xl bg-card border border-border/50 overflow-hidden transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5";

    if (href) {
        return (
            <Link href={href} className={wrapperClasses}>
                <HoverEffect />
                <div className="relative z-10 h-full p-6">
                    {content}
                </div>
            </Link>
        );
    }

    return (
        <div className={wrapperClasses}>
            <HoverEffect />
            <div className="relative z-10 h-full p-6">
                {content}
            </div>
        </div>
    );
}

function HoverEffect() {
    return (
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent" />
        </div>
    )
}
