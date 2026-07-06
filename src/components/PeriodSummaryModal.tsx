import { Check, Copy, Eye, Pencil, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Modal, Textarea } from "@/components/ui";
import { generateSummary, parseSummary, summaryToMarkdown, summaryToPlainText } from "@/lib/summary";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { PeriodTask, PeriodType, WorkRecord } from "@/types";

interface Props { open: boolean; type: PeriodType; periodKey: string; records: WorkRecord[]; tasks: PeriodTask[]; onClose: () => void }

async function copyText(value: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value);
  const field = document.createElement("textarea");
  field.value = value; field.style.position = "fixed"; field.style.opacity = "0";
  document.body.appendChild(field); field.select(); document.execCommand("copy"); field.remove();
}

export function PeriodSummaryModal({ open, type, periodKey, records, tasks, onClose }: Props) {
  const summaries = useRepositoryStore((state) => state.data!.summaries);
  const saveSummary = useRepositoryStore((state) => state.saveSummary);
  const saved = summaries.find((item) => item.periodType === type && item.periodKey === periodKey);
  const [content, setContent] = useState("");
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setContent(saved ? summaryToPlainText(saved.content) : generateSummary(type, periodKey, records, tasks));
    setCopied(false);
    setEditing(false);
  }, [open, type, periodKey, saved?.updatedAt]);

  function save() {
    const now = new Date().toISOString();
    saveSummary({ id: saved?.id ?? crypto.randomUUID(), periodType: type, periodKey, content: content.trim(), sourceRecordIds: records.map((item) => item.id), sourceTaskIds: tasks.map((item) => item.id), generatedAt: saved?.generatedAt ?? now, updatedAt: now });
  }

  async function copyMarkdown() {
    await copyText(summaryToMarkdown(content));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  const parsed = parseSummary(content);

  return <Modal open={open} title={type === "week" ? "周总结" : "月总结"} description={`${periodKey} · ${records.length} 条记录 · ${tasks.filter((item) => item.status === "completed").length}/${tasks.length} 项任务完成`} onClose={onClose}>
    <div className="period-summary-modal">
      {editing ? <Textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="这个周期暂时没有可总结的内容。" aria-label={type === "week" ? "周总结内容" : "月总结内容"} /> : <article className="summary-preview"><h1>{parsed.title}</h1>{parsed.sections.map((section) => <section key={section.heading}><h2>{section.heading}</h2><div className="summary-blocks">{section.blocks.map((block, index) => block.kind === "done" || block.kind === "pending" ? <div className={`summary-task summary-task--${block.kind}`} key={`${block.text}-${index}`}><span>{block.kind === "done" ? "已完成" : "未完成"}</span><p>{block.text}</p></div> : block.kind === "item" ? <div className="summary-list-item" key={`${block.text}-${index}`}><i />{block.text}</div> : <p key={`${block.text}-${index}`}>{block.text}</p>)}</div></section>)}</article>}
      <div className="modal-actions"><Button type="button" variant="secondary" disabled={!content.trim()} onClick={copyMarkdown}>{copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}{copied ? "已复制" : "复制 Markdown"}</Button><Button type="button" variant="ghost" onClick={() => setEditing((value) => !value)}>{editing ? <Eye data-icon="inline-start" /> : <Pencil data-icon="inline-start" />}{editing ? "预览总结" : "编辑内容"}</Button><Button type="button" disabled={!content.trim()} onClick={save}><Save data-icon="inline-start" />保存总结</Button></div>
    </div>
  </Modal>;
}
