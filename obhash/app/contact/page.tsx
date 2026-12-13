import type { Metadata } from "next";
import { ContactPage } from "@/components/landing/v4/contact";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return <ContactPage />;
}
