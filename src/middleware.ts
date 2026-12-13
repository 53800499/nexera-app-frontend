import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { env } from "@/shared/config/env";

const PUBLIC_PATHS = ["/signin", "/signup", "/forgot-password", "/reset-password"];

interface TokenPayload {
  tenantType?: string;
  isSuperAdmin?: boolean;
  roles?: string[];
  role?: string;
  exp?: number;
}

function parseTokenPayload(token: string): TokenPayload | null {
  try {
    const base64 = token.split(".")[1];
    if (!base64) return null;
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as TokenPayload;
  } catch {
    return null;
  }
}

function isTokenExpired(payload: TokenPayload | null): boolean {
  if (!payload || typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now();
}

function isTokenSuperAdmin(payload: TokenPayload | null): boolean {
  if (!payload) return false;
  if (payload.isSuperAdmin) return true;
  const roles = Array.isArray(payload.roles)
    ? payload.roles
    : payload.role
      ? [payload.role]
      : [];
  return roles.some((r) =>
    ["SUPER_ADMIN", "SUPERADMIN", "PLATFORM_ADMIN"].includes(String(r).toUpperCase())
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(env.authCookieName)?.value;
  const refreshCookie = request.cookies.get(env.refreshCookieName)?.value;
  const payload = token ? parseTokenPayload(token) : null;
  const hasUsableSessionCookie = Boolean(
    (token && payload && !isTokenExpired(payload)) || (token && refreshCookie),
  );
  const isSuperAdmin = isTokenSuperAdmin(payload);

  const isPlatformRoute = pathname.startsWith("/platform");
  const isPlatformLogin = pathname === "/platform/login" || pathname === "/platform/login/";

  // --- Gestion de l'espace Super Admin (/platform/*) ---
  if (isPlatformRoute) {
    if (isPlatformLogin) {
      // Si l'utilisateur est déjà connecté en tant que Super Admin, redirection directe vers le tableau de bord
      if (hasUsableSessionCookie && isSuperAdmin) {
        return NextResponse.redirect(new URL("/platform/dashboard", request.url));
      }
      // Non connecté ou non super-admin sur la page de login : autoriser l'accès à la page de connexion
      return NextResponse.next();
    }

    // Toute autre route /platform/* nécessite une authentification Super Admin
    if (!hasUsableSessionCookie) {
      const res = NextResponse.redirect(new URL("/platform/login", request.url));
      if (token) {
        res.cookies.delete(env.authCookieName);
      }
      return res;
    }

    if (!isSuperAdmin) {
      // Connecté mais pas Super Admin : redirection vers son espace entreprise/cabinet autorisé
      const destination = payload?.tenantType === "cabinet" ? "/cabinet" : "/";
      return NextResponse.redirect(new URL(destination, request.url));
    }

    return NextResponse.next();
  }

  // --- Gestion des routes publiques de l'application standard ---
  const isPublicRoute = PUBLIC_PATHS.some((path) => pathname.startsWith(path));

  if (isPublicRoute && hasUsableSessionCookie) {
    const destination =
      isSuperAdmin && (!payload?.tenantType || payload.tenantType === "platform")
        ? "/platform/dashboard"
        : payload?.tenantType === "cabinet"
        ? "/cabinet"
        : "/";
    return NextResponse.redirect(new URL(destination, request.url));
  }

  if (!isPublicRoute && !hasUsableSessionCookie && !pathname.startsWith("/_next")) {
    const signInUrl = new URL("/signin", request.url);
    signInUrl.searchParams.set("redirect", pathname);
    const res = NextResponse.redirect(signInUrl);
    if (token) {
      res.cookies.delete(env.authCookieName);
    }
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images|api).*)"],
};
