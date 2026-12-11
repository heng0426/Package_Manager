import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const isWin = process.platform === "win32";
const tauriBin = path.join(
  rootDir,
  "node_modules",
  ".bin",
  isWin ? "tauri.cmd" : "tauri",
);

const args = process.argv.slice(2);
const env = {
  ...process.env,
  RUSTUP_TOOLCHAIN: "stable",
};

const child = spawn(tauriBin, args, {
  cwd: rootDir,
  stdio: "inherit",
  env,
  shell: isWin,
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
