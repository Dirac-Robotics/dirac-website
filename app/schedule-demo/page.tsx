import { redirect } from "next/navigation";
import { SITE } from "@/lib/config/site";

export default function DemoPage() {
  redirect(SITE.bookingUrl);
}
