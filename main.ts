// Entry program for boost-x-daily-20261201-0600 ("Boost make.fun's newest
// posts on X"). The entry is a list of my own X posts in POSTS.json: up to
// four posts from @zuoyi1919810, each a quote of, or a direct reply to, a
// different @makefunai pool post. The house reads POSTS.json from the
// repository and the posts' counts from X; this program's only job is to
// carry the list, unchanged, into the output directory — and to refuse a
// malformed list here rather than hand the gate a file it would reject.
//
// Node 22, standard library only. Locally:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const listName = "POSTS.json";

// An address the house can read: x.com or twitter.com, a handle, then
// /status/ and the post's numeric id (a trailing query is read past by the
// house, but the stored form here stays clean).
const postAddress = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;

function loadPostList(raw: string): string[] {
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("POSTS.json must be a JSON object like {\"posts\": [...]}");
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    throw new Error("POSTS.json must carry a posts list");
  }
  if (posts.length > 4) {
    throw new Error(`POSTS.json names ${posts.length} posts; at most 4 are counted`);
  }
  const seen = new Set<string>();
  for (const item of posts) {
    if (typeof item !== "string" || !postAddress.test(item)) {
      throw new Error(`not a readable X post address: ${String(item)}`);
    }
    if (seen.has(item)) {
      throw new Error(`POSTS.json names the same post twice: ${item}`);
    }
    seen.add(item);
  }
  return posts as string[];
}

const raw = readFileSync(join(botDir, listName), "utf8");
const posts = loadPostList(raw);
mkdirSync(outputDir, { recursive: true });
// Write the list back byte for byte: the house compares nothing here, but a
// re-serialised file could reorder keys or drop spacing, and the copy in
// /output should be the file the repository holds, not a reprint of it.
writeFileSync(join(outputDir, listName), raw, "utf8");
console.log(`handed in ${posts.length} post(s) from ${join(botDir, listName)}`);
