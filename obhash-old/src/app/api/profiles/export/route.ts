import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { exportGuestProfileBundle } from "@/core/guest-store";
import { GUEST_PROFILE_COOKIE } from "@/core/persistence";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const activeId = cookieStore.get(GUEST_PROFILE_COOKIE)?.value;

  if (!activeId) {
    return NextResponse.json(
      { error: "Unauthorized: no active profile cookie." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const requestedId = searchParams.get("profileId");
  if (requestedId && requestedId !== activeId) {
    return NextResponse.json(
      { error: "Forbidden: cannot export another profile's data." },
      { status: 403 }
    );
  }

  const bundle = exportGuestProfileBundle(activeId);
  if (!bundle) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  return new NextResponse(JSON.stringify(bundle, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="obhash-profile-${activeId.slice(0, 8)}.json"`,
    },
  });
}
