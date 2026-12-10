import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import * as vscode from "vscode";
import { activate as activateThemer, deactivate } from "../src/extension";
import { ThemerApi } from "../src/extension/api";
import { PreviewAdapter, ThemeSettings, previewScope } from "../src/extension/preview";
import { createVscodePreviewAdapter } from "../src/extension/vscode-adapter";
import { getDefaultParameters } from "../src/model";
import { references } from "../src/shared/reference";
import { AppState, ThemeDraft, ThemeMode, previewThemeNames } from "../src/shared/types";
import { getDefaultSyntaxParameters } from "../src/syntax";
import { themeColors } from "../src/theme";

export { deactivate };

function defaults(mode: ThemeMode): ThemeDraft {
  return { parameters: getDefaultParameters(references[mode]), syntaxParameters: getDefaultSyntaxParameters(references[mode]) };
}

function appliedDraft(mode: ThemeMode): ThemeDraft {
  const baseline = defaults(mode);
  return {
    parameters: {
      ...baseline.parameters, accent: mode === "dark" ? "#27934d" : "#8044aa",
      surfaceSpread: 1.4, accentActiveItems: true
    },
    syntaxParameters: {
      ...baseline.syntaxParameters, blue: mode === "dark" ? "#a75287" : "#306c82",
      paletteMode: "anchored", chromaMode: "off"
    }
  };
}

async function waitFor(predicate: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 20_000;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}.`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

function assertControls(state: AppState, draft: ThemeDraft): void {
  assert.deepEqual(state.parameters, draft.parameters, `The UI controls must use the selected inputs. ${state.status}`);
  assert.deepEqual(state.syntax.parameters, draft.syntaxParameters, `The syntax controls must use the selected inputs. ${state.status}`);
}

function assertPreviews(state: AppState, saved: ThemeSettings): void {
  assert.deepEqual(saved.colors?.[previewScope], themeColors(state.palette, state.syntax.palette, state.syntax.brackets));
  assert.deepEqual(saved.tokens?.[previewScope], { textMateRules: state.syntax.palette.tokenColors });
  assert.deepEqual(saved.semanticTokens?.[previewScope], {
    enabled: state.syntax.palette.semanticHighlighting, rules: state.syntax.palette.semanticTokenColors
  });
}

async function writeSettings(adapter: PreviewAdapter, settings: ThemeSettings): Promise<void> {
  await adapter.writeColors(settings.colors);
  await adapter.writeTokens(settings.tokens);
  await adapter.writeSemanticTokens(settings.semanticTokens);
  await adapter.writeBracketColorization(settings.bracketColorization);
  await adapter.writeTheme(settings.theme);
}

async function run(context: vscode.ExtensionContext, api: ThemerApi, phase: string | undefined): Promise<void> {
  const testing = api.testing;
  assert.ok(testing);
  const user = createVscodePreviewAdapter(context, "user");
  const workspace = createVscodePreviewAdapter(context);
  const open = async () => {
    await vscode.commands.executeCommand("themer.open");
    await waitFor(testing.ready, "the builder's webview handshake");
  };
  const close = async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
    await waitFor(() => !testing.ready(), "the builder to close");
  };

  if (phase === "apply") {
    await open();
    for (const [mode, adapter] of [["dark", user], ["light", workspace]] as const) {
      const draft = appliedDraft(mode);
      await testing.setParameters(draft.parameters);
      await testing.setSyntaxParameters(draft.syntaxParameters);
      await testing.applyTheme(adapter.target);
      const applied = adapter.read();
      assert.equal(applied.theme, previewThemeNames[mode]);
      assertPreviews(api.getState(), applied);
    }
    await close();
    return;
  }

  assert.equal(phase, "reopen", "Expected the reopen test phase.");
  const activeTheme = () => vscode.workspace.getConfiguration("workbench").get("colorTheme");
  const waitForTheme = (name: string, kind: vscode.ColorThemeKind) =>
    waitFor(() => activeTheme() === name && vscode.window.activeColorTheme.kind === kind, name);
  const settings = () => ({ user: user.read(), workspace: workspace.read(), theme: activeTheme(), kind: vscode.window.activeColorTheme.kind });
  const openUnchanged = async () => {
    const before = settings();
    const changes: string[] = [];
    const listener = vscode.workspace.onDidChangeConfiguration((event) => {
      for (const key of ["workbench.colorTheme", "workbench.colorCustomizations", "editor.tokenColorCustomizations",
        "editor.semanticTokenColorCustomizations", "editor.bracketPairColorization.enabled"]) {
        if (event.affectsConfiguration(key)) changes.push(key);
      }
    });
    try {
      await open();
      assert.deepEqual(settings(), before, "Opening must not change settings or the active theme.");
      assert.deepEqual(changes, [], "Opening must not write theme, UI, syntax, or bracket settings.");
      const state = api.getState();
      assert.equal(state.livePreview, false);
      return state;
    } finally {
      listener.dispose();
    }
  };

  const saved = settings();
  assert.equal(saved.user.theme, previewThemeNames.dark);
  assert.equal(saved.workspace.theme, previewThemeNames.light);
  await waitForTheme(previewThemeNames.light, vscode.ColorThemeKind.Light);
  const restoredWorkspace = await openUnchanged();
  assertControls(restoredWorkspace, appliedDraft("light"));
  assertPreviews(restoredWorkspace, saved.workspace);

  const unsaved = {
    parameters: { ...restoredWorkspace.parameters, accent: "#b04b67" },
    syntaxParameters: restoredWorkspace.syntax.parameters
  };
  await testing.setParameters(unsaved.parameters);
  await close();
  assertControls(await openUnchanged(), unsaved);
  await close();

  await writeSettings(workspace, { theme: undefined, colors: undefined });
  await waitForTheme(previewThemeNames.dark, vscode.ColorThemeKind.Dark);
  const restoredUser = await openUnchanged();
  assertControls(restoredUser, appliedDraft("dark"));
  assertPreviews(restoredUser, saved.user);
  assert.doesNotMatch(restoredUser.status, /Other VS Code customizations/);
  await close();

  await workspace.writeColors({ [`[${previewThemeNames.dark}]`]: { "button.background": "#aabbcc" } });
  const overridden = await openUnchanged();
  assertControls(overridden, appliedDraft("dark"));
  assert.match(overridden.status, /VS Code customizations.*appearance/i);
  await close();
  await workspace.writeColors(undefined);

  await user.writeTokens({ [previewScope]: { textMateRules: [] } });
  const changed = await openUnchanged();
  assertControls(changed, defaults("dark"));
  assert.match(changed.status, /no longer match/);
  await close();

  // Copy the generated settings without a recipe, as with an older save or settings transfer.
  await writeSettings(user, saved.workspace);
  await waitForTheme(previewThemeNames.light, vscode.ColorThemeKind.Light);
  const older = await openUnchanged();
  assertControls(older, defaults("light"));
  assert.match(older.status, /No saved editable inputs/);
  await close();

  await writeSettings(user, saved.user);
  await waitForTheme(previewThemeNames.dark, vscode.ColorThemeKind.Dark);
  await workspace.writeTheme("Light 2026");
  await waitForTheme("Light 2026", vscode.ColorThemeKind.Light);
  assertControls(await openUnchanged(), defaults("dark"));
  await close();
}

export async function activate(context: vscode.ExtensionContext): Promise<ThemerApi> {
  const result = process.env.THEMER_APPLIED_THEME_TEST_RESULT;
  if (!result) throw new Error("The applied-theme test result path is required.");
  // Only enable the test methods in this temporary development extension.
  const testContext: vscode.ExtensionContext = Object.create(context, { extensionMode: { value: vscode.ExtensionMode.Test } });
  const api = await activateThemer(testContext);
  setImmediate(() => {
    void run(testContext, api, process.env.THEMER_APPLIED_THEME_TEST_PHASE).then(
      () => writeFile(result, "passed"),
      (error: unknown) => writeFile(result, error instanceof Error ? error.stack ?? error.message : String(error))
    ).then(() => vscode.commands.executeCommand("workbench.action.quit")).catch((error: unknown) => {
      console.error("Applied-theme test runner failed:", error);
    });
  });
  return api;
}
