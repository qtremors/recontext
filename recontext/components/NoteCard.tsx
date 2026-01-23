import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Clock, Box, Database, Code2, Terminal, Cpu, FileText } from "lucide-react";
import clsx from "clsx";
import { Note } from "@/lib/content";

interface NoteCardProps {
    note: Note;
}

const iconMap: Record<string, any> = {
    python: Box,
    django: Database,
    react: Code2,
    typescript: Code2,
    git: Terminal,
    ai: Cpu,
    default: FileText,
};

export function NoteCard({ note }: NoteCardProps) {
    // Determine icon based on collection
    const Icon = iconMap[note.collection.toLowerCase()] || iconMap.default;

    // Determine difficulty color
    const difficultyVariant =
        note.difficulty === "Beginner" ? "success" :
            note.difficulty === "Advanced" ? "accent" : "default";

    const difficultyColor =
        note.difficulty === "Beginner" ? "text-green-400 bg-green-500/10 border-green-500/20" :
            note.difficulty === "Advanced" ? "text-purple-400 bg-purple-500/10 border-purple-500/20" :
                "text-blue-400 bg-blue-500/10 border-blue-500/20";

    return (
        <Link href={`/${note.collection}/${note.slug}`} className="block group">
            <div className="h-full p-6 rounded-xl border border-white/5 bg-[#0f172a]/50 hover:bg-[#1e293b]/50 backdrop-blur-sm transition-all duration-300 hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1 relative overflow-hidden">

                {/* Top Row: Icon + Collection & Difficulty */}
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-white/5 border border-white/5 group-hover:border-white/10 transition-colors">
                            <Icon className="w-5 h-5 text-muted-foreground group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-sm font-medium text-muted-foreground capitalize group-hover:text-white transition-colors">
                            {note.collection}
                        </span>
                    </div>
                    <span className={clsx("px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider border", difficultyColor)}>
                        {note.difficulty}
                    </span>
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary transition-colors line-clamp-1">
                    {note.title}
                </h3>

                {/* Description */}
                <p className="text-muted-foreground text-sm leading-relaxed mb-6 line-clamp-2 h-10">
                    {note.excerpt}
                </p>

                {/* Footer: Time & Tags */}
                <div className="flex items-center justify-between mt-auto pt-6 border-t border-white/5">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3.5 h-3.5" />
                        {note.readingTime}
                    </div>

                    <div className="flex gap-2">
                        {note.tags?.slice(0, 2).map(tag => (
                            <span key={tag} className="px-2 py-1 rounded bg-white/5 text-[10px] text-muted-foreground border border-white/5">
                                {tag}
                            </span>
                        ))}
                        {note.tags && note.tags.length > 2 && (
                            <span className="px-2 py-1 rounded bg-white/5 text-[10px] text-muted-foreground border border-white/5">
                                +{note.tags.length - 2} more
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </Link>
    );
}
