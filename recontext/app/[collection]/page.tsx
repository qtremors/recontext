import Link from "next/link";
import { getNotes, getCollections } from "@/lib/content";
import { notFound } from "next/navigation";
import { FileText, Calendar, Box } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface PageProps {
    params: { collection: string };
}

export function generateStaticParams() {
    const collections = getCollections();
    return collections.map((collection) => ({
        collection,
    }));
}

export default async function CollectionPage({ params }: PageProps) {
    const { collection } = await params;
    const notes = getNotes(collection);

    if (!notes.length && getCollections().indexOf(collection) === -1) {
        notFound();
    }

    // Capitalize collection name
    const title = collection.charAt(0).toUpperCase() + collection.slice(1);

    return (
        <div className="p-8 md:p-12 max-w-7xl mx-auto">
            <header className="mb-12 border-b border-border pb-8">
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-md bg-primary/10 text-primary">
                        <Box className="w-6 h-6" />
                    </div>
                    <Badge variant="outline">Collection</Badge>
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold mb-4 text-white tracking-tight">{title}</h1>
                <p className="text-xl text-muted">A curated collection of {notes.length} research notes.</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {notes.length === 0 ? (
                    <div className="col-span-full text-center py-20 bg-card rounded-xl border border-dashed border-border">
                        <p className="text-muted">No notes found in this collection.</p>
                    </div>
                ) : (
                    notes.map((note) => (
                        <Card
                            key={note.slug}
                            href={`/${collection}/${note.slug}`}
                            className="h-full"
                        >
                            <div className="flex flex-col h-full">
                                <div className="flex-1">
                                    <h2 className="text-xl font-bold group-hover:text-primary transition-colors mb-3 line-clamp-2">
                                        {note.title}
                                    </h2>
                                    {note.excerpt && (
                                        <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed mb-4">{note.excerpt}</p>
                                    )}
                                </div>

                                <div className="pt-4 mt-auto border-t border-border/50 flex items-center justify-between text-xs text-muted">
                                    <div className="flex items-center gap-2">
                                        {note.date && (
                                            <span className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(note.date).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                    <span className="flex items-center gap-1 font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                                        Read <FileText className="w-3 h-3" />
                                    </span>
                                </div>
                            </div>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
