const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** An API colour when it is a valid hex ("#6d28d9"), else null. */
export function hexOrNull(value: string | null | undefined): string | null {
  const c = value?.trim();
  return c && HEX.test(c) ? c : null;
}
