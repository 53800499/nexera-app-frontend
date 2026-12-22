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
}

/**
 * Génère et télécharge un vrai fichier PDF A4 (fond blanc, en-tête officiel, pagination)
 * via @react-pdf/renderer, en remplacement propre de window.print().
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

  const nowStr = new Date().toLocaleString("fr-FR");

  const doc = (
    <Document>
      <Page size="A4" orientation={options.orientation || "portrait"} style={styles.page}>
        <View style={styles.header}>
          <View style={{ maxWidth: "72%" }}>
            <Text style={styles.brand}>NEXERA ERP • DOCUMENT OFFICIEL</Text>
            <Text style={styles.title}>{options.title}</Text>
            {options.subtitle ? <Text style={styles.subtitle}>{options.subtitle}</Text> : null}
          </View>
          <View style={styles.dateBox}>
            <Text>Édité le {nowStr}</Text>
            {options.badge ? <Text style={styles.badge}>{options.badge}</Text> : null}
          </View>
        </View>

        {options.meta && options.meta.length > 0 && (
          <View style={styles.metaGrid}>
            {options.meta.map((m, idx) => (
              <View key={idx} style={styles.metaItem}>
                <Text style={styles.metaLabel}>{m.label}</Text>
                <Text style={styles.metaValue}>{m.value}</Text>
              </View>
            ))}
          </View>
        )}

        {options.sections.map((sec, idx) => (
          <View key={idx} style={styles.section}>
            {sec.heading ? <Text style={styles.sectionTitle}>{sec.heading}</Text> : null}

            {sec.type === "kpis" && (
              <View style={styles.kpiRow}>
                {sec.items.map((k, ki) => (
                  <View key={ki} style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>{k.label}</Text>
                    <Text style={styles.kpiValue}>{k.value}</Text>
                  </View>
                ))}
              </View>
            )}

            {sec.type === "text" &&
              sec.paragraphs.map((p, pi) => (
                <Text key={pi} style={styles.paragraph}>
                  {p}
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
                      {h}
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
                        {cell}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}

        <View style={styles.footer} fixed>
          <Text>{options.footerNote || "Document généré automatiquement par NEXERA ERP"}</Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );

  const blob = await pdf(doc).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = options.fileName.endsWith(".pdf") ? options.fileName : `${options.fileName}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
