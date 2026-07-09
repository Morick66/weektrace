import { describe, expect, it } from "vitest";
import { parseRecordShortcuts } from "./recordShortcuts";

describe("record shortcuts", () => {
  it("从正文中提取类型、项目和标签", () => {
    expect(parseRecordShortcuts("完成方案整理 @执行推进 ~重点项目 #重要结论 #待跟进")).toEqual({
      content: "完成方案整理",
      type: "执行推进",
      project: "重点项目",
      tags: ["重要结论", "待跟进"],
    });
  });

  it("去重标签，并只使用第一个类型和项目", () => {
    expect(parseRecordShortcuts("@问题处理 @执行推进 ~项目A ~项目B #复盘 #复盘 处理流程异常")).toEqual({
      content: "处理流程异常",
      type: "问题处理",
      project: "项目A",
      tags: ["复盘"],
    });
  });
});
