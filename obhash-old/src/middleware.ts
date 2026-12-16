import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

const PROTECTED_ROUTES = [
  "/dashboard",
  "/onboarding",
  "/settings",
  "/assessment",
  "/challenges",
  "/coach",
  "/journey",
  "/growth",
  "/my-work",
  "/portfolio",
  "/workspace",
  "/apps",
  "/capabilities",
];

const AUTH_ROUTES = ["/login", "/signup", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If Supabase is unconfigured, ensure an unguessable guest profile_id cookie exists
  if (!url || !anonKey) {
    const existingProfileId = request.cookies.get("obhash_profile_id")?.value;
    if (existingProfileId && existingProfileId.length >= 8) {
      return NextResponse.next();
    }

    const newProfileId = crypto.randomUUID();
    let deviceIds: string[] = [newProfileId];
    try {
      const rawDevice = request.cookies.get("obhash_device_profiles")?.value;
      if (rawDevice) {
        const parsed = JSON.parse(rawDevice);
        if (Array.isArray(parsed)) {
          deviceIds = Array.from(new Set([...parsed, newProfileId]));
        }
      }
    } catch {
      deviceIds = [newProfileId];
    }

    request.cookies.set("obhash_profile_id", newProfileId);
    request.cookies.set("obhash_device_profiles", JSON.stringify(deviceIds));

    const response = NextResponse.next({ request });
    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    };
    response.cookies.set("obhash_profile_id", newProfileId, cookieOpts);
    response.cookies.set("obhash_device_profiles", JSON.stringify(deviceIds), cookieOpts);
    return response;
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  if (!user && isProtectedRoute) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
