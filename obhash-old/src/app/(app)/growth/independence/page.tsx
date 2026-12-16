import { redirect } from "next/navigation";

export default function IndependenceRedirectPage() {
  redirect("/progress?tab=independence");
}
