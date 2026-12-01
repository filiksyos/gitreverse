import assert from "node:assert/strict";
import { test } from "node:test";
import { Agent } from "@cursor/sdk";
import { NextRequest } from "next/server";
import { GET, POST } from "../app/api/build-project/route";

const id = "bc-12345";
const path = "/api/build-project";
const zipPath = "artifacts/gitreverse-project.zip";

function request(query = "", token?: string, body?: object) {
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body) headers.set("Content-Type", "application/json");
  return new NextRequest(`https://gitreverse.test${path}${query}`, {
    headers,
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
}

test("starts a cloud build, authorizes status, and exports the Cursor ZIP", async (t) => {
  const env = { CURSOR_API_KEY: "test-key", SUPABASE_URL: "https://auth.test", SUPABASE_PUBLISHABLE_KEY: "test-publishable" };
  const previous = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  Object.assign(process.env, env);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  let owner: string | undefined;
  let prompt: string | undefined;
  let status: "running" | "finished" | "error" = "running";
  let hasArchive = false;
  const downloadUrl = "https://artifacts.example.test/gitreverse-project.zip";
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, options?: RequestInit) => {
    const url = new URL(String(input));
    const authorization = new Headers(options?.headers).get("Authorization");
    if (url.hostname === "auth.test") {
      assert.equal(url.pathname, "/auth/v1/user");
      const user = /^Bearer (builder|other)$/.exec(authorization ?? "")?.[1];
      return user ? Response.json({ id: user }) : Response.json({ message: "invalid token" }, { status: 401 });
    }
    assert.equal(url.origin, "https://api.cursor.com");
    if (url.pathname.endsWith("/stream")) {
      assert.equal(new Headers(options?.headers).get("Last-Event-ID"), "123-0");
      return new Response([
        'id: 124-0\nevent: thinking\ndata: {"text":"Private reasoning"}\n\n',
        'id: 125-0\nevent: tool_call\ndata: {"name":"run_terminal_cmd","callId":"1","status":"running","args":{"command":"npm run build"},"result":{"stdout":"private output"}}\n\n',
        'id: 126-0\nevent: assistant\ndata: {"text":"Writing the homepage."}\n\n',
      ].join(""));
    }
    assert.equal(url.pathname, `/v1/agents/${id}/artifacts/download`);
    assert.equal(url.searchParams.get("path"), zipPath);
    assert.equal(authorization, "Basic dGVzdC1rZXk6");
    return Response.json({ url: downloadUrl });
  });

  const agent = {
    agentId: id,
    send: async (text: string) => { prompt = text; },
    listArtifacts: async () => hasArchive ? [{ path: `/opt/cursor/${zipPath}` }] : [],
    async [Symbol.asyncDispose]() {},
  };
  const create = t.mock.method(Agent, "create", async (options: Parameters<typeof Agent.create>[0]) => {
    assert.equal(options.apiKey, env.CURSOR_API_KEY);
    assert.deepEqual(options.cloud?.repos, []);
    assert.equal(options.cloud?.autoCreatePR, false);
    owner = options.cloud?.metadata?.gitreverse_owner;
    return agent;
  });
  t.mock.method(Agent, "get", async () => ({
    runtime: "cloud",
    metadata: { gitreverse_owner: owner },
    // Current cloud agent records omit status. Completion comes from the run.
  }));
  t.mock.method(Agent, "listRuns", async () => ({ items: [{ status, id: "run-test" }] }));
  const resume = t.mock.method(Agent, "resume", async () => agent);

  assert.equal((await POST(request("", undefined, { prompt: "Make a timer" }))).status, 401);
  assert.equal((await POST(request("", "fake", { prompt: "Make a timer" }))).status, 401);
  assert.equal((await POST(request("", "builder", { prompt: " " }))).status, 400);
  assert.equal((await POST(request("", "builder", { prompt: "x".repeat(60_001) }))).status, 413);
  assert.equal(create.mock.callCount(), 0);

  const started = await POST(request("", "builder", { prompt: "Make a timer" }));
  assert.equal(started.status, 202);
  assert.deepEqual(await started.json(), { id, status: "building" });
  assert.match(prompt ?? "", /\/opt\/cursor\/artifacts\/gitreverse-project\.zip/);
  assert.ok(prompt?.endsWith("Make a timer"));
  assert.ok(owner);

  assert.equal((await GET(request(`?id=${id}&download=1`, "other"))).status, 404);
  assert.equal(resume.mock.callCount(), 0);
  assert.deepEqual(await (await GET(request(`?id=${id}`, "builder"))).json(), { status: "building" });
  const watch = request(`?id=${id}&stream=1`, "builder");
  watch.headers.set("Last-Event-ID", "123-0");
  const stream = await GET(watch);
  assert.match(stream.headers.get("Cache-Control") ?? "", /no-transform/);
  assert.equal(stream.headers.get("Content-Type"), "text/event-stream");
  const events = await stream.text();
  assert.match(events, /id: 124-0\nevent: planning/);
  assert.match(events, /"text":"Writing the homepage."/);
  assert.match(events, /"label":"Compiling the project"/);
  assert.doesNotMatch(events, /Private reasoning|private output|npm run build/);
  status = "error";
  assert.deepEqual(await (await GET(request(`?id=${id}`, "builder"))).json(), { status: "failed", progress: "The build stopped before completing the project." });
  status = "finished";
  assert.deepEqual(await (await GET(request(`?id=${id}`, "builder"))).json(), { status: "packaging", progress: "Preparing the project ZIP…" });
  hasArchive = true;
  assert.deepEqual(await (await GET(request(`?id=${id}`, "builder"))).json(), { status: "ready", progress: "Your project ZIP is ready." });
  const download = await GET(request(`?id=${id}&download=1`, "builder"));
  assert.equal(download.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await download.json(), { url: downloadUrl });
});
