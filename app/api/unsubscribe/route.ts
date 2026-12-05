import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

/**
 * One-click unsubscribe (2026-12-04). Linked from every welcome email
 * (and usable in any future transactional send): marks the contact
 * `unsubscribed: true` in the Resend audience and shows a small branded
 * confirmation page.
 *
 * The link carries an HMAC of the email (keyed with UNSUBSCRIBE_SECRET)
 * so third parties can't unsubscribe addresses they don't control. The
 * token derivation must stay in sync with unsubscribeToken() in
 * app/api/subscribe/route.ts.
 *
 * GET for humans clicking the link; POST for mailbox providers doing
 * RFC 8058 one-click (List-Unsubscribe-Post). Public route — see
 * middleware.ts; recipients are logged out by definition.
 */

const RESEND = "https://api.resend.com";

function token(email: string, secret: string): string {
  return createHmac("sha256", secret).update(email).digest("hex");
}

function page(title: string, body: string, status: number): NextResponse {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>${title} — Mineral Risk Analytics</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF3EC">
  <div style="max-width:560px;margin:0 auto;padding:48px 20px;font-family:Georgia,'Times New Roman',serif">
    <div style="font-size:12px;letter-spacing:0.16em;color:#9E7B72;text-transform:uppercase;margin-bottom:14px">Mineral Risk Analytics</div>
    <div style="height:3px;background-color:#4A1419"></div>
    <div style="background-color:#FFFFFF;border:1px solid #E5D4C5;border-top:none;padding:36px 40px">
      <h1 style="font-size:24px;line-height:1.25;font-weight:600;color:#4A1419;margin:0 0 14px">${title}</h1>
      <p style="font-size:16px;line-height:1.65;color:#4A1419;margin:0">${body}</p>
    </div>
  </div>
</body>
</html>`;
  return new NextResponse(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

async function handle(req: NextRequest): Promise<NextResponse> {
  const email = (req.nextUrl.searchParams.get("e") ?? "").trim().toLowerCase();
  const given = req.nextUrl.searchParams.get("t") ?? "";

  const key = process.env.RESEND_API_KEY;
  const audienceId = process.env.RESEND_AUDIENCE_ID;
  const secret = process.env.UNSUBSCRIBE_SECRET;
  if (!key || !audienceId || !secret) {
    return page(
      "Something went wrong.",
      "Unsubscribe isn’t configured on this deployment. Please reply to any of our emails and we’ll remove you by hand.",
      503,
    );
  }

  if (!email || !given) {
    return page(
      "That link looks incomplete.",
      "The unsubscribe link is missing part of its address. Please use the link from our email, unedited — or reply to any of our emails and we’ll remove you by hand.",
      400,
    );
  }

  const expected = token(email, secret);
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return page(
      "That link didn’t check out.",
      "This unsubscribe link isn’t valid for that address. Please use the link from our email, unedited — or reply to any of our emails and we’ll remove you by hand.",
      400,
    );
  }

  const res = await fetch(
    `${RESEND}/audiences/${audienceId}/contacts/${encodeURIComponent(email)}`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ unsubscribed: true }),
    },
  );
  // A contact that was already deleted is as unsubscribed as it gets.
  if (!res.ok && res.status !== 404) {
    return page(
      "We couldn’t finish that.",
      "Your link is valid, but updating the list didn’t go through. Please try the link again in a minute — or reply to any of our emails and we’ll remove you by hand.",
      502,
    );
  }

  return page(
    "You’re unsubscribed.",
    "That address won’t receive the digest anymore. If you change your mind, the subscribe box on the site will have you back in one click.",
    200,
  );
}

export async function GET(req: NextRequest) {
  return handle(req);
}

/** RFC 8058 one-click (mailbox providers POST with no body we need). */
export async function POST(req: NextRequest) {
  return handle(req);
}
