"use client";

import React from "react";

export type PdfSection =
  | {
      type: "kpis";
      heading?: string;
      items: Array<{ label: string; value: string }>;
    }
  | {
      type: "text";
      heading?: string;
      paragraphs: string[];
    }
  | {
      type: "table";
      heading?: string;
      headers: string[];
      rows: string[][];
      rightAlignCols?: number[];
    };

export interface StructuredPdfOptions {
  fileName: string;
  title: string;
  subtitle?: string;
  badge?: string;
  meta?: Array<{ label: string; value: string }>;
  sections: PdfSection[];
  footerNote?: string;
  orientation?: "portrait" | "landscape";
  /** Passer à true uniquement si l'appelant gère déjà son propre aperçu */
  skipPreview?: boolean;
}

/**
 * Remplace les espaces insécables Unicode (\u202F, \u00A0, etc.) produits par
 * Intl.NumberFormat / toLocaleString("fr-FR") par des espaces ASCII normaux,
 * car la police Helvetica (encodage WinAnsi) de PDFKit/@react-pdf affiche \u202F en "/".
 */
export function sanitizePdfText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[\u00A0\u202F\u2007\u2009\u200A]/g, " ")
    .replace(/[—–]/g, "-");
}

function triggerBlobDownload(url: string, fileName: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * Affiche une modale d'aperçu PDF obligatoire avant le téléchargement effectif.
 */
export function openPdfPreviewModal(blob: Blob, rawFileName: string, title?: string): void {
  if (typeof document === "undefined") return;
  const fileName = rawFileName.endsWith(".pdf") ? rawFileName : `${rawFileName}.pdf`;
  const url = URL.createObjectURL(blob);

  // Nettoyer une éventuelle modale d'aperçu déjà ouverte
  const existing = document.getElementById("nexera-pdf-preview-modal");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "nexera-pdf-preview-modal";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);padding:16px;";

  const panel = document.createElement("div");
  panel.style.cssText =
    "width:100%;max-width:1040px;height:88vh;display:flex;flex-direction:column;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 25px 50px -12px rgba(0,0,0,0.45);border:1px solid #e2e8f0;";

  const header = document.createElement("div");
  header.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;border-bottom:1px solid #e2e8f0;background:#f8fafc;";

  const titleWrap = document.createElement("div");
  titleWrap.style.cssText = "min-width:0;";

  const hTitle = document.createElement("div");
  hTitle.textContent = title ? `Aperçu avant export - ${title}` : "Aperçu avant export PDF";
  hTitle.style.cssText = "font-size:15px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";

  const hSub = document.createElement("div");
  hSub.textContent = fileName;
  hSub.style.cssText = "font-size:12px;color:#64748b;margin-top:2px;";

  titleWrap.appendChild(hTitle);
  titleWrap.appendChild(hSub);

  const closeIconBtn = document.createElement("button");
  closeIconBtn.type = "button";
  closeIconBtn.textContent = "Fermer";
  closeIconBtn.style.cssText =
    "padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:12px;font-weight:600;cursor:pointer;";

  header.appendChild(titleWrap);
  header.appendChild(closeIconBtn);

  const body = document.createElement("div");
  body.style.cssText = "flex:1;background:#334155;position:relative;overflow:hidden;";

  const iframe = document.createElement("iframe");
  iframe.src = `${url}#toolbar=1&navpanes=0&view=FitH`;
  iframe.title = hTitle.textContent;
  iframe.style.cssText = "width:100%;height:100%;border:0;display:block;background:#ffffff;";
  body.appendChild(iframe);

  const footer = document.createElement("div");
  footer.style.cssText =
    "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 20px;border-top:1px solid #e2e8f0;background:#f8fafc;";

  const hint = document.createElement("div");
  hint.textContent = "Vérifiez le document ci-dessus avant de lancer le téléchargement.";
  hint.style.cssText = "font-size:12px;color:#475569;";

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;align-items:center;gap:8px;";

  const openTabBtn = document.createElement("button");
  openTabBtn.type = "button";
  openTabBtn.textContent = "Ouvrir dans un onglet";
  openTabBtn.style.cssText =
    "padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:13px;font-weight:600;cursor:pointer;";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.textContent = "Annuler";
  cancelBtn.style.cssText =
    "padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:13px;font-weight:600;cursor:pointer;";

  const downloadBtn = document.createElement("button");
  downloadBtn.type = "button";
  downloadBtn.textContent = "Télécharger le PDF";
  downloadBtn.style.cssText =
    "padding:8px 16px;border-radius:8px;border:0;background:#465fff;color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,0.08);";

  actions.appendChild(openTabBtn);
  actions.appendChild(cancelBtn);
  actions.appendChild(downloadBtn);
  footer.appendChild(hint);
  footer.appendChild(actions);

  panel.appendChild(header);
  panel.appendChild(body);
  panel.appendChild(footer);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);

  const cleanup = () => {
    window.removeEventListener("keydown", onKeyDown);
    overlay.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") cleanup();
  };

  window.addEventListener("keydown", onKeyDown);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) cleanup();
  });
  closeIconBtn.addEventListener("click", cleanup);
  cancelBtn.addEventListener("click", cleanup);
  openTabBtn.addEventListener("click", () => {
    window.open(url, "_blank", "noopener,noreferrer");
  });
  downloadBtn.addEventListener("click", () => {
    triggerBlobDownload(url, fileName);
  });
}

/**
 * Génère un vrai fichier PDF A4 (fond blanc, en-tête officiel, pagination)
 * via @react-pdf/renderer, avec normalisation des espaces (\u202F -> espace standard)
 * et aperçu obligatoire avant téléchargement.
 */
export async function exportStructuredPdf(options: StructuredPdfOptions): Promise<void> {
  const { pdf, Document, Page, Text, View, StyleSheet } = await import("@react-pdf/renderer");

  const styles = StyleSheet.create({
    page: {
      padding: 28,
      fontSize: 9,
      fontFamily: "Helvetica",
      color: "#111827",
      backgroundColor: "#FFFFFF",
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      borderBottomWidth: 1.5,
      borderBottomColor: "#465FFF",
      paddingBottom: 10,
      marginBottom: 14,
    },
    brand: {
      fontSize: 8,
      fontFamily: "Helvetica-Bold",
      color: "#465FFF",
      letterSpacing: 1,
      marginBottom: 3,
    },
    title: {
      fontSize: 14,
      fontFamily: "Helvetica-Bold",
      color: "#111827",
    },
    subtitle: {
      fontSize: 9,
      color: "#4B5563",
      marginTop: 2,
    },
    dateBox: {
      textAlign: "right",
      fontSize: 8,
      color: "#6B7280",
    },
    badge: {
      marginTop: 3,
      paddingHorizontal: 6,
      paddingVertical: 2,
      backgroundColor: "#EEF2FF",
      color: "#3730A3",
      fontSize: 7.5,
      fontFamily: "Helvetica-Bold",
      borderRadius: 3,
    },
    metaGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      backgroundColor: "#F9FAFB",
      borderWidth: 1,
      borderColor: "#E5E7EB",
      borderRadius: 4,
      padding: 8,
      marginBottom: 12,
      gap: 6,
    },
    metaItem: {
      width: "48%",
    },
    metaLabel: {
      fontSize: 7.5,
      color: "#6B7280",
    },
    metaValue: {
      fontSize: 8.5,
      fontFamily: "Helvetica-Bold",
      color: "#111827",
    },
    section: {
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 10,
      fontFamily: "Helvetica-Bold",
      color: "#1F2937",
      marginBottom: 5,
      borderBottomWidth: 0.75,
      borderBottomColor: "#E5E7EB",
      paddingBottom: 2,
    },
    kpiRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    kpiCard: {
      width: "23.5%",
      backgroundColor: "#F9FAFB",
      borderWidth: 1,
      borderColor: "#E5E7EB",
      borderRadius: 4,
      padding: 6,
    },
    kpiLabel: {
      fontSize: 7,
      color: "#6B7280",
    },
    kpiValue: {
      fontSize: 9.5,
      fontFamily: "Helvetica-Bold",
      color: "#111827",
      marginTop: 2,
    },
    paragraph: {
      fontSize: 8.8,
      lineHeight: 1.45,
      color: "#374151",
      marginBottom: 4,
    },
    table: {
      width: "100%",
      borderWidth: 0.75,
      borderColor: "#D1D5DB",
      borderRadius: 3,
    },
    tableHeaderRow: {
      flexDirection: "row",
      backgroundColor: "#F3F4F6",
      borderBottomWidth: 0.75,
      borderBottomColor: "#D1D5DB",
      paddingVertical: 4,
      paddingHorizontal: 4,
    },
    tableRow: {
      flexDirection: "row",
      borderBottomWidth: 0.5,
      borderBottomColor: "#E5E7EB",
      paddingVertical: 3.5,
      paddingHorizontal: 4,
    },
    th: {
      flex: 1,
      fontSize: 7.5,
      fontFamily: "Helvetica-Bold",
      color: "#374151",
      paddingHorizontal: 2,
    },
    td: {
      flex: 1,
      fontSize: 7.8,
      color: "#111827",
      paddingHorizontal: 2,
    },
    right: {
      textAlign: "right",
    },
    footer: {
      position: "absolute",
      bottom: 14,
      left: 28,
      right: 28,
      flexDirection: "row",
      justifyContent: "space-between",
      borderTopWidth: 0.5,
      borderTopColor: "#E5E7EB",
      paddingTop: 5,
      fontSize: 7.5,
      color: "#6B7280",
    },
  });

  const nowStr = sanitizePdfText(new Date().toLocaleString("fr-FR"));

  const doc = (
    <Document>
      <Page size="A4" orientation={options.orientation || "portrait"} style={styles.page}>
        <View style={styles.header}>
          <View style={{ maxWidth: "72%" }}>
            <Text style={styles.brand}>NEXERA ERP • DOCUMENT OFFICIEL</Text>
            <Text style={styles.title}>{sanitizePdfText(options.title)}</Text>
            {options.subtitle ? (
              <Text style={styles.subtitle}>{sanitizePdfText(options.subtitle)}</Text>
            ) : null}
          </View>
          <View style={styles.dateBox}>
            <Text>Édité le {nowStr}</Text>
            {options.badge ? (
              <Text style={styles.badge}>{sanitizePdfText(options.badge)}</Text>
            ) : null}
          </View>
        </View>

        {options.meta && options.meta.length > 0 && (
          <View style={styles.metaGrid}>
            {options.meta.map((m, idx) => (
              <View key={idx} style={styles.metaItem}>
                <Text style={styles.metaLabel}>{sanitizePdfText(m.label)}</Text>
                <Text style={styles.metaValue}>{sanitizePdfText(m.value)}</Text>
              </View>
            ))}
          </View>
        )}

        {options.sections.map((sec, idx) => (
          <View key={idx} style={styles.section}>
            {sec.heading ? (
              <Text style={styles.sectionTitle}>{sanitizePdfText(sec.heading)}</Text>
            ) : null}

            {sec.type === "kpis" && (
              <View style={styles.kpiRow}>
                {sec.items.map((k, ki) => (
                  <View key={ki} style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>{sanitizePdfText(k.label)}</Text>
                    <Text style={styles.kpiValue}>{sanitizePdfText(k.value)}</Text>
                  </View>
                ))}
              </View>
            )}

            {sec.type === "text" &&
              sec.paragraphs.map((p, pi) => (
                <Text key={pi} style={styles.paragraph}>
                  {sanitizePdfText(p)}
                </Text>
              ))}

            {sec.type === "table" && (
              <View style={styles.table}>
                <View style={styles.tableHeaderRow} fixed>
                  {sec.headers.map((h, hi) => (
                    <Text
                      key={hi}
                      style={
                        sec.rightAlignCols?.includes(hi)
                          ? [styles.th, styles.right]
                          : styles.th
                      }
                    >
                      {sanitizePdfText(h)}
                    </Text>
                  ))}
                </View>
                {sec.rows.map((row, ri) => (
                  <View key={ri} style={styles.tableRow} wrap={false}>
                    {row.map((cell, ci) => (
                      <Text
                        key={ci}
                        style={
                          sec.rightAlignCols?.includes(ci)
                            ? [styles.td, styles.right]
                            : styles.td
                        }
                      >
                        {sanitizePdfText(cell)}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}

        <View style={styles.footer} fixed>
          <Text>
            {sanitizePdfText(
              options.footerNote || "Document généré automatiquement par NEXERA ERP",
            )}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );

  const blob = await pdf(doc).toBlob();
  const fileName = options.fileName.endsWith(".pdf") ? options.fileName : `${options.fileName}.pdf`;

  if (options.skipPreview) {
    const url = URL.createObjectURL(blob);
    triggerBlobDownload(url, fileName);
    URL.revokeObjectURL(url);
    return;
  }

  openPdfPreviewModal(blob, fileName, sanitizePdfText(options.title));
}
