export type ComptaClasse = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type ComptaSensSolde = 'DEBITEUR' | 'CREDITEUR' | 'INDETERMINE';

export type ComptaTypeJournal =
  | 'VENTES'
  | 'ACHATS'
  | 'BANQUE'
  | 'CAISSE'
  | 'OPERATIONS_DIVERSES'
  | 'A_NOUVEAUX'
  | 'PAIE'
  | 'NOTES_DE_FRAIS';

export type ComptaStatutExercice = 'OUVERT' | 'CLOTURE' | 'ARCHIVE';

export type ComptaStatutPeriode = 'OUVERTE' | 'CLOTUREE' | 'VERROUILLEE';

export type ComptaStatutEcriture =
  | 'BROUILLON'
  | 'EN_ATTENTE_VALIDATION'
  | 'VALIDEE'
  | 'REJETEE'
  | 'ANNULEE';

export type ComptaOrigineEcriture =
  | 'MANUELLE'
  | 'M1'
  | 'M2'
  | 'M4'
  | 'M5'
  | 'M7'
  | 'MOTEUR_REGLES'
  | 'IMPORT'
  | 'IMPORT_HISTORIQUE'
  | 'MODELE'
  | 'A_NOUVEAU';

export type ComptaSystemeComptable = 'SN' | 'SMT';

export interface ComptaCompte {
  id: string;
  tenantId?: string;
  numero: string;
  intitule: string;
  numeroCompte?: string;
  libelle?: string;
  classe: ComptaClasse;
  sensAttendu: ComptaSensSolde;
  actif: boolean;
  estRacineSyscohada: boolean;
  estRegroupement?: boolean;
  estImputable?: boolean;
  mouvemente: boolean;
  auxiliaires?: ComptaCompteAuxiliaire[];
}

export interface ComptaCompteAuxiliaire {
  id: string;
  tenantId: string;
  compteCollectifId: string;
  codeAuxiliaire: string;
  intitule: string;
  typeTiers: 'CLIENT' | 'FOURNISSEUR' | 'SALARIE' | 'AUTRE';
  actif: boolean;
  compteCollectif?: ComptaCompte;
}

export interface ComptaJournal {
  id: string;
  tenantId: string;
  codeJournal: string;
  libelle: string;
  typeJournal: ComptaTypeJournal;
  compteTresorerieId?: string | null;
  compteTresorerie?: ComptaCompte | null;
  compteContrepartieId?: string | null;
  bloqueSiCloture?: boolean;
  actif?: boolean;
  compteContrepartie?: ComptaCompte | null;
}

export interface ComptaPeriode {
  id: string;
  exerciceId: string;
  anneeMois?: string;
  numeroPeriode: number;
  libelle: string;
  dateDebut: string;
  dateFin: string;
  statut: ComptaStatutPeriode;
  dateCloture?: string | null;
  cloturePar?: string | null;
}

export interface ComptaExercice {
  id: string;
  tenantId: string;
  annee: number;
  dateDebut: string;
  dateFin: string;
  statut: ComptaStatutExercice;
  systemeComptable?: ComptaSystemeComptable;
  resultatNet?: number | null;
  dateCloture?: string | null;
  cloturePar?: string | null;
  periodes?: ComptaPeriode[];
}

export interface ComptaEcritureLigne {
  id?: string;
  ordre: number;
  compteId: string;
  compteAuxiliaireId?: string | null;
  compteNumero?: string;
  compteIntitule?: string;
  libelleLigne?: string;
  montantDebit: number;
  montantCredit: number;
  montantDevise?: number | null;
  codeDevise?: string | null;
  lettrageId?: string | null;
  compte?: ComptaCompte;
  compteAuxiliaire?: ComptaCompteAuxiliaire | null;
}

export interface ComptaEcriture {
  id: string;
  tenantId: string;
  exerciceId: string;
  periodeId: string;
  journalId: string;
  numEcriture?: string | null;
  dateEcriture: string;
  libelle: string;
  pieceRef?: string | null;
  datePiece?: string | null;
  statut: ComptaStatutEcriture;
  origine: ComptaOrigineEcriture;
  saisiPar: string;
  saisiParNom?: string | null;
  validePar?: string | null;
  dateValidation?: string | null;
  motifRejet?: string | null;
  journal?: ComptaJournal;
  exercice?: ComptaExercice;
  periode?: ComptaPeriode;
  lignes: ComptaEcritureLigne[];
  estExtourne?: boolean;
  estContrePassee?: boolean;
  contrepassationEnCours?: boolean;
  extourneParNum?: string | null;
  extourneDeNum?: string | null;
  statutMetier?: string;
}

export interface GrandLivreLigne {
  id: string;
  dateEcriture: string;
  numEcriture?: string;
  journalCode: string;
  journalLibelle: string;
  pieceRef?: string;
  libelle: string;
  debit: number;
  credit: number;
  soldeProgressif: number;
  lettrageCode?: string;
  compteAuxiliaire?: { id: string; code: string; intitule: string } | null;
}

export interface GrandLivreCompte {
  compteId: string;
  numeroCompte: string;
  intituleCompte: string;
  classe: number;
  soldeInitial: number;
  totalDebit: number;
  totalCredit: number;
  soldeFinal: number;
  lignes: GrandLivreLigne[];
}

export interface LigneBalance {
  compteId: string;
  numero: string;
  intitule: string;
  classe: number;
  soldeInitialDebit: number;
  soldeInitialCredit: number;
  mouvementsDebit: number;
  mouvementsCredit: number;
  soldeFinalDebit: number;
  soldeFinalCredit: number;
}

export interface BalanceGeneraleResponse {
  exerciceId: string;
  periodeId?: string | null;
  estEquilibree: boolean;
  totaux: {
    soldeInitialDebit: number;
    soldeInitialCredit: number;
    mouvementsDebit: number;
    mouvementsCredit: number;
    soldeFinalDebit: number;
    soldeFinalCredit: number;
  };
  lignes: LigneBalance[];
}

export interface LigneBalanceAuxiliaire {
  compteAuxiliaireId: string;
  codeAuxiliaire: string;
  intituleAuxiliaire: string;
  compteCollectifNumero: string;
  compteCollectifIntitule: string;
  totalDebit: number;
  totalCredit: number;
  soldeDebit: number;
  soldeCredit: number;
}

export interface ComptaLettrage {
  id: string;
  codeLettre: string;
  statut: 'COMPLET' | 'PARTIEL';
  automatique: boolean;
  lettrePar: string;
  lettreLe: string;
  delettre: boolean;
}

export interface ComptaReleveBancaire {
  id: string;
  journalId: string;
  formatSource: 'CSV' | 'OFX' | 'MT940';
  dateDebut: string;
  dateFin: string;
  soldeOuverture: number;
  soldeCloture: number;
  importeLe: string;
  journal?: ComptaJournal;
}

export interface PosteBilanItem {
  ref: string;
  row?: number;
  section: 'ACTIF' | 'PASSIF' | string;
  libelle: string;
  noteRef?: string;
  isTotal?: boolean;
  isSectionHeader?: boolean;
  brutN: number;
  amortProvN: number;
  netN: number;
  netN1: number;
  // Rétrocompatibilité éventuelle
  brut?: number;
  amort?: number;
  net?: number;
}

export interface PosteResultatItem {
  code: string;
  refExcel?: string;
  ref?: string;
  refOfficielle?: string;
  row?: number;
  libelle: string;
  signe: string;
  noteRef?: string;
  isTotal?: boolean;
  total?: boolean;
  netN: number;
  netN1: number;
  montant?: number;
}

export interface PosteTftItem {
  ref: string;
  row?: number;
  libelle: string;
  isTotal?: boolean;
  isHeader?: boolean;
  montantN: number;
  montantN1: number;
}

export interface NoteListeStatusItem {
  numeroNote: string;
  libelleNote: string;
  row?: number;
  applicable: boolean;
}

export interface SmtComputedData {
  bilan: {
    actif: Array<{ code: string; row: number; libelle: string; noteRef?: string; isTotal?: boolean; netN: number; netN1: number }>;
    passif: Array<{ code: string; row: number; libelle: string; noteRef?: string; isTotal?: boolean; netN: number; netN1: number }>;
    totalActifN: number;
    totalActifN1: number;
    totalPassifN: number;
    totalPassifN1: number;
  };
  resultat: {
    lignes: Array<{ code: string; row: number; libelle: string; noteRef?: string; isTotal?: boolean; montantN: number; montantN1: number }>;
    totalRecettesN: number;
    totalRecettesN1: number;
    totalDepensesN: number;
    totalDepensesN1: number;
    soldeRecettesDepensesN: number;
    soldeRecettesDepensesN1: number;
    resultatExerciceN: number;
    resultatExerciceN1: number;
  };
  note1Materiel: Array<{ date: string; designation: string; montant: number; dateSortie?: string; prixCession?: number }>;
  note2Stocks: {
    lignes: Array<{ reference: string; designation: string; quantite: number; prixUnitaire: number; montant: number }>;
    stockFinal: number;
    stockInitial: number;
  };
  note3CreancesDettes: {
    creances: Array<{ date: string; nom: string; montantFin: number; montantDebut: number; variationPct: number | null }>;
    dettes: Array<{ date: string; nom: string; montantFin: number; montantDebut: number; variationPct: number | null }>;
    totalCreancesFin: number;
    totalCreancesDebut: number;
    totalDettesFin: number;
    totalDettesDebut: number;
  };
  note4Tresorerie: {
    reportANouveau: number;
    lignes: Array<{ date: string; libelle: string; recette: number; depense: number; solde: number; ventilation: string }>;
    soldeAReporter: number;
  };
  creancesImpayees: Array<{ date: string; numeroFacture: string; client: string; montant: number; datePaiement?: string }>;
  dettesAPayer: Array<{ date: string; numeroFacture: string; fournisseur: string; montant: number; datePaiement?: string }>;
}

export interface EtatFinancierResponse {
  id?: string;
  exerciceId: string;
  annee: number;
  anneeN1?: number;
  hasExerciceN1?: boolean;
  systemeComptable: ComptaSystemeComptable;
  systemeSuggere?: ComptaSystemeComptable;
  caExercice?: number;
  seuilSmt?: number;
  typeEdition: 'PROVISOIRE' | 'DEFINITIF' | 'DEFINITIVE';
  genereLe: string;
  entite?: {
    nom: string;
    ifu: string;
    rccm?: string;
    adresse?: string;
    paysCode?: string;
    devise?: string;
    exerciceClos?: string;
    anneeN?: number;
    anneeN1?: number;
    dureeMois?: number;
  };
  modeleOfficielConfigure?: boolean;
  feuillesOfficielCount?: number;
  bilan: {
    actif: {
      actifImmobilise: number;
      actifCirculant: number;
      tresorerieActif: number;
      ecartsConversionActif?: number;
      totalActif: number;
    };
    passif: {
      capitauxPropres: number;
      dettesFinancieres: number;
      passifCirculant: number;
      tresoreriePassif: number;
      ecartsConversionPassif?: number;
      totalPassif: number;
    };
    equilibre: boolean;
    ecart: number;
  };
  postesBilan?: PosteBilanItem[];
  compteResultat: {
    margeCommerciale?: number;
    chiffreAffaires?: number;
    valeurAjoutee?: number;
    ebe?: number;
    produitsExploitation: number;
    chargesExploitation: number;
    resultatExploitation: number;
    produitsFinanciers: number;
    chargesFinancieres: number;
    resultatFinancier: number;
    resultatActivitesOrdinaires: number;
    produitsHao: number;
    chargesHao: number;
    resultatHao: number;
    impotSurResultat: number;
    resultatNet: number;
  };
  postesResultat?: PosteResultatItem[];
  fluxTresorerie: {
    cafg?: number;
    variationBfr?: number;
    fluxOperationnels?: number;
    fluxInvestissement?: number;
    fluxFinancement?: number;
    tresorerieNetteDebut: number;
    variationTresorerie: number;
    tresorerieNetteFin: number;
  };
  postesTft?: PosteTftItem[];
  listeNotes?: NoteListeStatusItem[];
  notesAnnexes?: Array<{
    id?: string;
    numeroNote: string;
    libelleNote: string;
    contenuJson: any;
  }>;
  smtData?: SmtComputedData;
}

export interface ComptaModeleSaisieLigne {
  id?: string;
  ordre: number;
  compteId: string;
  libelleType?: string;
  sens: 'D' | 'C';
  montantFixe?: number | null;
  montantVariable: boolean;
  compte?: ComptaCompte;
}

export interface ComptaModeleSaisie {
  id: string;
  tenantId: string;
  libelle: string;
  journalDefautId?: string | null;
  periodicite: 'AUCUNE' | 'MENSUELLE' | 'TRIMESTRIELLE';
  actif: boolean;
  journalDefaut?: ComptaJournal | null;
  lignes: ComptaModeleSaisieLigne[];
}

export interface ComptaAuditEntry {
  id: string;
  tenantId: string;
  categorie: string;
  action: string;
  entiteType?: string | null;
  entiteId?: string | null;
  detailsJson?: any;
  acteurId: string;
  acteurNom?: string | null;
  acteurEmail?: string | null;
  adresseIp?: string | null;
  userAgent?: string | null;
  horodatage: string;
}

export interface ComptaFecExport {
  id: string;
  ifu: string;
  nomFichier: string;
  format: string;
  nombreLignes: number;
  scelle: boolean;
  empreinteSha256: string;
  motifGeneration: string;
  genereLe: string;
}

export interface ComptaRegleComptabilisation {
  id: string;
  typeEvenement: string;
  critereCategorieArticle?: string | null;
  critereTauxTva?: number | null;
  critereTypeTiers?: string | null;
  compteDebitId?: string | null;
  compteCreditId?: string | null;
  journalCibleId: string;
  niveauSpecificite: number;
  actif: boolean;
  compteDebit?: ComptaCompte | null;
  compteCredit?: ComptaCompte | null;
  journalCible?: ComptaJournal;
}

export interface ComptaEvenementSource {
  id: string;
  moduleSource: 'M1' | 'M2' | 'M4' | 'M5' | 'M7';
  typeEvenement: string;
  referenceExterne: string;
  payload: any;
  statutTraitement: 'RECU' | 'EN_ATTENTE' | 'TRAITE' | 'ANOMALIE' | 'REJETE';
  motifAnomalie?: string | null;
  recuLe: string;
  traiteLe?: string | null;
  ecrituresGenerees?: Array<{ id: string; numEcriture?: string; statut: string; libelle: string }>;
}
