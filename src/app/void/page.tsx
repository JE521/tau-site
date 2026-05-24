/* /void — full post archive, page 1. Paginated via /void/p/[n]. */

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { PostArchive, POSTS_PER_PAGE } from "@/components/PostArchive";
import { POSTS } from "@/data/posts";

export const metadata = { title: "/void — full post archive — τ" };

export default function VoidIndex() {
  const totalPages = Math.max(1, Math.ceil(POSTS.length / POSTS_PER_PAGE));
  return (
    <>
      <PageHeader
        path="~/void"
        title="all the screaming."
        blurb="every post i've made. newest first."
      />
      <p className="mb-8">
        <Link href="/" className="font-mono text-sm text-purple hover:text-pink">
          ← back to home
        </Link>
      </p>
      <PostArchive page={1} totalPages={totalPages} />
    </>
  );
}
