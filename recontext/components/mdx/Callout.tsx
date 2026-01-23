import { AlertTriangle, Zap, CheckCircle, Info, Flame, AlertOctagon } from "lucide-react";
import clsx from "clsx";

interface CalloutProps {
    type?: "note" | "warning" | "danger" | "success" | "tip";
    title?: string;
    children: React.ReactNode;
}

const icons = {
    note: Info,
    warning: AlertTriangle,
    danger: Flame,
    success: CheckCircle,
    tip: Zap,
};

// "Cosmic" Styles matching the screenshot (dark, colored left border, glass bg)
const styles = {
    note: "border-l-4 border-l-blue-500 bg-blue-500/5 hover:bg-blue-500/10",
    warning: "border-l-4 border-l-yellow-500 bg-yellow-500/5 hover:bg-yellow-500/10",
    danger: "border-l-4 border-l-red-500 bg-red-500/5 hover:bg-red-500/10",
    success: "border-l-4 border-l-green-500 bg-green-500/5 hover:bg-green-500/10",
    tip: "border-l-4 border-l-purple-500 bg-purple-500/5 hover:bg-purple-500/10",
};

export function Callout({ type = "note", title, children }: CalloutProps) {
    const Icon = icons[type];
    const style = styles[type];

    return (
        <div className={clsx("my-8 p-5 rounded-r-lg border-y border-r border-white/5 flex gap-4 transition-colors", style)}>
            <div className="shrink-0 mt-0.5">
                <Icon className={clsx("w-6 h-6", {
                    "text-blue-400": type === "note",
                    "text-yellow-400": type === "warning",
                    "text-red-400": type === "danger",
                    "text-green-400": type === "success",
                    "text-purple-400": type === "tip",
                })} />
            </div>
            <div className="prose-sm text-muted-foreground w-full">
                {title && <h5 className="text-base font-bold text-white mb-2">{title}</h5>}
                <div className="leading-relaxed [&>p:last-child]:mb-0">
                    {children}
                </div>
            </div>
        </div>
    );
}
