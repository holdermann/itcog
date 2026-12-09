import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const trips = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/trips' }),
  schema: z.object({
    title: z.string(),
    seoTitle: z.string().optional(),
    description: z.string().optional(),
    keyword: z.string().optional(),
    tripType: z.enum(['ski', 'climb', 'seven-summits', 'rock-climbing', 'trek']),
    destinations: z.array(z.string()).default([]),
    activities: z.array(z.string()).default([]),
    heroImage: z.string().optional(),
    gallery: z.array(z.string()).default([]),
    priceFrom: z.number().nullable().optional(),
    durationDays: z.number().nullable().optional(),
    groupSize: z.number().nullable().optional(),
    season: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    heroImage: z.string().optional(),
    pubDate: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { trips, posts };
