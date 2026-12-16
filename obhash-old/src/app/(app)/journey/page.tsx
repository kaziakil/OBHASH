import { redirect } from "next/navigation";

export default function JourneyRedirectPage() {
  redirect("/progress?tab=pathways");
}
