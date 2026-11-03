import { z } from "zod";

const STRICT_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmail.fr": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.bj": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.cmo": "yahoo.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "icloud.co": "icloud.com",
};

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "test.local",
  "localhost",
  "invalid",
  "yopmail.com",
  "yopmail.fr",
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "trashmail.com",
  "sharklasers.com",
]);

export const deliverableEmailSchema = z
  .string()
  .trim()
  .min(1, "L'adresse e-mail est obligatoire")
  .email("Veuillez saisir une adresse e-mail valide (ex: nom@entreprise.com)")
  .superRefine((rawValue, ctx) => {
    const email = rawValue.toLowerCase().trim();
    if (!STRICT_EMAIL_REGEX.test(email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Format d'adresse e-mail invalide (ex: nom.prenom@domaine.com)",
      });
      return;
    }

    const [localPart, domain] = email.split("@");
    if (
      !localPart ||
      !domain ||
      localPart.startsWith(".") ||
      localPart.endsWith(".") ||
      localPart.includes("..")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Le format de l'adresse e-mail est incorrect",
      });
      return;
    }

    const tld = domain.split(".").pop() ?? "";
    if (tld.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `L'extension du domaine (@${domain}) est invalide`,
      });
      return;
    }

    if (COMMON_DOMAIN_TYPOS[domain]) {
      const suggestion = `${localPart}@${COMMON_DOMAIN_TYPOS[domain]}`;
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Domaine « @${domain} » invalide. Vouliez-vous écrire « ${suggestion} » ?`,
      });
      return;
    }

    if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Les adresses e-mail de test ou temporaires (@${domain}) ne sont pas autorisées. Saisissez une adresse e-mail réelle.`,
      });
    }
  });

