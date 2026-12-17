import { NextResponse, type NextRequest } from "next/server";

/**
 * 1. Maintenance mode: set MAINTENANCE_MODE=1 to show the maintenance page (HTTP 503) to the public.
 *    Staff can still reach /admin.
 * 2. /admin: no session cookie means redirect to login. This is only a cookie-presence check (proxy cannot
 *    hit the database). Every admin page and server action re-validates the session via requireAdmin()/assertAdmin().
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  if (!isAdmin) {
    if (process.env.MAINTENANCE_MODE === "1" && pathname !== "/maintenance") {
      const res = NextResponse.rewrite(new URL("/maintenance", req.url), { status: 503 });
      res.headers.set("Retry-After", "3600");
      res.headers.set("Cache-Control", "no-store");
      return res;
    }
    // Keep the readable "signed in" hint in step with the session cookie (sessions from before the hint existed, or a
    // hint left behind after the session cookie expired). Only touches the response when the two disagree.
    const res = NextResponse.next();
    const session = Boolean(req.cookies.get("fixit_customer"));
    const hint = Boolean(req.cookies.get("fixit_signed_in"));
    if (session && !hint) res.cookies.set("fixit_signed_in", "1", { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 24 * 3600 });
    if (!session && hint) res.cookies.delete("fixit_signed_in");
    return res;
  }

  const open = pathname === "/admin/login" || pathname.startsWith("/admin/login/") || pathname === "/admin/setup";
  const res = !open && !req.cookies.get("fixit_admin")
    ? NextResponse.redirect(new URL("/admin/login", req.url))
    : NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

// Everything except Next internals, API routes and static files.
export const config = { matcher: ["/((?!_next/|api/|favicon.ico|.*\\..*).*)"] };
