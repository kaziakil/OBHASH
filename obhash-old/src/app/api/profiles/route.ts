import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createGuestProfile,
  ensureGuestProfile,
  listDeviceProfiles,
  toPublicProfile,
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

function parseDeviceIds(raw: string | undefined, activeId?: string): string[] {
  let ids: string[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        ids = parsed.filter((x): x is string => typeof x === "string" && x.length >= 8);
      }
    } catch {
      ids = [];
    }
  }
  if (activeId && !ids.includes(activeId)) {
    ids.unshift(activeId);
  }
  return Array.from(new Set(ids));
}

export async function GET() {
  const cookieStore = await cookies();
  let activeId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;
  let createdFreshCookie = false;

  if (!activeId || activeId.length < 8) {
    activeId = crypto.randomUUID();
    createdFreshCookie = true;
  }

  ensureGuestProfile(activeId);
  const deviceIds = parseDeviceIds(
    cookieStore.get(DEVICE_PROFILES_COOKIE)?.value,
    activeId
  );
  const profiles = listDeviceProfiles(deviceIds);

  const res = NextResponse.json({
    activeProfileId: activeId,
    profiles,
  });

  if (createdFreshCookie) {
    res.cookies.set(GUEST_PROFILE_COOKIE, activeId, COOKIE_OPTS);
    res.cookies.set(DEVICE_PROFILES_COOKIE, JSON.stringify(deviceIds), COOKIE_OPTS);
  }

  return res;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      display_name?: string;
      pin?: string | null;
      preferred_language?: "en" | "bn";
    };

    if (body.pin && !/^\d{4}$/.test(body.pin)) {
      return NextResponse.json(
        { error: "PIN must be exactly 4 digits." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const prevActiveId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;
    const prevDeviceIds = parseDeviceIds(
      cookieStore.get(DEVICE_PROFILES_COOKIE)?.value,
      prevActiveId
    );

    const created = createGuestProfile({
      display_name: body.display_name,
      pin: body.pin ?? null,
      preferred_language: body.preferred_language,
    });

    const nextDeviceIds = Array.from(new Set([created.id, ...prevDeviceIds]));
    const res = NextResponse.json(
      {
        activeProfileId: created.id,
        profile: toPublicProfile(created),
      },
      { status: 201 }
    );
    res.cookies.set(GUEST_PROFILE_COOKIE, created.id, COOKIE_OPTS);
    res.cookies.set(DEVICE_PROFILES_COOKIE, JSON.stringify(nextDeviceIds), COOKIE_OPTS);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to create guest profile." },
      { status: 400 }
    );
  }
}
