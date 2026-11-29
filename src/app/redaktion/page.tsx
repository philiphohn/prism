import type { Metadata } from "next";
import { EditorialDesk } from "@/components/editorial/EditorialDesk";

export const metadata: Metadata = {
  title: "Redaktion (Demo)",
  robots: { index: false },
};

export default function EditorialPage() {
  return <EditorialDesk />;
}
