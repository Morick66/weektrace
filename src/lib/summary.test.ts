import { describe, expect, it } from "vitest";
import { generateSummary, parseSummary, summaryToMarkdown, summaryToPlainText } from "./summary";
import type { PeriodTask, WorkRecord } from "@/types";

const record: WorkRecord = {
  id: "record-1", date: "2026-07-06", time: "09:30", type: "问题排查", project: "Adams", tags: [],
  content: "排查接触力峰值异常。", linkedTaskIds: ["task-1"], createdAt: "2026-07-06T09:30:00+08:00", updatedAt: "2026-07-06T09:30:00+08:00",
};
const task: PeriodTask = {
  id: "task-1", periodType: "week", periodKey: "2026-W28", content: "完成参数复算", status: "completed", note: "来自 OA", order: 0,
  createdAt: "2026-07-06T09:00:00+08:00", updatedAt: "2026-07-06T09:00:00+08:00",
};

describe("generateSummary", () => {
  it("按工作类型归类记录并体现任务完成状态", () => {
    const output = generateSummary("week", "2026-W28", [record], [task]);
    expect(output).toContain("2026 年第 28 周工作总结");
    expect(output).toContain("[已完成] 完成参数复算");
    expect(output).toContain("问题排查与结果复核");
    expect(output).toContain("排查接触力峰值异常。");
    expect(output).toContain("本周期任务均已完成");
  });

  it("可将普通文本复制为 Markdown，也能读取旧 Markdown 总结", () => {
    const plain = generateSummary("week", "2026-W28", [record], [task]);
    const markdown = summaryToMarkdown(plain);
    expect(markdown).toContain("# 2026 年第 28 周工作总结");
    expect(markdown).toContain("- [x] 完成参数复算");
    expect(markdown).toContain("## 问题排查与结果复核");
    expect(summaryToPlainText(markdown)).toBe(plain);
  });

  it("将总结解析为可渲染的标题、章节和状态项", () => {
    const parsed = parseSummary(generateSummary("week", "2026-W28", [record], [task]));
    expect(parsed.title).toBe("2026 年第 28 周工作总结");
    expect(parsed.sections[0].heading).toBe("任务完成情况");
    expect(parsed.sections[0].blocks[0]).toEqual({ kind: "done", text: "完成参数复算" });
    expect(parsed.sections.some((section) => section.heading === "问题排查与结果复核")).toBe(true);
  });
});
