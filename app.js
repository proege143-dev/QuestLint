"use strict";

const translations = {
  en: {
    language: "Language", heading: "Quest JSON validator",
    intro: "Check quest IDs, difficulty levels, and translations before importing your data into Roblox.",
    source: "Quest data", sample: "Load sample", drop: "Drop a JSON file here",
    fileHint: "One UTF-8 JSON file, up to 2 MiB", browse: "Browse files",
    editor: "JSON editor", clear: "Clear", editorHint: "Paste or edit your JSON above.",
    validate: "Validate JSON", report: "Validation report", errors: "Errors", warnings: "Warnings",
    passed: "Passed", export: "Export report", schema: "Supported JSON format",
    schemaHelp: "Each quest needs an ID, a difficulty, and non-empty English and Turkish translations. Use a top-level object containing a quests array.",
    difficultyHelp: "Supported difficulties are easy, normal, hard, and expert.",
    privacy: "Your files stay in this browser.", independent: "v0.1.0 · MIT license · Independent Roblox community tool",
    idle: "Load the sample, import a file, or paste JSON to get started.",
    edited: "Validate the edited JSON to update the report.",
    results: "Validation complete. Select a finding’s location to jump to it in the editor.",
    quests: count => `${count} ${count === 1 ? "quest" : "quests"}`,
    announcement: s => `${s.errors} ${s.errors === 1 ? "error" : "errors"}, ${s.warnings} ${s.warnings === 1 ? "warning" : "warnings"}, ${s.passed} passed.`,
    position: f => `Line ${f.line}, column ${f.column}`,
    previousPage: "Previous", nextPage: "Next",
    reportRange: ({ start, end, total }) => `Findings ${start}–${end} of ${total}`,
    error: "Error", warning: "Warning", pass: "Passed",
    sampleLoaded: "Sample loaded.", fileLoaded: name => `Loaded ${name}`,
    fileType: "Choose a file with a .json extension.", fileCount: "Choose one JSON file at a time.",
    fileRead: "Could not read the file as UTF-8.", fileSize: "The file exceeds 2 MiB.",
    finishImport: "Reading file…",
    syntax: "Invalid JSON syntax at or near this location.", depth: "JSON is nested more than 128 levels.",
    size: "JSON exceeds 2,097,152 characters.", duplicateKey: "This object property occurs more than once.",
    root: "The top level must be an object.", required: "This required field is missing.",
    array: "Quests must be an array.", structure: "The document contains a quests array.",
    empty: "The quests array is empty.", quest: "Each quest must be an object.",
    id: "The quest ID must be a non-empty string.",
    duplicate: f => `Duplicate quest ID. First used at ${f.details.first}.`,
    difficulty: "Use easy, normal, hard, or expert.",
    translations: "Translations must be an object.",
    translation: "This translation must be a non-empty string.",
    questPassed: "This quest passes its validation checks."
  },
  tr: {
    language: "Dil", heading: "Görev JSON doğrulayıcı",
    intro: "Verilerinizi Roblox'a aktarmadan önce görev kimliklerini, zorluk seviyelerini ve çevirileri kontrol edin.",
    source: "Görev verileri", sample: "Örneği yükle", drop: "JSON dosyasını buraya bırakın",
    fileHint: "En fazla 2 MiB boyutunda bir UTF-8 JSON dosyası", browse: "Dosya seç",
    editor: "JSON düzenleyici", clear: "Temizle", editorHint: "JSON verisini yukarıya yapıştırın veya düzenleyin.",
    validate: "JSON'u doğrula", report: "Doğrulama raporu", errors: "Hatalar", warnings: "Uyarılar",
    passed: "Başarılı", export: "Raporu dışa aktar", schema: "Desteklenen JSON biçimi",
    schemaHelp: "Her görev bir kimlik, zorluk ve boş olmayan İngilizce ve Türkçe çeviriler içermelidir. En üst düzeyde quests dizisini içeren bir nesne kullanın.",
    difficultyHelp: "Desteklenen zorluk değerleri easy, normal, hard ve expert.",
    privacy: "Dosyalarınız bu tarayıcıda kalır.", independent: "v0.1.0 · MIT lisansı · Bağımsız Roblox topluluk aracı",
    idle: "Başlamak için örneği yükleyin, bir dosya açın veya JSON yapıştırın.",
    edited: "Raporu güncellemek için düzenlenen JSON'u doğrulayın.",
    results: "Doğrulama tamamlandı. Düzenleyicide ilgili konuma gitmek için bulgunun konumunu seçin.",
    quests: count => `${count} görev`,
    announcement: s => `${s.errors} hata, ${s.warnings} uyarı, ${s.passed} başarılı kontrol.`,
    position: f => `Satır ${f.line}, sütun ${f.column}`,
    previousPage: "Önceki", nextPage: "Sonraki",
    reportRange: ({ start, end, total }) => `Bulgular ${start}–${end} / ${total}`,
    error: "Hata", warning: "Uyarı", pass: "Başarılı",
    sampleLoaded: "Örnek yüklendi.", fileLoaded: name => `${name} yüklendi`,
    fileType: ".json uzantılı bir dosya seçin.", fileCount: "Bir seferde bir JSON dosyası seçin.",
    fileRead: "Dosya UTF-8 olarak okunamadı.", fileSize: "Dosya 2 MiB sınırını aşıyor.",
    finishImport: "Dosya okunuyor…",
    syntax: "Bu konumda veya yakınında geçersiz JSON sözdizimi var.", depth: "JSON iç içe 128 düzeyi aşıyor.",
    size: "JSON 2.097.152 karakter sınırını aşıyor.", duplicateKey: "Bu nesne özelliği birden fazla kez kullanılmış.",
    root: "En üst düzey bir nesne olmalıdır.", required: "Bu zorunlu alan eksik.",
    array: "quests bir dizi olmalıdır.", structure: "Belge bir quests dizisi içeriyor.",
    empty: "quests dizisi boş.", quest: "Her görev bir nesne olmalıdır.",
    id: "Görev kimliği boş olmayan bir metin olmalıdır.",
    duplicate: f => `Görev kimliği yineleniyor. İlk kullanım: ${f.details.first}.`,
    difficulty: "easy, normal, hard veya expert değerini kullanın.",
    translations: "translations bir nesne olmalıdır.",
    translation: "Bu çeviri boş olmayan bir metin olmalıdır.",
    questPassed: "Bu görev doğrulama kontrollerinden geçti."
  }
};

const byId = id => document.getElementById(id);
const editor = byId("editor");
const dropZone = byId("drop-zone");
const input = byId("file");
const sample = byId("sample-data").content.textContent.trim();
const findings = byId("findings");
const PAGE_SIZE = 200;
let language = "en";
let report = null;
let orderedFindings = [];
let firstFinding = 0;
let dirty = false;
let fileStatus = [];
let importRequest = 0;

function t(key, argument) {
  const value = translations[language][key];
  return typeof value === "function" ? value(argument) : value;
}

function setFileStatus(key, argument) {
  fileStatus = key ? [key, argument] : [];
  byId("file-status").textContent = key ? t(key, argument) : "";
}

function renderReport() {
  for (const key of ["errors", "warnings", "passed"]) byId(key).textContent = report?.summary[key] ?? "—";
  byId("quest-count").textContent = report ? t("quests", report.summary.quests) : "—";
  byId("report-status").textContent = report
    ? `${t("results")} ${t("announcement", report.summary)}`
    : t(dirty ? "edited" : "idle");
  byId("json").disabled = byId("csv").disabled = !report;
  const rows = document.createDocumentFragment();
  const total = orderedFindings.length;
  const end = Math.min(firstFinding + PAGE_SIZE, total);
  for (let index = firstFinding; index < end; index++) {
    const item = orderedFindings[index];
    const row = document.createElement("li");
    row.className = "finding";
    const badge = document.createElement("span");
    badge.className = `badge ${item.severity}`;
    badge.textContent = t(item.severity);
    const message = document.createElement("p");
    message.textContent = t(item.code, item);
    const location = document.createElement("button");
    location.type = "button";
    location.className = "location";
    location.textContent = `${item.path} · ${t("position", item)}`;
    location.addEventListener("click", () => {
      editor.focus();
      editor.setSelectionRange(item.offset, item.offset);
    });
    row.append(badge, message, location);
    rows.append(row);
  }
  findings.replaceChildren(rows);
  findings.start = firstFinding + 1;
  findings.scrollTop = 0;
  byId("report-pages").hidden = total <= PAGE_SIZE;
  byId("previous-page").disabled = firstFinding === 0;
  byId("next-page").disabled = end === total;
  byId("report-range").textContent = total > PAGE_SIZE
    ? t("reportRange", { start: firstFinding + 1, end, total }) : "";
}

function setReport(nextReport) {
  report = nextReport;
  firstFinding = 0;
  orderedFindings = report ? ["error", "warning", "pass"].flatMap(severity =>
    report.findings.filter(item => item.severity === severity)) : [];
  renderReport();
}

function validate() {
  setReport(QuestLint.validate(editor.value));
}

async function importFile(files) {
  const request = ++importRequest;
  if (files.length !== 1) return setFileStatus("fileCount");
  const file = files[0];
  if (!/\.json$/i.test(file.name)) return setFileStatus("fileType");
  if (file.size > QuestLint.MAX_LENGTH) return setFileStatus("fileSize");
  setFileStatus("finishImport");
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    if (request === importRequest) setFileStatus("fileRead");
    return;
  }
  if (request !== importRequest) return;
  editor.value = text;
  setFileStatus("fileLoaded", file.name);
  validate();
}

function exportReport(format) {
  if (!report) return;
  const message = item => t(item.code, item);
  const csv = format === "csv";
  const content = csv ? "\uFEFF" + QuestLint.toCsv(report, message) : JSON.stringify({
    ...report, language, findings: report.findings.map(item => ({ ...item, message: message(item) }))
  }, null, 2) + "\n";
  const blob = new Blob([content], { type: csv ? "text/csv;charset=utf-8" : "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `questlint-report.${format}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

byId("language").addEventListener("change", event => {
  language = event.target.value;
  document.documentElement.lang = language;
  document.title = `QuestLint — ${t("heading")}`;
  for (const element of document.querySelectorAll("[data-i18n]")) element.textContent = t(element.dataset.i18n);
  setFileStatus(...fileStatus);
  renderReport();
});
byId("sample").addEventListener("click", () => {
  importRequest++;
  editor.value = sample;
  setFileStatus("sampleLoaded");
  validate();
});
byId("clear").addEventListener("click", () => {
  importRequest++;
  editor.value = "";
  dirty = false;
  setFileStatus();
  setReport(null);
  editor.focus();
});
byId("validate").addEventListener("click", validate);
byId("json").addEventListener("click", () => exportReport("json"));
byId("csv").addEventListener("click", () => exportReport("csv"));
byId("previous-page").addEventListener("click", () => {
  firstFinding -= PAGE_SIZE;
  renderReport();
  if (byId("previous-page").disabled) byId("next-page").focus();
});
byId("next-page").addEventListener("click", () => {
  firstFinding += PAGE_SIZE;
  renderReport();
  if (byId("next-page").disabled) byId("previous-page").focus();
});
editor.addEventListener("input", () => {
  importRequest++;
  dirty = true;
  if (fileStatus.length) setFileStatus();
  if (report || byId("report-status").textContent === t("idle")) {
    setReport(null);
  }
});
input.addEventListener("change", () => {
  if (input.files.length) void importFile(input.files);
  input.value = "";
});

function hasFiles(event) {
  return event.dataTransfer?.types.includes("Files");
}
window.addEventListener("dragover", event => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  const active = dropZone.contains(event.target);
  event.dataTransfer.dropEffect = active ? "copy" : "none";
  dropZone.classList.toggle("dragging", active);
});
dropZone.addEventListener("dragleave", event => {
  if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove("dragging");
});
window.addEventListener("drop", event => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  dropZone.classList.remove("dragging");
  if (dropZone.contains(event.target)) void importFile(event.dataTransfer.files);
});

renderReport();
