import type { Metadata } from "next";
import { ImmobilisationsView } from "@/modules/immobilisations/components/ImmobilisationsView";

export const metadata: Metadata = {
  title: "Immobilisations & Amortissements | NEXERA ERP",
};

export default function ImmobilisationsPage() {
  return <ImmobilisationsView />;
}
