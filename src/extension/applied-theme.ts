import { isDeepStrictEqual } from "node:util";
import * as vscode from "vscode";
import { reference, references } from "../shared/reference";
import { ThemeDraft, ThemeMode, ThemeSettingsTarget, previewThemeNames, themeModes } from "../shared/types";
import { isRecord, parseParameters, parseSyntaxParameters, requireRecord } from "../shared/validation";
import { getSyntaxModel } from "../syntax";
import { generateTheme, managedThemeColorIds, themeColors } from "../theme";
import { ColorCustomizations, PreviewAdapter, previewScope } from "./preview";

const appliedDraftKey = "themer.appliedDraft.v1";

export interface AppliedThemeBasis {
  mode: ThemeMode;
  target?: ThemeSettingsTarget;
  draft?: ThemeDraft;
}

function draftStorage(context: vscode.ExtensionContext, target: ThemeSettingsTarget): vscode.Memento {
  return target === "workspace" ? context.workspaceState : context.globalState;
}

export async function saveAppliedDraft(
  context: vscode.ExtensionContext, target: ThemeSettingsTarget, draft: ThemeDraft
): Promise<void> {
  await draftStorage(context, target).update(appliedDraftKey, draft);
}

function hasOtherCustomizations(root: ColorCustomizations | undefined, generated: ColorCustomizations, theme: string): boolean {
  return !isDeepStrictEqual(root?.[previewScope], generated) || Object.keys(root ?? {}).some((key) =>
    key !== previewScope && (!key.startsWith("[") || key.includes(`[${theme}]`) || key.includes("*"))
  );
}

export function readAppliedDraft(
  context: vscode.ExtensionContext, adapters: Record<ThemeSettingsTarget, PreviewAdapter>
): AppliedThemeBasis & { notice?: string } {
  const workbench = vscode.workspace.getConfiguration("workbench");
  const theme = workbench.get<string>("colorTheme");
  const mode = themeModes.find((mode) => previewThemeNames[mode] === theme);
  if (!mode || theme === undefined) return { mode: reference.theme.type };

  const target = workbench.inspect("colorTheme")?.workspaceValue !== undefined ? "workspace" : "user";
  const scope = target === "workspace" ? "Workspace" : "User";
  const missing = { mode, target, notice: `No saved editable inputs for ${theme} in ${scope} settings.` } as const;
  const stored = draftStorage(context, target).get<unknown>(appliedDraftKey);
  if (stored === undefined) return missing;

  let draft: ThemeDraft;
  let generated: ReturnType<typeof generateTheme>;
  try {
    const record = requireRecord(stored, "Applied theme draft");
    const parameters = parseParameters(record.parameters);
    if (parameters.mode !== mode) return missing;
    draft = { parameters, syntaxParameters: parseSyntaxParameters(record.syntaxParameters) };
    const baseline = references[mode];
    generated = generateTheme(baseline, draft.parameters, draft.syntaxParameters, getSyntaxModel(baseline));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { mode, target, notice: `The saved editable inputs for ${theme} could not be loaded: ${detail}` };
  }

  const colors = themeColors(generated.palette, generated.syntax.palette, generated.syntax.brackets);
  const tokens = { textMateRules: generated.syntax.palette.tokenColors };
  const semanticTokens = { enabled: generated.syntax.palette.semanticHighlighting, rules: generated.syntax.palette.semanticTokenColors };
  const settings = adapters[target].read();
  const savedColors = settings.colors?.[previewScope];
  const savedTokens = settings.tokens?.[previewScope];
  const savedSemantic = settings.semanticTokens?.[previewScope];
  if (settings.theme !== theme || !isRecord(savedColors) || !isRecord(savedTokens) || !isRecord(savedSemantic) ||
      !isDeepStrictEqual(Object.fromEntries(Object.entries(savedColors).filter(([id]) => managedThemeColorIds.has(id))), colors) ||
      !isDeepStrictEqual(savedTokens.textMateRules, tokens.textMateRules) ||
      savedSemantic.enabled !== semanticTokens.enabled || !isDeepStrictEqual(savedSemantic.rules, semanticTokens.rules)) {
    return { mode, target, notice: `The saved editable inputs no longer match ${theme} in ${scope} settings.` };
  }

  const editor = vscode.workspace.getConfiguration("editor");
  const overrides = hasOtherCustomizations(workbench.get("colorCustomizations"), colors, theme) ||
    hasOtherCustomizations(editor.get("tokenColorCustomizations"), tokens, theme) ||
    hasOtherCustomizations(editor.get("semanticTokenColorCustomizations"), semanticTokens, theme) ||
    editor.get("bracketPairColorization.enabled") !== true;
  return {
    mode, target, draft,
    ...(overrides ? { notice: "Other VS Code customizations may make the active appearance differ from these previews." } : {})
  };
}
