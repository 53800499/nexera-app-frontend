"use client";

import { useCallback, useEffect, useState } from "react";
import {
  TaxContribuable,
  TaxDeclarationTva,
  TaxEcheance,
  TaxExerciceFiscal,
  TaxLiasseFiscale,
  TaxRetenueAib,
} from "../types/fiscalite.types";
import {
  buildAibAttestationPreviewState,
  buildAibRecapPreviewState,
  buildCalendrierFiscalPreviewState,
  buildIsBordereauPreviewState,
  buildLiasseFiscalePreviewState,
  buildTvaDeclarationPreviewState,
} from "./fiscalitePdf.service";
import { useToast } from "@/shared/components/feedback";
import { revokePdfPreviewUrl } from "@/shared/pdf/pdfBlob";
import type { FiscalitePdfPreviewState } from "../components/FiscalitePdfPreviewModal";

export type { FiscalitePdfPreviewState };
export type FiscalitePdfExportMode = "download" | "open" | "preview";

export function useFiscalitePdf() {
  const [isExporting, setIsExporting] = useState(false);
  const [preview, setPreview] = useState<FiscalitePdfPreviewState | null>(null);
  const toast = useToast();

  const closePreview = useCallback(() => {
    setPreview((current) => {
      if (current) revokePdfPreviewUrl(current.url);
      return null;
    });
  }, []);

  useEffect(() => {
    const url = preview?.url;
    return () => {
      if (url) revokePdfPreviewUrl(url);
    };
  }, [preview?.url]);

  // 1. Déclaration TVA
  const previewTva = useCallback(
    async (
      declaration: TaxDeclarationTva,
      contribuable?: TaxContribuable | null
    ) => {
      try {
        setIsExporting(true);
        closePreview();
        const state = await buildTvaDeclarationPreviewState(
          declaration,
          contribuable
        );
        setPreview(state);
      } catch (err) {
        console.warn("Erreur aperçu TVA:", err instanceof Error ? err.message : String(err));
        toast.error(
          "Erreur d'aperçu",
          "Impossible de générer l'aperçu PDF de la déclaration TVA."
        );
      } finally {
        setIsExporting(false);
      }
    },
    [closePreview, toast]
  );

  const downloadTva = useCallback(
    async (
      declaration: TaxDeclarationTva,
      contribuable?: TaxContribuable | null
    ) => {
      await previewTva(declaration, contribuable);
    },
    [previewTva]
  );

  const exportTva = async (
    declaration: TaxDeclarationTva,
    contribuable?: TaxContribuable | null,
    mode: FiscalitePdfExportMode = "download"
  ) => {
    if (mode === "download") {
      await downloadTva(declaration, contribuable);
    } else {
      await previewTva(declaration, contribuable);
    }
  };

  // 2. Bordereau IS
  const previewIs = useCallback(
    async (
      exercice: TaxExerciceFiscal,
      contribuable?: TaxContribuable | null
    ) => {
      try {
        setIsExporting(true);
        closePreview();
        const state = await buildIsBordereauPreviewState(exercice, contribuable);
        setPreview(state);
      } catch (err) {
        console.warn("Erreur aperçu IS:", err instanceof Error ? err.message : String(err));
        toast.error(
          "Erreur d'aperçu",
          "Impossible de générer l'aperçu du bordereau d'IS."
        );
      } finally {
        setIsExporting(false);
      }
    },
    [closePreview, toast]
  );

  const downloadIs = useCallback(
    async (
      exercice: TaxExerciceFiscal,
      contribuable?: TaxContribuable | null
    ) => {
      await previewIs(exercice, contribuable);
    },
    [previewIs]
  );

  const exportIs = async (
    exercice: TaxExerciceFiscal,
    contribuable?: TaxContribuable | null,
    mode: FiscalitePdfExportMode = "download"
  ) => {
    if (mode === "download") {
      await downloadIs(exercice, contribuable);
    } else {
      await previewIs(exercice, contribuable);
    }
  };

  // 3. Liasse Fiscale
  const previewLiasse = useCallback(
    async (
      liasse: TaxLiasseFiscale,
      contribuable?: TaxContribuable | null
    ) => {
      try {
        setIsExporting(true);
        closePreview();
        const state = await buildLiasseFiscalePreviewState(liasse, contribuable);
        setPreview(state);
      } catch (err) {
        console.warn("Erreur aperçu Liasse:", err instanceof Error ? err.message : String(err));
        toast.error(
          "Erreur d'aperçu",
          "Impossible de générer l'aperçu de la liasse fiscale."
        );
      } finally {
        setIsExporting(false);
      }
    },
    [closePreview, toast]
  );

  const downloadLiasse = useCallback(
    async (
      liasse: TaxLiasseFiscale,
      contribuable?: TaxContribuable | null
    ) => {
      await previewLiasse(liasse, contribuable);
    },
    [previewLiasse]
  );

  const exportLiasse = async (
    liasse: TaxLiasseFiscale,
    contribuable?: TaxContribuable | null,
    mode: FiscalitePdfExportMode = "download"
  ) => {
    if (mode === "download") {
      await downloadLiasse(liasse, contribuable);
    } else {
      await previewLiasse(liasse, contribuable);
    }
  };

  // 4. Calendrier Fiscal
  const previewCalendrier = useCallback(
    async (
      echeances: TaxEcheance[],
      contribuable?: TaxContribuable | null
    ) => {
      try {
        setIsExporting(true);
        closePreview();
        const state = await buildCalendrierFiscalPreviewState(
          echeances,
          contribuable
        );
        setPreview(state);
      } catch (err) {
        console.warn("Erreur aperçu Calendrier:", err instanceof Error ? err.message : String(err));
        toast.error(
          "Erreur d'aperçu",
          "Impossible de générer l'aperçu du calendrier fiscal."
        );
      } finally {
        setIsExporting(false);
      }
    },
    [closePreview, toast]
  );

  const downloadCalendrier = useCallback(
    async (
      echeances: TaxEcheance[],
      contribuable?: TaxContribuable | null
    ) => {
      await previewCalendrier(echeances, contribuable);
    },
    [previewCalendrier]
  );

  const exportCalendrier = async (
    echeances: TaxEcheance[],
    contribuable?: TaxContribuable | null,
    mode: FiscalitePdfExportMode = "download"
  ) => {
    if (mode === "download") {
      await downloadCalendrier(echeances, contribuable);
    } else {
      await previewCalendrier(echeances, contribuable);
    }
  };

  // 5. Attestation AIB
  const previewAib = useCallback(
    async (
      retenue: TaxRetenueAib,
      contribuable?: TaxContribuable | null
    ) => {
      try {
        setIsExporting(true);
        closePreview();
        const state = await buildAibAttestationPreviewState(
          retenue,
          contribuable
        );
        setPreview(state);
      } catch (err) {
        console.warn("Erreur aperçu AIB:", err instanceof Error ? err.message : String(err));
        toast.error(
          "Erreur d'aperçu",
          "Impossible de générer l'aperçu de l'attestation AIB."
        );
      } finally {
        setIsExporting(false);
      }
    },
    [closePreview, toast]
  );

  const downloadAib = useCallback(
    async (
      retenue: TaxRetenueAib,
      contribuable?: TaxContribuable | null
    ) => {
      await previewAib(retenue, contribuable);
    },
    [previewAib]
  );

  const exportAib = async (
    retenue: TaxRetenueAib,
    contribuable?: TaxContribuable | null,
    mode: FiscalitePdfExportMode = "download"
  ) => {
    if (mode === "download") {
      await downloadAib(retenue, contribuable);
    } else {
      await previewAib(retenue, contribuable);
    }
  };

  // 6. Récapitulatif consolidé AIB
  const previewAibRecap = useCallback(
    async (
      retenues: TaxRetenueAib[],
      recap?: {
        totalSubi?: number;
        totalOpere?: number;
        nombreRetenues?: number;
      } | null,
      contribuable?: TaxContribuable | null
    ) => {
      try {
        setIsExporting(true);
        closePreview();
        const state = await buildAibRecapPreviewState(
          retenues,
          recap,
          contribuable
        );
        setPreview(state);
      } catch (err) {
        console.warn("Erreur aperçu Récap AIB:", err instanceof Error ? err.message : String(err));
        toast.error(
          "Erreur d'aperçu",
          "Impossible de générer l'aperçu du récapitulatif AIB."
        );
      } finally {
        setIsExporting(false);
      }
    },
    [closePreview, toast]
  );

  const downloadAibRecap = useCallback(
    async (
      retenues: TaxRetenueAib[],
      recap?: {
        totalSubi?: number;
        totalOpere?: number;
        nombreRetenues?: number;
      } | null,
      contribuable?: TaxContribuable | null
    ) => {
      await previewAibRecap(retenues, recap, contribuable);
    },
    [previewAibRecap]
  );

  return {
    isExporting,
    preview,
    closePreview,
    previewTva,
    downloadTva,
    exportTva,
    previewIs,
    downloadIs,
    exportIs,
    previewLiasse,
    downloadLiasse,
    exportLiasse,
    previewCalendrier,
    downloadCalendrier,
    exportCalendrier,
    previewAib,
    downloadAib,
    exportAib,
    previewAibRecap,
    downloadAibRecap,
  };
}
