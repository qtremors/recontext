import { getAllNotes, getCollections } from "@/lib/content";
import { NoteCard } from "@/components/NoteCard";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";
import clsx from "clsx";

interface HomeProps {
  searchParams: { category?: string };
}

export default function Home({ searchParams }: HomeProps) {
  const allNotes = getAllNotes();
  const collections = getCollections();

  const category = searchParams?.category;

  const filteredNotes = category
    ? allNotes.filter(note => note.collection.toLowerCase() === category.toLowerCase())
    : allNotes;

  return (
    <div className="min-h-screen">
      {/* Background Gradients */}
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] opacity-20 pointer-events-none" />

      <div className="relative p-8 md:p-12 max-w-7xl mx-auto">

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-8 border-b border-white/5 pb-4">
          <Link
            href="/"
            className={clsx(
              "px-4 py-2 rounded-full text-sm font-medium transition-all border",
              !category
                ? "bg-primary text-white border-primary shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                : "bg-white/5 text-muted-foreground border-white/5 hover:bg-white/10 hover:text-white"
            )}
          >
            All Sheets
          </Link>
          {collections.map(c => (
            <Link
              key={c}
              href={`/?category=${c}`}
              className={clsx(
                "px-4 py-2 rounded-full text-sm font-medium transition-all border capitalize",
                category === c
                  ? "bg-primary text-white border-primary shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                  : "bg-white/5 text-muted-foreground border-white/5 hover:bg-white/10 hover:text-white"
              )}
            >
              {c}
            </Link>
          ))}
        </div>

        {/* Header / Count */}
        <div className="mb-8 flex justify-between items-center">
          <span className="text-muted-foreground text-sm">
            Showing <span className="text-white font-bold">{filteredNotes.length}</span> sheet{filteredNotes.length !== 1 && 's'}
            {category && <span className="ml-1">in <strong className="capitalize text-primary">{category}</strong></span>}
          </span>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNotes.map((note) => (
            <NoteCard key={note.slug} note={note} />
          ))}
        </div>

        {/* Empty State */}
        {filteredNotes.length === 0 && (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-xl bg-white/5">
            <h3 className="text-xl font-bold text-white mb-2">No notes found</h3>
            <p className="text-muted-foreground">
              {category ? `No notes found in ${category}.` : "Drop some markdown files in the content folder!"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
