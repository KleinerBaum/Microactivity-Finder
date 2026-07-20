import { readFile, unlink } from "node:fs/promises";
import path from "node:path";

const lockPath = path.resolve(process.cwd(), ".vinext", "dev", "lock.json");
const expectedParent = path.resolve(process.cwd(), ".vinext", "dev");

if (path.dirname(lockPath) !== expectedParent) {
  throw new Error("Refusing to inspect a Vinext lock outside the workspace.");
}

try {
  const lock = JSON.parse(await readFile(lockPath, "utf8")) as {
    appUrl?: unknown;
    cwd?: unknown;
  };
  const url = new URL(typeof lock.appUrl === "string" ? lock.appUrl : "");
  const localHost = url.hostname === "127.0.0.1" || url.hostname === "localhost";
  const sameWorkspace =
    typeof lock.cwd === "string" && path.resolve(lock.cwd) === process.cwd();

  if (!localHost || !sameWorkspace) {
    throw new Error("Refusing to remove an unexpected Vinext lock.");
  }

  let reachable = false;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
    reachable = response.ok;
  } catch {
    // An unreachable recorded local server makes this generated lock stale.
  }

  if (!reachable) {
    await unlink(lockPath);
    process.stdout.write("Removed stale local Vinext test lock.\n");
  }
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}
