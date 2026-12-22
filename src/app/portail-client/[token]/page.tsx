"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Printer, ShieldCheck } from "lucide-react";
import { env } from "@/shared/config/env";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";

interface PublicPortalResponse {
  company: {
    name: string;
    ifu: string | null;
    email: string | null;
    phone: string | null;
  };
  invoice: {
    number: string;
    status: string;
    issueDate: string;
    dueDate: string;
    currency: string;
    totalHt: number;
    totalTax: number;
    totalTtc: number;
    amountPaid: number;
    remainingAmount: number;
    notes: string | null;
    mecefCode: string | null;
    client?: { name: string; email?: string | null; phone?: string | null; taxId?: string | null };
    lines: Array<{
      description: string;
      quantity: number;
      unitPriceHt: number;
      taxRate: number;
      lineTotalHt: number;
      lineTotalTtc: number;
    }>;
    payments: Array<{
      paidAt: string;
      amount: number;
      method: string;
      reference: string | null;
    }>;
  };
}

const formatAmount = (val: number, currency = "XOF") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export default function PublicClientInvoicePortalPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const [data, setData] = useState<PublicPortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `${env.apiBaseUrl}/public/portal/factures/${encodeURIComponent(token)}`,
        );
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.message || "Lien invalide ou expiré.");
        }
        const json = (await res.json()) as PublicPortalResponse;
        setData(json);
      } catch (err: any) {
        setError(err?.message || "Impossible d'afficher cette facture.");
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6 text-sm text-gray-600">
        Chargement de votre facture sécurisée...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-bold text-rose-600">Accès Portail Client impossible</h1>
          <p className="mt-2 text-sm text-gray-600">{error || "Facture introuvable."}</p>
        </div>
      </div>
    );
  }

  const { company, invoice } = data;
  const isPaid = invoice.remainingAmount <= 0 || invoice.status === "PAID";

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Barre d'action publique */}
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Portail Client Sécurisé NEXERA
          </div>
          <button
            type="button"
            onClick={() =>
              void exportStructuredPdf({
                fileName: `Facture_${invoice.number}.pdf`,
                title: `FACTURE N° ${invoice.number}`,
                subtitle: company.name,
                badge: isPaid ? "PAYÉE" : invoice.status,
                meta: [
                  { label: "Émetteur", value: `${company.name}${company.ifu ? ` (IFU ${company.ifu})` : ""}` },
                  { label: "Client", value: invoice.client?.name || "Client" },
                  { label: "Date d'émission", value: new Date(invoice.issueDate).toLocaleDateString("fr-FR") },
                  { label: "Échéance", value: new Date(invoice.dueDate).toLocaleDateString("fr-FR") },
                ],
                sections: [
                  {
                    type: "table",
                    heading: "Détail des lignes",
                    headers: ["Désignation", "Qté", "PU HT", "Total HT"],
                    rightAlignCols: [1, 2, 3],
                    rows: (invoice.lines || []).map((l: any) => [
                      l.description || "Article",
                      String(l.quantity || 1),
                      Number(l.unitPrice || 0).toLocaleString("fr-FR"),
                      Number(l.totalHt || l.lineTotal || 0).toLocaleString("fr-FR"),
                    ]),
                  },
                  {
                    type: "kpis",
                    heading: "Totaux",
                    items: [
                      { label: "Total TTC", value: `${Number(invoice.totalTtc || 0).toLocaleString("fr-FR")} XOF` },
                      { label: "Déjà payé", value: `${Number(invoice.amountPaid || 0).toLocaleString("fr-FR")} XOF` },
                      { label: "Reste à payer", value: `${Number(invoice.remainingAmount || 0).toLocaleString("fr-FR")} XOF` },
                    ],
                  },
                ],
              })
            }
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <Printer className="h-4 w-4" />
            Télécharger PDF
          </button>
        </div>

        {/* Facture */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-gray-100 pb-6">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{company.name}</h1>
              {company.ifu && <p className="text-xs text-gray-500 font-mono">IFU : {company.ifu}</p>}
              {company.email && <p className="text-xs text-gray-500">{company.email}</p>}
              {company.phone && <p className="text-xs text-gray-500">{company.phone}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-xs uppercase tracking-wide text-gray-500">Facture N°</p>
              <p className="text-lg font-mono font-bold text-gray-900">{invoice.number}</p>
              <p className="text-xs text-gray-500 mt-1">
                Émise le {new Date(invoice.issueDate).toLocaleDateString("fr-FR")} • Échéance{" "}
                {new Date(invoice.dueDate).toLocaleDateString("fr-FR")}
              </p>
              {isPaid ? (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Facture soldée
                </span>
              ) : (
                <span className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                  Reste à payer : {formatAmount(invoice.remainingAmount, invoice.currency)}
                </span>
              )}
            </div>
          </div>

          {invoice.client && (
            <div className="rounded-xl bg-gray-50 p-4 text-xs">
              <p className="font-semibold uppercase text-gray-500">Facturé à</p>
              <p className="mt-1 text-sm font-bold text-gray-900">{invoice.client.name}</p>
              {invoice.client.taxId && <p className="font-mono text-gray-500">IFU : {invoice.client.taxId}</p>}
              {invoice.client.email && <p className="text-gray-500">{invoice.client.email}</p>}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-3 py-2.5">Désignation</th>
                  <th className="px-3 py-2.5 text-right">Qté</th>
                  <th className="px-3 py-2.5 text-right">PU HT</th>
                  <th className="px-3 py-2.5 text-right">TVA %</th>
                  <th className="px-3 py-2.5 text-right">Total TTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoice.lines.map((l, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2.5 font-medium text-gray-900">{l.description}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{l.quantity}</td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      {formatAmount(l.unitPriceHt, invoice.currency)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">{l.taxRate}%</td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold">
                      {formatAmount(l.lineTotalTtc, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:items-end space-y-1 text-sm border-t border-gray-100 pt-4">
            <p className="text-gray-600">
              Total HT : <span className="font-mono font-semibold">{formatAmount(invoice.totalHt, invoice.currency)}</span>
            </p>
            <p className="text-gray-600">
              TVA : <span className="font-mono font-semibold">{formatAmount(invoice.totalTax, invoice.currency)}</span>
            </p>
            <p className="text-base font-bold text-gray-900">
              Total TTC : <span className="font-mono">{formatAmount(invoice.totalTtc, invoice.currency)}</span>
            </p>
            {invoice.amountPaid > 0 && (
              <p className="text-xs text-emerald-600">
                Déjà réglé : {formatAmount(invoice.amountPaid, invoice.currency)}
              </p>
            )}
          </div>

          {invoice.mecefCode && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              <strong>Facture normalisée e-MECeF DGI :</strong>{" "}
              <span className="font-mono">{invoice.mecefCode}</span>
            </div>
          )}

          {invoice.notes && (
            <p className="text-xs text-gray-500 border-t border-gray-100 pt-3">{invoice.notes}</p>
          )}
        </div>
      </div>
    </div>
  );
}

