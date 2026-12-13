const ICONS = {
	min: '<path d="M5 12h14"/>',
	close: '<path d="M6 6l12 12M18 6 6 18"/>',
	check: '<path d="m5 12 5 5 9-10"/>',
	cross: '<path d="M7 7l10 10M17 7 7 17"/>',
	chevron: '<path d="m6 9 6 6 6-6"/>'
}

const TEXTS = {
	ru: {
		lead: "Ваш домашний сервер в одном приложении.",
		version: "Версия {version}",
		install: "Установить",
		update: "Обновить",
		more: "Параметры установки",
		folder: "Папка",
		change: "Изменить",
		pick: "Куда установить Shelly",
		space: "Нужно {needed}. Свободно {free}.",
		spaceShort: "Нужно {needed}.",
		noSpace: "Не хватает места: нужно {needed}, свободно {free}.",
		autostart: "Запускать при входе в Windows",
		autostartHint: "Shelly стартует в трее и держит связь с сервером.",
		shortcut: "Ярлык на рабочем столе",
		shortcutHint: "Можно удалить позже.",
		installing: "Устанавливаем Shelly",
		updating: "Обновляем Shelly",
		wait: "Это займёт меньше минуты.",
		copy: "Копируем файлы…",
		shortcuts: "Создаём ярлыки…",
		autostartStep: "Включаем автозапуск…",
		done: "Shelly установлен",
		doneHint: "Найти Shelly можно в меню «Пуск»{desktop}.",
		doneDesktop: " и на рабочем столе",
		launch: "Запустить Shelly",
		close: "Закрыть",
		failed: "Не получилось установить",
		retry: "Попробовать ещё раз",
		errors: {
			"not-writable": "Нет доступа к этой папке. Выберите папку в своей учётной записи — например, ту, что предложена по умолчанию.",
			"no-payload": "В этой сборке установщика нет самого Shelly. Скачайте установщик со страницы релизов.",
			"setup-failed": "Установка не завершилась (код {code}). Закройте Shelly, если он запущен, и попробуйте ещё раз.",
			unknown: "Что-то пошло не так: {text}"
		},
		units: ["Б", "КБ", "МБ", "ГБ", "ТБ"]
	},
	en: {
		lead: "Your home server in one app.",
		version: "Version {version}",
		install: "Install",
		update: "Update",
		more: "Install options",
		folder: "Folder",
		change: "Change",
		pick: "Where to install Shelly",
		space: "Needs {needed}. {free} free.",
		spaceShort: "Needs {needed}.",
		noSpace: "Not enough space: needs {needed}, {free} free.",
		autostart: "Start when I sign in to Windows",
		autostartHint: "Shelly starts in the tray and stays connected to the server.",
		shortcut: "Desktop shortcut",
		shortcutHint: "You can delete it later.",
		installing: "Installing Shelly",
		updating: "Updating Shelly",
		wait: "This takes less than a minute.",
		copy: "Copying files…",
		shortcuts: "Creating shortcuts…",
		autostartStep: "Turning on autostart…",
		done: "Shelly is installed",
		doneHint: "Find Shelly in the Start menu{desktop}.",
		doneDesktop: " and on the desktop",
		launch: "Open Shelly",
		close: "Close",
		failed: "Shelly could not be installed",
		retry: "Try again",
		errors: {
			"not-writable": "This folder is not writable. Pick a folder in your own account, like the one suggested by default.",
			"no-payload": "This installer build does not contain Shelly. Download the installer from the releases page.",
			"setup-failed": "The installation did not finish (code {code}). Close Shelly if it is running and try again.",
			unknown: "Something went wrong: {text}"
		},
		units: ["B", "KB", "MB", "GB", "TB"]
	}
}

const tauri = window.__TAURI__;
const invoke = (name, args) => tauri ? tauri.core.invoke(name, args) : Promise.reject(new Error("no tauri"));

const state = {
	language: "ru",
	path: "",
	version: "",
	neededBytes: 0,
	freeBytes: null,
	isInstalled: false,
	isMore: false,
	isAutostart: true,
	isShortcut: true,
	phase: "start",
	step: "copy",
	percent: 0,
	error: null
}

const FOLDER = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9.0497 2.00003C9.9807 1.99003 10.8498 2.42042 11.4198 3.15042L12.2997 4.32034C12.5797 4.67034 13.0001 4.87991 13.4501 4.87991H16.5194C20.2094 4.87991 22.0099 6.85066 21.9999 10.8907V15.7598C21.9999 19.6198 19.6199 22 15.7499 22H8.24013C4.39013 22 1.99989 19.62 1.99989 15.75V8.24026C1.99989 4.10037 3.8398 2.00014 7.46962 2.00003H9.0497ZM7.37001 13.7901C6.95005 13.7901 6.62008 14.1201 6.62001 14.5401C6.62001 14.9501 6.95001 15.2901 7.37001 15.2901H16.6298C17.0398 15.2901 17.37 14.9501 17.37 14.5401C17.3699 14.1201 17.0397 13.7901 16.6298 13.7901H7.37001Z"/></svg>';

const svg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
const escape = text => String(text).replace(/[&<>"]/g, letter => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[letter]);
const t = () => TEXTS[state.language];
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");

const sizeOf = bytes => {
	const units = t().units;
	let value = bytes;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit += 1;
	}
	const rounded = value >= 100 || unit === 0 ? Math.round(value) : Math.round(value * 10) / 10;
	return `${new Intl.NumberFormat(state.language).format(rounded)} ${units[unit]}`;
}

const isShort = () => state.freeBytes !== null && state.freeBytes < state.neededBytes;

const spaceHint = () => {
	const needed = sizeOf(state.neededBytes);
	if (state.freeBytes === null) return `<div class="path__hint">${escape(fill(t().spaceShort, { needed }))}</div>`;
	const free = sizeOf(state.freeBytes);
	return isShort()
		? `<div class="path__hint path__hint--bad">${escape(fill(t().noSpace, { needed, free }))}</div>`
		: `<div class="path__hint">${escape(fill(t().space, { needed, free }))}</div>`;
}

const option = (key, title, hint, isOn) => `<button type="button" class="option" data-toggle="${key}"><span class="option__text"><span class="option__title">${escape(title)}</span><span class="option__hint">${escape(hint)}</span></span><span class="switch${isOn ? " switch--on" : ""}"></span></button>`;

const startView = () => `
	<img class="logo--big" src="icon.png" alt="">
	<h2>Shelly</h2>
	<p class="lead">${escape(t().lead)}${state.version ? `<span class="version">${escape(fill(t().version, { version: state.version }))}</span>` : ""}</p>
	<div class="lang-pick"><div class="segments">
		<button type="button" class="segment${state.language === "ru" ? " segment--on" : ""}" data-language="ru">Русский</button>
		<button type="button" class="segment${state.language === "en" ? " segment--on" : ""}" data-language="en">English</button>
	</div></div>
	<button type="button" class="button button--primary button--wide" data-install ${isShort() ? "disabled" : ""}>${escape(state.isInstalled ? t().update : t().install)}</button>
	<div style="margin-top:12px"><button type="button" class="link${state.isMore ? " link--open" : ""}" data-more>${escape(t().more)} ${svg("chevron")}</button></div>
	<div class="more${state.isMore ? " more--open" : ""}"><div class="more__inner">
		<div class="label" style="margin-top:4px">${escape(t().folder)}</div>
		<div class="path">
			<div class="path__field" title="${escape(state.path)}">${FOLDER}<span>${escape(state.path)}</span></div>
			<button type="button" class="button" data-pick>${escape(t().change)}</button>
		</div>
		${spaceHint()}
		<div class="options">
			${option("isAutostart", t().autostart, t().autostartHint, state.isAutostart)}
			${option("isShortcut", t().shortcut, t().shortcutHint, state.isShortcut)}
		</div>
	</div></div>`;

const STEPS = ["copy", "shortcuts", "autostart", "done"];

const installingView = () => {
	const reached = STEPS.indexOf(state.step);
	const log = [
		reached >= 0 ? t().copy : null,
		reached >= 1 ? t().shortcuts : null,
		reached >= 2 && state.isAutostart ? t().autostartStep : null
	].filter(Boolean).map(text => `<span>${escape(text)}</span>`).join("");
	return `<div class="stage">
		<h2>${escape(state.isInstalled ? t().updating : t().installing)}</h2>
		<p class="lead">${escape(t().wait)}</p>
		<div class="progress"><i style="width:${state.percent}%"></i></div>
		<div class="log">${log}</div>
	</div>`;
}

const doneView = () => `<div class="stage">
	<div class="stage__head"><div class="done">${svg("check")}</div><h2>${escape(t().done)}</h2></div>
	<p class="lead">${escape(fill(t().doneHint, { desktop: state.isShortcut ? t().doneDesktop : "" }))}</p>
	<div class="actions">
		<button type="button" class="button button--primary button--wide" data-launch>${escape(t().launch)}</button>
		<button type="button" class="button button--wide" data-close>${escape(t().close)}</button>
	</div>
</div>`;

const errorText = () => {
	const raw = String(state.error ?? "");
	const [code, detail] = raw.split(":");
	const known = t().errors[code];
	return known ? fill(known, { code: detail ?? "?" }) : fill(t().errors.unknown, { text: raw });
}

const failedView = () => `<div class="stage">
	<div class="stage__head"><div class="done done--bad">${svg("cross")}</div><h2>${escape(t().failed)}</h2></div>
	<p class="lead">${escape(errorText())}</p>
	<div class="actions">
		<button type="button" class="button button--primary button--wide" data-retry>${escape(t().retry)}</button>
		<button type="button" class="button button--wide" data-close>${escape(t().close)}</button>
	</div>
</div>`;

const render = () => {
	document.documentElement.lang = state.language;
	const views = { start: startView, installing: installingView, done: doneView, failed: failedView }
	document.getElementById("body").innerHTML = `<div class="content">${views[state.phase]()}</div>`;
	fitWindow();
}

const BAR_HEIGHT = 36;
const WIDTH = 460;
const MIN_HEIGHT = 420;
const MAX_HEIGHT = 720;
const MORE_MS = 320;
let fitTimer = null;
let moreFrame = 0;

const easeOut = progress => 1 - Math.pow(1 - progress, 3);

const resizeTo = wanted => {
	const body = document.getElementById("body");
	body.classList.toggle("win__body--scroll", wanted > MAX_HEIGHT);
	if (!tauri) return;
	const height = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, Math.ceil(wanted)));
	void tauri.window.getCurrentWindow().setSize(new tauri.dpi.LogicalSize(WIDTH, height)).catch(() => undefined);
}

const chromeHeight = () => {
	const style = getComputedStyle(document.getElementById("body"));
	return BAR_HEIGHT + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
}

const fitWindow = () => {
	clearTimeout(fitTimer);
	fitTimer = setTimeout(() => {
		const content = document.getElementById("body").firstElementChild;
		if (content && !moreFrame) resizeTo(chromeHeight() + content.offsetHeight);
	}, 30);
}

const toggleMore = () => {
	const more = document.querySelector(".more");
	const link = document.querySelector("[data-more]");
	const content = document.getElementById("body").firstElementChild;
	if (!more || !link || !content) return;
	state.isMore = !state.isMore;
	link.classList.toggle("link--open", state.isMore);
	cancelAnimationFrame(moreFrame);
	const from = more.offsetHeight;
	const to = state.isMore ? more.scrollHeight : 0;
	const rest = chromeHeight() + content.offsetHeight - from;
	more.style.height = `${from}px`;
	more.classList.toggle("more--open", state.isMore);
	const started = performance.now();
	const step = now => {
		const progress = Math.min(1, (now - started) / MORE_MS);
		const height = from + (to - from) * easeOut(progress);
		more.style.height = `${height}px`;
		resizeTo(rest + height);
		if (progress < 1) {
			moreFrame = requestAnimationFrame(step);
			return;
		}
		moreFrame = 0;
		more.style.height = "";
	}
	moreFrame = requestAnimationFrame(step);
}

const refreshSpace = async () => {
	state.freeBytes = await invoke("setup_free_space", { path: state.path }).catch(() => null);
	render();
}

const install = async () => {
	state.phase = "installing";
	state.step = "copy";
	state.percent = 2;
	state.error = null;
	render();
	try {
		await invoke("setup_install", { choice: { path: state.path, language: state.language, isAutostart: state.isAutostart, isShortcut: state.isShortcut } });
		state.phase = "done";
	} catch (caught) {
		state.error = caught instanceof Error ? caught.message : caught;
		state.phase = "failed";
	}
	render();
}

document.addEventListener("click", async event => {
	const target = event.target.closest("button");
	if (!target) return;
	const window_ = tauri?.window.getCurrentWindow();
	if (target.matches("[data-minimize]")) return window_?.minimize();
	if (target.matches("[data-close]")) return window_?.close();
	if (target.matches("[data-language]")) {
		state.language = target.dataset.language;
		return render();
	}
	if (target.matches("[data-more]")) return toggleMore();
	if (target.matches("[data-toggle]")) {
		const key = target.dataset.toggle;
		state[key] = !state[key];
		return render();
	}
	if (target.matches("[data-pick]")) {
		const picked = await invoke("setup_pick_folder", { title: t().pick }).catch(() => null);
		if (!picked) return;
		state.path = picked;
		return refreshSpace();
	}
	if (target.matches("[data-install]")) return install();
	if (target.matches("[data-retry]")) {
		state.phase = "start";
		state.isMore = true;
		return render();
	}
	if (target.matches("[data-launch]")) return invoke("setup_launch").catch(caught => {
		state.error = String(caught);
		state.phase = "failed";
		render();
	});
});

document.addEventListener("contextmenu", event => event.preventDefault());

tauri?.event.listen("setup:progress", event => {
	if (state.phase !== "installing") return;
	state.step = event.payload.step;
	state.percent = Math.max(state.percent, event.payload.percent);
	render();
});

invoke("setup_defaults").then(defaults => {
	Object.assign(state, {
		language: defaults.language,
		path: defaults.path,
		version: defaults.version,
		neededBytes: defaults.neededBytes,
		freeBytes: defaults.freeBytes,
		isInstalled: defaults.isInstalled
	});
	render();
}, () => render());

render();