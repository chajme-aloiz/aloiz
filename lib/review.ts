// Účet pro recenzenty (Google Play apod.), uživatel 18. 12. 2026: přihlásí se jen zadáním e-mailu (/api/review-login),
// má 10 Lojzíků měsíčně a všechny placené moduly (Účtenky, Předplatné, Auto). Po schválení aplikace se smaže.
// Adresy v env REVIEW_EMAILS (čárkami), výchozí aloiz-review@seznam.cz; prázdná hodnota = žádný recenzent.
// REVIEW_CODE v env = k e-mailu je potřeba i kód (zapsat do Play Console > Přístup k aplikaci). Adresa je ve veřejném kódu, sama nestačí.
export const REVIEW_LIMIT = 10;

export const reviewEmails = () =>
  (process.env.REVIEW_EMAILS ?? "aloiz-review@seznam.cz").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

export const isReviewer = (email?: string | null) => !!email && reviewEmails().includes(email.toLowerCase());
