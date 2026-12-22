import type { Metadata } from "next";
import { AnalytiqueBudgetsView } from "@/modules/comptabilite/components/AnalytiqueBudgetsView";

export const metadata: Metadata = {
  title: "Comptabilité Analytique & Budgets | NEXERA ERP",
};

export default function Page() {
  return <AnalytiqueBudgetsView />;
}

