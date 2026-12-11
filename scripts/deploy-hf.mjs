#!/usr/bin/env node
/**
 * Deploy the media worker to a free Hugging Face Docker Space.
 *
 *   npm run deploy:hf                       # first deploy or update
 *   ALLOWED_ORIGIN=https://your-site.vercel.app npm run deploy:hf
 *
 * Token: HF_TOKEN env var, or a `.hf-token` file in the repo root (git-ignored).
 * The worker secret is generated once into `.worker-secret` (git-ignored);
 * put the same value in Vercel as WORKER_SECRET.
 * Nothing secret is ever printed except where noted.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRepo, repoExists, uploadFiles, whoAmI } from "@huggingface/hub";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const workerDir = join(root, "services", "media-worker");
const SPACE_NAME = process.env.HF_SPACE_NAME || "gifly-worker";

function readToken() {
  if (process.env.HF_TOKEN) return process.env.HF_TOKEN.trim();
  for (const name of [".hf-token", "hf-token.txt", ".hf_token"]) {
    const file = join(root, name);
    if (existsSync(file)) {
      const match = readFileSync(file, "utf8").match(/hf_[A-Za-z0-9]+/);
      if (match) return match[0];
    }
  }
  throw new Error("No Hugging Face token found. Put it in a `.hf-token` file in the project folder.");
}

function workerSecret() {
  const file = join(root, ".worker-secret");
  if (existsSync(file)) return readFileSync(file, "utf8").trim();
  const secret = randomBytes(32).toString("hex");
  writeFileSync(file, secret + "\n");
  return secret;
}

const spaceCard = `---
title: GIFLY Worker
emoji: 🎬
colorFrom: purple
colorTo: pink
sdk: docker
app_port: 8787
pinned: false
---

Video download worker for GIFLY (yt-dlp + ffmpeg). API only.
`;

async function setSecret(repo, accessToken, key, value) {
  const res = await fetch(`https://huggingface.co/api/spaces/${repo}/secrets`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ key, value }),
  });
  if (!res.ok) throw new Error(`Could not set ${key}: HTTP ${res.status} ${await res.text()}`);
}

async function main() {
  const accessToken = readToken();
  const me = await whoAmI({ accessToken });
  const repoName = `${me.name}/${SPACE_NAME}`;
  const repo = { type: "space", name: repoName };
  console.log(`Signed in as ${me.name}. Space: ${repoName}`);

  if (!(await repoExists({ repo, accessToken }))) {
    await createRepo({ repo, accessToken, sdk: "docker", private: false });
    console.log("Created the Space.");
  }

  await setSecret(repoName, accessToken, "WORKER_SECRET", workerSecret());
  if (process.env.ALLOWED_ORIGIN) await setSecret(repoName, accessToken, "ALLOWED_ORIGIN", process.env.ALLOWED_ORIGIN);
  console.log("Secrets set.");

  const files = [
    { path: "README.md", content: new Blob([spaceCard]) },
    ...["Dockerfile", "package.json", "package-lock.json"].map((name) => ({
      path: name,
      content: new Blob([readFileSync(join(workerDir, name))]),
    })),
    ...readdirSync(join(workerDir, "src"))
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
      .map((name) => ({ path: `src/${name}`, content: new Blob([readFileSync(join(workerDir, "src", name))]) })),
  ];
  await uploadFiles({ repo, accessToken, files, commitTitle: "Deploy GIFLY worker" });
  console.log(`Uploaded ${files.length} files. Hugging Face is now building the Docker image.`);

  const info = await fetch(`https://huggingface.co/api/spaces/${repoName}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  }).then((r) => r.json());
  const host = info.subdomain
    ? `https://${info.subdomain}.hf.space`
    : `https://${repoName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.hf.space`;
  writeFileSync(join(root, ".worker-url"), host + "\n");
  console.log(`\nSpace page: https://huggingface.co/spaces/${repoName}`);
  console.log(`WORKER_URL: ${host}`);
  console.log("WORKER_SECRET: saved in the .worker-secret file (copy it into Vercel).");
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
