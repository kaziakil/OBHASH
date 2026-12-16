"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { makeQueryClient } from "@/store/query-client";
import { SessionSync } from "@/components/auth/session-sync";

export default function Providers({ children }: { children: React.ReactNode }) {
  // One client per browser session, created once.
  const [queryClient] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <SessionSync />
      {children}
    </QueryClientProvider>
  );
}
