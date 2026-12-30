import type { Metadata } from "next";
import { AvancesPretsView } from "@/modules/rh/components/AvancesPretsView";

export const metadata: Metadata = {
  title: "Avances, Acomptes & Prêts | NEXERA ERP",
  description: "Gestion des avances, acomptes et prêts au personnel avec échéancier mensuel de retenue sur paie",
};

export default function AvancesPretsRoutePage() {
  return <AvancesPretsView />;
}
