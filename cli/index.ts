#!/usr/bin/env node
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getConfigPath, loadConfig, saveConfig, type ModelProvider } from "../src/config/config-store.js";

const command = process.argv[2] ?? "help";
const args = process.argv.slice(3);

switch (command) {
  case "init":
    await init();
    break;
  case "config":
    await configure(args);
    break;
  case "browser":
    await browser(args);
    break;
  case "start":
    await startGateway();
    break;
  case "status":
    await status();
    break;
  default:
    printHelp();
}

async function init() {
  const config = await loadConfig();
  await saveConfig(config);
  console.log("Commerce Claw initialized.");
  console.log(`Config: ${getConfigPath()}`);
  console.log(`Gateway: http://${config.gateway.host}:${config.gateway.port}`);
}

async function configure(input: string[]) {
  const subject = input[0];
  if (subject !== "model") {
    console.log("Usage: commerce-claw config model --provider openai --model gpt-4.1 --api-key-env OPENAI_API_KEY");
    return;
  }

  const config = await loadConfig();
  const provider = readFlag(input, "--provider", "openai") as ModelProvider;
  const model = readFlag(input, "--model", "gpt-4.1");
  const apiKeyEnv = readFlag(input, "--api-key-env", "OPENAI_API_KEY");
  const baseUrl = readFlag(input, "--base-url", "");

  config.model = {
    provider,
    model,
    apiKeyEnv,
    ...(baseUrl ? { baseUrl } : {})
  };
  await saveConfig(config);

  console.log("Model configuration saved.");
  console.log(`${provider} · ${model} · env:${apiKeyEnv}`);
}

async function browser(input: string[]) {
  const action = input[0];
  const extensionPath = resolve(dirname(fileURLToPath(import.meta.url)), "../extension");

  if (action === "install") {
    console.log("Install the Chrome extension manually for now:");
    console.log("1. Open chrome://extensions/");
    console.log("2. Enable Developer mode");
    console.log("3. Click Load unpacked");
    console.log(`4. Select: ${extensionPath}`);
    return;
  }

  console.log(`Extension path: ${extensionPath}`);
}

async function startGateway() {
  const serverPath = resolve(dirname(fileURLToPath(import.meta.url)), "../gateway/server.ts");
  const child = spawn(process.execPath, ["--import", "tsx", serverPath], {
    stdio: "inherit"
  });

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

async function status() {
  const config = await loadConfig();
  const url = `http://${config.gateway.host}:${config.gateway.port}/health`;
  try {
    const res = await fetch(url, { headers: { "x-commerce-claw-token": config.gateway.token } });
    console.log(await res.text());
  } catch {
    console.log(`Gateway is not reachable at ${url}`);
  }
}

function readFlag(input: string[], flag: string, fallback: string): string {
  const index = input.indexOf(flag);
  if (index === -1) return fallback;
  return input[index + 1] ?? fallback;
}

function printHelp() {
  console.log(`Commerce Claw

Usage:
  commerce-claw init
  commerce-claw config model --provider openai --model gpt-4.1 --api-key-env OPENAI_API_KEY
  commerce-claw browser install
  commerce-claw start
  commerce-claw status
`);
}
