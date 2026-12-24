import React from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ArticleDetailView from "@/components/ArticleDetailView";
import {
  buildArticleMetadata,
  resolveArticleWithTags,
} from "@/lib/article-resolver";
import { getArticleUrl } from "@/lib/utils";

export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await resolveArticleWithTags(slug);
  return buildArticleMetadata(article);
}

export default async function ChelseaArticlePage({
  params,
}: {
  params: Promise<{ desk: string; slug: string }>;
}) {
  const { desk, slug } = await params;
  const article = await resolveArticleWithTags(slug);
  if (!article) notFound();

  const canonical = getArticleUrl(article);
  if (canonical !== `/chelsea/${desk.toLowerCase()}/${slug}`) {
    permanentRedirect(canonical);
  }

  return <ArticleDetailView article={article} />;
}
