import { Clock3, FolderOpen, LayoutPanelTop, Palette, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import type { AccentColor, AppPreferences, ThemeMode } from "@/types";

type SettingsTab = "repository" | "appearance" | "record" | "experience" | "privacy";

const settingsTabs: Array<{ id: SettingsTab; label: string }> = [
  { id: "repository", label: "仓库" },
  { id: "appearance", label: "外观" },
  { id: "record", label: "记录" },
  { id: "experience", label: "体验" },
  { id: "privacy", label: "隐私" },
];

const accentOptions: Array<{ value: AccentColor; label: string; hint: string }> = [
  { value: "blue", label: "蓝色", hint: "清爽、默认" },
  { value: "green", label: "绿色", hint: "稳一点" },
  { value: "orange", label: "橙色", hint: "更醒目" },
  { value: "purple", label: "紫色", hint: "轻微个性" },
  { value: "slate", label: "灰蓝", hint: "低调耐看" },
];

const themeOptions: Array<{ value: ThemeMode; title: string; description: string }> = [
  { value: "system", title: "跟随系统", description: "自动跟随 macOS 明暗外观" },
  { value: "light", title: "亮色", description: "白底、低干扰，适合白天使用" },
  { value: "dark", title: "暗色", description: "降低亮度，适合夜间或弱光环境" },
];

export function SettingsPage() {
  const data = useRepositoryStore((state) => state.data)!;
  const updateSettings = useRepositoryStore((state) => state.updateSettings);
  const repositoryPath = useRepositoryStore((state) => state.repositoryPath);
  const [name, setName] = useState(data.name);
  const [activeTab, setActiveTab] = useState<SettingsTab>("appearance");
  const preferences = data.preferences;

  function saveSettings() {
    updateSettings({ name: name.trim() || data.name });
  }

  function updatePreferences(patch: Partial<AppPreferences>) {
    updateSettings({ preferences: { ...preferences, ...patch } });
  }

  return (
    <div className="single-page settings-page">
      <header className="page-heading">
        <div>
          <h1>设置</h1>
          <p>把周迹调成更顺手的工作台：外观、记录方式、输入体验和隐私边界都放在这里。</p>
        </div>
      </header>

      <div className="settings-tabs" role="tablist" aria-label="设置分类">
        {settingsTabs.map((tab) => <button type="button" key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)} role="tab" aria-selected={activeTab === tab.id}>{tab.label}</button>)}
      </div>

      <div className="settings-tab-panel" role="tabpanel">
        {activeTab === "repository" ? <RepositorySettings name={name} repositoryPath={repositoryPath} onNameChange={setName} onSave={saveSettings} /> : null}
        {activeTab === "appearance" ? <AppearanceSettings preferences={preferences} onChange={updatePreferences} /> : null}
        {activeTab === "record" ? <RecordSettings preferences={preferences} onChange={updatePreferences} /> : null}
        {activeTab === "experience" ? <ExperienceSettings preferences={preferences} onChange={updatePreferences} /> : null}
        {activeTab === "privacy" ? <PrivacySettings /> : null}
      </div>
    </div>
  );
}

function RepositorySettings({ name, repositoryPath, onNameChange, onSave }: { name: string; repositoryPath: string | null; onNameChange: (value: string) => void; onSave: () => void }) {
  return (
    <section className="settings-card">
      <header><FolderOpen /><div><h2>当前仓库</h2><p>核心数据保存在你选择的本地文件夹内。</p></div></header>
      <label>仓库名称<Input value={name} onChange={(event) => onNameChange(event.target.value)} /></label>
      <label>仓库路径<Input value={repositoryPath ?? ""} readOnly /></label>
      <Button onClick={onSave}>保存仓库名称</Button>
    </section>
  );
}

function AppearanceSettings({ preferences, onChange }: { preferences: AppPreferences; onChange: (patch: Partial<AppPreferences>) => void }) {
  return (
    <>
      <section className="settings-card">
        <header><LayoutPanelTop /><div><h2>界面模式</h2><p>选择亮色、暗色，或者让周迹跟随系统外观。</p></div></header>
        <div className="segmented-control segmented-control--three" role="radiogroup" aria-label="界面模式">
          {themeOptions.map((option) => <ChoiceButton key={option.value} active={preferences.themeMode === option.value} title={option.title} description={option.description} onClick={() => onChange({ themeMode: option.value })} />)}
        </div>
      </section>

      <section className="settings-card">
        <header><Palette /><div><h2>主题色</h2><p>选择一个主色，导航、按钮和常用元素会跟着变化。</p></div></header>
        <div className="accent-grid" role="radiogroup" aria-label="主题色">
          {accentOptions.map((option) => (
            <button type="button" key={option.value} className={`accent-option accent-option--${option.value} ${preferences.accentColor === option.value ? "active" : ""}`} onClick={() => onChange({ accentColor: option.value })} role="radio" aria-checked={preferences.accentColor === option.value}>
              <span className="accent-swatch" />
              <strong>{option.label}</strong>
              <small>{option.hint}</small>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

function RecordSettings({ preferences, onChange }: { preferences: AppPreferences; onChange: (patch: Partial<AppPreferences>) => void }) {
  return (
    <>
      <section className="settings-card">
        <header><Clock3 /><div><h2>记录时间</h2><p>决定一条记录到底是“某个时间做了什么”，还是只保留“今天做了什么”。</p></div></header>
        <div className="segmented-control" role="radiogroup" aria-label="记录时间方式">
          <ChoiceButton active={preferences.recordTimeMode === "time"} title="记录具体时间" description="保存 09:30、14:20 这类时间点" onClick={() => onChange({ recordTimeMode: "time" })} />
          <ChoiceButton active={preferences.recordTimeMode === "none"} title="只记录日期" description="记录卡片不显示具体时间" onClick={() => onChange({ recordTimeMode: "none" })} />
        </div>
      </section>

      <section className="settings-card">
        <header><SlidersHorizontal /><div><h2>添加记录</h2><p>控制记录输入框默认呈现多少辅助信息。</p></div></header>
        <div className="settings-switch-list">
          <SettingSwitch title="添加记录时默认展开更多字段" description="适合经常手动选择项目和关联任务的时候。" checked={preferences.defaultAdvancedFields} onChange={(checked) => onChange({ defaultAdvancedFields: checked })} />
          <SettingSwitch title="显示快速类型按钮" description="关闭后输入区更清爽，仍可用 # 设置工作类型。" checked={preferences.showQuickTypes} onChange={(checked) => onChange({ showQuickTypes: checked })} />
          <SettingSwitch title="输入 # / ~ / @ 时显示候选下拉" description="关闭后仍可用 # 和 ~ 快捷文本；任务需在更多字段中关联。" checked={preferences.shortcutSuggestions} onChange={(checked) => onChange({ shortcutSuggestions: checked })} />
        </div>
      </section>
    </>
  );
}

function ExperienceSettings({ preferences, onChange }: { preferences: AppPreferences; onChange: (patch: Partial<AppPreferences>) => void }) {
  return (
    <>
      <section className="settings-card">
        <header><LayoutPanelTop /><div><h2>记录卡片</h2><p>控制历史记录和今日记录列表的信息密度。</p></div></header>
        <div className="segmented-control" role="radiogroup" aria-label="记录卡片密度">
          <ChoiceButton active={preferences.recordCardDensity === "comfortable"} title="宽松" description="留白更多，长内容更容易读" onClick={() => onChange({ recordCardDensity: "comfortable" })} />
          <ChoiceButton active={preferences.recordCardDensity === "compact"} title="紧凑" description="同屏显示更多记录" onClick={() => onChange({ recordCardDensity: "compact" })} />
        </div>
      </section>

      <section className="settings-card">
        <header><SlidersHorizontal /><div><h2>操作习惯</h2><p>把常用但容易打扰的保护动作交给你决定。</p></div></header>
        <div className="settings-switch-list">
          <SettingSwitch title="记录卡片显示关联任务" description="关闭后只隐藏卡片上的任务 chip，不影响已保存的关联关系。" checked={preferences.showLinkedTasks} onChange={(checked) => onChange({ showLinkedTasks: checked })} />
          <SettingSwitch title="删除记录前二次确认" description="关闭后点击删除会直接移除记录，适合熟练使用时减少打断。" checked={preferences.confirmBeforeDelete} onChange={(checked) => onChange({ confirmBeforeDelete: checked })} />
        </div>
      </section>
    </>
  );
}

function PrivacySettings() {
  return (
    <section className="settings-card security">
      <header><ShieldCheck /><div><h2>数据与隐私</h2><p>无需账号，不上传云端，不自动同步。</p></div></header>
      <ul><li>应用卸载不会删除仓库</li><li>浏览器预览模式仅使用本地浏览器存储</li><li>Tauri 桌面模式直接写入仓库根目录中的可读 JSON 文件</li><li>记录按月份拆分，任务、总结和仓库设置分别保存</li></ul>
    </section>
  );
}

function ChoiceButton({ active, title, description, onClick }: { active: boolean; title: string; description: string; onClick: () => void }) {
  return <button type="button" className={active ? "active" : ""} onClick={onClick} role="radio" aria-checked={active}><strong>{title}</strong><span>{description}</span></button>;
}

function SettingSwitch({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="setting-switch">
      <span><strong>{title}</strong><small>{description}</small></span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}
