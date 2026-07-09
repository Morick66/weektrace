import type { PeriodTask, PeriodType, WorkRecord } from "@/types";

const summarySectionNames = new Set(["任务完成情况", "工作内容", "未完成事项与后续安排"]);

export interface SummaryBlock {
  text: string;
  kind: "done" | "pending" | "item" | "text";
}

export interface SummarySection {
  heading: string;
  blocks: SummaryBlock[];
}

export function generateSummary(type: PeriodType, periodKey: string, records: WorkRecord[], tasks: PeriodTask[]) {
  const title = type === "week" ? `${periodKey.replace("-W", " 年第 ")} 周工作总结` : `${periodKey.replace("-", " 年 ")} 月工作总结`;
  const taskLines = tasks.length ? tasks.map((task) => `${task.status === "completed" ? "[已完成]" : "[未完成]"} ${task.content}`).join("\n") : "本周期未录入任务";
  const recordContent = records.length
    ? records.map((record) => `• [${record.type}] ${record.content}${record.project ? `（${record.project}）` : ""}`).join("\n")
    : "• 本周期暂无工作记录";
  const unfinished = tasks.filter((task) => task.status !== "completed");
  return `${title}\n\n任务完成情况\n${taskLines}\n\n工作内容\n${recordContent}\n\n未完成事项与后续安排\n${unfinished.length ? unfinished.map((task) => `• ${task.content}`).join("\n") : "• 本周期任务均已完成"}`;
}

export function summaryToMarkdown(content: string) {
  return content.trim().split("\n").map((line, index) => {
    if (index === 0) return `# ${line}`;
    if (summarySectionNames.has(line)) return `## ${line}`;
    if (line.startsWith("• ")) return `- ${line.slice(2)}`;
    if (line.startsWith("[已完成] ")) return `- [x] ${line.slice(6)}`;
    if (line.startsWith("[未完成] ")) return `- [ ] ${line.slice(6)}`;
    return line;
  }).join("\n");
}

export function parseSummary(content: string) {
  const lines = summaryToPlainText(content).split("\n").map((line) => line.trim());
  const title = lines.find(Boolean) ?? "周期总结";
  const parsed: SummarySection[] = [];
  let current: SummarySection | undefined;
  for (const line of lines.slice(lines.indexOf(title) + 1)) {
    if (!line) continue;
    if (summarySectionNames.has(line)) {
      current = { heading: line, blocks: [] };
      parsed.push(current);
      continue;
    }
    if (!current) {
      current = { heading: "总结内容", blocks: [] };
      parsed.push(current);
    }
    const kind = line.startsWith("[已完成] ") ? "done" : line.startsWith("[未完成] ") ? "pending" : line.startsWith("• ") ? "item" : "text";
    const text = kind === "done" || kind === "pending" ? line.slice(6) : kind === "item" ? line.slice(2) : line;
    current.blocks.push({ kind, text });
  }
  return { title, sections: parsed };
}

export function summaryToPlainText(content: string) {
  return content.split("\n").map((line) => {
    if (line.startsWith("# ")) return line.slice(2);
    if (line.startsWith("## ")) return line.slice(3);
    if (line.startsWith("- [x] ")) return `[已完成] ${line.slice(6)}`;
    if (line.startsWith("- [ ] ")) return `[未完成] ${line.slice(6)}`;
    if (line.startsWith("- ")) return `• ${line.slice(2)}`;
    return line;
  }).join("\n");
}
