import type { WorkRecord } from "@/types";

export function frequentWorkTypes(types: string[], records: WorkRecord[], limit = 4) {
  const counts = new Map<string, number>();
  for (const record of records) counts.set(record.type, (counts.get(record.type) ?? 0) + 1);
  return types.map((name, order) => ({ name, order, count: counts.get(name) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .slice(0, limit)
    .map((item) => item.name);
}
