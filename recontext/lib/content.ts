import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

// Content is located one directory up from the next.js app
const CONTENT_DIR = path.join(process.cwd(), '../content');

export interface Note {
    slug: string;
    collection: string;
    title: string;
    date?: string;
    tags?: string[];
    excerpt?: string;
    content: string;
    difficulty: "Beginner" | "Intermediate" | "Advanced";
    readingTime: string;
    [key: string]: any;
}

function inferTitle(slug: string): string {
    return slug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function inferDate(filePath: string): string {
    const stats = fs.statSync(filePath);
    return stats.birthtime.toISOString();
}

function inferExcerpt(content: string): string {
    const paragraph = content.split('\n\n').find(p => p.trim().length > 0 && !p.startsWith('#') && !p.startsWith('!'));
    return paragraph ? paragraph.slice(0, 160) + (paragraph.length > 160 ? '...' : '') : 'No description available.';
}

function inferDifficulty(content: string, title: string): "Beginner" | "Intermediate" | "Advanced" {
    const lowerContent = (content + title).toLowerCase();
    if (lowerContent.includes("advanced") || lowerContent.includes("complex") || lowerContent.includes("architecture")) return "Advanced";
    if (lowerContent.includes("beginner") || lowerContent.includes("intro") || lowerContent.includes("basic")) return "Beginner";
    return "Intermediate";
}

function estimateReadingTime(content: string): string {
    const wordsPerMinute = 200;
    const words = content.trim().split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    return `${minutes} min`;
}

export function getCollections(): string[] {
    if (!fs.existsSync(CONTENT_DIR)) return [];
    return fs.readdirSync(CONTENT_DIR).filter(file => {
        return fs.statSync(path.join(CONTENT_DIR, file)).isDirectory();
    });
}

export function getNotes(collection: string): Note[] {
    const collectionPath = path.join(CONTENT_DIR, collection);
    if (!fs.existsSync(collectionPath)) return [];

    const files = fs.readdirSync(collectionPath).filter(file => file.endsWith('.md') || file.endsWith('.mdx'));

    return files.map(file => {
        const filePath = path.join(collectionPath, file);
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const { data, content } = matter(fileContent);
        const slug = file.replace(/\.mdx?$/, '');

        return {
            slug,
            collection,
            title: data.title || inferTitle(slug),
            date: data.date || inferDate(filePath),
            excerpt: data.excerpt || inferExcerpt(content),
            difficulty: data.difficulty || inferDifficulty(content, data.title || slug),
            readingTime: estimateReadingTime(content),
            content,
            ...data,
        };
    });
}

export function getAllNotes(): Note[] {
    const collections = getCollections();
    let allNotes: Note[] = [];
    collections.forEach(collection => {
        allNotes = [...allNotes, ...getNotes(collection)];
    });
    return allNotes;
}

export function getNote(collection: string, slug: string): Note | null {
    const extensions = ['.md', '.mdx'];
    for (const ext of extensions) {
        const filePath = path.join(CONTENT_DIR, collection, `${slug}${ext}`);
        if (fs.existsSync(filePath)) {
            const fileContent = fs.readFileSync(filePath, 'utf-8');
            const { data, content } = matter(fileContent);
            return {
                slug,
                collection,
                title: data.title || inferTitle(slug),
                date: data.date || inferDate(filePath),
                excerpt: data.excerpt || inferExcerpt(content),
                difficulty: data.difficulty || inferDifficulty(content, data.title || slug),
                readingTime: estimateReadingTime(content),
                content,
                ...data,
            };
        }
    }
    return null;
}
