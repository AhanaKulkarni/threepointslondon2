import { NextRequest, NextResponse } from "next/server";
import {
  fetchWordPressPostsWithMeta,
  inspectWordPressConnection,
} from "@/lib/wordpress";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const wpUrl =
      body.endpoint ||
      process.env.NEXT_PUBLIC_WORDPRESS_URL ||
      process.env.WORDPRESS_API_URL ||
      "https://cms.threepointslondon.com";

    const diagnostics = await inspectWordPressConnection(wpUrl);

    if (!diagnostics.connected) {
      return NextResponse.json(
        {
          success: false,
          connected: false,
          endpoint: wpUrl,
          transportMode: diagnostics.mode,
          resolvedUrl: diagnostics.resolvedRootUrl,
          prettyUrlStatus: diagnostics.prettyUrlStatus,
          message:
            diagnostics.error ||
            `Could not connect to WordPress REST API at ${wpUrl}.`,
          postsCount: 0,
          timestamp: new Date().toISOString(),
        },
        { status: 502 }
      );
    }

    const postsResult = await fetchWordPressPostsWithMeta({
      endpoint: wpUrl,
      perPage: 10,
      revalidate: false,
    });

    const modeNote =
      diagnostics.mode === "rest_route"
        ? `Connected via index.php?rest_route= fallback (pretty /wp-json/ returned HTTP ${diagnostics.prettyUrlStatus ?? 404}).`
        : "Connected via standard /wp-json/ REST API.";

    let message = "";
    if (postsResult.error) {
      message = `${modeNote} However, querying /wp/v2/posts failed: ${postsResult.error}`;
    } else if (postsResult.total === 0) {
      message = `${modeNote} WordPress "${diagnostics.siteName || "CMS"}" is reachable (${diagnostics.postTypes.length} post types, ${diagnostics.totalCategories} category, ${diagnostics.totalUsers} user), and currently has 0 published posts.`;
    } else {
      message = `${modeNote} Found ${postsResult.total} published posts (mapped ${postsResult.articles.length}).`;
    }

    return NextResponse.json({
      success: !postsResult.error,
      connected: true,
      endpoint: wpUrl,
      transportMode: postsResult.mode,
      resolvedUrl: postsResult.resolvedUrl,
      prettyUrlStatus: diagnostics.prettyUrlStatus,
      siteName: diagnostics.siteName,
      postTypes: diagnostics.postTypes.map((t) => t.slug),
      postsCount: postsResult.total,
      totalPages: postsResult.totalPages,
      categoriesCount: diagnostics.totalCategories,
      usersCount: diagnostics.totalUsers,
      message,
      sampleArticles: postsResult.articles.slice(0, 3),
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to sync WordPress";
    return NextResponse.json(
      { success: false, connected: false, message },
      { status: 500 }
    );
  }
}
