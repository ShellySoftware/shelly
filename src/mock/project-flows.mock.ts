import { ProjectFlows } from "@/interfaces/project-map.interface";

export const projectFlowsMock = (): ProjectFlows => ({
	"flows": [
		{
			"id": "job:backup",
			"title": "backup",
			"file": "src/jobs/backup.ts",
			"line": 5,
			"actors": [
				{
					"id": "caller",
					"kind": "schedule",
					"label": "0 4 * * 0"
				},
				{
					"id": "handler",
					"kind": "handler",
					"label": "jobs/backup.ts"
				},
				{
					"id": "database",
					"kind": "database",
					"label": "database"
				},
				{
					"id": "remote:archive",
					"kind": "remote",
					"label": "archive"
				}
			],
			"steps": [
				{
					"type": "message",
					"from": "caller",
					"to": "handler",
					"kind": "calls",
					"text": "run",
					"file": "src/jobs/backup.ts",
					"line": 5
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT books",
					"file": "src/jobs/backup.ts",
					"line": 6
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "rows",
					"file": "src/jobs/backup.ts",
					"line": 6
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT readers",
					"file": "src/jobs/backup.ts",
					"line": 7
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "rows",
					"file": "src/jobs/backup.ts",
					"line": 7
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT loans",
					"file": "src/jobs/backup.ts",
					"line": 8
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "rows",
					"file": "src/jobs/backup.ts",
					"line": 8
				},
				{
					"type": "message",
					"from": "handler",
					"to": "remote:archive",
					"kind": "writes",
					"text": "write(name)",
					"file": "src/jobs/backup.ts",
					"line": 10
				},
				{
					"type": "message",
					"from": "handler",
					"to": "caller",
					"kind": "back",
					"text": "result",
					"file": "src/jobs/backup.ts",
					"line": 5
				}
			]
		},
		{
			"id": "job:reminders",
			"title": "reminders",
			"file": "src/jobs/reminders.ts",
			"line": 4,
			"actors": [
				{
					"id": "caller",
					"kind": "schedule",
					"label": "0 9 * * *"
				},
				{
					"id": "handler",
					"kind": "handler",
					"label": "jobs/reminders.ts"
				},
				{
					"id": "database",
					"kind": "database",
					"label": "database"
				},
				{
					"id": "notify",
					"kind": "notify",
					"label": "notifications"
				}
			],
			"steps": [
				{
					"type": "message",
					"from": "caller",
					"to": "handler",
					"kind": "calls",
					"text": "run",
					"file": "src/jobs/reminders.ts",
					"line": 4
				},
				{
					"type": "self",
					"at": "handler",
					"text": "overdueLoans()",
					"place": "db/loans.ts",
					"file": "src/jobs/reminders.ts",
					"line": 6
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT loans, books, readers",
					"file": "src/db/loans.ts",
					"line": 25
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "rows",
					"file": "src/db/loans.ts",
					"line": 25
				},
				{
					"type": "block",
					"kind": "loop",
					"condition": "const loan of late",
					"steps": [
						{
							"type": "message",
							"from": "handler",
							"to": "notify",
							"kind": "sends",
							"text": "send(`${loan.readerName} still has…)",
							"file": "src/jobs/reminders.ts",
							"line": 7
						}
					]
				},
				{
					"type": "message",
					"from": "handler",
					"to": "caller",
					"kind": "back",
					"text": "result",
					"file": "src/jobs/reminders.ts",
					"line": 4
				}
			]
		},
		{
			"id": "endpoint:POST /books",
			"title": "POST /books",
			"file": "src/routes/books.ts",
			"line": 16,
			"actors": [
				{
					"id": "caller",
					"kind": "page",
					"label": "js/pages/books.js"
				},
				{
					"id": "handler",
					"kind": "handler",
					"label": "routes/books.ts"
				},
				{
					"id": "network:openlibrary.org",
					"kind": "network",
					"label": "openlibrary.org"
				},
				{
					"id": "network:covers.openlibrary.org",
					"kind": "network",
					"label": "covers.openlibrary.org"
				},
				{
					"id": "volume:settings.covers",
					"kind": "volume",
					"label": "tank/library"
				},
				{
					"id": "database",
					"kind": "database",
					"label": "database"
				}
			],
			"steps": [
				{
					"type": "message",
					"from": "caller",
					"to": "handler",
					"kind": "calls",
					"text": "POST /books",
					"file": "src/routes/books.ts",
					"line": 16
				},
				{
					"type": "block",
					"kind": "opt",
					"condition": "isbn && !ISBN.test(isbn)",
					"steps": [
						{
							"type": "message",
							"from": "handler",
							"to": "caller",
							"kind": "error",
							"text": "400 · the ISBN has 10 or 13 digits",
							"file": "src/routes/books.ts",
							"line": 19
						}
					]
				},
				{
					"type": "block",
					"kind": "opt",
					"condition": "isbn",
					"steps": [
						{
							"type": "self",
							"at": "handler",
							"text": "lookupIsbn(isbn)",
							"place": "services/catalog.ts",
							"file": "src/routes/books.ts",
							"line": 20
						},
						{
							"type": "self",
							"at": "handler",
							"text": "openLibrary(`/isbn/${isbn}`)",
							"place": null,
							"file": "src/services/catalog.ts",
							"line": 26
						},
						{
							"type": "message",
							"from": "handler",
							"to": "network:openlibrary.org",
							"kind": "sends",
							"text": "GET ${…}.json",
							"file": "src/services/catalog.ts",
							"line": 21
						},
						{
							"type": "message",
							"from": "network:openlibrary.org",
							"to": "handler",
							"kind": "back",
							"text": "response",
							"file": "src/services/catalog.ts",
							"line": 21
						},
						{
							"type": "block",
							"kind": "opt",
							"condition": "edition.authors?.[0]?.key == null",
							"steps": [
								{
									"type": "self",
									"at": "handler",
									"text": "workAuthor(edition.works?.[0]?.key)",
									"place": null,
									"file": "src/services/catalog.ts",
									"line": 31
								},
								{
									"type": "self",
									"at": "handler",
									"text": "openLibrary(workKey)",
									"place": null,
									"file": "src/services/catalog.ts",
									"line": 45
								},
								{
									"type": "message",
									"from": "handler",
									"to": "network:openlibrary.org",
									"kind": "sends",
									"text": "GET ${…}.json",
									"file": "src/services/catalog.ts",
									"line": 21
								},
								{
									"type": "message",
									"from": "network:openlibrary.org",
									"to": "handler",
									"kind": "back",
									"text": "response",
									"file": "src/services/catalog.ts",
									"line": 21
								}
							]
						},
						{
							"type": "block",
							"kind": "opt",
							"condition": "authorKey",
							"steps": [
								{
									"type": "self",
									"at": "handler",
									"text": "openLibrary(authorKey)",
									"place": null,
									"file": "src/services/catalog.ts",
									"line": 32
								},
								{
									"type": "message",
									"from": "handler",
									"to": "network:openlibrary.org",
									"kind": "sends",
									"text": "GET ${…}.json",
									"file": "src/services/catalog.ts",
									"line": 21
								},
								{
									"type": "message",
									"from": "network:openlibrary.org",
									"to": "handler",
									"kind": "back",
									"text": "response",
									"file": "src/services/catalog.ts",
									"line": 21
								}
							]
						},
						{
							"type": "block",
							"kind": "opt",
							"condition": "(authorKey ? (await openLibrary<{ n… == null",
							"steps": [
								{
									"type": "self",
									"at": "handler",
									"text": "searchAuthor(isbn)",
									"place": null,
									"file": "src/services/catalog.ts",
									"line": 32
								},
								{
									"type": "message",
									"from": "handler",
									"to": "network:openlibrary.org",
									"kind": "sends",
									"text": "GET /search.json",
									"file": "src/services/catalog.ts",
									"line": 38
								},
								{
									"type": "message",
									"from": "network:openlibrary.org",
									"to": "handler",
									"kind": "back",
									"text": "response",
									"file": "src/services/catalog.ts",
									"line": 38
								}
							]
						}
					]
				},
				{
					"type": "block",
					"kind": "opt",
					"condition": "!title",
					"steps": [
						{
							"type": "message",
							"from": "handler",
							"to": "caller",
							"kind": "error",
							"text": "400 · a title or a known ISBN is needed",
							"file": "src/routes/books.ts",
							"line": 22
						}
					]
				},
				{
					"type": "block",
					"kind": "opt",
					"condition": "isbn",
					"steps": [
						{
							"type": "self",
							"at": "handler",
							"text": "saveCover(isbn)",
							"place": "services/covers.ts",
							"file": "src/routes/books.ts",
							"line": 23
						},
						{
							"type": "message",
							"from": "handler",
							"to": "network:covers.openlibrary.org",
							"kind": "sends",
							"text": "GET /b/isbn/${…}-M.jpg",
							"file": "src/services/covers.ts",
							"line": 8
						},
						{
							"type": "message",
							"from": "network:covers.openlibrary.org",
							"to": "handler",
							"kind": "back",
							"text": "response",
							"file": "src/services/covers.ts",
							"line": 8
						},
						{
							"type": "self",
							"at": "handler",
							"text": "coverPath(isbn)",
							"place": null,
							"file": "src/services/covers.ts",
							"line": 10
						},
						{
							"type": "message",
							"from": "handler",
							"to": "volume:settings.covers",
							"kind": "writes",
							"text": "write(coverPath(isbn))",
							"file": "src/services/covers.ts",
							"line": 10
						}
					]
				},
				{
					"type": "self",
					"at": "handler",
					"text": "addBook({ title, author: body.autho…)",
					"place": "db/books.ts",
					"file": "src/routes/books.ts",
					"line": 24
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "writes",
					"text": "INSERT books",
					"file": "src/db/books.ts",
					"line": 33
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT books",
					"file": "src/db/books.ts",
					"line": 34
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "row",
					"file": "src/db/books.ts",
					"line": 34
				},
				{
					"type": "message",
					"from": "handler",
					"to": "caller",
					"kind": "back",
					"text": "response",
					"file": "src/routes/books.ts",
					"line": 16
				}
			]
		},
		{
			"id": "endpoint:POST /loans",
			"title": "POST /loans",
			"file": "src/routes/loans.ts",
			"line": 7,
			"actors": [
				{
					"id": "caller",
					"kind": "page",
					"label": "js/pages/loans.js"
				},
				{
					"id": "handler",
					"kind": "handler",
					"label": "routes/loans.ts"
				},
				{
					"id": "database",
					"kind": "database",
					"label": "database"
				}
			],
			"steps": [
				{
					"type": "message",
					"from": "caller",
					"to": "handler",
					"kind": "calls",
					"text": "POST /loans",
					"file": "src/routes/loans.ts",
					"line": 7
				},
				{
					"type": "self",
					"at": "handler",
					"text": "findBook(Number(body.bookId))",
					"place": "db/books.ts",
					"file": "src/routes/loans.ts",
					"line": 9
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT books",
					"file": "src/db/books.ts",
					"line": 27
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "row",
					"file": "src/db/books.ts",
					"line": 27
				},
				{
					"type": "block",
					"kind": "opt",
					"condition": "!book",
					"steps": [
						{
							"type": "message",
							"from": "handler",
							"to": "caller",
							"kind": "error",
							"text": "404 · no such book",
							"file": "src/routes/loans.ts",
							"line": 10
						}
					]
				},
				{
					"type": "self",
					"at": "handler",
					"text": "openLoans()",
					"place": "db/loans.ts",
					"file": "src/routes/loans.ts",
					"line": 11
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT loans, books, readers",
					"file": "src/db/loans.ts",
					"line": 12
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "rows",
					"file": "src/db/loans.ts",
					"line": 12
				},
				{
					"type": "block",
					"kind": "opt",
					"condition": "(await openLoans()).some(loan => loan.bookId …",
					"steps": [
						{
							"type": "message",
							"from": "handler",
							"to": "caller",
							"kind": "error",
							"text": "409 · the book is already out",
							"file": "src/routes/loans.ts",
							"line": 11
						}
					]
				},
				{
					"type": "self",
					"at": "handler",
					"text": "lend(book.id, Number(body.reader…)",
					"place": "db/loans.ts",
					"file": "src/routes/loans.ts",
					"line": 12
				},
				{
					"type": "block",
					"kind": "transaction",
					"condition": "",
					"steps": [
						{
							"type": "message",
							"from": "handler",
							"to": "database",
							"kind": "writes",
							"text": "INSERT loans",
							"file": "src/db/loans.ts",
							"line": 16
						},
						{
							"type": "message",
							"from": "handler",
							"to": "database",
							"kind": "writes",
							"text": "UPDATE books",
							"file": "src/db/loans.ts",
							"line": 17
						}
					]
				},
				{
					"type": "self",
					"at": "handler",
					"text": "openLoans()",
					"place": "db/loans.ts",
					"file": "src/routes/loans.ts",
					"line": 13
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT loans, books, readers",
					"file": "src/db/loans.ts",
					"line": 12
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "rows",
					"file": "src/db/loans.ts",
					"line": 12
				},
				{
					"type": "message",
					"from": "handler",
					"to": "caller",
					"kind": "back",
					"text": "response",
					"file": "src/routes/loans.ts",
					"line": 7
				}
			]
		},
		{
			"id": "endpoint:GET /shelf",
			"title": "GET /shelf",
			"file": "src/routes/shelf.ts",
			"line": 4,
			"actors": [
				{
					"id": "caller",
					"kind": "site",
					"label": "site"
				},
				{
					"id": "handler",
					"kind": "handler",
					"label": "routes/shelf.ts"
				},
				{
					"id": "database",
					"kind": "database",
					"label": "database"
				}
			],
			"steps": [
				{
					"type": "message",
					"from": "caller",
					"to": "handler",
					"kind": "calls",
					"text": "GET /shelf",
					"file": "src/routes/shelf.ts",
					"line": 4
				},
				{
					"type": "self",
					"at": "handler",
					"text": "listBooks(\"\")",
					"place": "db/books.ts",
					"file": "src/routes/shelf.ts",
					"line": 5
				},
				{
					"type": "message",
					"from": "handler",
					"to": "database",
					"kind": "reads",
					"text": "SELECT books, loans, readers",
					"file": "src/db/books.ts",
					"line": 21
				},
				{
					"type": "message",
					"from": "database",
					"to": "handler",
					"kind": "back",
					"text": "rows",
					"file": "src/db/books.ts",
					"line": 21
				},
				{
					"type": "message",
					"from": "handler",
					"to": "caller",
					"kind": "back",
					"text": "response",
					"file": "src/routes/shelf.ts",
					"line": 4
				}
			]
		}
	]
});