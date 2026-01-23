import { notFound } from "next/navigation";
import { getNote, getNotes, getCollections } from "@/lib/content";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Pre } from "@/components/mdx/Pre";
import { Callout } from "@/components/mdx/Callout";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Calendar, Tag, FileText, Share2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CodeTabs } from "@/components/mdx/CodeTabs";
import { TableOfContents } from "@/components/mdx/TableOfContents";
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypePrettyCode from 'rehype-pretty-code';

interface PageProps {
    params: { collection: string; slug: string };
}

export function generateStaticParams() {
    const collections = getCollections();
    let params: { collection: string; slug: string }[] = [];

    collections.forEach(collection => {
        const notes = getNotes(collection);
        notes.forEach(note => {
            params.push({ collection, slug: note.slug });
        });
    });

    return params;
}

const components = {
    pre: Pre,
    Callout,
    CodeTabs,
    Badge,
    h1: (props: any) => <h1 {...props} className="text-3xl md:text-4xl font-extrabold mt-12 mb-6 text-white tracking-tight" />,
    h2: (props: any) => (
        <h2 {...props} className="text-2xl font-bold mt-10 mb-4 flex items-center gap-3 text-foreground pb-2 border-b border-border/50 scroll-mt-24">
            <span className="w-1.5 h-6 bg-primary rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"></span>
            {props.children}
        </h2>
    ),
    h3: (props: any) => <h3 {...props} className="text-xl font-bold mt-8 mb-3 text-foreground" />,
    p: (props: any) => <p {...props} className="leading-7 mb-6 text-muted-foreground text-lg" />,
    ul: (props: any) => <ul {...props} className="list-disc pl-6 mb-6 space-y-2 text-muted-foreground" />,
    ol: (props: any) => <ol {...props} className="list-decimal pl-6 mb-6 space-y-2 text-muted-foreground" />,
    li: (props: any) => <li {...props} className="pl-2" />,
    a: (props: any) => <a {...props} className="text-primary hover:text-primary/80 font-medium underline underline-offset-4 decoration-primary/30 hover:decoration-primary transition-all" />,
    blockquote: (props: any) => (
        <blockquote {...props} className="border-l-4 border-primary/50 pl-6 py-2 italic text-muted-foreground bg-primary/5 rounded-r-lg my-8" />
    ),
    hr: (props: any) => <hr {...props} className="my-10 border-border" />,
    code: (props: any) => <code {...props} className="px-1.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-primary-foreground font-mono text-sm" />,
    table: (props: any) => (
        <div className="overflow-x-auto my-8 rounded-lg border border-border">
            <table {...props} className="w-full text-sm text-left" />
        </div>
    ),
    thead: (props: any) => <thead {...props} className="bg-secondary text-foreground uppercase text-xs font-bold" />,
    th: (props: any) => <th {...props} className="px-6 py-3 border-b border-border/50" />,
    td: (props: any) => <td {...props} className="px-6 py-4 border-b border-border/50 bg-card/50" />,
};

function getHeadings(content: string) {
    const regex = /^##\s+(.*)$/gm;
    let match;
    const headings = [];
    while ((match = regex.exec(content)) !== null) {
        headings.push({
            text: match[1],
            slug: match[1]
                .toLowerCase()
                .replace(/[^\w\s-]/g, '') // Remove non-word chars (parentheses, etc)
                .replace(/\s+/g, '-')     // Replace spaces with -
        });
    }
    return headings;
}

export default async function NotePage({ params }: PageProps) {
    const { collection, slug } = await params;
    const note = getNote(collection, slug);

    if (!note) {
        notFound();
    }

    const headings = getHeadings(note.content);

    return (
        <div className="container mx-auto max-w-7xl px-4 md:px-8 py-8">

            {/* Back Link */}
            <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-white mb-8 transition-colors">
                <ChevronLeft className="w-4 h-4" />
                Back to Home
            </Link>

            <header className="mb-12 border-b border-border/50 pb-8 flex justify-between items-start">
                <div className="space-y-4">
                    <div className="flex gap-3">
                        <Badge variant="secondary" className="uppercase tracking-wider font-bold">
                            <div className="w-2 h-2 rounded-full bg-[#3776AB] mr-2"></div>
                            {collection}
                        </Badge>
                        {note.tags && note.tags.slice(0, 1).map(tag => (
                            <Badge key={tag} variant="default" className="bg-blue-500/10 text-blue-400 border-blue-500/20 uppercase">
                                {tag}
                            </Badge>
                        ))}
                    </div>

                    <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
                        {note.title}
                    </h1>

                    {note.excerpt && (
                        <p className="text-xl text-muted leading-relaxed max-w-3xl">
                            {note.excerpt}
                        </p>
                    )}

                    <div className="flex items-center gap-6 text-sm text-muted-foreground pt-2">
                        {note.date && (
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                {new Date(note.date).toLocaleDateString()}
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4" />
                            10 min read
                        </div>
                        {note.tags && (
                            <div className="flex items-center gap-2">
                                <Tag className="w-4 h-4" />
                                {note.tags.join(", ")}
                            </div>
                        )}
                    </div>
                </div>

                <Button variant="outline" className="hidden md:flex gap-2 bg-secondary/50 border-border">
                    <Share2 className="w-4 h-4" />
                    Share
                </Button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-12 relative">
                {/* Left Sidebar: Table of Contents */}
                <aside className="hidden lg:block col-span-1">
                    <TableOfContents headings={headings} />
                </aside>

                {/* Main Content */}
                <article className="col-span-1 lg:col-span-3 min-w-0">
                    <div className="bg-card/30 rounded-2xl border border-border/50 p-6 md:p-10">
                        <MDXRemote
                            source={note.content}
                            components={components}
                            options={{
                                mdxOptions: {
                                    remarkPlugins: [remarkGfm],
                                    rehypePlugins: [
                                        rehypeSlug,
                                        [rehypeAutolinkHeadings, { behavior: 'wrap' }],
                                        [rehypePrettyCode, {
                                            theme: 'tokyo-night',
                                            keepBackground: false,
                                        }]
                                    ]
                                }
                            }}
                        />
                    </div>
                </article>

            </div>
        </div>
    );
}
