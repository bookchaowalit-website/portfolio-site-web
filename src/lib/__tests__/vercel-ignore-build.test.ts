import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// scripts/vercel-ignore-build.sh decides whether Vercel builds a commit: 0 skips, 1 builds.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const script = path.join(root, "scripts/vercel-ignore-build.sh");
const SKIP = 0;
const BUILD = 1;

function repo(t: { after: (fn: () => void) => void }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ignore-build-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  // No GIT_* from a surrounding git hook. "GitHub" is this folder, and git may use no network.
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(GIT|VERCEL)_|^FORCE_BUILD$/.test(key))),
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_ALLOW_PROTOCOL: "file",
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: `url.${dir}.insteadOf`,
    GIT_CONFIG_VALUE_0: "https://github.com/owner/site.git",
    VERCEL_GIT_REPO_OWNER: "owner",
    VERCEL_GIT_REPO_SLUG: "site",
  } as unknown as NodeJS.ProcessEnv;
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, env, encoding: "utf8" }).trim();
  const commit = (...files: string[]) => {
    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.appendFileSync(path.join(dir, file), "x\n");
    }
    git("add", "-A");
    git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "--allow-empty", "-m", "c");
    return git("rev-parse", "HEAD");
  };
  const run = (vars: Record<string, string>) =>
    spawnSync("bash", [script], { cwd: dir, env: { ...env, ...vars }, encoding: "utf8" }).status;
  git("init", "-q", "-b", "main");
  return { git, commit, run, first: commit("src/app/page.tsx", "README.md") };
}

test("skips when only files the site does not use changed", (t) => {
  const { commit, run, first } = repo(t);
  commit("README.md", "docs/a/b.png", "e2e/home.spec.ts", ".github/workflows/ci.yml", "stories/a.stories.tsx");
  commit("src/lib/__tests__/a.test.ts", "specs/s.md");
  assert.equal(run({ VERCEL_GIT_PREVIOUS_SHA: first, VERCEL_GIT_COMMIT_REF: "main" }), SKIP);
});

test("builds when one site file is among the changes, also in an earlier commit of the push", (t) => {
  for (const file of ["src/app/page.tsx", "content/blog/en/a.md", "src/app/a.mdx", "messages/th.json", "package.json", "vercel.json", "public/a.md", "new-folder/a.txt"]) {
    const { commit, run, first } = repo(t);
    commit(file);
    commit("README.md");
    assert.equal(run({ VERCEL_GIT_PREVIOUS_SHA: first, VERCEL_GIT_COMMIT_REF: "main" }), BUILD, file);
  }
});

test("builds when a site file moves into a folder the site does not use", (t) => {
  const { git, commit, run, first } = repo(t);
  fs.mkdirSync(path.join(git("rev-parse", "--show-toplevel"), "docs"));
  git("mv", "src/app/page.tsx", "docs/page.tsx");
  commit();
  assert.equal(run({ VERCEL_GIT_PREVIOUS_SHA: first, VERCEL_GIT_COMMIT_REF: "main" }), BUILD);
});

test("compares the first deployment of a branch with main", (t) => {
  const { git, commit, run } = repo(t);
  git("switch", "-q", "-c", "work");
  commit("docs/a.md");
  assert.equal(run({ VERCEL_GIT_COMMIT_REF: "work" }), SKIP);
  commit("src/app/page.tsx");
  assert.equal(run({ VERCEL_GIT_COMMIT_REF: "work" }), BUILD);
});

test("builds an empty commit, also on top of a skipped one", (t) => {
  const { commit, run, first } = repo(t);
  commit("docs/a.md");
  assert.equal(run({ VERCEL_GIT_PREVIOUS_SHA: first, VERCEL_GIT_COMMIT_REF: "main" }), SKIP);
  commit();
  assert.equal(run({ VERCEL_GIT_PREVIOUS_SHA: first, VERCEL_GIT_COMMIT_REF: "main" }), BUILD);
});

test("builds whenever it cannot be sure", (t) => {
  const { commit, run, first } = repo(t);
  const docs = commit("docs/a.md");
  const main = { VERCEL_GIT_COMMIT_REF: "main" };
  assert.equal(run(main), BUILD, "main without an earlier deployment");
  assert.equal(run({ ...main, VERCEL_GIT_PREVIOUS_SHA: "0".repeat(39) + "1" }), BUILD, "unknown commit");
  assert.equal(run({ ...main, VERCEL_GIT_PREVIOUS_SHA: docs }), BUILD, "the same commit again");
  assert.equal(run({ ...main, VERCEL_GIT_PREVIOUS_SHA: first, FORCE_BUILD: "1" }), BUILD, "FORCE_BUILD");
  assert.equal(run({ VERCEL_GIT_COMMIT_REF: "work", VERCEL_GIT_REPO_SLUG: "missing" }), BUILD, "main cannot be read");
});
