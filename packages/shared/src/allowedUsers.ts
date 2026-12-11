// Who may sign in. This app holds one person's health data, so only
// allow-listed GitHub accounts get in.
//
// Defaults to the repo owner's GitHub account id. Set ALLOWED_GITHUB_IDS to a
// comma-separated list of numeric GitHub account ids to change it.
export const DEFAULT_ALLOWED_GITHUB_IDS: readonly string[] = ["21288505"];

export function parseAllowedGithubIds(raw: string | null | undefined): string[] {
  const trimmed = raw?.trim();
  if (!trimmed) return [...DEFAULT_ALLOWED_GITHUB_IDS];
  return trimmed
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export function isAllowedGithubAccount(
  provider: string | null | undefined,
  providerAccountId: string | number | null | undefined,
  allowedIdsRaw: string | null | undefined
): boolean {
  if (provider !== "github" || providerAccountId == null) return false;
  return parseAllowedGithubIds(allowedIdsRaw).includes(String(providerAccountId));
}
