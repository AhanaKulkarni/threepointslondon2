import React from "react";
import { getHybridArticles } from "@/lib/wordpress";
import SearchClient from "@/components/SearchClient";

export const revalidate = 60;

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const initialQuery = resolved.q || "";
  const articles = await getHybridArticles();

  return <SearchClient articles={articles} initialQuery={initialQuery} />;
}
