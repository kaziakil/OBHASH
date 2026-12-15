import { redirect } from "next/navigation";

export default function PortfolioRedirectPage() {
  redirect("/progress?tab=portfolio");
}
