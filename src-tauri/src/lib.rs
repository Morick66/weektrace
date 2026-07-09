use serde_json::{json, Value};
use std::{fs, path::{Path, PathBuf}};

fn data_path(repository: &str) -> PathBuf {
    Path::new(repository).join(".zhouji").join("data.json")
}

fn write_atomic(path: &Path, data: &Value) -> Result<(), String> {
    let parent = path.parent().ok_or("仓库路径无效")?;
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    let temp = parent.join("data.json.tmp");
    let content = serde_json::to_string_pretty(data).map_err(|error| error.to_string())?;
    fs::write(&temp, content).map_err(|error| error.to_string())?;
    fs::rename(&temp, path).map_err(|error| error.to_string())
}

#[tauri::command]
fn initialize_repository(path: String, name: String) -> Result<Value, String> {
    let root = Path::new(&path);
    if root.exists() && !root.is_dir() {
        return Err("请选择一个有效文件夹".into());
    }
    if !root.exists() {
        fs::create_dir_all(root).map_err(|error| error.to_string())?;
    }
    let target = data_path(&path);
    if target.exists() {
        return Err("该文件夹已经是一个周迹仓库".into());
    }
    let data = json!({
        "schemaVersion": 1,
        "repositoryId": uuid::Uuid::new_v4().to_string(),
        "name": name,
        "records": [],
        "tasks": [],
        "summaries": [],
        "types": ["执行推进", "问题处理", "沟通协作", "资料学习", "结果输出", "方法沉淀", "其他"],
        "tags": ["重要结论", "待跟进", "问题记录", "可沉淀"],
        "projects": [],
        "preferences": {
            "accentColor": "blue",
            "themeMode": "system",
            "recordTimeMode": "time",
            "recordCardDensity": "comfortable",
            "defaultAdvancedFields": false,
            "shortcutSuggestions": true,
            "showQuickTypes": true,
            "showLinkedTasks": true,
            "confirmBeforeDelete": true
        }
    });
    write_atomic(&target, &data)?;
    Ok(data)
}

#[tauri::command]
fn load_repository(path: String) -> Result<Value, String> {
    let target = data_path(&path);
    let content = fs::read_to_string(&target).map_err(|_| "这个文件夹不是有效的周迹仓库".to_string())?;
    let data: Value = serde_json::from_str(&content).map_err(|error| format!("仓库数据无法解析：{error}"))?;
    if data.get("schemaVersion").and_then(Value::as_u64) != Some(1) {
        return Err("暂不支持此仓库数据版本".into());
    }
    Ok(data)
}

#[tauri::command]
fn save_repository(path: String, data: Value) -> Result<(), String> {
    if data.get("schemaVersion").and_then(Value::as_u64) != Some(1) {
        return Err("拒绝写入未知的数据版本".into());
    }
    write_atomic(&data_path(&path), &data)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![initialize_repository, load_repository, save_repository])
        .run(tauri::generate_context!())
        .expect("failed to run Zhouji");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repository_round_trip_preserves_data() {
        let root = std::env::temp_dir().join(format!("zhouji-test-{}", uuid::Uuid::new_v4()));
        let path = root.to_string_lossy().to_string();
        let mut data = initialize_repository(path.clone(), "测试仓库".into()).unwrap();
        data["records"] = json!([{ "id": "record-1", "content": "一条工作记录" }]);
        save_repository(path.clone(), data.clone()).unwrap();
        let loaded = load_repository(path).unwrap();
        assert_eq!(loaded["name"], "测试仓库");
        assert_eq!(loaded["records"][0]["content"], "一条工作记录");
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn refuses_unknown_schema_version() {
        let root = std::env::temp_dir().join(format!("zhouji-test-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&root).unwrap();
        let result = save_repository(root.to_string_lossy().to_string(), json!({ "schemaVersion": 99 }));
        assert!(result.is_err());
        fs::remove_dir_all(root).unwrap();
    }
}
