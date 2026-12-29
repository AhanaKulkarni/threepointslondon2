import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, isAdminUser } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Supabase service client is not configured." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, avatar_url, role, provider, email_verified, created_at, last_sign_in_at"
    )
    .order("created_at", { ascending: false })
    .limit(2000);

  if (error) {
    return NextResponse.json(
      { success: false, error: "Failed to load registered users." },
      { status: 500 }
    );
  }

  const users = data || [];
  const format = req.nextUrl.searchParams.get("format");

  if (format === "csv") {
    const headers = [
      "Email",
      "Full Name",
      "Role",
      "Provider",
      "Email Verified",
      "Registered At",
      "Last Sign In",
    ];
    const rows = users.map((u) => [
      u.email,
      u.full_name || "",
      u.role,
      u.provider || "google",
      u.email_verified ? "Yes" : "No",
      u.created_at || "",
      u.last_sign_in_at || "",
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((r) => r.map(escapeCsvCell).join(",")),
    ].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tpl-registered-users-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  return NextResponse.json({
    success: true,
    count: users.length,
    users,
  });
}
