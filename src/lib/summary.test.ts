import { describe, expect, it } from "vitest";
import { generateSummary, parseSummary, summaryToMarkdown, summaryToPlainText } from "./summary";
import type { PeriodTask, WorkRecord } from "@/types";

const record: WorkRecord = {
  id: "record-1", date: "2026-07-06", time: "09:30", type: "问题处理", project: "重点项目", tags: [],
  content: "处理流程异常。", linkedTaskIds: ["task-1"], createdAt: "2026-07-06T09:30:00+08:00", updatedAt: "2026-07-06T09:30:00+08:00",
};
const task: PeriodTask = {
  id: "task-1", periodType: "week", periodKey: "2026-W28", content: "完成方案整理", status: "completed", note: "周期计划", order: 0,
  createdAt: "2026-07-06T09:00:00+08:00", updatedAt: "2026-07-06T09:00:00+08:00",
};

describe("generateSummary", () => {
  it("按统计口径列出工作内容并体现任务完成状态", () => {
    const output = generateSummary("week", "2026-W28", [record], [task]);
    expect(output).toContain("2026 年第 28 周工作总结");
    expect(output).toContain("[已完成] 完成方案整理");
    expect(output).toContain("工作内容");
    expect(output).toContain("[问题处理] 处理流程异常。（重点项目）");
    expect(output).toContain("本周期任务均已完成");
  });

  it("可将普通文本复制为 Markdown，也能读取旧 Markdown 总结", () => {
    const plain = generateSummary("week", "2026-W28", [record], [task]);
    const markdown = summaryToMarkdown(plain);
    expect(markdown).toContain("# 2026 年第 28 周工作总结");
    expect(markdown).toContain("- [x] 完成方案整理");
    expect(markdown).toContain("## 工作内容");
    expect(summaryToPlainText(markdown)).toBe(plain);
  });

  it("将总结解析为可渲染的标题、章节和状态项", () => {
    const parsed = parseSummary(generateSummary("week", "2026-W28", [record], [task]));
    expect(parsed.title).toBe("2026 年第 28 周工作总结");
    expect(parsed.sections[0].heading).toBe("任务完成情况");
    expect(parsed.sections[0].blocks[0]).toEqual({ kind: "done", text: "完成方案整理" });
    expect(parsed.sections.some((section) => section.heading === "工作内容")).toBe(true);
  });
});
