import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getGuestProfile,
  toPublicProfile,
  verifyPin,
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

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const activeId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;
  let deviceIds: string[] = [];

  try {
    const raw = cookieStore.get(DEVICE_PROFILES_COOKIE)?.value;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        deviceIds = parsed.filter((x): x is string => typeof x === "string");
      }
    }
  } catch {
    deviceIds = [];
  }
  if (activeId && !deviceIds.includes(activeId)) {
    deviceIds.push(activeId);
  }

  try {
    const body = (await request.json()) as { profileId?: string; pin?: string };
    const targetId = body.profileId;

    if (!targetId || !deviceIds.includes(targetId)) {
      return NextResponse.json(
        { error: "Forbidden: profile is not linked to this device." },
        { status: 403 }
      );
    }

    const target = getGuestProfile(targetId);
    if (!target) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    if (target.pin_hash && !verifyPin(body.pin || "", target.pin_hash)) {
      return NextResponse.json(
        { error: "Invalid 4-digit PIN.", requiresPin: true },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      activeProfileId: target.id,
      profile: toPublicProfile(target),
    });
    res.cookies.set(GUEST_PROFILE_COOKIE, target.id, COOKIE_OPTS);
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid switch request." }, { status: 400 });
  }
}
