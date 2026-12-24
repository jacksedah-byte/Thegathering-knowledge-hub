/**
 * Fill a document's blanks with one person's details before it is sent in a pack.
 * The details are the ones recorded when that person signed (their signed name,
 * role and date of signing), so a document in the pack carries their information.
 */
import {
  autoValues,
  fillFields,
  findFields,
  identityValues,
  resolveSigningDates,
  type KnownPerson,
} from "./merge-fields";

export type PersonDetails = KnownPerson & { signedAt?: number | null };

export function fillForPerson(raw: string, person: PersonDetails, sender?: KnownPerson): string {
  const signer = {
    name: (person.name ?? "").trim(),
    email: person.email?.trim() ?? "",
    title: (person.title ?? "").trim(),
    ndaSignedAt: person.ndaSignedAt ?? null,
    code: person.code ?? "",
  };
  const fields = findFields(raw);
  const values = {
    ...autoValues(fields, { signers: [signer], sender }),
    ...identityValues(fields, { signers: [signer], sender }),
  };
  const filled = fillFields(raw, values);
  return resolveSigningDates(filled, [{ name: signer.name, signedAt: person.signedAt ?? null }]);
}
