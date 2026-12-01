export function hasAuthCookie(cookieNames: string[]) {
  return cookieNames.some((name) => /^sb-.+-auth-token(\.\d+)?$/.test(name))
}
