import { FolderOpen, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { useRepositoryStore } from "@/store/useRepositoryStore";

export function SettingsPage() {
  const data = useRepositoryStore((state) => state.data)!;
  const updateSettings = useRepositoryStore((state) => state.updateSettings);
  const [name, setName] = useState(data.name);
  function saveSettings() {
    updateSettings({ name: name.trim() || data.name });
  }
  return <div className="single-page settings-page"><header className="page-heading"><div><h1>设置</h1><p>仓库和应用偏好都保持简单、透明。</p></div></header><section className="settings-card"><header><FolderOpen /><div><h2>当前仓库</h2><p>核心数据保存在你选择的本地文件夹内。</p></div></header><label>仓库名称<Input value={name} onChange={(event) => setName(event.target.value)} /></label><label>仓库路径<Input value={useRepositoryStore.getState().repositoryPath ?? ""} readOnly /></label><Button onClick={saveSettings}>保存设置</Button></section><section className="settings-card security"><header><ShieldCheck /><div><h2>数据与隐私</h2><p>无需账号，不上传云端，不自动同步。</p></div></header><ul><li>应用卸载不会删除仓库</li><li>浏览器预览模式仅使用本地浏览器存储</li><li>Tauri 桌面模式写入仓库内的可读 JSON 文件</li></ul></section></div>;
}
