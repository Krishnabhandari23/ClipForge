import { ChildProcess, spawn } from "node:child_process";
import { AppError } from "../utils/errors.js";

interface SpawnResult {
  stdout: string;
  stderr: string;
}

interface SpawnOptions {
  timeoutMs: number;
  cwd?: string;
  onStdout?: (line: string) => void;
  onStderr?: (line: string) => void;
  signalProcess?: (child: ChildProcess) => void;
}

export const runSpawn = async (
  command: string,
  args: string[],
  options: SpawnOptions
): Promise<SpawnResult> => {
  return await new Promise<SpawnResult>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      stdio: ["ignore", "pipe", "pipe"]
    });

    options.signalProcess?.(child);

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, options.timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      const value = chunk.toString();
      stdout += value;
      value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .forEach((line) => options.onStdout?.(line));
    });

    child.stderr.on("data", (chunk: Buffer) => {
      const value = chunk.toString();
      stderr += value;
      value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .forEach((line) => options.onStderr?.(line));
    });

    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(new AppError("process_spawn_failed", `Failed to start process: ${error.message}`, 500));
    });

    child.on("close", (code) => {
      clearTimeout(timeout);
      if (timedOut) {
        return reject(new AppError("process_timeout", "Processing timed out.", 408));
      }

      if (code !== 0) {
        return reject(new AppError("process_failed", "Process failed.", 500, { stderr, stdout }));
      }

      resolve({ stdout, stderr });
    });
  });
};
