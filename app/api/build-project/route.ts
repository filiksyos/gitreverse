import { createHash } from "node:crypto";
import { Agent, CursorSdkError } from "@cursor/sdk";
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { publicBuildEvents } from "@/lib/build-event-stream";
import { getBearerToken } from "@/lib/auth-request";

export const runtime = "nodejs";
export const maxDuration = 300;

const archiveName = "gitreverse-project.zip";
const maxPromptLength = 60_000;
const noStore = { "Cache-Control": "no-store" };
const attempts = new Map<string, { until: number; count: number }>();

function json(body: object, status = 200) {
  return Response.json(body, { status, headers: noStore });
}

function failure(message: string, status: number) {
  return json({ error: message }, status);
}

async function authorize(request: NextRequest) {
  const token = getBearerToken(request);
  if (!token) return failure("Sign in with GitHub to build.", 401);

  const apiKey = process.env.CURSOR_API_KEY?.trim();
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!apiKey || !url || !key) return failure("Project builds are unavailable.", 503);

  const auth = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user) return failure("Sign in again to build.", 401);

  const owner = createHash("sha256").update(data.user.id).digest("hex");
  return { apiKey, owner };
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authorize(request);
    if (auth instanceof Response) return auth;

    if (Number(request.headers.get("content-length")) > maxPromptLength * 6 + 32) {
      return failure("The build prompt is too long.", 413);
    }
    const body = await request.json().catch(() => null);
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) return failure("A build prompt is required.", 400);
    if (prompt.length > maxPromptLength) return failure("The build prompt is too long.", 413);

    // Bound repeated starts on each warm server instance.
    const now = Date.now();
    for (const [owner, attempt] of attempts) {
      if (attempt.until <= now) attempts.delete(owner);
    }
    const attempt = attempts.get(auth.owner) ?? { until: now + 3_600_000, count: 0 };
    if (attempt.count >= 5) return failure("Build limit reached. Try again in an hour.", 429);
    attempt.count++;
    attempts.set(auth.owner, attempt);

    await using agent = await Agent.create({
      apiKey: auth.apiKey,
      cloud: { repos: [], autoCreatePR: false, metadata: { gitreverse_owner: auth.owner } },
    });
    await agent.send(
      `Build an original, runnable project from the specification below. Work in a new project directory. Use original branding and assets, and implement the requested functionality. Use your built-in browser to test the product, run the project's relevant checks, and include a README with local setup instructions. Do not deploy or publish the project. Give short user-facing updates in your public messages as you begin, build, test, and package the project. Start with one sentence describing what you will make. During longer steps, tell the user what has changed or what you are checking before starting another long operation. Omit provider names, internal tool names, absolute workspace paths, and raw command output from these updates and your final summary.

Your final deliverable is /opt/cursor/artifacts/${archiveName}. Create that ZIP with the project source, dependency manifests, lockfile if applicable, and README. Exclude credentials, .env files (except an example containing placeholders), .git, installed dependencies and build caches. Test the ZIP before finishing.

Project specification:
${prompt}`,
    );
    return json({ id: agent.agentId, status: "building" }, 202);
  } catch (error) {
    console.error("[cursor-build] Start failed", error instanceof CursorSdkError
      ? { name: error.name, status: error.status, code: error.code }
      : { name: error instanceof Error ? error.name : "UnknownError" });
    if (error instanceof CursorSdkError && error.status === 401) {
      return failure("Project builds are temporarily unavailable.", 503);
    }
    return failure("Couldn't start the build. Try again shortly.", 502);
  }
}

export async function GET(request: NextRequest) {
  try {
    const auth = await authorize(request);
    if (auth instanceof Response) return auth;

    const id = request.nextUrl.searchParams.get("id") ?? "";
    if (!/^bc-[a-z0-9-]{1,100}$/i.test(id)) return failure("Build not found.", 404);
    const info = await Agent.get(id, { apiKey: auth.apiKey });
    if (info.runtime !== "cloud" || info.metadata?.gitreverse_owner !== auth.owner) {
      return failure("Build not found.", 404);
    }

    const runs = await Agent.listRuns(id, { runtime: "cloud", apiKey: auth.apiKey, limit: 1 });
    const run = runs.items[0];
    const wantsStream = request.nextUrl.searchParams.get("stream") === "1";
    if (!run && wantsStream) return failure("Build activity is starting.", 503);
    if (!run) return json({ status: "building", progress: "Starting build…" });
    if (run.status === "error" || run.status === "cancelled") {
      if (wantsStream) return new Response(null, { status: 204, headers: noStore });
      return json({ status: "failed", progress: "The build stopped before completing the project." });
    }
    if (wantsStream) {
      const lastEventId = request.headers.get("Last-Event-ID");
      const stream = await fetch(`https://api.cursor.com/v1/agents/${id}/runs/${run.id}/stream`, {
        headers: {
          Authorization: `Basic ${Buffer.from(`${auth.apiKey}:`).toString("base64")}`,
          Accept: "text/event-stream",
          ...(lastEventId ? { "Last-Event-ID": lastEventId } : {}),
        },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(240_000)]),
        cache: "no-store",
      });
      if (stream.status === 410) return new Response(null, { status: 204, headers: noStore });
      if (!stream.ok) return failure("Build activity is temporarily unavailable.", 502);
      if (!stream.body) return failure("Build activity is temporarily unavailable.", 502);
      return new Response(publicBuildEvents(stream.body), {
        headers: { "Cache-Control": "no-store, no-transform", "Content-Type": "text/event-stream", "X-Accel-Buffering": "no" },
      });
    }
    if (run.status === "running") {
      return json({ status: "building", startedAt: run.createdAt });
    }

    await using agent = await Agent.resume(id, { apiKey: auth.apiKey });
    const artifacts = await agent.listArtifacts();
    const artifact = artifacts.find(({ path }) => path.split("/").at(-1) === archiveName);
    if (!artifact) return json({ status: "packaging", progress: "Preparing the project ZIP…" });
    if (request.nextUrl.searchParams.get("download") !== "1") return json({ status: "ready", progress: "Your project ZIP is ready." });

    // Use Cursor's temporary URL so the archive can bypass the app server's response size limit.
    const artifactRequest = new URL(`https://api.cursor.com/v1/agents/${id}/artifacts/download`);
    artifactRequest.searchParams.set("path", artifact.path.replace(/^\/opt\/cursor\//, ""));
    const response = await fetch(artifactRequest, {
      headers: { Authorization: `Basic ${Buffer.from(`${auth.apiKey}:`).toString("base64")}` },
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) return failure("Couldn't prepare the ZIP download.", 502);
    const { url } = await response.json();
    if (typeof url !== "string" || new URL(url).protocol !== "https:") {
      return failure("The ZIP download link is invalid.", 502);
    }
    return json({ url });
  } catch {
    return failure("Couldn't retrieve this build. Try again shortly.", 502);
  }
}
