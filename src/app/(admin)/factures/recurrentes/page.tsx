import type { Metadata } from "next";
import { RecurringInvoicesView } from "@/modules/invoices/components/RecurringInvoicesView";

export const metadata: Metadata = {
  title: "Abonnements & Factures Récurrentes | NEXERA ERP",
};

export default function Page() {
  return <RecurringInvoicesView />;
}

