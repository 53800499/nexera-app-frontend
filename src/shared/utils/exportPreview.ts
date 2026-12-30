"use client";

import { openPdfPreviewModal } from "./exportGenericPdf";

export interface ExportPreviewOptions {
  title?: string;
  mimeType?: string;
  summary?: Array<{ label: string; value: string }>;
  previewTable?: { headers: string[]; rows: string[][]; totalRows?: number };
  onDownloaded?: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

function triggerDirectDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function parseCsvPreview(text: string): { headers: string[]; rows: string[][]; totalRows: number } {
  const cleaned = text.replace(/^\uFEFF/, "");
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [], totalRows: 0 };

  const first = lines[0];
  const sep =
    (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length
      ? ";"
      : first.includes("\t")
        ? "\t"
        : ",";

  const splitLine = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]);
  const dataLines = lines.slice(1);
  const rows = dataLines.slice(0, 30).map(splitLine);
  return { headers, rows, totalRows: dataLines.length };
}

/**
 * Ouvre une modale d'aperçu obligatoire avant le téléchargement effectif pour tout type
 * de fichier exporté (PDF, CSV, TXT, JSON, Excel).
 */
export async function previewAndDownloadFile(
  blobOrContent: Blob | string,
  fileName: string,
  options: ExportPreviewOptions = {},
): Promise<void> {
  if (typeof document === "undefined") return;

  const lower = fileName.toLowerCase();
  const defaultMime = lower.endsWith(".pdf")
    ? "application/pdf"
    : lower.endsWith(".csv")
      ? "text/csv;charset=utf-8;"
      : lower.endsWith(".json")
        ? "application/json;charset=utf-8;"
        : lower.endsWith(".xlsx")
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "text/plain;charset=utf-8;";

  const blob =
    blobOrContent instanceof Blob
      ? blobOrContent
      : new Blob([blobOrContent], { type: options.mimeType || defaultMime });

  // Cas PDF : utiliser l'aperçu natif PDF iframe
  if (lower.endsWith(".pdf") || blob.type.includes("pdf")) {
    openPdfPreviewModal(blob, fileName, options.title);
    return;
  }

  // Nettoyer toute modale d'aperçu précédente
  const existing = document.getElementById("nexera-export-preview-modal");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "nexera-export-preview-modal";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);padding:16px;";

  const panel = document.createElement("div");
  panel.style.cssText =
    "width:100%;max-width:980px;max-height:88vh;display:flex;flex-direction:column;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 25px 50px -12px rgba(0,0,0,0.45);border:1px solid #e2e8f0;font-family:system-ui,-apple-system,sans-serif;";

  // Header
  const header = document.createElement("div");
  header.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;border-bottom:1px solid #e2e8f0;background:#f8fafc;";

  const titleWrap = document.createElement("div");
  titleWrap.style.cssText = "min-width:0;";

  const hTitle = document.createElement("div");
  hTitle.textContent = options.title
    ? `Aperçu avant export - ${options.title}`
    : "Aperçu avant export";
  hTitle.style.cssText =
    "font-size:15px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";

  const hSub = document.createElement("div");
  hSub.textContent = `${fileName} • ${formatFileSize(blob.size)}`;
  hSub.style.cssText = "font-size:12px;color:#64748b;margin-top:2px;";

  titleWrap.appendChild(hTitle);
  titleWrap.appendChild(hSub);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = "Fermer";
  closeBtn.style.cssText =
    "padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:12px;font-weight:600;cursor:pointer;";

  header.appendChild(titleWrap);
  header.appendChild(closeBtn);

  // Body
  const body = document.createElement("div");
  body.style.cssText = "flex:1;overflow:auto;padding:18px 20px;background:#ffffff;";

  // Résumé optionnel
  if (options.summary && options.summary.length > 0) {
    const grid = document.createElement("div");
    grid.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:14px;";
    for (const item of options.summary) {
      const card = document.createElement("div");
      card.style.cssText =
        "border:1px solid #e2e8f0;background:#f8fafc;border-radius:10px;padding:10px 12px;";
      const lbl = document.createElement("div");
      lbl.textContent = item.label;
      lbl.style.cssText = "font-size:11px;color:#64748b;";
      const val = document.createElement("div");
      val.textContent = item.value;
      val.style.cssText = "font-size:13px;font-weight:700;color:#0f172a;margin-top:2px;";
      card.appendChild(lbl);
      card.appendChild(val);
      grid.appendChild(card);
    }
    body.appendChild(grid);
  }

  if (options.previewTable || lower.endsWith(".csv")) {
    const parsed = options.previewTable
      ? {
          headers: options.previewTable.headers,
          rows: options.previewTable.rows.slice(0, 30),
          totalRows: options.previewTable.totalRows ?? options.previewTable.rows.length,
        }
      : parseCsvPreview(typeof blobOrContent === "string" ? blobOrContent : await blob.text());
    const { headers, rows, totalRows } = parsed;

    const info = document.createElement("div");
    info.textContent =
      totalRows > 30
        ? `Aperçu des 30 premières lignes sur ${totalRows} lignes exportées (${headers.length} colonnes) :`
        : `${totalRows} ligne(s) prête(s) à être exportée(s) (${headers.length} colonnes) :`;
    info.style.cssText = "font-size:12px;color:#475569;margin-bottom:10px;";
    body.appendChild(info);

    const tableWrap = document.createElement("div");
    tableWrap.style.cssText =
      "overflow:auto;border:1px solid #e2e8f0;border-radius:10px;max-height:52vh;";

    const table = document.createElement("table");
    table.style.cssText = "width:100%;border-collapse:collapse;font-size:12px;text-align:left;";

    const thead = document.createElement("thead");
    thead.style.cssText = "background:#f1f5f9;position:sticky;top:0;";
    const htr = document.createElement("tr");
    for (const h of headers) {
      const th = document.createElement("th");
      th.textContent = h;
      th.style.cssText =
        "padding:8px 10px;font-weight:700;color:#334155;border-bottom:1px solid #cbd5e1;white-space:nowrap;";
      htr.appendChild(th);
    }
    thead.appendChild(htr);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    rows.forEach((r, idx) => {
      const tr = document.createElement("tr");
      tr.style.cssText = idx % 2 === 1 ? "background:#f8fafc;" : "background:#ffffff;";
      for (let i = 0; i < headers.length; i++) {
        const td = document.createElement("td");
        td.textContent = r[i] ?? "";
        td.style.cssText =
          "padding:7px 10px;color:#1e293b;border-bottom:1px solid #f1f5f9;white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis;";
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    body.appendChild(tableWrap);
  } else if (lower.endsWith(".json") || lower.endsWith(".txt")) {
    const rawText = typeof blobOrContent === "string" ? blobOrContent : await blob.text();
    let displayText = rawText;
    if (lower.endsWith(".json")) {
      try {
        displayText = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        displayText = rawText;
      }
    }
    const allLines = displayText.split(/\r?\n/);
    const previewLines = allLines.slice(0, 50).join("\n");

    const info = document.createElement("div");
    info.textContent =
      allLines.length > 50
        ? `Aperçu des 50 premières lignes sur ${allLines.length} lignes :`
        : `Aperçu complet (${allLines.length} lignes) :`;
    info.style.cssText = "font-size:12px;color:#475569;margin-bottom:10px;";
    body.appendChild(info);

    const pre = document.createElement("pre");
    pre.textContent =
      previewLines +
      (allLines.length > 50 ? `\n... (${allLines.length - 50} lignes supplémentaires)` : "");
    pre.style.cssText =
      "margin:0;padding:14px;border-radius:10px;background:#0f172a;color:#a7f3d0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.5;overflow:auto;max-height:52vh;";
    body.appendChild(pre);
  } else {
    const box = document.createElement("div");
    box.style.cssText =
      "border:1px solid #d1fae5;background:#ecfdf5;color:#065f46;border-radius:12px;padding:16px;font-size:13px;line-height:1.5;";
    box.textContent = `Le fichier « ${fileName} » (${formatFileSize(blob.size)}) est prêt. Cliquez sur « Confirmer et télécharger » pour l'enregistrer sur votre appareil.`;
    body.appendChild(box);
  }

  // Footer
  const footer = document.createElement("div");
  footer.style.cssText =
    "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 20px;border-top:1px solid #e2e8f0;background:#f8fafc;";

  const hint = document.createElement("div");
  hint.textContent = "Vérifiez l'aperçu ci-dessus avant de confirmer le téléchargement.";
  hint.style.cssText = "font-size:12px;color:#475569;";

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;align-items:center;gap:8px;";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.textContent = "Annuler";
  cancelBtn.style.cssText =
    "padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:13px;font-weight:600;cursor:pointer;";

  const downloadBtn = document.createElement("button");
  downloadBtn.type = "button";
  downloadBtn.textContent = "Confirmer et télécharger";
  downloadBtn.style.cssText =
    "padding:8px 16px;border-radius:8px;border:0;background:#10b981;color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,0.08);";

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
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") cleanup();
  };

  window.addEventListener("keydown", onKeyDown);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) cleanup();
  });
  closeBtn.addEventListener("click", cleanup);
  cancelBtn.addEventListener("click", cleanup);
  downloadBtn.addEventListener("click", () => {
    triggerDirectDownload(blob, fileName);
    cleanup();
    options.onDownloaded?.();
  });
}
