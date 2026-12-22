import type { Metadata } from "next";
import { AchatsView } from "@/modules/achats/components/AchatsView";

export const metadata: Metadata = {
  title: "Achats & Factures Fournisseurs | NEXERA ERP",
};

export default function AchatsPage() {
  return <AchatsView />;
}
