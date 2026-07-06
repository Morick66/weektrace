import { describe, expect, it } from "vitest";
import { frequentWorkTypes } from "./workTypes";
import type { WorkRecord } from "@/types";

const record = (type: string, id: string): WorkRecord => ({ id, type, date: "2026-07-06", time: "09:00", project: "", tags: [], content: id, linkedTaskIds: [], createdAt: "", updatedAt: "" });

describe("frequentWorkTypes", () => {
  it("按使用次数选出前 4 个，同次数保持管理顺序", () => {
    const types = ["仿真计算", "模型修改", "问题排查", "结果输出", "沟通支持"];
    const records = [record("沟通支持", "1"), record("沟通支持", "2"), record("问题排查", "3")];
    expect(frequentWorkTypes(types, records)).toEqual(["沟通支持", "问题排查", "仿真计算", "模型修改"]);
  });
  it("无记录时显示前 4 个", () => expect(frequentWorkTypes(["A", "B", "C", "D", "E"], [])).toEqual(["A", "B", "C", "D"]));
});
