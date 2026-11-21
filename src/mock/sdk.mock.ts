import { SdkDoc } from "@/interfaces/sdk.interface";

export const sdkDocsMock = (): SdkDoc[] => [
	{
		name: "defineProject",
		signature: "defineProject(config: ProjectConfig): ProjectConfig",
		summary: { en: "Describes the project: id, permissions and the settings schema. The core reads it without starting the project.", ru: "Описывает проект: id, разрешения и схему настроек. Ядро читает описание, не запуская проект." },
		parameters: [{ name: "config", text: { en: "The id, the permissions the project asks for and its settings.", ru: "Id, разрешения, которые просит проект, и его настройки." } }],
		permission: null,
		example: "export default defineProject({\n\tid: \"music\",\n\tpermissions: [volume(\"tank/music\")],\n\tsettings: { volume: volume() }\n});"
	},
	{
		name: "storage.volume",
		signature: "storage.volume(name: string): Volume",
		summary: { en: "Opens a ZFS volume to read, write and list files in it.", ru: "Открывает том ZFS: читать, писать и перечислять файлы в нём." },
		parameters: [{ name: "name", text: { en: "The volume name, like tank/files. Usually taken from settings.", ru: "Имя тома, например tank/files. Обычно берётся из настроек." } }],
		permission: "volume",
		example: "const files = storage.volume(settings.volume);\nconst list = await files.list(\"/\");"
	},
	{
		name: "storage.r2",
		signature: "storage.r2(name: string): Bucket",
		summary: { en: "Opens a connected external storage (R2) by the name it has in Shelly.", ru: "Открывает подключённое внешнее хранилище (R2) по его названию в Shelly." },
		parameters: [{ name: "name", text: { en: "The storage name from the Storage section, like archive.", ru: "Название хранилища из раздела «Хранилища», например archive." } }],
		permission: "remote",
		example: "const archive = storage.r2(\"archive\");\nawait archive.write(\"backup.zip\", data);"
	},
	{
		name: "http.get",
		signature: "http.get(path: string, handler: (request: Request) => unknown): void",
		summary: { en: "Answers GET requests on a path of the project. The path is private until you make it public in the app.", ru: "Отвечает на запросы GET по пути проекта. Путь приватный, пока вы не сделаете его публичным в приложении." },
		parameters: [{ name: "path", text: { en: "The path inside /apps/<project>, like /list or /share/:token.", ru: "Путь внутри /apps/<проект>, например /list или /share/:token." } }, { name: "handler", text: { en: "Gets the request; what it returns is sent back as JSON.", ru: "Получает запрос; то, что вернёт, уходит в ответ как JSON." } }],
		permission: null,
		example: "http.get(\"/tracks\", async request => {\n\treturn library.list(request.query.path ?? \"/\");\n});"
	},
	{
		name: "http.post",
		signature: "http.post(path: string, handler: (request: Request) => unknown): void",
		summary: { en: "Answers POST requests on a path of the project. The path is private until you make it public in the app.", ru: "Отвечает на запросы POST по пути проекта. Путь приватный, пока вы не сделаете его публичным в приложении." },
		parameters: [{ name: "path", text: { en: "The path inside /apps/<project>, like /list or /share/:token.", ru: "Путь внутри /apps/<проект>, например /list или /share/:token." } }, { name: "handler", text: { en: "Gets the request; what it returns is sent back as JSON.", ru: "Получает запрос; то, что вернёт, уходит в ответ как JSON." } }],
		permission: null,
		example: "http.post(\"/tracks\", async request => {\n\treturn library.list(request.query.path ?? \"/\");\n});"
	},
	{
		name: "http.put",
		signature: "http.put(path: string, handler: (request: Request) => unknown): void",
		summary: { en: "Answers PUT requests on a path of the project. The path is private until you make it public in the app.", ru: "Отвечает на запросы PUT по пути проекта. Путь приватный, пока вы не сделаете его публичным в приложении." },
		parameters: [{ name: "path", text: { en: "The path inside /apps/<project>, like /list or /share/:token.", ru: "Путь внутри /apps/<проект>, например /list или /share/:token." } }, { name: "handler", text: { en: "Gets the request; what it returns is sent back as JSON.", ru: "Получает запрос; то, что вернёт, уходит в ответ как JSON." } }],
		permission: null,
		example: "http.put(\"/tracks\", async request => {\n\treturn library.list(request.query.path ?? \"/\");\n});"
	},
	{
		name: "http.delete",
		signature: "http.delete(path: string, handler: (request: Request) => unknown): void",
		summary: { en: "Answers DELETE requests on a path of the project. The path is private until you make it public in the app.", ru: "Отвечает на запросы DELETE по пути проекта. Путь приватный, пока вы не сделаете его публичным в приложении." },
		parameters: [{ name: "path", text: { en: "The path inside /apps/<project>, like /list or /share/:token.", ru: "Путь внутри /apps/<проект>, например /list или /share/:token." } }, { name: "handler", text: { en: "Gets the request; what it returns is sent back as JSON.", ru: "Получает запрос; то, что вернёт, уходит в ответ как JSON." } }],
		permission: null,
		example: "http.delete(\"/tracks\", async request => {\n\treturn library.list(request.query.path ?? \"/\");\n});"
	},
	{
		name: "ws.channel",
		signature: "ws.channel(path: string, handler: (socket: Socket) => void): void",
		summary: { en: "Opens a WebSocket channel of the project.", ru: "Открывает канал вебсокета проекта." },
		parameters: [{ name: "path", text: { en: "The channel path inside /apps/<project>.", ru: "Путь канала внутри /apps/<проект>." } }, { name: "handler", text: { en: "Called for every connected client.", ru: "Вызывается для каждого подключившегося клиента." } }],
		permission: null,
		example: "ws.channel(\"/player\", socket => {\n\tsocket.on(\"pause\", () => player.pause());\n});"
	},
	{
		name: "jobs.every",
		signature: "jobs.every(interval: string, handler: () => Promise<void>): void",
		summary: { en: "Runs the code at a fixed interval, even when the app is closed.", ru: "Запускает код с заданным интервалом, даже когда приложение закрыто." },
		parameters: [{ name: "interval", text: { en: "Like 15m, 1h or 1d.", ru: "Например 15m, 1h или 1d." } }, { name: "handler", text: { en: "The job. A failed run lands in the logs and is retried next time.", ru: "Сама задача. Упавший запуск попадает в логи и повторяется в следующий раз." } }],
		permission: "jobs",
		example: "jobs.every(\"1d\", async () => {\n\tawait files.trash.clean({ olderThanDays: settings.trashDays });\n});"
	},
	{
		name: "jobs.schedule",
		signature: "jobs.schedule(cron: string, handler: () => Promise<void>): void",
		summary: { en: "Runs the code on a cron schedule.", ru: "Запускает код по расписанию в формате cron." },
		parameters: [{ name: "cron", text: { en: "Five fields, like 0 3 * * * for every night at 03:00.", ru: "Пять полей, например 0 3 * * * — каждую ночь в 03:00." } }, { name: "handler", text: { en: "The job.", ru: "Сама задача." } }],
		permission: "jobs",
		example: "jobs.schedule(\"0 3 * * *\", async () => library.scan());"
	},
	{
		name: "db.query",
		signature: "db.query<Row>(sql: string, ...values: unknown[]): Promise<Row[]>",
		summary: { en: "Reads rows from the project's own SQLite database.", ru: "Читает строки из собственной базы SQLite проекта." },
		parameters: [{ name: "sql", text: { en: "The query with ? placeholders.", ru: "Запрос с подстановками ?." } }, { name: "values", text: { en: "Values for the placeholders.", ru: "Значения для подстановок." } }],
		permission: null,
		example: "const tracks = await db.query(\"SELECT * FROM tracks WHERE album = ?\", album);"
	},
	{
		name: "db.run",
		signature: "db.run(sql: string, ...values: unknown[]): Promise<void>",
		summary: { en: "Changes data in the project's database.", ru: "Меняет данные в базе проекта." },
		parameters: [{ name: "sql", text: { en: "The statement with ? placeholders.", ru: "Команда с подстановками ?." } }, { name: "values", text: { en: "Values for the placeholders.", ru: "Значения для подстановок." } }],
		permission: null,
		example: "await db.run(\"INSERT INTO tracks (title) VALUES (?)\", title);"
	},
	{
		name: "db.migrate",
		signature: "db.migrate(folder: string): Promise<void>",
		summary: { en: "Applies the SQL files from a folder that have not been applied yet, in name order.", ru: "Применяет SQL-файлы из папки, которые ещё не применялись, по порядку имён." },
		parameters: [{ name: "folder", text: { en: "A folder inside the project, like migrations.", ru: "Папка внутри проекта, например migrations." } }],
		permission: null,
		example: "await db.migrate(\"migrations\");"
	},
	{
		name: "devices.bluetooth",
		signature: "devices.bluetooth(name: string): BluetoothDevice",
		summary: { en: "Gives a paired Bluetooth device by its name in Shelly.", ru: "Даёт сопряжённое Bluetooth-устройство по его названию в Shelly." },
		parameters: [{ name: "name", text: { en: "The device name from the Devices section.", ru: "Название устройства из раздела «Устройства»." } }],
		permission: "bluetooth",
		example: "const speaker = devices.bluetooth(\"speaker\");\nawait speaker.connect();"
	},
	{
		name: "events.on",
		signature: "events.on(name: string, handler: (event: ServerEvent) => void): void",
		summary: { en: "Listens to server events, like disk alerts and sign-ins.", ru: "Слушает события сервера, например тревоги по дискам и входы." },
		parameters: [{ name: "name", text: { en: "The event name, like disk:alert.", ru: "Имя события, например disk:alert." } }, { name: "handler", text: { en: "Called with the event data.", ru: "Вызывается с данными события." } }],
		permission: null,
		example: "events.on(\"disk:alert\", alert => notify(alert.text));"
	},
	{
		name: "notify",
		signature: "notify(text: string): Promise<void>",
		summary: { en: "Sends a notification to the Shelly app.", ru: "Присылает уведомление в приложение Shelly." },
		parameters: [{ name: "text", text: { en: "The notification text.", ru: "Текст уведомления." } }],
		permission: "notify",
		example: "await notify(\"6 new photos\");"
	},
	{
		name: "settings",
		signature: "settings: Record<string, SettingValue>",
		summary: { en: "The current values of the project's settings. The keys come from the schema in shelly.config.ts.", ru: "Текущие значения настроек проекта. Ключи — из схемы в shelly.config.ts." },
		parameters: [],
		permission: null,
		example: "const library = storage.volume(settings.volume);"
	},
	{
		name: "log.info",
		signature: "log.info(text: string): void",
		summary: { en: "Writes an ordinary line to the project's logs.", ru: "Пишет обычную строку в логи проекта." },
		parameters: [{ name: "text", text: { en: "The line.", ru: "Строка." } }],
		permission: null,
		example: "log.info(\"rescan finished\");"
	},
	{
		name: "log.warning",
		signature: "log.warning(text: string): void",
		summary: { en: "Writes a warning to the project's logs.", ru: "Пишет предупреждение в логи проекта." },
		parameters: [{ name: "text", text: { en: "The line.", ru: "Строка." } }],
		permission: null,
		example: "log.warning(\"rescan finished\");"
	},
	{
		name: "log.error",
		signature: "log.error(text: string): void",
		summary: { en: "Writes an error to the project's logs.", ru: "Пишет ошибку в логи проекта." },
		parameters: [{ name: "text", text: { en: "The line.", ru: "Строка." } }],
		permission: null,
		example: "log.error(\"rescan finished\");"
	}
];