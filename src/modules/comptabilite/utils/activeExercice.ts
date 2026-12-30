import type { ComptaExercice } from "../types/comptabilite.types";

const STORAGE_KEY_PREFIX = "nexera_active_exercice_";

function getStorageKey(tenantId?: string | null): string {
  return `${STORAGE_KEY_PREFIX}${tenantId || "default"}`;
}

export function getStoredActiveExerciceId(tenantId?: string | null): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(getStorageKey(tenantId));
  } catch {
    return null;
  }
}

export function setStoredActiveExerciceId(
  exerciceId: string,
  tenantId?: string | null,
): void {
  if (typeof window === "undefined" || !exerciceId) return;
  try {
    window.localStorage.setItem(getStorageKey(tenantId), exerciceId);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Résout l'exercice comptable actif par défaut de manière cohérente sur tous les écrans :
 * 1. Le dernier exercice explicitement sélectionné par l'utilisateur pour cette société (mémorisé).
 * 2. À défaut, l'exercice OUVERT le plus ancien (chronologique ascendant, règle OHADA :
 *    ne pas sauter automatiquement vers 2026 si un exercice antérieur est encore ouvert).
 * 3. À défaut (tous clôturés), l'exercice le plus récent.
 */
export function resolveDefaultExercice(
  exercices: ComptaExercice[],
  tenantId?: string | null,
): ComptaExercice | null {
  if (!Array.isArray(exercices) || exercices.length === 0) return null;

  const isOpenStatus = (statut?: string | null) =>
    statut === "OUVERT" || statut === "EN_CLOTURE";

  const openExercices = exercices
    .filter((e) => isOpenStatus(String(e.statut)))
    .sort((a, b) => {
      const da = a.dateDebut ? new Date(a.dateDebut).getTime() : (a.annee || 0);
      const db = b.dateDebut ? new Date(b.dateDebut).getTime() : (b.annee || 0);
      return da - db;
    });

  const storedId = getStoredActiveExerciceId(tenantId);
  if (storedId) {
    const storedMatch = exercices.find((e) => e.id === storedId);
    // Ne conserver l'exercice mémorisé en localStorage que s'il est encore OUVERT/EN_CLOTURE
    // (ou s'il n'existe plus aucun exercice ouvert), pour éviter que deux utilisateurs d'une même
    // entreprise ne se retrouvent sur des exercices différents (l'un figé sur un exercice clôturé).
    if (
      storedMatch &&
      (openExercices.length === 0 || isOpenStatus(String(storedMatch.statut)))
    ) {
      return storedMatch;
    }
  }

  if (openExercices.length > 0) {
    return openExercices[0];
  }

  return exercices[0] || null;
}
