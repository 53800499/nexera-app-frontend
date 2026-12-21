"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { HELP_ARTICLES, HelpArticle } from "@/modules/help-center";

const CABINET_CATEGORY_FILTERS = [
  { key: "cabinet_all", label: "⚖️ Tous les guides Cabinet" },
  { key: "portefeuille", label: "📁 Portefeuille & Tenue Complète" },
  { key: "missions", label: "🗓️ Missions & Calendrier" },
  { key: "supervision", label: "✅ Supervision, Visas & SHA-256" },
  { key: "communication", label: "💬 Échanges & Honoraires" },
  { key: "equipe", label: "👥 Équipe, Stagiaires & Déontologie" },
  { key: "comptabilite", label: "📒 Référentiel Comptabilité" },
  { key: "fiscalite", label: "🏛️ Référentiel Fiscalité" },
] as const;

type CabinetFilterKey = (typeof CABINET_CATEGORY_FILTERS)[number]["key"];

const CABINET_ONLY_ARTICLES = HELP_ARTICLES.filter(
  (a) =>
    a.category === "cabinet" && a.id !== "cabinet-acces-entreprise",
);

const ALL_CABINET_PANEL_ARTICLES = [
  ...CABINET_ONLY_ARTICLES,
  ...HELP_ARTICLES.filter(
    (a) => a.category === "comptabilite" || a.category === "fiscalite",
  ),
];

function matchesCabinetFilter(article: HelpArticle, filter: CabinetFilterKey): boolean {
  if (filter === "cabinet_all") return article.category === "cabinet";
  if (filter === "portefeuille") {
    return (
      article.id === "cabinet-01-cockpit-dossiers" ||
      article.id === "cabinet-02-tenue-complete-dossier"
    );
  }
  if (filter === "missions") return article.id === "cabinet-03-missions-calendrier";
  if (filter === "supervision") {
    return (
      article.id === "cabinet-04-supervision-revue" ||
      article.id === "cabinet-05-validations-signatures"
    );
  }
  if (filter === "communication") {
    return (
      article.id === "cabinet-06-communication-coffrefort" ||
      article.id === "cabinet-07-temps-honoraires"
    );
  }
  if (filter === "equipe") {
    return article.id === "cabinet-08-equipe-habilitations-deontologie";
  }
  if (filter === "comptabilite") return article.category === "comptabilite";
  if (filter === "fiscalite") return article.category === "fiscalite";
  return true;
}

export default function CabinetAidePage() {
  const [selectedFilter, setSelectedFilter] = useState<CabinetFilterKey>("cabinet_all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeGuide, setActiveGuide] = useState<HelpArticle | null>(
    CABINET_ONLY_ARTICLES[0] ?? null,
  );

  const filteredGuides = ALL_CABINET_PANEL_ARTICLES.filter((g) => {
    const matchCat = matchesCabinetFilter(g, selectedFilter);
    const query = searchQuery.toLowerCase().trim();
    if (!query) return matchCat;

    const matchTitle = g.title.toLowerCase().includes(query);
    const matchSummary = g.summary.toLowerCase().includes(query);
    const matchCatLabel = g.categoryLabel.toLowerCase().includes(query);
    const matchLegal = (g.legalRef || "").toLowerCase().includes(query);
    const matchTags = (g.tags || []).some((t) => t.toLowerCase().includes(query));
    const matchSteps = g.steps.some(
      (s) => s.title.toLowerCase().includes(query) || s.content.toLowerCase().includes(query),
    );
    const matchPrereq = (g.prerequisites || []).some((p) => p.toLowerCase().includes(query));
    const matchOutcome = (g.expectedOutcome || "").toLowerCase().includes(query);
    const matchTrouble = (g.troubleshooting || []).some(
      (t) => t.problem.toLowerCase().includes(query) || t.solution.toLowerCase().includes(query),
    );

    return (
      matchCat &&
      (matchTitle ||
        matchSummary ||
        matchCatLabel ||
        matchLegal ||
        matchTags ||
        matchSteps ||
        matchPrereq ||
        matchOutcome ||
        matchTrouble)
    );
  });

  useEffect(() => {
    if (filteredGuides.length === 0) {
      setActiveGuide(null);
      return;
    }
    if (!activeGuide || !filteredGuides.some((g) => g.id === activeGuide.id)) {
      setActiveGuide(filteredGuides[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Centre d'Aide & Guides Cabinet" />

      {/* Hero Banner Cabinet */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-700 via-blue-700 to-teal-600 p-6 sm:p-8 text-white shadow-lg">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              Espace Cabinet d&apos;Expertise • Normes OECCA &amp; OHADA
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-400/30 text-teal-50 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              📚 {CABINET_ONLY_ARTICLES.length} Guides Cabinet + Référentiels Compta &amp; Fiscalité
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Centre d&apos;Aide &amp; Procédures Cabinet Nexera
          </h1>
          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
            Maîtrisez la gestion multi-dossiers, le Mode Tenue Complète (délégation sécurisée), les visas et signatures SHA-256, les habilitations Stagiaires ainsi que les référentiels SYSCOHADA et CGI 2026.
          </p>

          <div className="pt-2">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une procédure (ex : tenue complète, stagiaire, visa, SHA-256, calendrier, honoraires, FEC...)"
                className="w-full rounded-xl border border-white/20 bg-white/95 px-4 py-3 pl-11 text-sm text-gray-900 placeholder-gray-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
              />
              <span className="absolute left-3.5 top-3.5 text-gray-400 text-base">🔍</span>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-3 text-xs text-gray-500 hover:text-gray-800 bg-gray-200 px-2 py-1 rounded"
                >
                  Effacer
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-gray-800 pb-3">
        {CABINET_CATEGORY_FILTERS.map((cat) => {
          const count = ALL_CABINET_PANEL_ARTICLES.filter((a) =>
            matchesCabinetFilter(a, cat.key),
          ).length;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedFilter(cat.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedFilter === cat.key
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Guides List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-1">
            <span>{filteredGuides.length} Guide(s) trouvé(s)</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
              Autonomie Cabinet
            </span>
          </div>

          <div className="space-y-2.5 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            {filteredGuides.map((guide) => {
              const isSelected = activeGuide?.id === guide.id;
              return (
                <div
                  key={guide.id}
                  onClick={() => setActiveGuide(guide)}
                  className={`cursor-pointer rounded-xl border p-4 transition text-left ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/60 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/30"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-xs dark:border-gray-800 dark:bg-gray-900"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      {guide.chapterNumber && (
                        <span className="font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/60 px-2 py-0.5 rounded text-[10px]">
                          {guide.chapterNumber}
                        </span>
                      )}
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        {guide.categoryLabel}
                      </span>
                    </div>
                    <span>⏱️ {guide.readTime}</span>
                  </div>

                  <h3 className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
                    {guide.title}
                  </h3>

                  <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                    {guide.summary}
                  </p>

                  {guide.legalRef && (
                    <div className="mt-2.5 flex items-center gap-1 text-[11px] text-gray-500 font-mono">
                      <span>⚖️ {guide.legalRef}</span>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredGuides.length === 0 && (
              <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
                Aucun guide ne correspond à votre recherche &ldquo;{searchQuery}&rdquo;.
              </div>
            )}
          </div>
        </div>

        {/* Guide Reader */}
        <div className="lg:col-span-7">
          {activeGuide ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-6">
              <div className="border-b border-gray-100 dark:border-gray-800 pb-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {activeGuide.chapterNumber && (
                      <span className="font-bold text-indigo-800 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded text-xs">
                        {activeGuide.chapterNumber}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {activeGuide.categoryLabel}
                    </span>
                    <span className="text-gray-300 dark:text-gray-700">•</span>
                    <span className="text-xs text-gray-500">⏱️ {activeGuide.readTime}</span>
                  </div>

                  {activeGuide.route && activeGuide.route.startsWith("/cabinet") && (
                    <Link
                      href={activeGuide.route}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                    >
                      <span>Accéder à l&apos;écran : {activeGuide.route}</span>
                      <span>&rarr;</span>
                    </Link>
                  )}
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white leading-tight">
                  {activeGuide.title}
                </h2>

                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                  {activeGuide.summary}
                </p>

                {activeGuide.legalRef && (
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3 border border-gray-100 dark:border-gray-700/60 flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                    <span className="text-base">⚖️</span>
                    <div>
                      <span className="font-bold">Référence légale &amp; normative : </span>
                      <span className="font-mono text-gray-900 dark:text-white">
                        {activeGuide.legalRef}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {activeGuide.prerequisites && activeGuide.prerequisites.length > 0 && (
                <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 p-4 dark:border-blue-900/40 dark:bg-blue-950/20 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200">
                    Prérequis avant de commencer
                  </h3>
                  <ul className="list-disc list-inside text-xs text-blue-900/90 dark:text-blue-200/90 space-y-1">
                    {activeGuide.prerequisites.map((item, pIdx) => (
                      <li key={pIdx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Procédure Opérationnelle Étape par Étape
                </h3>
                {activeGuide.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40 space-y-1.5"
                  >
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <span>{step.title}</span>
                    </h4>
                    <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed pl-8 whitespace-pre-line">
                      {step.content}
                    </p>
                  </div>
                ))}
              </div>

              {activeGuide.expectedOutcome && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
                  <div className="flex items-start gap-2.5">
                    <span className="text-base shrink-0">✅</span>
                    <div>
                      <span className="font-bold">Résultat attendu : </span>
                      {activeGuide.expectedOutcome}
                    </div>
                  </div>
                </div>
              )}

              {activeGuide.troubleshooting && activeGuide.troubleshooting.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    En cas de blocage (Que faire ?)
                  </h3>
                  {activeGuide.troubleshooting.map((item, tIdx) => (
                    <div
                      key={tIdx}
                      className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/15 space-y-1"
                    >
                      <p className="text-xs font-bold text-gray-900 dark:text-white">
                        Blocage : {item.problem}
                      </p>
                      <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                        <span className="font-semibold text-amber-800 dark:text-amber-300">
                          Que faire :{" "}
                        </span>
                        {item.solution}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeGuide.tips && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
                  <div className="flex items-start gap-2.5">
                    <span className="text-lg shrink-0">💡</span>
                    <div>
                      <span className="font-bold">Bon à savoir : </span>
                      {activeGuide.tips}
                    </div>
                  </div>
                </div>
              )}

              {activeGuide.warning && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-xs text-rose-900 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-200">
                  <div className="flex items-start gap-2.5">
                    <span className="text-lg shrink-0">⚠️</span>
                    <div>
                      <span className="font-bold">Point de vigilance : </span>
                      {activeGuide.warning}
                    </div>
                  </div>
                </div>
              )}

              {activeGuide.nextGuideIds && activeGuide.nextGuideIds.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Étapes suivantes recommandées
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeGuide.nextGuideIds.map((nextId) => {
                      const nextGuide = ALL_CABINET_PANEL_ARTICLES.find((a) => a.id === nextId);
                      if (!nextGuide) return null;
                      return (
                        <button
                          key={nextId}
                          type="button"
                          onClick={() => {
                            if (nextGuide.category === "comptabilite") {
                              setSelectedFilter("comptabilite");
                            } else if (nextGuide.category === "fiscalite") {
                              setSelectedFilter("fiscalite");
                            } else {
                              setSelectedFilter("cabinet_all");
                            }
                            setActiveGuide(nextGuide);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-800 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/30 transition"
                        >
                          <span>{nextGuide.title}</span>
                          <span>&rarr;</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500">
                <span>Documentation Cabinet • Nexera ERP 2026</span>
                {activeGuide.route && activeGuide.route.startsWith("/cabinet") && (
                  <Link
                    href={activeGuide.route}
                    className="font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400"
                  >
                    Ouvrir l&apos;écran {activeGuide.route} &rarr;
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-gray-200 text-sm text-gray-500">
              Sélectionnez un guide à gauche pour afficher le pas-à-pas complet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
