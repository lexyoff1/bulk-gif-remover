# BulkGifRemover

**Clean up your favorite GIFs without clicking them one by one.**

[![Equicord userplugin](https://img.shields.io/badge/Equicord-userplugin-5865F2?logo=discord&logoColor=white)](https://github.com/Equicord/Equicord)
[![Vencord compatible](https://img.shields.io/badge/Vencord-userplugin-ED4245?logo=vencord&logoColor=white)](https://github.com/Vendicated/Vencord)
[![License](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](../../pulls)

[Install](#install) · [Usage](#usage) · [How it works](#how-it-works) · [FAQ](#faq)

---

Discord lets you favorite GIFs, but only remove them one at a time. If you have hundreds, cleaning up takes forever.

This plugin adds a panel to its settings that shows every favorited GIF in a grid. Select the ones you don't want and remove them in one click, or wipe the whole list.

## Install

Drop the `BulkGifRemover` folder in your userplugins directory, rebuild, restart.

```bash
# from your Equicord/Vencord clone
cd src/userplugins
git clone https://github.com/lexy_off1/BulkGifRemover.git

# rebuild and restart
pnpm build
```

Then enable it in **Settings → Plugins → BulkGifRemover**. The panel lives in the plugin settings.

> Using Vencord instead of Equicord? Same steps. The plugin only touches APIs both forks share.

## Usage

| Button                | What it does                                              |
|-----------------------|-----------------------------------------------------------|
| **Select all**        | Selects every favorite GIF                                |
| **Clear selection**   | Deselects everything                                      |
| **Remove selected**   | Removes the selected GIFs (no confirmation, you can undo) |
| **Remove all**        | Removes every favorite GIF (asks for confirmation, you can undo) |
| **Undo last removal** | Puts the last removed batch back in your favorites        |
| **Empty history**     | Clears the undo history                                   |
| **Copy backup (JSON)**| Copies your favorites to the clipboard so you can restore them later |
| **Refresh**           | Re-reads the list from Discord                            |

Click a GIF to select or deselect it. Selected GIFs are dimmed and outlined in red.

## How it works

Favorite GIFs are stored in Discord's synced user settings (the `favoriteGifs` field of the frecency settings proto). BulkGifRemover:

1. Reads the current list from `UserSettingsProtoStore`.
2. Saves the GIFs about to be removed to a local undo history.
3. Removes the chosen URLs in a single `FrecencyUserSettingsActionCreators.updateAsync` call, so Discord syncs one update instead of hundreds.

## FAQ

**The list is empty or nothing gets removed.**
Discord renames internal modules from time to time. Open the console (Ctrl+Shift+I) and open an issue with the error message and your Equicord version.

**Can I undo a removal?**
Yes. Every removal is saved to an undo history (the last 20 removals, kept across restarts). Click **Undo last removal** as many times as you need. **Copy backup (JSON)** gives you an extra copy of your list.

**Does it sync across devices?**
Yes. Favorites are part of your account settings, so the removal syncs like any normal change.

**Does this violate the Terms of Service?**
Client mods do. This plugin only edits your own favorites list through the same setting the client uses.

## Credits

- [Equicord](https://github.com/Equicord/Equicord) / [Vencord](https://github.com/Vendicated/Vencord): the platform

## License

GPL-3.0. Add the full text as `LICENSE` (on GitHub: **Add file → Create new file → name it `LICENSE` → Choose a license template → GNU GPLv3**).
