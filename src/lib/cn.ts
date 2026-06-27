/** Join class names, dropping falsy values. Keeps a zero-dependency footprint. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
