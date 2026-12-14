"use strict";

const QuestLint = (() => {
  const VERSION = "0.1.0";
  const DIFFICULTIES = ["easy", "normal", "hard", "expert"];
  const MAX_LENGTH = 2 * 1024 * 1024;
  const MAX_PATH_LENGTH = 256;
  const trackedKeys = [
    new Set(["quests"]), new Set(), new Set(["id", "difficulty", "translations"]), new Set(["en", "tr"])
  ];
  const property = (path, key) => /^[a-zA-Z_$][\w$]*$/.test(key)
    ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`;

  // Parse with source positions so diagnostic locations are independent of browser error messages.
  function readJson(source) {
    let offset = source.charCodeAt(0) === 0xfeff ? 1 : 0;
    const locations = new Map();
    const duplicateKeys = [];
    const segments = [];
    const token = /"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/y;
    const whitespace = /[ \t\n\r]*/y;
    function skipSpace() {
      whitespace.lastIndex = offset;
      whitespace.exec(source);
      offset = whitespace.lastIndex;
    }
    // Keep diagnostic paths bounded even when many values share a very long parent key.
    function diagnosticPath() {
      let path = "$";
      for (const segment of segments) {
        const part = typeof segment === "number" ? `[${segment}]`
          : property("", segment.slice(0, MAX_PATH_LENGTH));
        if (path.length + part.length > MAX_PATH_LENGTH || segment.length > MAX_PATH_LENGTH) {
          return (path + part).slice(0, MAX_PATH_LENGTH - 1) + "…";
        }
        path += part;
      }
      return path;
    }
    function fail(code = "syntax") {
      throw { path: diagnosticPath(), code, offset };
    }
    function scalar() {
      token.lastIndex = offset;
      const match = token.exec(source);
      if (!match) {
        if (source[offset] === '"') {
          // Locate the first invalid escape, control character, or premature EOF.
          const content = /(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*/y;
          content.lastIndex = offset + 1;
          content.exec(source);
          offset = content.lastIndex;
          if (source[offset] === "\\") {
            offset++;
            if (source[offset] === "u") {
              offset++;
              for (let i = 0; i < 4 && /[\da-fA-F]/.test(source[offset] ?? ""); i++) offset++;
            }
          }
        }
        fail();
      }
      offset = token.lastIndex;
      return JSON.parse(match[0]);
    }
    function value(path, depth) {
      skipSpace();
      if (depth > 128) fail("depth");
      if (path) locations.set(path, offset);
      const opening = source[offset];
      if (opening !== "{" && opening !== "[") return scalar();

      const isArray = opening === "[";
      const result = isArray ? [] : Object.create(null);
      const closing = isArray ? "]" : "}";
      offset++;
      skipSpace();
      if (source[offset] !== closing) {
        while (true) {
          if (isArray) {
            const index = result.length;
            segments.push(index);
            result.push(value(path === "$.quests" ? `${path}[${index}]` : null, depth + 1));
          } else {
            const keyOffset = offset;
            if (source[offset] !== '"') fail();
            const key = scalar();
            segments.push(key);
            const child = path && trackedKeys[depth]?.has(key) ? property(path, key) : null;
            if (Object.hasOwn(result, key)) duplicateKeys.push({ path: diagnosticPath(), offset: keyOffset });
            skipSpace();
            if (source[offset] !== ":") fail();
            offset++;
            result[key] = value(child, depth + 1);
          }
          segments.pop();
          skipSpace();
          if (source[offset] === closing) break;
          if (source[offset] !== ",") fail();
          offset++;
          skipSpace();
        }
      }
      offset++;
      return result;
    }
    const data = value("$", 0);
    skipSpace();
    if (offset !== source.length) fail();
    return { data, locations, duplicateKeys };
  }

  function validate(source) {
    const findings = [];
    let quests = 0;
    const lineStarts = [source.charCodeAt(0) === 0xfeff ? 1 : 0];
    const summary = { quests, errors: 0, warnings: 0, passed: 0 };
    const buckets = { error: "errors", warning: "warnings", pass: "passed" };
    const finish = () => ({ version: VERSION, summary: { ...summary, quests }, findings });
    function add(severity, code, path, offset = 0, details) {
      let low = 0;
      let high = lineStarts.length;
      while (low + 1 < high) {
        const mid = Math.floor((low + high) / 2);
        if (lineStarts[mid] <= offset) low = mid;
        else high = mid;
      }
      const location = { line: low + 1, column: Math.max(1, offset - lineStarts[low] + 1), offset };
      findings.push({ severity, code, path, ...location, ...(details && { details }) });
      summary[buckets[severity]]++;
    }
    if (source.length > MAX_LENGTH) {
      add("error", "size", "$");
      return finish();
    }
    for (const match of source.matchAll(/\r\n|[\r\n]/g)) lineStarts.push(match.index + match[0].length);
    let parsed;
    try {
      parsed = readJson(source);
    } catch (error) {
      if (error.code !== "syntax" && error.code !== "depth") throw error;
      add("error", error.code, error.path, error.offset);
      return finish();
    }
    const { data, locations, duplicateKeys } = parsed;
    for (const { path, offset } of duplicateKeys) add("error", "duplicateKey", path, offset);
    if (duplicateKeys.length) return finish();

    const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
    const report = (severity, code, path, anchor = path, details) =>
      add(severity, code, path, locations.get(anchor), details);
    function required(object, key, path) {
      if (Object.hasOwn(object, key)) return true;
      report("error", "required", property(path, key), path);
      return false;
    }
    function stringField(object, key, path, code) {
      if (!required(object, key, path)) return false;
      if (typeof object[key] === "string" && object[key].trim()) return true;
      report("error", code, property(path, key));
      return false;
    }
    if (!isObject(data)) {
      report("error", "root", "$");
      return finish();
    }
    if (!required(data, "quests", "$")) return finish();
    if (!Array.isArray(data.quests)) {
      report("error", "array", "$.quests");
      return finish();
    }
    quests = data.quests.length;
    report("pass", "structure", "$.quests");
    if (!quests) report("warning", "empty", "$.quests");
    const ids = new Map();
    data.quests.forEach((quest, index) => {
      const path = `$.quests[${index}]`;
      const before = summary.errors;
      if (!isObject(quest)) {
        report("error", "quest", path);
        return;
      }
      if (stringField(quest, "id", path, "id")) {
        const id = quest.id.trim();
        if (ids.has(id)) report("error", "duplicate", `${path}.id`, `${path}.id`, { first: ids.get(id) });
        else ids.set(id, `${path}.id`);
      }
      if (required(quest, "difficulty", path) && !DIFFICULTIES.includes(quest.difficulty)) {
        report("error", "difficulty", `${path}.difficulty`);
      }
      if (required(quest, "translations", path)) {
        const translationsPath = `${path}.translations`;
        if (!isObject(quest.translations)) report("error", "translations", translationsPath);
        else for (const locale of ["en", "tr"]) stringField(quest.translations, locale, translationsPath, "translation");
      }
      if (summary.errors === before) report("pass", "questPassed", path);
    });
    return finish();
  }

  function toCsv(report, messageFor = finding => finding.message ?? finding.code) {
    const cell = value => {
      const text = String(value);
      const formulaPrefix = /^[\s\uFEFF]*[=+\-@＝＋－＠\t\r\n]/;
      const safe = typeof value === "string" && formulaPrefix.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const rows = report.findings.map(finding => [
      finding.severity, finding.code, finding.path, finding.line, finding.column, messageFor(finding)
    ].map(cell).join(","));
    return ["severity,code,path,line,column,message", ...rows].join("\r\n") + "\r\n";
  }

  return { VERSION, MAX_LENGTH, validate, toCsv };
})();

if (typeof module !== "undefined" && module.exports) module.exports = QuestLint;
