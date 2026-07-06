// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { mergeTagName, normalizeTag, uniqueTags } from "./tags";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { RepositoryData, WorkRecord } from "@/types";

const baseRecord: WorkRecord = {
  id: "record-1", date: "2026-07-06", time: "10:00", type: "问题排查", project: "Adams模型", tags: ["问题记录", "Adams"], content: "测试记录", linkedTaskIds: [], createdAt: "", updatedAt: "",
};

function repository(): RepositoryData {
  return { schemaVersion: 1, repositoryId: "repo-1", name: "测试仓库", records: [baseRecord], tasks: [], summaries: [], types: ["问题排查", "其他"], tags: ["问题记录", "Adams"], projects: ["Adams模型"] };
}

describe("tag helpers", () => {
  it("清理空白并按大小写去重", () => {
    expect(normalizeTag("  接触   参数 ")).toBe("接触 参数");
    expect(uniqueTags(["Adams", " adams ", "", "问题记录"])).toEqual(["Adams", "问题记录"]);
  });

  it("重命名到已有名称时自动合并", () => {
    expect(mergeTagName(["Adams", "问题记录"], "Adams", "问题记录")).toEqual(["问题记录"]);
  });
});

describe("project and work type actions", () => {
  beforeEach(() => useRepositoryStore.setState({ repositoryPath: null, data: repository() }));

  it("项目重命名和合并会同步历史记录", () => {
    useRepositoryStore.getState().addProject("公共项目");
    expect(useRepositoryStore.getState().renameProject("Adams模型", "公共项目")).toBe(true);
    expect(useRepositoryStore.getState().data?.projects).toEqual(["公共项目"]);
    expect(useRepositoryStore.getState().data?.records[0].project).toBe("公共项目");
  });

  it("删除项目会清空历史记录中的项目字段", () => {
    useRepositoryStore.getState().deleteProject("Adams模型");
    expect(useRepositoryStore.getState().data?.projects).not.toContain("Adams模型");
    expect(useRepositoryStore.getState().data?.records[0].project).toBe("");
  });

  it("工作类型重命名会同步历史记录", () => {
    expect(useRepositoryStore.getState().renameWorkType("问题排查", "故障分析")).toBe(true);
    expect(useRepositoryStore.getState().data?.records[0].type).toBe("故障分析");
  });

  it("删除工作类型会回落到其他，且其他不可删除", () => {
    expect(useRepositoryStore.getState().deleteWorkType("问题排查")).toBe(true);
    expect(useRepositoryStore.getState().data?.records[0].type).toBe("其他");
    expect(useRepositoryStore.getState().deleteWorkType("其他")).toBe(false);
  });

  it("工作类型可调整顺序", () => {
    useRepositoryStore.getState().moveWorkType("其他", -1);
    expect(useRepositoryStore.getState().data?.types).toEqual(["其他", "问题排查"]);
  });
});

describe("repository restore state", () => {
  it("记录最后打开路径，主动切换时暂停自动恢复", async () => {
    localStorage.setItem("zhouji:web-repository", JSON.stringify(repository()));
    useRepositoryStore.setState({ repositoryPath: null, data: null, lastRepositoryPath: null, skipAutoOpen: false, recentRepositories: [] });
    await useRepositoryStore.getState().openRepository("web-demo");
    expect(useRepositoryStore.getState().lastRepositoryPath).toBe("web-demo");
    expect(useRepositoryStore.getState().recentRepositories[0]?.path).toBe("web-demo");
    useRepositoryStore.getState().closeRepository();
    expect(useRepositoryStore.getState().lastRepositoryPath).toBeNull();
    expect(useRepositoryStore.getState().skipAutoOpen).toBe(true);
  });
});

describe("tag store actions", () => {
  beforeEach(() => useRepositoryStore.setState({ repositoryPath: null, data: repository() }));

  it("记录中的新标签自动登记到标签库", () => {
    useRepositoryStore.getState().addRecord({ ...baseRecord, id: "record-2", tags: ["新标签", "新标签"] });
    expect(useRepositoryStore.getState().data?.tags).toContain("新标签");
    expect(useRepositoryStore.getState().data?.records[0].tags).toEqual(["新标签"]);
  });

  it("拒绝空标签和重复标签", () => {
    expect(useRepositoryStore.getState().addTag("   ")).toBe(false);
    expect(useRepositoryStore.getState().addTag(" adams ")).toBe(false);
    expect(useRepositoryStore.getState().addTag("新标签")).toBe(true);
  });

  it("重命名同步历史记录并在冲突时合并", () => {
    expect(useRepositoryStore.getState().renameTag("Adams", "问题记录")).toBe(true);
    expect(useRepositoryStore.getState().data?.tags).toEqual(["问题记录"]);
    expect(useRepositoryStore.getState().data?.records[0].tags).toEqual(["问题记录"]);
  });

  it("删除标签会同步清理标签库和历史记录", () => {
    useRepositoryStore.getState().deleteTag("Adams");
    expect(useRepositoryStore.getState().data?.tags).not.toContain("Adams");
    expect(useRepositoryStore.getState().data?.records[0].tags).not.toContain("Adams");
  });

  it("批量维护会同步清理历史记录", () => {
    useRepositoryStore.getState().replaceTags(["问题记录", "新增标签", "新增标签"]);
    expect(useRepositoryStore.getState().data?.tags).toEqual(["问题记录", "新增标签"]);
    expect(useRepositoryStore.getState().data?.records[0].tags).not.toContain("Adams");
    useRepositoryStore.getState().replaceTags(["问题记录"]);
    expect(useRepositoryStore.getState().data?.records[0].tags).toEqual(["问题记录"]);
  });
});
