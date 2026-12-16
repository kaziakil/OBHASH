import React from "react";
import { notFound } from "next/navigation";
import { OBHASH_APPLICATIONS, getApplicationBySlug, getMicroNicheById } from "@/apps/registry";
import { getAppWorkspaceStateAction } from "@/apps/actions";
import { AppWorkspaceClient } from "@/components/apps/AppWorkspaceClient";

export function generateStaticParams() {
  return OBHASH_APPLICATIONS.map((app) => ({
    appSlug: app.slug,
  }));
}

interface Props {
  params: Promise<{
    appSlug: string;
  }>;
  searchParams: Promise<{
    niche?: string;
  }>;
}

export default async function ApplicationWorkspacePage({ params, searchParams }: Props) {
  const { appSlug } = await params;
  const { niche } = await searchParams;
  const app = getApplicationBySlug(appSlug);

  if (!app) {
    notFound();
  }

  const initialMicroNiche = getMicroNicheById(app.slug, niche);
  const initialState = await getAppWorkspaceStateAction(app.slug);

  return (
    <AppWorkspaceClient
      app={app}
      initialMicroNicheId={initialMicroNiche?.id}
      initialState={initialState}
    />
  );
}
