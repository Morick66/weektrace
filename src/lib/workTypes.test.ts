import { describe, expect, it } from "vitest";
import { frequentWorkTypes } from "./workTypes";
import type { WorkRecord } from "@/types";

const record = (type: string, id: string): WorkRecord => ({ id, type, date: "2026-07-06", time: "09:00", project: "", tags: [], content: id, linkedTaskIds: [], createdAt: "", updatedAt: "" });

describe("frequentWorkTypes", () => {
  it("按使用次数选出前 4 个，同次数保持管理顺序", () => {
    const types = ["执行推进", "问题处理", "沟通协作", "结果输出", "资料学习"];
    const genericRecords = [record("沟通协作", "1"), record("沟通协作", "2"), record("问题处理", "3")];
    expect(frequentWorkTypes(types, genericRecords)).toEqual(["沟通协作", "问题处理", "执行推进", "结果输出"]);
  });
  it("无记录时显示前 4 个", () => expect(frequentWorkTypes(["A", "B", "C", "D", "E"], [])).toEqual(["A", "B", "C", "D"]));
});
