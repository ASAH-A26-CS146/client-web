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
