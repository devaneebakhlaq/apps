export function sanitizeDocumentReferences(allowedIds: string[], claimedIds: string[]): string[] {
  const allowed = new Set(allowedIds);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of claimedIds) {
    if (allowed.has(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}
