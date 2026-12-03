/**
 * Format Rupiah baku tanpa spasi setelah Rp (contoh: Rp50.000, Rp215.000).
 */
export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  return `Rp${rounded.toLocaleString('id-ID')}`;
}

/**
 * Menghapus karakter em dash / en dash agar seluruh teks UI bebas dari tanda baca tersebut.
 */
export function sanitizeNoEmDash(text: string): string {
  return text.replace(/[\u2013\u2014]/g, '-');
}

/**
 * Memecah nama aset menjadi judul satu kata (`title`) dan varian (`subtitle`).
 * - Kata pertama menjadi `title` (selalu satu kata).
 * - Kata kedua + ketiga + dst. digabung sebagai `subtitle` (varian), atau `null` jika hanya satu kata.
 */
export function parseAssetTitleAndVariant(rawName: string): {
  title: string;
  subtitle: string | null;
} {
  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  const title = parts[0] ?? '';
  const subtitle = parts.length > 1 ? parts.slice(1).join(' ') : null;
  return { title, subtitle };
}
