# Obsidian - Open File by Magic Date

Plugin for [Obsidian](https://obsidian.md). Community page: [link](https://community.obsidian.md/plugins/obsidian-open-file-by-magic-date).

## Summary

A quick way to open files that match a date pattern.

If you're trying to open a "weekly note" file or something similar, you're in the right place. This plugin has some flexibility that I couldn't find elsewhere.

My use case: Open the note for "most recent monday". But, you can use it for any datestamped filename.

![screenshot](./magic-date-screenshot.png)

## Use Cases

- [x] Open a file by any date pattern you can think of -- eg: `{YYYY-MM-DD} foo.md`
- [x] Open files with a single keystroke
- [x] Support anchoring on arbitrary days of the week, like "most recent monday". eg: `weekly notes/{mon: YYYY-MM-DD} week.md`
- [x] Support multiple files. eg: `{MMMM} monthly note` and `{YYYY} yearly note`
- [ ] Support specifying a search query, then open the first file that matches the query

## Installing

1. Open settings -> Community plugins -> Turn off Restricted mode
1. Click "Browse" -> Search for "Open File by Magic Date"
1. Install it, then click "enable"

Requires Obsidian 1.7.2 or later.

## Technical Details

The key piece of code is here, where the input file pattern is parsed by `moment.js` either against today's date or a different one:

```js
// send anything in curlies "{mon:...}" to moment.format for the preceeding monday
// eg: `Weekly Notes/{mon:YYYY-MM-DD} week.md`
str = str.replace(/{mon:(.*)}/g, (match, captured) => priorMonday.format(captured));

// send anything in curlies "{...}" to moment.format
// eg: `Daily Notes/{YYYY-MM-DD}.md`
str = str.replace(/{(.*)}/g, (_match, captured) => now.format(captured));
```

## Developing

### Building

```
# npm install
npm run dev
```

(for auto refreshing) install `git clone https://github.com/pjeby/hot-reload.git` and turn it on

### Checking

```
npm run lint       # the same checks the community directory scanner runs
npm run typecheck
npm run build      # writes main.js
```

`npm run lint` runs the [obsidianmd ESLint plugin](https://github.com/obsidianmd/eslint-plugin), which
is what the community directory's scanner uses, so the findings it reports are the findings the
plugin's scorecard shows after a release.

### TODOs

- [x] Support multiple files, different hotkeys for each
- [x] when a filespec is removed, remove the associated hotkey command (`removeCommand`, needs 1.7.2)
- [ ] Adopt the declarative settings API (`getSettingDefinitions`) so settings show up in Obsidian 1.13+ settings search. Needs `minAppVersion` 1.13.0, or a dual implementation.
- [x] Fix: the hotkey does not rename correctly when you edit the path (requires Obsidian restart)
- [x] Fix: the hotkey does not stick around correctly when you edit the path (requires choosing a hotkey again after restart)
- [x] Detect when the file exists, to help people check their syntax easily. ([example implementation](https://github.com/SilentVoid13/Templater/commit/e4273b706465df012648b8a0163018f4925b5808) of file.exists from the templater plugin)


### Releasing

1. Update the version in `package.json` (only)
2. `npm run version` — bumps `manifest.json` and records the release in `versions.json`
3. `git push`

> The tag pushed by step 2 triggers `.github/workflows/release.yml`, which builds the plugin,
> attests `main.js`, `manifest.json` and `styles.css`, and opens a **draft** GitHub release.
>
> - verify the workflow is running [here](https://github.com/SimplGy/obsidian-open-file-by-magic-date/actions).
> - Verify [releases here](https://github.com/SimplGy/obsidian-open-file-by-magic-date/releases)

4. Edit the draft release, add notes, and press **Publish release**. Publishing is what makes the
   new version available on the Obsidian community directory. Nice!

## Thanks and credit

Originally forked and learned from [Hotkeys for specific files](https://github.com/Vinzent03/obsidian-hotkeys-for-specific-files). Thank you, [Vinzent03](https://github.com/Vinzent03).

## Similar Plugins

* [Homepage](https://github.com/mirnovov/obsidian-homepage) - open a specific note on startup
* [Hotkeys for starred files](https://github.com/Vinzent03/obsidian-shortcuts-for-starred-files)
* [Hotkeys for specific files](https://github.com/Vinzent03/obsidian-hotkeys-for-specific-files)