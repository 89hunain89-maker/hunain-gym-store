export function formatPkr(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function sanitizeImageUrl(url?: string): string | null {
  if (!url) return null;
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/') || url.startsWith('https://')) {
    return url;
  }
  return null;
}
