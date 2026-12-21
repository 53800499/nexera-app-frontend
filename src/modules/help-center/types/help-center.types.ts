export type HelpCategoryKey =
  | "fiscalite"
  | "facturation"
  | "paie"
  | "frais"
  | "stock"
  | "crm"
  | "cabinet"
  | "rapports"
  | "comptabilite"
  | "demarrage"
  | "platform";

export interface HelpStep {
  title: string;
  content: string;
}

export interface HelpFaqItem {
  q: string;
  a: string;
}

export interface HelpTroubleshootingItem {
  problem: string;
  solution: string;
}

export interface HelpArticle {
  id: string;
  chapterNumber?: string;
  title: string;
  category: HelpCategoryKey;
  categoryLabel: string;
  route?: string;
  legalRef?: string;
  summary: string;
  readTime: string;
  /** Conditions à remplir avant de démarrer la tâche */
  prerequisites?: string[];
  steps: HelpStep[];
  /** Résultat concret attendu à la fin de la procédure */
  expectedOutcome?: string;
  /** Réponses actionnables aux blocages fréquents */
  troubleshooting?: HelpTroubleshootingItem[];
  /** Identifiants des guides suivants dans le flux métier */
  nextGuideIds?: string[];
  tips?: string;
  warning?: string;
  faq?: HelpFaqItem[];
  tags: string[];
}

export interface ContextualHelpMapping {
  routePrefix: string;
  articleId: string;
  relatedArticleIds?: string[];
}
