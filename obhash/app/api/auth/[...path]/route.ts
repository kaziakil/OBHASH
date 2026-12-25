import { auth } from "@/lib/auth/server";

const handler = auth.handler();

export const { GET, PUT, PATCH, DELETE } = handler;

// Google is the only way in. The handler passes every address on to Neon Auth, so sign-up, other sign-ins and
// password changes stop here, whatever is switched on in Neon.
const otherWayIn = (path: string) => /^sign-up(\/|$)|password/i.test(path) || (/^sign-in(\/|$)/i.test(path) && path !== "sign-in/social");

export const POST: typeof handler.POST = async (req, ctx) =>
  otherWayIn((await ctx.params).path.join("/")) ? Response.json({ error: "Not found." }, { status: 404 }) : handler.POST(req, ctx);
