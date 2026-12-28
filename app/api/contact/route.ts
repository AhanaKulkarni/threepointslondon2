import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

const ALLOWED_PURPOSES = [
  "Advertising / Collaborations",
  "Corrections / Complaints",
  "Work at Three Points London",
  "Other / General",
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_LIMIT_WINDOW_MS = 60_000;
const lastSubmissionByKey = new Map<string, number>();

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanText(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400 }
      );
    }

    // Honeypot anti-spam trap (hidden field must stay empty)
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json(
        { success: false, error: "Submission rejected." },
        { status: 400 }
      );
    }

    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 254).toLowerCase();
    const purpose = cleanText(body.purpose ?? body.subject, 120);
    const message = cleanText(body.message, 5000);

    if (name.length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your name." },
        { status: 400 }
      );
    }

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!ALLOWED_PURPOSES.includes(purpose as (typeof ALLOWED_PURPOSES)[number])) {
      return NextResponse.json(
        { success: false, error: "Please select a valid Purpose of Enquiry." },
        { status: 400 }
      );
    }

    if (message.length < 10) {
      return NextResponse.json(
        { success: false, error: "Please enter a message of at least 10 characters." },
        { status: 400 }
      );
    }

    // Basic per-IP + email rate limiting (1 request per 60s)
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rateKey = `${ip}:${email}`;
    const now = Date.now();
    const previous = lastSubmissionByKey.get(rateKey) || 0;
    if (now - previous < RATE_LIMIT_WINDOW_MS) {
      return NextResponse.json(
        {
          success: false,
          error: "Please wait a minute before sending another message.",
        },
        { status: 429 }
      );
    }

    const apiKey = (process.env.RESEND_API_KEY || "").trim();
    const fromEmail = (process.env.CONTACT_FROM_EMAIL || "").trim();
    const toEmail = (
      process.env.CONTACT_TO_EMAIL || "vayam@threepointslondon.com"
    ).trim();

    if (!apiKey || !fromEmail) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Contact email delivery is temporarily unavailable. Please email vayam@threepointslondon.com directly.",
        },
        { status: 503 }
      );
    }

    const timestampIso = new Date().toISOString();
    const emailSubject = `[TPL Contact] — ${purpose}`;

    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      replyTo: email,
      subject: emailSubject,
      text: [
        "Three Points London — Contact Enquiry",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Purpose of Enquiry: ${purpose}`,
        `Submitted: ${timestampIso}`,
        "",
        "Message:",
        message,
      ].join("\n"),
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 620px; padding: 24px; border: 1px solid #E3E5EA; border-radius: 8px; color: #111317; background: #FFFFFF;">
          <h2 style="color: #1D2B45; margin: 0 0 6px 0; font-size: 20px;">Three Points London — Contact Enquiry</h2>
          <p style="color: #5C6370; font-size: 13px; margin: 0 0 18px 0;">Submitted via threepointslondon.com/contact</p>
          <hr style="border: none; border-top: 1px solid #E3E5EA; margin: 16px 0;" />
          <p style="margin: 6px 0; font-size: 14px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p style="margin: 6px 0; font-size: 14px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p style="margin: 6px 0; font-size: 14px;"><strong>Purpose of Enquiry:</strong> ${escapeHtml(purpose)}</p>
          <p style="margin: 6px 0 16px 0; font-size: 13px; color: #5C6370;"><strong>Submitted:</strong> ${escapeHtml(timestampIso)}</p>
          <div style="background: #F6F7F9; padding: 16px; border-left: 3px solid #1D2B45; font-size: 14px; line-height: 1.65; white-space: pre-wrap;">${escapeHtml(message)}</div>
        </div>
      `,
    });

    if (error || !data?.id) {
      console.error("[TPL Contact Resend Delivery Failed]");
      return NextResponse.json(
        {
          success: false,
          error:
            "We could not deliver your message right now. Please try again shortly.",
        },
        { status: 502 }
      );
    }

    lastSubmissionByKey.set(rateKey, now);

    return NextResponse.json({
      success: true,
      messageId: data.id,
      timestamp: timestampIso,
    });
  } catch {
    console.error("[TPL Contact API Error]");
    return NextResponse.json(
      {
        success: false,
        error:
          "We could not process your message right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
