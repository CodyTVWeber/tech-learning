#!/usr/bin/env node
/**
 * Deploy check for post-merge-monitor:
 * 1) Wait until GitHub Pages has built MONITOR_SHA (pages-build-deployment run
 *    and/or Pages builds API).
 * 2) GET the probe URL (cache-busted) until the body contains DEPLOY_PROBE_NEEDLE
 *    (httpContains-style), then print {"ok":true,"url","detail"} JSON.
 *
 * Env:
 *   MONITOR_SHA (required), GITHUB_REPOSITORY, GITHUB_TOKEN
 *   DEPLOY_PROBE_URL, DEPLOY_PROBE_NEEDLE
 *   DEPLOY_BASE_URL / PRODUCTION_APP_URL — site root returned as JSON `url`
 *     for post-merge smoke (routes are joined onto this base; do not return the
 *     probe path here or smoke will double the path).
 *   DEPLOY_WAIT_MS (default 600000), DEPLOY_POLL_MS (default 15000)
 */
const PAGES_WORKFLOW_PATH = "dynamic/pages/pages-build-deployment";
const DEFAULT_PROBE_URL = "https://codytvweber.github.io/tech-learning/homeschool/";
const DEFAULT_BASE_URL = "https://codytvweber.github.io/tech-learning";
const DEFAULT_NEEDLE = "Family learning homes";
const DEFAULT_WAIT_MS = 10 * 60 * 1000;
const DEFAULT_POLL_MS = 15_000;
const HTTP_TIMEOUT_MS = 30_000;

async function main() {
  const env = process.env;
  const sha = required(env.MONITOR_SHA, "MONITOR_SHA");
  const repo = required(env.GITHUB_REPOSITORY, "GITHUB_REPOSITORY");
  const token = String(env.GITHUB_TOKEN || env.DEPLOY_TOKEN || "").trim();
  const probeUrl = String(env.DEPLOY_PROBE_URL || DEFAULT_PROBE_URL).replace(/\/?$/, "/");
  const baseUrl = String(
    env.DEPLOY_BASE_URL || env.PRODUCTION_APP_URL || DEFAULT_BASE_URL,
  ).replace(/\/$/, "");
  const needle = String(env.DEPLOY_PROBE_NEEDLE || DEFAULT_NEEDLE);
  const waitMs = Number(env.DEPLOY_WAIT_MS || DEFAULT_WAIT_MS);
  const pollMs = Number(env.DEPLOY_POLL_MS || DEFAULT_POLL_MS);
  const started = Date.now();

  const pages = await waitForPagesSha({ repo, sha, token, waitMs, pollMs, started });
  const probe = await waitForNeedle({ url: probeUrl, needle, waitMs, pollMs, started, sha });
  const payload = {
    ok: true,
    url: baseUrl,
    detail: `pages ${pages.detail}; probed ${probeUrl}; body contains ${JSON.stringify(needle)}; ${probe.detail}`,
  };
  console.log(JSON.stringify(payload));
}

async function waitForPagesSha({ repo, sha, token, waitMs, pollMs, started }) {
  let last = "waiting for pages build";
  while (Date.now() - started < waitMs) {
    const status = await pagesStatus({ repo, sha, token });
    last = status.detail;
    if (status.ready) return status;
    if (status.failed) {
      fail(`Pages deploy failed for ${sha}: ${status.detail}`);
    }
    await sleep(remainingPoll(pollMs, waitMs, started));
  }
  fail(`Timed out waiting for Pages deploy of ${sha}: ${last}`);
}

async function pagesStatus({ repo, sha, token }) {
  const run = await findPagesWorkflowRun({ repo, sha, token });
  if (run) {
    if (run.status !== "completed") {
      return { ready: false, failed: false, detail: `workflow ${run.id} ${run.status}` };
    }
    if (run.conclusion === "success") {
      return { ready: true, failed: false, detail: `workflow ${run.id} success` };
    }
    return {
      ready: false,
      failed: true,
      detail: `workflow ${run.id} conclusion=${run.conclusion}`,
    };
  }
  const build = await findPagesBuild({ repo, sha, token });
  if (build) {
    if (build.status === "built") {
      return { ready: true, failed: false, detail: `pages build ${build.status}` };
    }
    if (build.status === "errored") {
      return { ready: false, failed: true, detail: `pages build ${build.status}` };
    }
    return { ready: false, failed: false, detail: `pages build ${build.status}` };
  }
  return { ready: false, failed: false, detail: "no pages run/build yet for sha" };
}

async function findPagesWorkflowRun({ repo, sha, token }) {
  const data = await ghJson(
    `https://api.github.com/repos/${repo}/actions/runs?head_sha=${encodeURIComponent(sha)}&per_page=30`,
    token,
  );
  const runs = Array.isArray(data?.workflow_runs) ? data.workflow_runs : [];
  return (
    runs.find(
      (run) =>
        run.path === PAGES_WORKFLOW_PATH ||
        String(run.name || "")
          .toLowerCase()
          .includes("pages"),
    ) || null
  );
}

async function findPagesBuild({ repo, sha, token }) {
  const builds = await ghJson(`https://api.github.com/repos/${repo}/pages/builds`, token);
  if (!Array.isArray(builds)) return null;
  const short = sha.slice(0, 7);
  return (
    builds.find(
      (row) =>
        String(row.commit || "") === sha || String(row.commit || "").startsWith(short),
    ) || null
  );
}

async function waitForNeedle({ url, needle, waitMs, pollMs, started, sha }) {
  let last = "waiting for HTML needle";
  while (Date.now() - started < waitMs) {
    const hit = await probeOnce({ url, needle, sha });
    last = hit.detail;
    if (hit.ok) return hit;
    await sleep(remainingPoll(pollMs, waitMs, started));
  }
  fail(`Timed out waiting for ${url} to contain ${JSON.stringify(needle)}: ${last}`);
}

async function probeOnce({ url, needle, sha }) {
  const probeUrl = withCacheBust(url, sha);
  try {
    const response = await fetch(probeUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      headers: {
        Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
    });
    if (!response.ok) {
      return { ok: false, detail: `HTTP ${response.status}` };
    }
    const body = await response.text();
    if (!body.includes(needle)) {
      return { ok: false, detail: `HTTP ${response.status}; needle missing` };
    }
    return { ok: true, detail: `HTTP ${response.status}; needle found` };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : String(error) };
  }
}

function withCacheBust(url, sha) {
  const u = new URL(url);
  u.searchParams.set("monitor", sha.slice(0, 12));
  u.searchParams.set("t", String(Date.now()));
  return u.toString();
}

async function ghJson(url, token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "tech-learning-pages-http-contains",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(HTTP_TIMEOUT_MS) });
  if (response.status === 404) return null;
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub API ${response.status} for ${url}: ${text.slice(0, 200)}`);
  }
  return response.json();
}

function remainingPoll(pollMs, waitMs, started) {
  return Math.max(0, Math.min(pollMs, waitMs - (Date.now() - started)));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function required(value, name) {
  const text = String(value || "").trim();
  if (!text) fail(`${name} is required`);
  return text;
}

function fail(message) {
  const payload = { ok: false, detail: message };
  console.log(JSON.stringify(payload));
  console.error(message);
  process.exit(1);
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
