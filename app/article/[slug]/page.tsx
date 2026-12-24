import { notFound, permanentRedirect } from "next/navigation";
import { resolveArticleWithTags } from "@/lib/article-resolver";
import { getArticleUrl } from "@/lib/utils";

export const revalidate = 0;

export default async function LegacyArticleRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await resolveArticleWithTags(slug);
  if (!article) {
    notFound();
  }
  permanentRedirect(getArticleUrl(article));
}
