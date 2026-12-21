import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("professional secretariat extension is loaded after existing application modules", () => {
  const html = read("index.html");
  const source = read("nezam-secretariat.js");
  const center = html.indexOf('src="./nezam-case-center.js?');
  const secretariat = html.indexOf('src="./nezam-secretariat.js?v=rubika-inquiry-1"');
  assert.ok(center >= 0 && secretariat > center);
  assert.match(source, /شماره ثبت اندیکاتور/);
  assert.match(source, /startIncomingSecretariatLetter/);
  assert.match(source, /ثبت اقدام و ارجاع مکاتبه/);
  assert.match(source, /activityLog/);
  assert.match(source, /exportCsv/);
  assert.match(source, /<option>روبیکا<\/option>/);
  assert.match(source, /function overdue/);
});

test("legacy letter records are not renumbered by the secretariat UI", () => {
  const source = read("nezam-secretariat.js");
  assert.match(source, /var registry = r\.registryNo \?/);
  assert.match(source, /ثبت قدیمی/);
  assert.match(source, /r\.registryNo \|\| \(r\.id \? "" : nextRegistryNo\(\)\)/);
});

test("incoming mail can be registered independently with an internal registry number", () => {
  const source = read("nezam-secretariat.js");
  assert.match(source, /if \(isOffice\(\) && byId\("l-direction"\)\) byId\("l-direction"\)\.disabled = false/);
  assert.match(source, /result\.type = isIn \? "IN" : "OUT"/);
  assert.match(source, /return incoming\(\) \? true : original\.numberCheck\.call/);
  assert.match(source, /window\.startIncomingSecretariatLetter = function/);
});
