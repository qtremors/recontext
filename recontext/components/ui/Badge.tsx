import clsx from "clsx";

interface BadgeProps {
    children: React.ReactNode;
    variant?: "default" | "outline" | "secondary" | "accent" | "glass";
    className?: string;
}

export function Badge({ children, variant = "glass", className }: BadgeProps) {
    const variants = {
        default: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        outline: "bg-transparent border-white/10 text-muted-foreground",
        secondary: "bg-white/5 text-muted-foreground border-white/5",
        accent: "bg-purple-500/10 text-purple-400 border-purple-500/20",
        glass: "bg-white/5 backdrop-blur-md border-white/10 text-white shadow-sm",
    };

    return (
        <span
            className={clsx(
                "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors",
                variants[variant],
                className
            )}
        >
            {children}
        </span>
    );
}
