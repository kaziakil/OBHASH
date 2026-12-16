import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  deleteGuestProfile,
  ensureGuestProfile,
  getGuestProfile,
  toPublicProfile,
  updateGuestProfile,
} from "@/core/guest-store";
import {
  DEVICE_PROFILES_COOKIE,
  GUEST_PROFILE_COOKIE,
} from "@/core/persistence";

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ profileId: string }> }
) {
  const { profileId } = await context.params;
  const cookieStore = await cookies();
  const activeId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;

  if (!activeId) {
    return NextResponse.json({ error: "Unauthorized: no active profile cookie." }, { status: 401 });
  }
  if (profileId !== activeId) {
    return NextResponse.json(
      { error: "Forbidden: cannot access another profile's data." },
      { status: 403 }
    );
  }

  const profile = getGuestProfile(activeId);
  if (!profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }
  return NextResponse.json({ profile: toPublicProfile(profile) });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ profileId: string }> }
) {
  const { profileId } = await context.params;
  const cookieStore = await cookies();
  const activeId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;

  if (!activeId) {
    return NextResponse.json({ error: "Unauthorized: no active profile cookie." }, { status: 401 });
  }
  if (profileId !== activeId) {
    return NextResponse.json(
      { error: "Forbidden: cannot modify another profile." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      display_name?: string;
      preferred_language?: "en" | "bn";
      pin?: string | null;
      goal?: {
        appSlug?: "career-readiness" | "personal-development" | "critical-thinking" | "lifelong-learning" | "creative-development";
        microNicheId?: string;
        level?: string;
        weeklyTime?: string;
        label?: string;
      } | null;
    };

    if (body.pin && !/^\d{4}$/.test(body.pin)) {
      return NextResponse.json({ error: "PIN must be exactly 4 digits." }, { status: 400 });
    }

    const updated = updateGuestProfile(activeId, body);
    if (!updated) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }
    return NextResponse.json({ profile: toPublicProfile(updated) });
  } catch {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ profileId: string }> }
) {
  const { profileId } = await context.params;
  const cookieStore = await cookies();
  const activeId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;

  if (!activeId) {
    return NextResponse.json({ error: "Unauthorized: no active profile cookie." }, { status: 401 });
  }
  if (profileId !== activeId) {
    return NextResponse.json(
      { error: "Forbidden: cannot delete another profile." },
      { status: 403 }
    );
  }

  deleteGuestProfile(activeId);

  let remainingIds: string[] = [];
  try {
    const raw = cookieStore.get(DEVICE_PROFILES_COOKIE)?.value;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        remainingIds = parsed.filter((id): id is string => typeof id === "string" && id !== activeId);
      }
    }
  } catch {
    remainingIds = [];
  }

  const nextActiveId = remainingIds[0] || crypto.randomUUID();
  ensureGuestProfile(nextActiveId);
  const nextDeviceIds = Array.from(new Set([nextActiveId, ...remainingIds]));

  const res = NextResponse.json({
    deletedProfileId: activeId,
    nextActiveProfileId: nextActiveId,
  });
  res.cookies.set(GUEST_PROFILE_COOKIE, nextActiveId, COOKIE_OPTS);
  res.cookies.set(DEVICE_PROFILES_COOKIE, JSON.stringify(nextDeviceIds), COOKIE_OPTS);
  return res;
}
