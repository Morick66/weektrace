import { describe, expect, it } from "vitest";
import { parseRecordShortcuts } from "./recordShortcuts";

describe("record shortcuts", () => {
  it("从正文中提取工作类型和项目", () => {
    expect(parseRecordShortcuts("完成方案整理 #执行推进 ~重点项目")).toEqual({
      content: "完成方案整理",
      type: "执行推进",
      project: "重点项目",
    });
  });

  it("只使用第一个类型和项目，并保留未选择的任务文本", () => {
    expect(parseRecordShortcuts("#问题处理 #执行推进 ~项目A ~项目B @待确认 处理流程异常")).toEqual({
      content: "@待确认 处理流程异常",
      type: "问题处理",
      project: "项目A",
    });
  });
});
