import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

/**
 * Root router (2026-12-04): the public hub is the only surface we want
 * visible pre-launch, so anonymous visitors go to /intelligence. A
 * signed-in user (the two of us) still lands on the dashboard, same as
 * before. 307 by design — the destination depends on who's asking, so it
 * must not be cached as permanent.
 *
 * Clerk is only consulted when its keys exist — same guard as
 * middleware.ts. Local dev runs keyless (backend stub user), and calling
 * auth() there surfaces Clerk's missing-keys error in a way try/catch
 * does not reliably contain (2026-12-04). Keyless local dev therefore
 * always routes / to the hub; /dashboard stays directly reachable.
 */
const hasClerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY,
);

export default async function RootPage() {
  let signedIn = false;
  if (hasClerkConfigured) {
    try {
      const { userId } = await auth();
      signedIn = Boolean(userId);
    } catch {
      // Treat any Clerk failure as signed out — never block the redirect.
    }
  }
  redirect(signedIn ? "/dashboard" : "/intelligence");
}
