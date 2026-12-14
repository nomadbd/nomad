export function generateRandomInviteToken(byteLength = 16): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(byteLength);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  return (
    Math.random().toString(36).slice(2, 12) +
    Math.random().toString(36).slice(2, 12)
  );
}

export function buildInviteUrl(token: string, origin?: string): string {
  const baseOrigin =
    origin ||
    (typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app');
  return `${baseOrigin}/invite/${token}`;
}
