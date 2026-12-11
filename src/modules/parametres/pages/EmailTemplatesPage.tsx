"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, MailIcon } from "@/icons";
import { ErrorState, LoadingBlock } from "@/shared/components/feedback";
import { useQueryPageState } from "@/shared/hooks/useQueryPageState";
import { SettingsPageHeader } from "../components/SettingsPageHeader";
import { useEmailTemplates } from "../hooks/useSettings";
import { EMAIL_TEMPLATE_LABELS } from "../utils/settingsLabels";
import { settingsApi } from "../services/settingsApi.service";

interface MailStatus {
  configured: boolean;
  driver: string;
  verified: boolean;
  error?: string;
}

interface TestMailResult {
  sent: boolean;
  messageId?: string;
  previewUrl?: string | false;
  error?: string;
  to: string;
  driver: string;
}

export default function EmailTemplatesPage() {
  const templatesQuery = useEmailTemplates();
  const { showLoading, showError } = useQueryPageState(templatesQuery);

  const [mailStatus, setMailStatus] = useState<MailStatus | null>(null);
  const [isCheckingMail, setIsCheckingMail] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<TestMailResult | null>(null);
  const [showTestForm, setShowTestForm] = useState(false);

  useEffect(() => {
    checkMailStatus();
  }, []);

  const checkMailStatus = async () => {
    setIsCheckingMail(true);
    try {
      const res = await settingsApi.getMailStatus();
      setMailStatus(res);
    } catch (err: any) {
      setMailStatus({
        configured: false,
        driver: "inconnu",
        verified: false,
        error: err.message || "Impossible de joindre le service de messagerie.",
      });
    } finally {
      setIsCheckingMail(false);
    }
  };

  const handleSendTestMail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingTest(true);
    setTestResult(null);
    try {
      const res = await settingsApi.sendTestMail(testEmail.trim() || undefined);
      setTestResult(res);
    } catch (err: any) {
      setTestResult({
        sent: false,
        error: err.message || "Échec de l'envoi de l'e-mail de test.",
        to: testEmail || "destinataire",
        driver: mailStatus?.driver || "unknown",
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <div className="space-y-6">
      <SettingsPageHeader
        title="Modèles email & Service de messagerie"
        description="Personnalisez les emails envoyés automatiquement et vérifiez la configuration du service d'envoi."
      />

      {/* Service d'envoi de courrier - Diagnostic & Test */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <MailIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Serveur d'envoi d'e-mails
                </h3>
                {mailStatus?.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Opérationnel ({mailStatus.driver.toUpperCase()})
                  </span>
                ) : isCheckingMail ? (
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-500">
                    Vérification...
                  </span>
                ) : (
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-400">
                    Non connecté
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {mailStatus?.driver === "ethereal"
                  ? "Mode sandbox actif (Ethereal) : Les e-mails sont générés avec un aperçu web instantané sans spammer de boîte réelle."
                  : mailStatus?.driver === "smtp"
                  ? "Mode SMTP personnalisé actif : Les e-mails sont expédiés via votre passerelle de messagerie."
                  : "Vérifiez vos paramètres de messagerie dans l'environnement."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowTestForm(!showTestForm);
                setTestResult(null);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition"
            >
              {showTestForm ? "Fermer le test" : "Tester l'envoi d'e-mail"}
            </button>
            <button
              type="button"
              onClick={checkMailStatus}
              disabled={isCheckingMail}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 transition shadow-theme-xs"
            >
              Rafraîchir
            </button>
          </div>
        </div>

        {/* Formulaire de test rapide */}
        {showTestForm && (
          <form
            onSubmit={handleSendTestMail}
            className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-800"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="email"
                placeholder="Entrez une adresse e-mail destinataire (ex: contact@societe.com)"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="w-full max-w-md h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
              <button
                type="submit"
                disabled={isSendingTest}
                className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-60 transition"
              >
                {isSendingTest ? "Envoi en cours..." : "Envoyer le test"}
              </button>
            </div>

            {testResult && (
              <div
                className={`mt-3 rounded-xl p-3 text-xs ${
                  testResult.sent
                    ? "border border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                }`}
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="font-bold">
                      {testResult.sent ? "Succès :" : "Erreur :"}
                    </span>{" "}
                    {testResult.sent
                      ? `E-mail de test expédié avec succès à ${testResult.to} (ID: ${testResult.messageId || "N/A"})`
                      : testResult.error || "Échec de l'envoi."}
                  </div>
                  {testResult.previewUrl && (
                    <a
                      href={testResult.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-blue-600 underline hover:text-blue-800 dark:text-blue-400"
                    >
                      Ouvrir l'aperçu Ethereal ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      {showLoading ? (
        <LoadingBlock label="Chargement des modèles..." />
      ) : null}

      {showError ? (
        <ErrorState
          title="Échec du chargement"
          message="Impossible de charger les modèles email."
          onRetry={() => templatesQuery.refetch()}
        />
      ) : null}

      {templatesQuery.data ? (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Modèles de documents transactionnels
          </h2>
          {templatesQuery.data.map((template) => (
            <Link
              key={template.type}
              href={`/parametres/modeles-email/${template.type}`}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 transition-all hover:border-brand-300 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-brand-500/40"
            >
              <div className="min-w-0">
                <p className="font-medium text-gray-800 dark:text-white/90">
                  {EMAIL_TEMPLATE_LABELS[template.type]}
                </p>
                <p className="mt-0.5 truncate text-sm text-gray-500">
                  {template.subject || "Aucun objet défini"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    template.isActive
                      ? "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400"
                      : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                  }`}
                >
                  {template.isActive ? "Actif" : "Inactif"}
                </span>
                <ArrowRightIcon className="h-4 w-4 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500" />
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
