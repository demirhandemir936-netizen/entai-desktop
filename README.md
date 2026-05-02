# ENTAI Desktop

ENTAI is a local desktop educational search app built with:

- TypeScript
- Vite + React
- Tailwind CSS
- shadcn-style UI components
- Tauri + Rust

The app uses a ChatGPT-inspired layout, stores safe chat history as JSON in the Tauri app data directory, and keeps the search pipeline in frontend TypeScript. Rust is only used for local history commands.

## Requirements

- Node.js 18+
- Rust + Cargo

## Run

```bash
npm install
npm run build
npm run tauri dev
```

## Build

```bash
npm run tauri build
```

## Notes

- Chat history is stored in the Tauri app data directory as JSON.
- Search logic stays in TypeScript and uses free public sources only.
- Rust is only used for safe local history storage commands.
- Unsafe medical or patient-identifiable queries are rejected before search and before persistence.
- ENTAI does not use Discord, OpenAI API, or paid APIs.
- Do not use ENTAI for patient-identifiable data or private medical records.

## Research Depth

- `Basic` uses Wikipedia and DuckDuckGo for a fast general overview.
- `Expanded` adds Europe PMC, PubMed, and MedlinePlus when available for richer educational context.
- Medical topics default well to `Expanded`, but you can switch depth before searching.
- Expanded results can include evidence-backed sections such as symptoms, causes, differential diagnosis, diagnostic evaluation, CT or MRI findings, treatment, red flags, and grouped source links when those sections are supported by free sources.

## Free Sources Used

- Wikipedia REST API
- MediaWiki Action API
- DuckDuckGo Instant Answer API
- Europe PMC REST API
- PubMed / NCBI E-utilities
- MedlinePlus topic matching when a patient-friendly source is available

## Limitations

- Free APIs can return partial or weak results, especially for niche topics.
- Diagnostic, differential, imaging, and treatment sections are evidence-backed extracts from free educational or biomedical sources, not full guideline syntheses.
- MedlinePlus matching is best-effort and uses a local topic index derived from official topic coverage rather than a broad paid search system.
- Educational medical output is not a diagnosis or treatment recommendation.
- If a section is not supported by available source text, ENTAI leaves it out instead of fabricating details.

## Safety

- Do not enter patient-identifiable or private medical information.
- Unsafe queries are rejected before any external API call and before local history storage.
- ENTAI adds a medical educational disclaimer for general health topics.
- History only stores safe normalized educational queries and their results.

## GitHub Publishing Notes

- ENTAI does not require `.env` secrets for normal use.
- Do not commit `.env`, local history files, generated data, `dist`, `node_modules`, or `src-tauri/target`.
- Keep real machine-local configuration and generated installers out of the repository.
- Review the repository before publishing to confirm no patient-identifiable example data or private notes were added locally.

## Platform Note

ENTAI Desktop is currently developed and tested as a Windows desktop application.

A Dependabot advisory may appear for `glib` through Tauri's Linux GTK/WebKit dependency chain in `Cargo.lock`. This dependency is not used in the Windows build/runtime. The issue will be revisited if Linux builds are published or when upstream Tauri/Wry/WebKitGTK dependencies allow the fixed `glib` version.