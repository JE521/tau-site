/* /void/p/[page] — paginated post archive. */

import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { PostArchive, POSTS_PER_PAGE } from "@/components/PostArchive";
import { POSTS } from "@/data/posts";

export function generateStaticParams() {
  const total = Math.max(1, Math.ceil(POSTS.length / POSTS_PER_PAGE));
  // Generate /void/p/2 .. /void/p/N. Page 1 lives at /void.
  // Special case: if there's only 1 page total (very few posts), we still
  // need to return at least one param — Next.js refuses an empty list under
  // output: 'export'. /void/p/1 just renders the same content as /void.
  if (total <= 1) return [{ page: "1" }];
  return Array.from({ length: total - 1 }, (_, i) => ({ page: String(i + 2) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  return { title: `/void · page ${page} — τ` };
}

export default async function VoidPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const n = Number.parseInt(page, 10);
  const totalPages = Math.max(1, Math.ceil(POSTS.length / POSTS_PER_PAGE));
  if (!Number.isInteger(n) || n < 1 || n > totalPages) notFound();

  return (
    <>
      <PageHeader
        path={`~/void/p/${n}`}
        title="all the screaming."
        blurb={`page ${n} of ${totalPages}.`}
      />
      <p className="mb-8">
        <Link href="/" className="font-mono text-sm text-purple hover:text-pink">
          ← back to home
        </Link>
      </p>
      <PostArchive page={n} totalPages={totalPages} />
    </>
  );
}
