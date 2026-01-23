"use client";

import { useState, useRef } from "react";
import { Check, Copy } from "lucide-react";
import clsx from "clsx";

export const Pre = ({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) => {
    const [isCopied, setIsCopied] = useState(false);
    const preRef = useRef<HTMLPreElement>(null);

    const copyToClipboard = async () => {
        if (preRef.current?.textContent) {
            await navigator.clipboard.writeText(preRef.current.textContent);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };

    // Extract language from className (e.g., "language-js" or from rehype-pretty-code's attributes)
    // rehype-pretty-code often passes data-language
    const lang = (props as any)["data-language"] || "text";

    return (
        <div className="relative group my-8 overflow-hidden rounded-xl border border-white/10 bg-[#0d1117]/80 backdrop-blur-sm shadow-2xl">
            {/* Window Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-white/5 border-b border-white/5">
                <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#ff5f56]/80 border border-[#e0443e]/50"></div>
                    <div className="w-3 h-3 rounded-full bg-[#ffbd2e]/80 border border-[#dea123]/50"></div>
                    <div className="w-3 h-3 rounded-full bg-[#27c93f]/80 border border-[#1aab29]/50"></div>
                </div>

                {/* Language Badge or Title */}
                <div className="font-mono text-xs text-muted-foreground uppercase tracking-wider font-bold">
                    {lang !== "text" ? lang : "CODE"}
                </div>

                {/* Copy Button */}
                <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-1.5 px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-xs text-muted-foreground hover:text-white transition-all border border-white/5"
                    aria-label="Copy code"
                >
                    {isCopied ? (
                        <>
                            <Check className="w-3.5 h-3.5 text-green-400" />
                            <span className="text-green-400">Copied</span>
                        </>
                    ) : (
                        <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                        </>
                    )}
                </button>
            </div>

            {/* Code Content */}
            <div className="relative">
                <pre
                    ref={preRef}
                    {...props}
                    className={clsx(
                        "overflow-x-auto p-4 py-6 text-sm font-mono leading-relaxed scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent bg-transparent",
                        props.className
                    )}
                >
                    {children}
                </pre>
            </div>
        </div>
    );
};
