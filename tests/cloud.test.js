import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateCloudConfig } from "../cloud.js";
import { defaultWorkers } from "../db.js";

test("accepts a valid HTTPS Supabase URL and publishable key", () => {
  assert.equal(validateCloudConfig("https://sample-project.supabase.co", "sb_publishable_example"), null);
});

test("rejects missing cloud credentials", () => {
  assert.match(validateCloudConfig("https://sample-project.supabase.co", ""), /Enter both/);
});

test("rejects HTTP or URL paths", () => {
  assert.match(validateCloudConfig("http://sample-project.supabase.co", "sb_publishable_example"), /HTTPS/);
  assert.match(validateCloudConfig("https://sample-project.supabase.co/rest/v1", "sb_publishable_example"), /without a path/);
});

test("rejects Supabase secret and service-role keys", () => {
  assert.match(validateCloudConfig("https://sample-project.supabase.co", "sb_secret_do_not_use"), /secret\/service-role/);
  const payload = Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url");
  assert.match(validateCloudConfig("https://sample-project.supabase.co", "header." + payload + ".signature"), /Service-role/);
});

test("cloud workspace table has row-level ownership controls", async () => {
  const sql = await readFile(new URL("../supabase/migrations/202612180001_user_workspaces.sql", import.meta.url), "utf8");
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /auth\.uid\(\).*user_id|user_id.*auth\.uid\(\)/is);
  assert.match(sql, /grant execute on function public\.sync_my_workspace[\s\S]*to authenticated/i);
  assert.match(sql, /revoke all on function public\.sync_my_workspace[\s\S]*from anon/i);
  assert.match(sql, /where w\.user_id = auth\.uid\(\)[\s\S]*and w\.revision = p_expected_revision/i);
  assert.doesNotMatch(sql, /grant\s+.*delete\s+on\s+public\.user_workspaces/i);
});

test("browser app exposes email account and deliberate sync actions", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(app, /cloudSignUp/);
  assert.match(app, /cloudSignIn/);
  assert.match(app, /restoreCloudToDevice/);
  assert.match(app, /uploadLocalToCloud/);
  assert.match(app, /data-action="open-worker-chat"/);
  assert.match(app, /provider:fd.get\("provider"\)/);
  assert.match(app, /chatUrl:url/);
  assert.match(app, /task-search/);
  assert.match(app, /dueDate:fd.get\("dueDate"\)/);
  assert.match(app, /save-response/);
  assert.match(html, /data-action="settings"/);
  assert.match(html, /worker-summary/);
  assert.match(html, /configure-next-worker/);
  assert.match(html, /different browser\/app context/);
  assert.match(app, /sessionLabel/);
  assert.match(app, /copy-worker-chat-url/);
  assert.match(app, /lastOpenedAt/);
});

test("default AI workers are manual Claude profiles with empty chat URLs", () => {
  const workers = defaultWorkers();
  assert.equal(workers.length, 4);
  assert.ok(workers.every(worker => worker.provider === "Claude"));
  assert.ok(workers.every(worker => worker.chatUrl === ""));
  assert.ok(workers.every(worker => worker.sessionLabel === ""));
  assert.ok(workers.every(worker => worker.lastOpenedAt === null));
  assert.deepEqual(workers.map(worker => worker.role), ["Planner", "Developer", "Reviewer", "Finisher"]);
});

test("backup import downloads a safety export before replacing local workspace", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const importStart = app.indexOf("async function importBackup");
  const importEnd = app.indexOf("async function addFiles", importStart);
  const importBody = app.slice(importStart, importEnd);
  assert.ok(importStart >= 0 && importEnd > importStart);
  assert.ok(importBody.includes("await exportBackup()"));
  assert.ok(importBody.indexOf("await exportBackup()") < importBody.indexOf("state.projects=data.projects"));
});

test("opening a worker chat validates HTTPS and records the last-opened timestamp", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const actionStart = app.indexOf('case"open-worker-chat"');
  const actionEnd = app.indexOf('case"worker-prompt"', actionStart);
  const action = app.slice(actionStart, actionEnd);
  assert.ok(actionStart >= 0 && actionEnd > actionStart);
  const helperStart = app.indexOf("function openWorkerChatLink");
  const helperEnd = app.indexOf("async function saveHandover", helperStart);
  const helper = app.slice(helperStart, helperEnd);
  assert.ok(helperStart >= 0 && helperEnd > helperStart);
  assert.match(helper, /new URL\(w\?\.chatUrl\|\|""\)/);
  assert.match(helper, /url\.protocol!=="https:"/);
  assert.match(helper, /target="_blank"/);
  assert.match(action, /openWorkerChatLink\(w\)/);
  assert.match(action, /lastOpenedAt:Date\.now\(\)/);
  assert.match(action, /await persist\(\)/);
});

test("worker sign-in context is a reminder and does not claim automatic account switching", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const guide = await readFile(new URL("../docs/FOUR_ACCOUNT_SETUP.md", import.meta.url), "utf8");
  assert.match(app, /cannot switch the login session/i);
  assert.match(guide, /does not identify which account is signed in/i);
  assert.match(guide, /four separate supported login contexts/i);
});


test("AI Workers screen links the Hindi no-API workflow guide", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const guide = await readFile(new URL("../docs/NO_API_MODE_HI.md", import.meta.url), "utf8");
  assert.ok(html.includes("NO_API_MODE_HI.md"));
  assert.match(guide, /बिना API के इस्तेमाल/);
  assert.ok(guide.includes("manual copy/paste handover"));
  assert.match(guide, /usage limits/);
});


test("handover can save, copy and open its assigned worker chat in one user action", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /id="handover-open-worker"/);
  assert.match(app, /function openWorkerChatLink\(w\)/);
  assert.match(app, /async function saveHandover\(t,memoryIds,openChat=false\)/ );
  assert.ok(app.includes("openButton.addEventListener"));
  const handover = app.slice(app.indexOf("async function saveHandover"), app.indexOf("function responseForm"));
  assert.ok(handover.indexOf("openWorkerChatLink(worker)") < handover.indexOf("await persist()"));
  assert.match(handover, /sentAt:openChat\?Date\.now\(\):null/);
  assert.match(handover, /lastOpenedAt:Date\.now\(\)/);
});

test("handover history distinguishes prepared prompts from opened chats", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /h\.sentAt\?"CHAT OPENED · PROMPT COPIED"/);
  assert.match(app, /h\.responseSummary\?"AI RESPONSE SAVED"/);
  assert.match(app, /"HANDOVER PREPARED"/);
});

test("worker setup gives provider sign-in links and explains separate sessions", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /function providerLoginUrl\(provider\)/);
  assert.match(app, /https:\/\/claude\.ai\/new/);
  assert.match(app, /https:\/\/chatgpt\.com\//);
  assert.match(app, /https:\/\/gemini\.google\.com\/app/);
  assert.match(app, /https:\/\/copilot\.microsoft\.com\//);
  assert.match(app, /worker-login-link/);
  assert.match(app, /The Manager never asks for or stores your password/);
  assert.match(app, /separate tabs in one browser usually share the same login/);
});
