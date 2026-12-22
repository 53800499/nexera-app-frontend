import type { Metadata } from "next";
import TresoreriePage from "@/modules/dashboard/pages/TresoreriePage";

export const metadata: Metadata = {
  title: "Trésorerie & Prévisionnel | NEXERA ERP",
};

export default function Page() {
  return <TresoreriePage />;
}
