mod commands;
mod encoding;
mod errors;
mod filter;
mod indexer;
mod searcher;
mod severity;
mod state;
mod types;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            commands::folder::open_folder,
            commands::folder::expand_folder,
            commands::file::open_file,
            commands::file::close_file,
            commands::file::read_lines,
            commands::search::search,
            commands::search::cancel_search,
            commands::filter::set_filter,
            commands::filter::clear_filter,
            commands::filter::read_filtered_lines,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
