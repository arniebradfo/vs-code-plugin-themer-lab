import { execFile } from "node:child_process";
import { build } from "esbuild";
import { access, copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseArgs, promisify } from "node:util";
import { runTests } from "@vscode/test-electron";

const launchEditor = promisify(execFile);

async function main(): Promise<void> {
  const { values } = parseArgs({ options: {
    vscode: { type: "string" },
    "empty-window": { type: "boolean", default: false },
    "applied-reload-only": { type: "boolean", default: false }
  } });
  if (values["empty-window"] && values["applied-reload-only"]) {
    throw new Error("The applied-theme precedence test needs a workspace, not --empty-window.");
  }
  const executable = values.vscode ?? process.env.VSCODE_EXECUTABLE_PATH;
  if (!executable) {
    throw new Error("Set VSCODE_EXECUTABLE_PATH or pass --vscode with an existing Code.exe. This test does not download or install VS Code.");
  }
  await access(executable);
  const root = path.resolve(__dirname, "..");
  const buildHost = (entryPoint: string, outfile: string) => build({
    absWorkingDir: root,
    entryPoints: [entryPoint],
    outfile,
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    external: ["vscode"]
  });
  // macOS main-process IPC sockets include the profile path and allow only 103 bytes.
  const temporary = await mkdtemp(path.join(os.tmpdir(), "th-"));
  const profile = path.join(temporary, "p");
  const workspace = path.join(temporary, "workspace");
  const extensions = path.join(temporary, "extensions");
  await Promise.all([
    mkdir(path.join(profile, "User"), { recursive: true }),
    mkdir(workspace),
    mkdir(extensions)
  ]);
  await writeFile(path.join(profile, "User", "settings.json"), JSON.stringify({
    "telemetry.telemetryLevel": "off",
    "extensions.autoCheckUpdates": false,
    "extensions.autoUpdate": false,
    "update.mode": "none",
    "workbench.startupEditor": "none",
    "workbench.colorTheme": "Dark 2026",
    "security.workspace.trust.enabled": false,
    "window.restoreWindows": "none",
    "chat.disableAIFeatures": true
  }, null, 2));
  try {
    console.log("Launching an isolated VS Code profile and temporary workspace. Current editor settings are not used.");
    const launchArgs = [
      ...(values["empty-window"] ? [] : [workspace]),
      `--user-data-dir=${profile}`,
      `--extensions-dir=${extensions}`,
      "--new-window",
      "--skip-welcome",
      "--skip-release-notes",
      "--disable-workspace-trust",
      "--disable-telemetry",
      "--disable-updates",
      "--disable-gpu"
    ];
    if (!values["applied-reload-only"]) {
      const tests = path.join(root, "dist", "extension-host.test.cjs");
      await buildHost("test/extension-host.ts", tests);
      await runTests({
        vscodeExecutablePath: executable,
        extensionDevelopmentPath: root,
        extensionTestsPath: tests,
        reuseMachineInstall: false,
        extensionTestsEnv: { ELECTRON_RUN_AS_NODE: undefined, THEMER_EMPTY_WINDOW: values["empty-window"] ? "1" : "0" },
        launchArgs
      });
    }

    if (!values["empty-window"]) {
      // --extensionTestsPath disables durable Memento storage, so launch a temporary development extension.
      const extension = path.join(temporary, "themer");
      const dist = path.join(extension, "dist");
      await mkdir(dist, { recursive: true });
      await Promise.all([
        copyFile(path.join(root, "package.json"), path.join(extension, "package.json")),
        cp(path.join(root, "themes"), path.join(extension, "themes"), { recursive: true }),
        copyFile(path.join(root, "dist", "webview.css"), path.join(dist, "webview.css")),
        copyFile(path.join(root, "dist", "webview.js"), path.join(dist, "webview.js")),
        buildHost("test/applied-theme-host.ts", path.join(dist, "extension.cjs"))
      ]);
      const result = path.join(temporary, "applied-theme-result");
      for (const phase of ["apply", "reopen"]) {
        await writeFile(result, "The test did not report a result.");
        await launchEditor(executable, [`--extensionDevelopmentPath=${extension}`, "--disable-extensions", ...launchArgs], {
          timeout: 120_000,
          env: {
            ...process.env,
            ELECTRON_RUN_AS_NODE: undefined,
            THEMER_APPLIED_THEME_TEST_PHASE: phase,
            THEMER_APPLIED_THEME_TEST_RESULT: result
          }
        });
        const status = await readFile(result, "utf8");
        if (status !== "passed") throw new Error(`Applied theme ${phase}:\n${status}`);
      }
      console.log("PASS reload restores applied UI and syntax controls/previews with Workspace precedence and User fallback; open is read-only");
    }
  } finally {
    await rm(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exitCode = 1;
});
