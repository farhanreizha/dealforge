import { NextResponse, type NextRequest } from "next/server";
import { ROLE_ROUTE_MAP } from "@/modules/auth/redirect";
import {
  ROLE_HOME_PATH,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/server/auth/session";

function buildLoginRedirectUrl(request: NextRequest): URL {
  const loginUrl = new URL("/login", request.url);
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.searchParams.set("next", nextPath);
  return loginUrl;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matchedPrefix = Object.keys(ROLE_ROUTE_MAP).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!matchedPrefix) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(buildLoginRedirectUrl(request));
  }

  const user = await verifySessionToken(token);
  if (!user) {
    const res = NextResponse.redirect(buildLoginRedirectUrl(request));
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  const allowedRoles = ROLE_ROUTE_MAP[matchedPrefix];
  if (!allowedRoles.includes(user.role)) {
    return NextResponse.redirect(new URL(ROLE_HOME_PATH[user.role], request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/creator/:path*",
    "/manager/:path*",
    "/brand/:path*",
    "/finance/:path*",
    "/deals/:path*",
  ],
};
