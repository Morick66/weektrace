export function normalizeTag(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function uniqueTags(values: string[]) {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const normalized = normalizeTag(value);
    const key = normalized.toLocaleLowerCase();
    if (!normalized || seen.has(key)) continue;
    seen.add(key);
    result.push(normalized);
  }
  return result;
}

export function mergeTagName(values: string[], oldName: string, newName: string) {
  const oldKey = normalizeTag(oldName).toLocaleLowerCase();
  return uniqueTags(values.map((value) => normalizeTag(value).toLocaleLowerCase() === oldKey ? newName : value));
}
