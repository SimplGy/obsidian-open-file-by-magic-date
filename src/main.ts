import { App, FileView, MarkdownView, Plugin, PluginSettingTab, Setting, TFile, moment } from 'obsidian';



// How many files are allowed to be configured?
const FILE_LIMIT = 10;

// iso weekday spec
const DAYS = {
	mon: 1,
	tue: 2,
	wed: 3,
	thu: 4,
	fri: 5,
	sat: 6,
	sun: 7,
}

const ICONS = [
	'🔮',
	'💎',
	'🍏',
	'🌼',
	'🍎',
	'💜',
	'🌀',
	'🐉',
	'⭐',
	'🚗',
]

interface MagicFileHotkeySettings {
	files: string[];
	useExistingPane: boolean;
}

function defaultSettings(): MagicFileHotkeySettings {
	return {
		files: [
			'journal/{YYYY-MM-DD}.md'
		],
		useExistingPane: true,
	};
}

// The `moment` that Obsidian exports is the moment.js library itself, so calling it returns the
// current date. Newer copies of `obsidian.d.ts` type it as the moment module namespace, which
// TypeScript reports as "not callable". Describe the small part of the API used here so the
// plugin keeps compiling against current typings without bundling a second copy of moment.
interface MomentDate {
	format(pattern: string): string;
	isoWeekday(): number;
	subtract(amount: number, unit: 'days'): MomentDate;
}

const currentMoment = moment as unknown as () => MomentDate;

// ---------------------------------------------------- Plugin Definition
export default class MagicFileHotkeyPlugin extends Plugin {

	settings: MagicFileHotkeySettings = defaultSettings();

	// Command IDs registered by the current settings, so stale ones can be removed.
	private registeredCommandIds: string[] = [];

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new SettingsTab(this.app, this));
		this.resetCommands();
	}

	async loadSettings() {
		const data = (await this.loadData()) as Partial<MagicFileHotkeySettings> | null;
		this.settings = { ...defaultSettings(), ...data };
	}

	// note: this is called ~every keystroke, so be aware
	async saveSettings() {
		await this.saveData(this.settings);
		// update the commands, which is what hotkeys are set against
		this.resetCommands();
	}

	resetCommands() {
		// Commands for files that are no longer configured should not linger in the command palette.
		// Hotkeys are stored against the command ID, so re-registering the same ID below keeps them.
		for (const id of this.registeredCommandIds) {
			this.removeCommand(id);
		}
		this.registeredCommandIds = [];

		for (let i = 0; i < FILE_LIMIT; i++) {
			const id = `open-file-${i}`; // should not change over time. app name automatically added to prefix
			const fileNameSpec = (this.settings.files[i] || '').trim();
			if (!fileNameSpec) continue;

			const egName = lockInDate(fileNameSpec);

			this.addCommand({
				id,
				name: `${i+1} ${ICONS[i]}  '${egName}'`,
				callback: () => {
					const fileName = lockInDate(fileNameSpec);
					this.openFile(fileName);
				},
			});
			this.registeredCommandIds.push(id);
		}
	}

	// Desired behavior: focus the tab if it's already open. Open a new tab if it's not.
	// This would be simple, except for one thing:
	// the file you want to open might ALREADY be open in another tab.
	// That's the reason for "iterateAllLeaves"
	openFile(fileName: string) {

		// See if there's a tab open with this file in it:
		let found = false;
		this.app.workspace.iterateAllLeaves((leaf) => {
			const view = leaf.view;
			const file: TFile | null = view instanceof FileView ? view.file : null;
			if (file?.path !== fileName) return;

			// revealLeaf() is async and only needs awaiting when the view is deferred
			void this.app.workspace.revealLeaf(leaf);
			if (view instanceof MarkdownView) {
				view.editor.focus();
			}
			found = true;
		});

		// Case: there isn't already a tab open with this file
		if (!found) {
			/*
				docs:
				https://docs.obsidian.md/Reference/TypeScript+API/Workspace/openLinkText
				openLinkText(
					linktext: string,
					sourcePath: string,
					newLeaf?: PaneType | boolean,
					openViewState?: OpenViewState
				)
			*/
			// `true` opens a new tab, creating the file if it doesn't exist
			void this.app.workspace.openLinkText(fileName, "", true);
		}
	}
}


// ---------------------------------------------------- Settings Tab
class SettingsTab extends PluginSettingTab {

	plugin: MagicFileHotkeyPlugin;

	constructor(app: App, plugin: MagicFileHotkeyPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display() {
		// limit number of files allowed
		if (this.plugin.settings.files.length > FILE_LIMIT) {
			this.plugin.settings.files = this.plugin.settings.files.slice(0, FILE_LIMIT);
			void this.plugin.saveSettings();
		}

		const { containerEl } = this;
		containerEl.empty();
		const className = String(this.plugin.manifest.name).toLowerCase().replace(/\s/g, '-');
		containerEl.addClass(className);
		new Setting(containerEl).setName(this.plugin.manifest.name).setHeading();

		const fileCount = this.plugin.settings.files.length || 1; // at least one, always.

		for (let i = 0; i < fileCount; i++) {
			this.renderSettingsRow(i);
		}

		if (this.plugin.settings.files.length < FILE_LIMIT) {
			new Setting(containerEl)
				.addButton((cb) => {
					cb
						.setTooltip('Add another file')
						.setIcon('plus')
						.onClick(() => this.onClickAdd());
				})
				.setClass('add-row');
		}

		new Setting(containerEl).setName('Tips').setHeading().setClass('margin-top');
		this.renderTips(containerEl);
	}

	onClickAdd() {
		this.plugin.settings.files.push(''); // new empty file spec
		void this.plugin.saveSettings();
		this.display();
	}

	// add an explanation, with more room than a setting description
	renderTips(containerEl: HTMLElement) {
		const descEl = containerEl.createDiv({ cls: 'setting-item-description info-tips' });
		descEl.createEl('p', { text: 'Use curly brackets to add date formats, e.g. "{YYYY-MM-DD}".' });
		const syntaxEl = descEl.createEl('p', { text: 'Any syntax from the ' });
		syntaxEl.createEl('a', {
			text: 'moment.js format reference',
			href: 'https://momentjs.com/docs/#/displaying/format/',
		});
		syntaxEl.appendText(' will work.');
		descEl.createEl('p', { text: 'Prefix a day of the week to anchor on the most recent one, e.g. "{mon:YYYY-MM-DD}" is the previous Monday.' });
		descEl.createEl('p', { text: "Include the '.md' extension in your filename if you use that." });
	}

	renderSettingsRow(idx: number) {
		const curVal = this.plugin.settings.files[idx] || '';

		const setting = new Setting(this.containerEl).setName(`${ICONS[idx]}  file:`);
		setting.controlEl.addClass('flex-kids-y');
		setting.controlEl.addClass('flex-start');

		// gets the computed path printed into it below, after the input
		let outputEl: HTMLElement | null = null;

		setting.addText((cb) => {
			cb
				.setPlaceholder("dir/{YYYY-MM-DD} file.md")
				.setValue(curVal)
				.onChange((value) => {
					this.onFileSettingChanged(idx, value);
					if (outputEl) renderValidation(this.app, value, outputEl);
				});
		});

		// add an element to print out the computed path
		outputEl = setting.controlEl.createDiv({ cls: 'setting-item-description magic-date-path' }); // small, muted

		// init the validation state
		renderValidation(this.app, curVal, outputEl);
	}

	// whenever the user types and changes the file spec setting
	onFileSettingChanged(idx: number, value: string) {
		this.plugin.settings.files[idx] = value;

		// remove any empty files and save:
		this.plugin.settings.files = this.plugin.settings.files.map(str => (str || '').trim()).filter(Boolean);
		void this.plugin.saveSettings();
	}

}


// For a given value, show how we parsed it and whether a matching file exists.
function renderValidation(app: App, value: string, outputEl: HTMLElement) {
	if (!value) {
		outputEl.innerText = '';
		outputEl.removeClass('magic-date-active');
		return;
	}

	// Tell user how/if we parsed it
	const parsedName = lockInDate(value);
	outputEl.innerText = `"${parsedName}"`;

	// Parser changed something, so date syntax is active (styled purple in styles.css)
	outputEl.toggleClass('magic-date-active', parsedName !== value);

	// Checkmark if it also matches an existing file
	// this is a little funny, I think because Obsidian can match filenames with and without directories
	if (exists(app, parsedName)) {
		outputEl.innerText = `"${parsedName}" ✅`;
	}
}

// convert the input format YYYY to the current date
function lockInDate(inputString: string): string {

	let str = inputString;

	// If there's a weekday prefix, send that to the preceding, matching day
	// send anything in curlies "{mon:...}" to moment.format for the preceeding monday
	// eg: `Weekly Notes/{mon:YYYY-MM-DD} week.md`
	str = str.replace(/{mon:(.*)}/g, (_match: string, captured: string) => getPreviousWeekday(DAYS.mon).format(captured));
	str = str.replace(/{tue:(.*)}/g, (_match: string, captured: string) => getPreviousWeekday(DAYS.tue).format(captured));
	str = str.replace(/{wed:(.*)}/g, (_match: string, captured: string) => getPreviousWeekday(DAYS.wed).format(captured));
	str = str.replace(/{thu:(.*)}/g, (_match: string, captured: string) => getPreviousWeekday(DAYS.thu).format(captured));
	str = str.replace(/{fri:(.*)}/g, (_match: string, captured: string) => getPreviousWeekday(DAYS.fri).format(captured));
	str = str.replace(/{sat:(.*)}/g, (_match: string, captured: string) => getPreviousWeekday(DAYS.sat).format(captured));
	str = str.replace(/{sun:(.*)}/g, (_match: string, captured: string) => getPreviousWeekday(DAYS.sun).format(captured));

	// send anything in curlies "{...}" to moment.format
	// eg: `Daily Notes/{YYYY-MM-DD}.md`
	// replace the entire match with a moment formatted version of the capture group
	str = str.replace(/{(.*)}/g, (_match: string, captured: string) => currentMoment().format(captured));

	return str;
}

// Get the date of the previous day of the week you'd like. (eg: the most recent Monday)
// isoWeekday: 1 for Monday, 7 for Sunday.
function getPreviousWeekday(day: number): MomentDate {
	const t = currentMoment();
	let guess = t.isoWeekday()
	let i = 0;

	while (day !== guess && i <= 7) {
		t.subtract(1, 'days');
		guess = t.isoWeekday();
		i++; // infinite loop blocker
	}
	return t;
}

// Check if a file exists. Takes the plugin's `app` instead of the global, which is deprecated.
function exists(app: App, filename: string) {
	const ref = app.metadataCache.getFirstLinkpathDest(filename, "");
	return ref != null;
}

