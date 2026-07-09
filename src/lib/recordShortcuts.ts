import { normalizeTag, uniqueTags } from "@/lib/tags";

export interface RecordShortcuts {
  content: string;
  type: string;
  project: string;
  tags: string[];
}

const shortcutPattern = /(^|\s)([@~#])([^\s@~#]+)/g;

export function parseRecordShortcuts(input: string): RecordShortcuts {
  let type = "";
  let project = "";
  const tags: string[] = [];
  const content = input.replace(shortcutPattern, (match, prefix: string, marker: string, rawValue: string) => {
    const value = normalizeTag(rawValue);
    if (!value) return prefix;
    if (marker === "@" && !type) type = value;
    if (marker === "~" && !project) project = value;
    if (marker === "#") tags.push(value);
    return prefix;
  }).replace(/\s+/g, " ").trim();

  return { content, type, project, tags: uniqueTags(tags) };
}
