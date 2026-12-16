/** 3_355_443 → "3.2 MB" · 184_320 → "180 KB" · 512 → "512 B" */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  // one decimal under 10 (3.2 MB), whole numbers above (180 KB, 12 MB)
  const text =
    value < 10 && unit > 0
      ? value.toFixed(1).replace(/\.0$/, '')
      : String(Math.round(value));
  return `${text} ${units[unit]}`;
}
