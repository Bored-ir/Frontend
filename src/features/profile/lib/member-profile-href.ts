export function memberProfileHref(userId: string | number, accountId?: string | null) {
  return accountId != null && String(userId) === accountId
    ? '/profile'
    : `/users/${encodeURIComponent(String(userId))}`;
}
