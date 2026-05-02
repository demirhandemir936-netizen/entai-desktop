use serde::{Deserialize, Serialize};
use std::fs;
use tauri::{Manager, path::BaseDirectory};

const HISTORY_FILE_NAME: &str = "history.json";

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SourceLink {
  title: String,
  url: String,
  source_type: Option<String>,
  description: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct VisualResource {
  title: String,
  url: String,
  description: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SearchResult {
  title: String,
  overview: String,
  key_facts: Vec<String>,
  related_diseases: Option<Vec<String>>,
  symptoms: Option<Vec<String>>,
  causes: Option<Vec<String>>,
  differential_diagnosis: Option<Vec<String>>,
  diagnosis_criteria: Option<Vec<String>>,
  diagnostic_evaluation: Option<Vec<String>>,
  ct_findings: Option<Vec<String>>,
  mri_findings: Option<Vec<String>>,
  treatment: Option<Vec<String>>,
  red_flags: Option<Vec<String>>,
  image_urls: Vec<String>,
  visual_resources: Vec<VisualResource>,
  general_sources: Vec<SourceLink>,
  patient_sources: Vec<SourceLink>,
  academic_sources: Vec<SourceLink>,
  limitations_note: String,
  safety_note: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct HistoryItem {
  id: String,
  timestamp: String,
  query: String,
  result: SearchResult,
}

fn history_file_path(app: &tauri::AppHandle) -> Result<std::path::PathBuf, String> {
  app
    .path()
    .resolve(HISTORY_FILE_NAME, BaseDirectory::AppData)
    .map_err(|error| error.to_string())
}

fn read_history(app: &tauri::AppHandle) -> Result<Vec<HistoryItem>, String> {
  let history_path = history_file_path(app)?;

  if !history_path.exists() {
    return Ok(Vec::new());
  }

  let contents = fs::read_to_string(history_path).map_err(|error| error.to_string())?;

  if contents.trim().is_empty() {
    return Ok(Vec::new());
  }

  match serde_json::from_str::<Vec<HistoryItem>>(&contents) {
    Ok(items) => Ok(items),
    Err(_) => Ok(Vec::new()),
  }
}

fn write_history(app: &tauri::AppHandle, items: &[HistoryItem]) -> Result<(), String> {
  let history_path = history_file_path(app)?;

  if let Some(parent) = history_path.parent() {
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
  }

  let payload = serde_json::to_string_pretty(items).map_err(|error| error.to_string())?;
  fs::write(history_path, payload).map_err(|error| error.to_string())
}

#[tauri::command]
fn save_history_item(app: tauri::AppHandle, item: HistoryItem) -> Result<(), String> {
  let mut items = read_history(&app)?;
  items.retain(|existing| existing.id != item.id);
  items.insert(0, item);
  write_history(&app, &items)
}

#[tauri::command]
fn load_history(app: tauri::AppHandle) -> Result<Vec<HistoryItem>, String> {
  read_history(&app)
}

#[tauri::command]
fn clear_history(app: tauri::AppHandle) -> Result<(), String> {
  write_history(&app, &[])
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![
      save_history_item,
      load_history,
      clear_history
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
