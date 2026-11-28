/** Used only by server-side API reads. Never forward a reader's session here. */
export function upstreamHeaders(): Record<string, string> {
  const secret = process.env.API_PROXY_SECRET;
  return secret ? { "X-Jot-Proxy-Token": secret } : {};
}
