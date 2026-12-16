import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  findProfileByRecoveryCode,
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
  try {
    const body = (await request.json()) as { recoveryCode?: string; pin?: string };
    if (!body.recoveryCode || !body.recoveryCode.trim()) {
      return NextResponse.json({ error: "Recovery code is required." }, { status: 400 });
    }

    const profile = findProfileByRecoveryCode(body.recoveryCode);
    if (!profile) {
      return NextResponse.json(
        { error: "No profile matched that recovery code." },
        { status: 404 }
      );
    }

    if (profile.pin_hash && !verifyPin(body.pin || "", profile.pin_hash)) {
      return NextResponse.json(
        { error: "PIN required to unlock this profile.", requiresPin: true },
        { status: 401 }
      );
    }

    const cookieStore = await cookies();
    let deviceIds: string[] = [profile.id];
    try {
      const raw = cookieStore.get(DEVICE_PROFILES_COOKIE)?.value;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          deviceIds = Array.from(new Set([profile.id, ...parsed]));
        }
      }
    } catch {
      deviceIds = [profile.id];
    }

    const res = NextResponse.json({
      activeProfileId: profile.id,
      profile: toPublicProfile(profile),
    });
    res.cookies.set(GUEST_PROFILE_COOKIE, profile.id, COOKIE_OPTS);
    res.cookies.set(DEVICE_PROFILES_COOKIE, JSON.stringify(deviceIds), COOKIE_OPTS);
    return res;
  } catch {
    return NextResponse.json({ error: "Failed to restore profile." }, { status: 400 });
  }
}
