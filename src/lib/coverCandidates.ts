const LOCAL_EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'] as const;

/**
 * Returns candidate URLs for a book cover.
 * For local /capas/... files, automatically tries .webp, .jpg, .jpeg, and .png
 * so uploaded images work regardless of extension.
 */
export function getCoverCandidates(coverUrl?: string): string[] {
  if (!coverUrl) return [];
  const trimmed = coverUrl.trim();
  if (!trimmed) return [];

  if (/^\/capas\/[^?#]+\.(webp|jpe?g|png)$/i.test(trimmed)) {
    const base = trimmed.replace(/\.(webp|jpe?g|png)$/i, '');
    const currentExt = trimmed.split('.').pop()?.toLowerCase() ?? 'webp';
    const ordered = [
      `${base}.${currentExt}`,
      ...LOCAL_EXTENSIONS.filter((ext) => ext !== currentExt).map(
        (ext) => `${base}.${ext}`
      ),
    ];
    return Array.from(new Set(ordered));
  }

  return [trimmed];
}
