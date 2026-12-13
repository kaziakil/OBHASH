"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ArchitecturePage() {
  const r = useRouter();
  useEffect(() => { r.replace("/docs#architecture"); }, [r]);
  return null;
}
