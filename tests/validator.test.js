"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { validate, toCsv, MAX_LENGTH, VERSION } = require("../validator.js");
const read = file => readFileSync(path.join(__dirname, "..", file), "utf8");
const inspect = data => validate(JSON.stringify(data, null, 2));
const quest = (overrides = {}) => ({ id: "one", difficulty: "easy", translations: { en: "Hello", tr: "Merhaba" }, ...overrides });
const errors = result => result.findings.filter(f => f.severity === "error");
const pair = item => [item.code, item.path];

test("the embedded sample matches the downloadable sample and passes", () => {
  const fixture = read("examples/island-quests.json").trim();
  const [, embedded] = read("index.html").match(/<template id="sample-data">([\s\S]*?)<\/template>/);
  assert.equal(embedded.trim(), fixture);
  assert.equal(VERSION, require("../package.json").version);
  assert.deepEqual(validate(fixture).summary, { quests: 2, errors: 0, warnings: 0, passed: 3 });
});

test("the invalid example demonstrates six errors and the unaffected quest passes", () => {
  const result = validate(read("examples/invalid-quests.json"));
  assert.deepEqual(result.summary, { quests: 3, errors: 6, warnings: 0, passed: 2 });
});

test("rejects invalid root, missing quests, invalid array, and invalid quest entries", () => {
  for (const [fixture, expected] of [
    [null, ["root", "$"]], [[], ["root", "$"]], [2, ["root", "$"]],
    [{}, ["required", "$.quests"]], [{ quests: {} }, ["array", "$.quests"]],
    [{ quests: [null] }, ["quest", "$.quests[0]"]],
    [{ quests: [[]] }, ["quest", "$.quests[0]"]]
  ]) assert.deepEqual(errors(inspect(fixture)).map(pair), [expected]);
});

test("empty quest list produces a warning and a successful structure check", () => {
  const result = inspect({ quests: [] });
  assert.deepEqual(result.summary, { quests: 0, errors: 0, warnings: 1, passed: 1 });
  assert.equal(result.findings[1].code, "empty");
});

test("identifies every missing required field, with parent locations", () => {
  const result = validate('{"quests":[{},{"id":"one","difficulty":"easy","translations":{}}]}');
  assert.deepEqual(errors(result).map(pair), [
    ["required", "$.quests[0].id"], ["required", "$.quests[0].difficulty"],
    ["required", "$.quests[0].translations"], ["required", "$.quests[1].translations.en"],
    ["required", "$.quests[1].translations.tr"]
  ]);
  assert.deepEqual(errors(result).map(f => f.column), [12, 12, 12, 62, 62]);
});

test("checks IDs, difficulty values, and types of translation objects", () => {
  for (const id of ["", "  ", 4, null]) assert.equal(errors(inspect({ quests: [quest({ id })] }))[0].code, "id");
  for (const difficulty of ["easy", "normal", "hard", "expert"]) {
    assert.equal(inspect({ quests: [quest({ difficulty })] }).summary.errors, 0);
  }
  for (const difficulty of ["medium", "Easy", 1, null, " easy "]) {
    assert.deepEqual(errors(inspect({ quests: [quest({ difficulty })] })).map(pair), [["difficulty", "$.quests[0].difficulty"]]);
  }
  for (const translations of [null, [], "x"]) {
    assert.deepEqual(errors(inspect({ quests: [quest({ translations })] })).map(pair), [["translations", "$.quests[0].translations"]]);
  }
});

test("validates both translations including blank strings and non-string values", () => {
  for (const value of ["", "\t ", null, 123, []]) {
    assert.deepEqual(errors(inspect({ quests: [quest({ translations: { en: value, tr: value } })] })).map(pair), [
      ["translation", "$.quests[0].translations.en"], ["translation", "$.quests[0].translations.tr"]
    ]);
  }
});

test("duplicate IDs use trimmed, case-sensitive comparisons and reference the first use", () => {
  const source = JSON.stringify({ quests: [quest(), quest({ id: " one " }), quest({ id: "One" }), quest()] }, null, 2);
  const findings = errors(validate(source));
  assert.deepEqual(findings.map(pair), [["duplicate", "$.quests[1].id"], ["duplicate", "$.quests[3].id"]]);
  assert.equal(findings[0].details.first, "$.quests[0].id");
  assert.equal(source.slice(findings[0].offset, findings[0].offset + 7), '" one "');
  assert.deepEqual([findings[0].line, findings[0].column], [12, 13]);
});

test("invalid JSON gets the first failing location, including CRLF and EOF", () => {
  const issue = errors(validate('{\r\n  "quests": [\r\n    ]\r\n  oops\r\n}'))[0];
  assert.deepEqual([issue.code, issue.line, issue.column], ["syntax", 4, 3]);
  assert.equal(errors(validate('{"quests":['))[0].column, 12);
  for (const text of ["", " ", "[1,]", '{"a":1,}', '{"a":01}', "true false", '"bad\\q"', '"bad\n"']) {
    assert.equal(errors(validate(text))[0].code, "syntax", text);
  }
});

test("accepts BOM, escaped keys, unknown properties, and JSON scalars at extra fields", () => {
  const source = '\uFEFF{"qu\\u0065sts":[],"__proto__":{"extra":-1.2e+5},"other":[true,false,null,"\\t"]}';
  assert.equal(validate(source).summary.errors, 0);
  assert.equal(errors(validate('\uFEFF?'))[0].column, 1);
  assert.equal(errors(validate('{\r"quests": 1}'))[0].line, 2);
});

test("rejects duplicate object keys and points to the second key token", () => {
  const source = '{"quests":[],"extra":{"a.b":1,"a.b":2}}';
  const item = errors(validate(source))[0];
  assert.deepEqual(pair(item), ["duplicateKey", '$.extra["a.b"]']);
  assert.equal(item.offset, source.lastIndexOf('"a.b"'));
});

test("applies resource limits before validation", () => {
  assert.equal(errors(validate(" ".repeat(MAX_LENGTH + 1)))[0].code, "size");
  assert.equal(errors(validate("[".repeat(130) + "0" + "]".repeat(130)))[0].code, "depth");
});

test("locates the invalid character in a string escape or an unterminated string", () => {
  for (const [source, offset] of [
    ['{"quests":[],"notes":"bad\\q"}', 26],
    ['{"quests":[],"notes":"\\u1g"}', 25],
    ['{"quests":[],"notes":"unfinished', 32]
  ]) {
    const [finding] = errors(validate(source));
    assert.equal(finding.path, "$.notes");
    assert.equal(finding.offset, offset);
  }
});

test("bounds unknown-field diagnostic paths independently of key size", () => {
  const key = "x".repeat(80000);
  const extra = Array(4000).fill(0);
  const fixture = JSON.stringify({ quests: [quest()], [key]: extra });
  assert.equal(validate(fixture).summary.errors, 0);
  const invalid = `{"quests":[],"${key}":{"dup":0,"dup":1}}`;
  const [finding] = errors(validate(invalid));
  assert.equal(finding.code, "duplicateKey");
  assert.equal(finding.offset, invalid.lastIndexOf('"dup"'));
  assert.equal(finding.path.length, 256);
  assert.ok(finding.path.endsWith("…"));
});

test("CSV includes a stable header, coordinates, quoted text and formula protection", () => {
  const result = validate('{"quests":[]}');
  assert.match(toCsv(result), /^severity,code,path,line,column,message\r\n/);
  assert.match(toCsv(result, () => '=HYPERLINK("a,b")'), /"'=HYPERLINK\(""a,b""\)"/);
  assert.match(toCsv(result, () => "line\nnext"), /"line\nnext"/);
  assert.match(toCsv(result, () => "＝1"), /"'＝1"/);
  assert.match(toCsv(result, () => "\tleading tab"), /"'\tleading tab"/);
});
