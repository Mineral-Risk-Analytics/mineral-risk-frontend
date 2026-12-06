import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  // Root is public (2026-12-04): app/page.tsx routes visitors to the hub
  // and signed-in users to the dashboard — without this entry Clerk
  // bounced anonymous visitors to /login before that redirect could run.
  "/",
  "/login(.*)",
  "/api/webhooks/(.*)",
  // Public newsletter signup (2026-12-04): the hub's SubscribeBox posts
  // here from logged-out visitors — without this entry auth.protect()
  // answered them 404. The route handler does its own input validation.
  "/api/subscribe",
  // One-click unsubscribe from emails (2026-12-04): recipients are logged
  // out by definition; the route verifies its own HMAC token.
  "/api/unsubscribe",
  "/intelligence(.*)",
]);

const hasClerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY,
);

export default hasClerkConfigured
  ? clerkMiddleware(async (auth, req) => {
      if (!isPublicRoute(req)) {
        await auth.protect();
      }
    })
  : () => NextResponse.next();

export const config = {
  matcher: [
    // Skip Next internals + static files unless invoked via API
    "/((?!_next|.*\\..*).*)",
    "/(api|trpc)(.*)",
  ],
};
