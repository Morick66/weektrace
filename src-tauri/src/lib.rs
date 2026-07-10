use serde_json::{json, Value};
use std::{fs, path::{Path, PathBuf}};

fn repository_path(repository: &str) -> PathBuf { Path::new(repository).join("repository.json") }
fn tasks_path(repository: &str) -> PathBuf { Path::new(repository).join("tasks.json") }
fn records_root(repository: &str) -> PathBuf { Path::new(repository).join("records") }
fn summaries_root(repository: &str) -> PathBuf { Path::new(repository).join("summaries") }

fn write_atomic(path: &Path, data: &Value) -> Result<(), String> {
    let parent = path.parent().ok_or("仓库路径无效")?;
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    let file_name = path.file_name().and_then(|name| name.to_str()).ok_or("数据文件名无效")?;
    let temp = parent.join(format!("{file_name}.tmp"));
    let content = serde_json::to_string_pretty(data).map_err(|error| error.to_string())?;
    fs::write(&temp, content).map_err(|error| error.to_string())?;
    fs::rename(&temp, path).map_err(|error| error.to_string())
}

fn read_json(path: &Path, label: &str) -> Result<Value, String> {
    let content = fs::read_to_string(path).map_err(|_| format!("无法读取{label}"))?;
    serde_json::from_str(&content).map_err(|error| format!("{label}无法解析：{error}"))
}

fn collect_json_files(root: &Path) -> Result<Vec<PathBuf>, String> {
    if !root.exists() { return Ok(Vec::new()); }
    let mut files = Vec::new();
    for entry in fs::read_dir(root).map_err(|error| error.to_string())? {
        let path = entry.map_err(|error| error.to_string())?.path();
        if path.is_dir() { files.extend(collect_json_files(&path)?); }
        else if path.extension().and_then(|value| value.to_str()) == Some("json") { files.push(path); }
    }
    files.sort();
    Ok(files)
}

fn validate_month(month: &str) -> Result<(&str, &str), String> {
    let bytes = month.as_bytes();
    if bytes.len() != 7 || bytes[4] != b'-' || !bytes.iter().enumerate().all(|(index, byte)| index == 4 || byte.is_ascii_digit()) {
        return Err("记录月份格式无效".into());
    }
    Ok((&month[..4], month))
}

fn repository_config(data: &Value) -> Result<Value, String> {
    if data.get("schemaVersion").and_then(Value::as_u64) != Some(2) { return Err("拒绝写入未知的数据版本".into()); }
    Ok(json!({
        "schemaVersion": 2,
        "repositoryId": data.get("repositoryId").ok_or("缺少仓库标识")?,
        "name": data.get("name").ok_or("缺少仓库名称")?,
        "types": data.get("types").cloned().unwrap_or_else(|| json!([])),
        "projects": data.get("projects").cloned().unwrap_or_else(|| json!([])),
        "preferences": data.get("preferences").cloned().unwrap_or_else(|| json!({}))
    }))
}

#[tauri::command]
fn initialize_repository(path: String, name: String) -> Result<Value, String> {
    let root = Path::new(&path);
    if root.exists() && !root.is_dir() { return Err("请选择一个有效文件夹".into()); }
    if !root.exists() { fs::create_dir_all(root).map_err(|error| error.to_string())?; }
    if repository_path(&path).exists() { return Err("该文件夹已经是一个周迹仓库".into()); }
    let data = json!({
        "schemaVersion": 2,
        "repositoryId": uuid::Uuid::new_v4().to_string(),
        "name": name,
        "records": [], "tasks": [], "summaries": [],
        "types": ["执行推进", "问题处理", "沟通协作", "资料学习", "结果输出", "方法沉淀", "其他"],
        "projects": [],
        "preferences": {
            "accentColor": "blue", "themeMode": "system", "recordTimeMode": "time",
            "recordCardDensity": "comfortable", "defaultAdvancedFields": false,
            "shortcutSuggestions": true, "showQuickTypes": true,
            "showLinkedTasks": true, "confirmBeforeDelete": true
        }
    });
    write_atomic(&repository_path(&path), &repository_config(&data)?)?;
    write_atomic(&tasks_path(&path), &json!([]))?;
    fs::create_dir_all(records_root(&path)).map_err(|error| error.to_string())?;
    fs::create_dir_all(summaries_root(&path)).map_err(|error| error.to_string())?;
    Ok(data)
}

#[tauri::command]
fn load_repository(path: String) -> Result<Value, String> {
    let mut config = read_json(&repository_path(&path), "repository.json；该文件夹不是有效的新版周迹仓库")?;
    if config.get("schemaVersion").and_then(Value::as_u64) != Some(2) { return Err("暂不支持此仓库数据版本".into()); }
    let tasks = read_json(&tasks_path(&path), "tasks.json")?;
    if !tasks.is_array() { return Err("tasks.json 必须是数组".into()); }
    let mut records = Vec::new();
    for file in collect_json_files(&records_root(&path))? {
        let value = read_json(&file, "记录文件")?;
        let items = value.as_array().ok_or("记录文件必须是数组")?;
        records.extend(items.iter().cloned());
    }
    let mut summaries = Vec::new();
    for file in collect_json_files(&summaries_root(&path))? {
        summaries.push(read_json(&file, "总结文件")?);
    }
    let object = config.as_object_mut().ok_or("repository.json 必须是对象")?;
    object.insert("records".into(), Value::Array(records));
    object.insert("tasks".into(), tasks);
    object.insert("summaries".into(), Value::Array(summaries));
    Ok(config)
}

#[tauri::command]
fn save_repository_config(path: String, data: Value) -> Result<(), String> {
    write_atomic(&repository_path(&path), &repository_config(&data)?)
}

#[tauri::command]
fn save_record_month(path: String, month: String, records: Value) -> Result<(), String> {
    if !records.is_array() { return Err("记录数据必须是数组".into()); }
    let (year, month) = validate_month(&month)?;
    let target = records_root(&path).join(year).join(format!("{month}.json"));
    write_atomic(&target, &records)
}

#[tauri::command]
fn save_tasks(path: String, tasks: Value) -> Result<(), String> {
    if !tasks.is_array() { return Err("任务数据必须是数组".into()); }
    write_atomic(&tasks_path(&path), &tasks)
}

#[tauri::command]
fn save_summary(path: String, summary: Value) -> Result<(), String> {
    let key = summary.get("periodKey").and_then(Value::as_str).ok_or("总结缺少周期标识")?;
    if key.len() < 7 || !key[..4].bytes().all(|byte| byte.is_ascii_digit()) || !key.chars().all(|ch| ch.is_ascii_alphanumeric() || ch == '-') {
        return Err("总结周期标识无效".into());
    }
    write_atomic(&summaries_root(&path).join(&key[..4]).join(format!("{key}.json")), &summary)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![initialize_repository, load_repository, save_repository_config, save_record_month, save_tasks, save_summary])
        .run(tauri::generate_context!()).expect("failed to run Zhouji");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repository_round_trip_preserves_split_data() {
        let root = std::env::temp_dir().join(format!("zhouji-test-{}", uuid::Uuid::new_v4()));
        let path = root.to_string_lossy().to_string();
        let data = initialize_repository(path.clone(), "测试仓库".into()).unwrap();
        save_record_month(path.clone(), "2026-07".into(), json!([{ "id": "record-1", "date": "2026-07-10", "content": "一条工作记录" }])).unwrap();
        save_tasks(path.clone(), json!([{ "id": "task-1", "content": "测试任务" }])).unwrap();
        save_summary(path.clone(), json!({ "id": "summary-1", "periodKey": "2026-W28", "content": "总结" })).unwrap();
        save_repository_config(path.clone(), data).unwrap();
        let loaded = load_repository(path).unwrap();
        assert_eq!(loaded["records"][0]["content"], "一条工作记录");
        assert_eq!(loaded["tasks"][0]["id"], "task-1");
        assert_eq!(loaded["summaries"][0]["id"], "summary-1");
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn refuses_unknown_schema_version() {
        let root = std::env::temp_dir().join(format!("zhouji-test-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&root).unwrap();
        let result = save_repository_config(root.to_string_lossy().to_string(), json!({ "schemaVersion": 99 }));
        assert!(result.is_err());
        fs::remove_dir_all(root).unwrap();
    }
}
