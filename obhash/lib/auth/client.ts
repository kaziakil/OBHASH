"use client";

import { createAuthClient } from "@neon/auth/next";

// Browser-side Neon Auth client, used by the sign-in page.
export const authClient = createAuthClient();
