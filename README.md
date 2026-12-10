# Themer Lab: Live Theme Builder

**A complete theme from a few colors.**

Create your own VS Code color theme without editing hundreds of color settings.
Choose a background, text color, and accent. Themer Lab builds coordinated UI
and syntax colors, with previews that update as you work.

**Themer Lab is experimental.** Install it from the
[VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=arniebradfo.themer-lab).

## Features

- **A few colors, a complete look.** Generate matching surfaces, buttons,
  borders, selections, and hover states from a small set of inputs.
- **Dark and Light starting points.** Build either style and keep separate
  drafts while you switch between them.
- **Immediate component previews.** See buttons, inputs, navigation, code,
  notifications, and diffs together in the panel.
- **Optional live preview.** Try your changes across the real workbench and
  editor, then keep them or restore your previous settings.
- **Flexible syntax colors.** Follow your UI accent, build a palette from one
  anchor, or edit the syntax seeds yourself.
- **Extra control when you need it.** Adjust severity and file-change colors,
  tinted overlays, active-item accents, bracket colors, and status-bar styling.
- **Save or export.** Apply to User or Workspace settings, or export a
  standalone VS Code color-theme JSON file.

## See it in action

### Dark

![Themer Lab's Dark theme builder beside a TypeScript sample with Live Preview enabled.](assets/screenshots/dark.png)

### Light

![Themer Lab's Light theme builder beside a TypeScript sample with Live Preview enabled.](assets/screenshots/light.png)

## Get started

Requires **VS Code 1.143.0 or later**.

1. Search for **Themer Lab** in Extensions and select **Install**. For a
   downloaded `.vsix`, run **Extensions: Install from VSIX...** from the
   Command Palette.
2. Open the Command Palette and run **Themer Lab: Open Theme Builder**.
3. Choose **Dark** or **Light**.
4. Pick your background, Primary foreground, and Interaction accent colors.
   The component preview updates immediately.
5. Adjust the UI and syntax controls until you like the result.
6. To try the whole editor, turn on **Live Preview** and accept the confirmation.
7. Choose **Save User** for User settings or **Save Workspace** for the current
   workspace.

The installed themes are **Themer Lab Dark** and **Themer Lab Light**. These are
the same themes used when saving and previewing, not extra preview-only themes.

## Shape the UI

Start with the three main colors, then use these controls to refine the result:

| Control | What it changes |
| --- | --- |
| Background | The editor canvas and related surfaces. |
| Primary foreground | Main UI text and the starting point for automatic syntax brightness. |
| Interaction accent | Buttons, links, focus colors, and the automatic syntax palette. |
| Surface separation | How strongly background layers stand apart. |
| Muted text contrast | The strength of secondary text. |
| Border definition | How visible neutral borders are. |
| Overlay opacity | The strength of selections and other translucent colors. |

Under **Advanced**, choose independent **Info**, **Warning**, **Error**,
**Added**, **Deleted**, and **Modified** colors. Info can follow the accent or
foreground, or use a custom color. Editing its color automatically selects
Custom.

Under **Personality**, four optional switches add finishing touches:

- **Accent active items:** color active tabs, activity icons, panel titles, and
  selected items with your accent.
- **Tint overlays:** add a coordinated accent tint to selections and hover
  fills, with a quieter tint on scrollbars.
- **Monochrome brackets:** use the Neutral syntax color for all bracket levels.
- **Stateful status bar:** use coordinated colors for normal, debugging, and
  no-folder states.

Hover, focus, or click an info icon for help with a control.

## Choose your syntax colors

The **Syntax** selector gives you three ways to build a palette:

| Mode | How it works |
| --- | --- |
| **Auto** | Coordinates the palette with your UI accent and text colors. |
| **Anchored** | Uses one chosen Anchor color to generate the six-color wheel. Neutral and Comments still follow UI text. |
| **Manual** | Exposes six color seeds, plus separate Neutral and Comments inputs. |

**Chroma** controls color intensity. **Lightness** controls brightness. Each
offers **Auto**, **Manual**, and **Off**. Manual reveals a slider; Off removes
that adjustment, not the colors themselves. These controls also apply when you
edit Manual syntax seeds.

Use the compact **Try the real editor** row to open TypeScript, JSON, or Python.
**All languages...** offers 24 sample types. Samples are opened, never executed.
Opening one does not turn on Live Preview.

To see changes in a real sample, enable **Live Preview**. Use **Reset syntax**
to restore syntax defaults without changing your UI controls. In Manual mode,
**Reset palette** restores the original seeds without resetting the separate
Chroma and Lightness controls.

## Preview, save, or cancel

| Action | Where changes go |
| --- | --- |
| Edit controls with Live Preview off | The panel only. Your active theme stays unchanged. |
| **Live Preview** | Temporary Workspace settings, after confirmation. |
| **Save User** | User settings for the current VS Code profile. |
| **Save Workspace** | Workspace settings only. |
| **Cancel**, or close the panel during preview | Restores settings owned by the preview while preserving external edits. |

The save toolbar is ordered **…**, **Cancel**, **Save Workspace**, **Save User**.
**Save User** is primary unless a saved Workspace theme takes precedence.
Opening a folder or turning on temporary Live Preview does not switch the
primary button. **Save Workspace** and Live Preview require an open folder or
workspace. **Save User**, the component gallery, and Export also work in an
empty window.

Saving ends Live Preview. Later edits stay in the panel until you preview or
save again. **Save User** restores temporary Workspace changes before saving.

**Workspace settings take precedence over User settings.** If the workspace
already sets its own theme or colors, it can override a User save. Themer Lab
preserves those settings and warns you. Choose **Save Workspace** if you want
to save the new look there. The three-dot menu contains only **Expert**, which
shows or hides the Baseline fidelity diagnostics without changing settings.

### Reopen an applied theme

Both Save buttons store the generated UI and syntax settings and, separately, the editable
inputs. When you open Themer Lab after a reload, it restores the inputs and
previews for the applied **Themer Lab Dark** or **Themer Lab Light** theme.
The Workspace theme selection wins when set; otherwise the User selection is
used. If another theme is selected, the builder starts with its Dark defaults.
Opening the panel does not change the active theme, write settings, or turn
on Live Preview.

Unsaved Dark and Light drafts stay in memory while the extension session runs.
Closing and reopening the panel keeps them if the applied starting point has
not changed. Only the last save at each scope is kept across reloads. The
editable inputs are local to the VS Code profile or workspace; copying or
syncing settings alone does not copy them.

Older applies saved colors and rules, not the inputs that generated them.
If the inputs are missing or no longer match the settings Themer Lab saved,
the builder explains why, shows defaults for the selected mode, and leaves
the active theme unchanged. Other VS Code customizations can affect the editor
without changing the restored inputs; the panel warns when it finds such
overrides. The builder does not import arbitrary theme settings.

### Recover an interrupted preview

If a preview or save was interrupted, use **Themer Lab: Restore Unfinished
Preview**. To reopen the available recovery choices, run **Themer Lab: Review
Unfinished Theme Settings**.

Themer Lab reports conflicting external edits instead of silently overwriting
them. Avoid editing the same theme settings from another window during preview.
The builder does not load a recipe from unfinished writes. Keeping an
interrupted preview preserves the appearance, but does not create missing
editable inputs.

## Export your theme

Choose **Export theme** next to the Themer Lab title. The JSON file includes UI,
syntax, and bracket colors for the selected Dark or Light mode.

Export does not install or publish a theme. To distribute it as an extension,
register the JSON in a theme extension's
[`contributes.themes`](https://code.visualstudio.com/api/references/contribution-points#contributes.themes).
Editor behavior settings, such as enabling bracket colorization, are not part
of a theme file.

## Good to know

- Themer Lab is experimental. It currently provides two themes, not a named
  theme library, preset collection, or arbitrary-theme importer.
- Contrast advisories help identify difficult color combinations. They do not
  guarantee that every UI state or syntax token meets accessibility targets.
- Native Git and problem decorations can take priority over active-item colors.
  Some languages need their normal language extension for semantic highlighting.
- High-contrast theme generation is not included.
- Older **Themer Lab Preview** and **Themer Lab Light Preview** selections are
  renamed automatically. Existing colors are copied to the new names, with the
  original scopes retained as backups. Pending recovery is handled first.

## Supported environments

The initial release targets local desktop VS Code on Windows, macOS, and Linux.
VS Code 1.143.0 is the minimum supported version. The extension is disabled in
Restricted Mode; only enable workspace trust for folders you trust.

Remote SSH, WSL, development containers, and browser-based VS Code are not
validated for this release. Automatic OS-theme switching can override the
selected theme. Avoid simultaneous theme-setting writes from multiple windows.

## For contributors

Building or changing the extension? Start with the
[developer guide](docs/development/README.md) for setup, isolated testing,
reference capture, packaging, and publishing prerequisites. The
[technical reference](docs/development/reference.md) retains the detailed color
model, syntax behavior, and recovery contracts.

## License

Themer Lab's original code is available under the [MIT License](LICENSE).
Third-party components retain their own licenses; see
[third-party notices](THIRD_PARTY_NOTICES.md) for terms and attributions.
