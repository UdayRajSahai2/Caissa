const NUMBER = new Intl.NumberFormat("en");

/**
 * Fills `{name}` slots in a message template. Numbers get separators; unknown slots are left as written.
 * `{count:blunder|blunders}` writes the number with the right word: "1 blunder", "1.5 blunders".
 */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)(?::([^|{}]+)\|([^{}]+))?\}/g, (slot, key: string, one?: string, many?: string) => {
    const value = values[key];
    if (value === undefined) {
      return slot;
    }
    const text = typeof value === "number" ? NUMBER.format(value) : value;
    return one && many ? `${text} ${value === 1 ? one : many}` : text;
  });
}
