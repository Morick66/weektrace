import { Modal } from "@/components/ui";
import { generateSummary, parseSummary } from "@/lib/summary";
import type { PeriodTask, PeriodType, WorkRecord } from "@/types";

interface Props { open: boolean; type: PeriodType; periodKey: string; records: WorkRecord[]; tasks: PeriodTask[]; onClose: () => void }

export function PeriodSummaryModal({ open, type, periodKey, records, tasks, onClose }: Props) {
  const content = generateSummary(type, periodKey, records, tasks);
  const parsed = parseSummary(content);

  return <Modal open={open} title={type === "week" ? "周总结" : "月总结"} description={`${periodKey} · ${records.length} 条记录 · ${tasks.filter((item) => item.status === "completed").length}/${tasks.length} 项任务完成`} onClose={onClose}>
    <div className="period-summary-modal">
      <article className="summary-preview"><h1>{parsed.title}</h1>{parsed.sections.map((section) => <section key={section.heading}><h2>{section.heading}</h2><div className="summary-blocks">{section.blocks.map((block, index) => block.kind === "done" || block.kind === "pending" ? <div className={`summary-task summary-task--${block.kind}`} key={`${block.text}-${index}`}><span>{block.kind === "done" ? "已完成" : "未完成"}</span><p>{block.text}</p></div> : block.kind === "item" ? <div className="summary-list-item" key={`${block.text}-${index}`}><i />{block.text}</div> : <p key={`${block.text}-${index}`}>{block.text}</p>)}</div></section>)}</article>
    </div>
  </Modal>;
}
