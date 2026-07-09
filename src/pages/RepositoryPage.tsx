import { FolderOpen, MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Input, Modal } from "@/components/ui";
import { chooseRepositoryFolder, repositoryPathInParent } from "@/lib/repository";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import { WindowDragRegion } from "@/components/WindowDragRegion";

export function RepositoryPage() {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("我的工作仓库");
  const navigate = useNavigate();
  const recent = useRepositoryStore((state) => state.recentRepositories);
  const openRepository = useRepositoryStore((state) => state.openRepository);
  const createRepository = useRepositoryStore((state) => state.createRepository);

  async function openFolder() {
    const path = await chooseRepositoryFolder();
    if (!path) return;
    try { await openRepository(path); navigate("/today"); } catch { setCreating(true); }
  }

  async function createFolder(event: React.FormEvent) {
    event.preventDefault();
    const parentPath = await chooseRepositoryFolder();
    if (!parentPath || !name.trim()) return;
    await createRepository(repositoryPathInParent(parentPath, name), name.trim());
    navigate("/today");
  }

  return (
    <main className="repository-page">
      <WindowDragRegion />
      <div className="repository-hero">
        <img src="/app-icon.png" alt="" />
        <div><h1>周迹</h1><p>把工作留在本地，把每一周都看清楚。</p></div>
      </div>
      <section className="repository-card">
        <div className="repository-actions"><Button onClick={() => setCreating(true)}><Plus data-icon="inline-start" />新建仓库</Button><Button variant="secondary" onClick={openFolder}><FolderOpen data-icon="inline-start" />打开仓库</Button></div>
        {recent.length ? <div className="recent-list"><h2>最近使用</h2>{recent.map((item) => <button key={item.path} onClick={async () => { await openRepository(item.path); navigate("/today"); }}><span className="recent-icon"><MapPin /></span><span><strong>{item.name}</strong><small>{item.path}</small></span></button>)}</div> : <div className="repository-hint"><FolderOpen /><p>一个仓库就是一个普通文件夹。<br />工作记录、任务和总结都只保存在你的电脑上。</p></div>}
      </section>
      <p className="privacy-note">无需账号 · 不上传云端 · 不自动同步</p>
      <Modal open={creating} title="新建仓库" description="选择一个父文件夹，周迹会在里面创建同名仓库文件夹。" onClose={() => setCreating(false)}>
        <form className="modal-form" onSubmit={createFolder}><label>仓库名称<Input autoFocus value={name} onChange={(event) => setName(event.target.value)} /></label><div className="modal-actions"><Button type="button" variant="ghost" onClick={() => setCreating(false)}>取消</Button><Button type="submit">选择位置并创建</Button></div></form>
      </Modal>
    </main>
  );
}
