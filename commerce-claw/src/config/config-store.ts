import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

export type ModelProvider = "openai" | "anthropic" | "openai-compatible" | "local";

export type CommerceClawConfig = {
  gateway: {
    host: string;
    port: number;
    token: string;
  };
  model?: {
    provider: ModelProvider;
    model: string;
    apiKeyEnv: string;
    baseUrl?: string;
  };
  browser: {
    extensionId?: string;
    allowedOrigins: string[];
  };
  storage: {
    mode: "local";
    path: string;
  };
};

const CONFIG_DIR = join(homedir(), ".commerce-claw");
const CONFIG_PATH = join(CONFIG_DIR, "config.json");

export function defaultConfig(): CommerceClawConfig {
  return {
    gateway: {
      host: "127.0.0.1",
      port: 8731,
      token: createToken()
    },
    browser: {
      allowedOrigins: [
        "https://admin.shopify.com/*",
        "https://*.myshopify.com/*",
        "https://*.youzan.com/*",
        "https://*.woocommerce.com/*",
        "https://*/*"
      ]
    },
    storage: {
      mode: "local",
      path: join(CONFIG_DIR, "memory")
    }
  };
}

export async function loadConfig(): Promise<CommerceClawConfig> {
  if (!existsSync(CONFIG_PATH)) {
    const config = defaultConfig();
    await saveConfig(config);
    return config;
  }

  const raw = await readFile(CONFIG_PATH, "utf8");
  return JSON.parse(raw) as CommerceClawConfig;
}

export async function saveConfig(config: CommerceClawConfig): Promise<void> {
  await mkdir(CONFIG_DIR, { recursive: true });
  await mkdir(config.storage.path, { recursive: true });
  await writeFile(CONFIG_PATH, `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

export function getConfigPath(): string {
  return CONFIG_PATH;
}

function createToken(): string {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}
