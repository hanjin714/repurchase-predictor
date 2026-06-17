import { createWriteStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { spawn } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const extensionDir = join(root, "extension");
const output = join(root, "commerce-claw-extension.zip");

const files = [];
await collect(extensionDir);

const zip = spawn("zip", ["-r", output, ...files.map((file) => relative(extensionDir, file))], {
  cwd: extensionDir,
  stdio: "inherit"
});

zip.on("exit", (code) => {
  if (code === 0) {
    createWriteStream(output, { flags: "a" }).end();
    console.log(`Packed ${output}`);
  }
  process.exit(code ?? 0);
});

async function collect(dir) {
  for (const entry of await readdir(dir)) {
    const path = join(dir, entry);
    const info = await stat(path);
    if (info.isDirectory()) {
      await collect(path);
    } else {
      files.push(path);
    }
  }
}
