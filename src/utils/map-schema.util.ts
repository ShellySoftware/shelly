import { MapEdge, MapNode, MapNodeKind, ProjectMap } from "@/interfaces/project-map.interface";
import { orderColumns } from "@/utils/map-order.util";

export const DATABASE_ID = "database";

export interface SchemaGroup {
	key: string;
	title: string | null;
	nodes: MapNode[];
}

export interface Schema {
	interface: MapNode[];
	groups: SchemaGroup[];
	data: MapNode[];
	outside: MapNode[];
	edges: MapEdge[];
	rows: Record<string, string[]>;
	columnOf: (id: string) => number;
}

const DATA_KINDS = new Set<MapNodeKind>(["table", "store", "volume", "remote"]);
const OUTSIDE_KINDS = new Set<MapNodeKind>(["network", "notify", "device"]);
const LOGIC_KINDS = new Set<MapNodeKind>(["endpoint", "job", "trigger"]);
const LOGIC_ORDER: MapNodeKind[] = ["endpoint", "job", "trigger"];

const logicOrder = (left: MapNode, right: MapNode): number => {
	if (left.isMissing !== right.isMissing) return left.isMissing ? 1 : -1;
	if (left.kind !== right.kind) return LOGIC_ORDER.indexOf(left.kind) - LOGIC_ORDER.indexOf(right.kind);
	const byFile = (left.file ?? "").localeCompare(right.file ?? "");
	return byFile !== 0 ? byFile : (left.line ?? 0) - (right.line ?? 0);
}

const mergedLabel = (labels: string[]): string | null => {
	const verbs = new Map<string, string[]>();
	const plain: string[] = [];
	for (const label of labels.flatMap(item => item.split(" · "))) {
		const match = /^([A-Z]+) (\w+)$/.exec(label);
		if (!match) {
			if (!plain.includes(label)) plain.push(label);
			continue;
		}
		const tables = verbs.get(match[1]) ?? [];
		if (!tables.includes(match[2])) tables.push(match[2]);
		verbs.set(match[1], tables);
	}
	const parts = [...[...verbs].map(([verb, tables]) => `${verb} ${tables.join(", ")}`), ...plain];
	return parts.length > 0 ? parts.join(" · ") : null;
}

export const schemaOf = (map: ProjectMap): Schema => {
	const tables = map.nodes.filter(node => node.kind === "table");
	const database: MapNode | null = tables.length > 0 ? {
		id: DATABASE_ID,
		kind: "table",
		label: DATABASE_ID,
		detail: null,
		file: tables.find(table => table.file)?.file ?? null,
		line: tables.find(table => table.file)?.line ?? null,
		isPublic: false,
		isClosed: false,
		isMissing: false,
		requestsToday: null,
		errorsToday: null,
		averageMs: null,
		lastRun: null
	} : null;
	const idOf = (id: string): string => (id.startsWith("table:") ? DATABASE_ID : id);
	const merged = new Map<string, { edge: MapEdge; labels: string[] }>();
	for (const edge of map.edges) {
		const from = idOf(edge.from);
		const to = idOf(edge.to);
		const key = `${from}>${to}>${edge.kind}`;
		const known = merged.get(key) ?? { edge: { from, to, kind: edge.kind, label: null }, labels: [] }
		if (edge.label) known.labels.push(edge.label);
		merged.set(key, known);
	}
	const logic = map.nodes.filter(node => LOGIC_KINDS.has(node.kind)).sort(logicOrder);
	const groups: SchemaGroup[] = [];
	for (const node of logic) {
		const key = node.isMissing ? "missing" : node.file ?? "other";
		const group = groups.find(item => item.key === key);
		if (group) group.nodes.push(node);
		else groups.push({ key, title: node.isMissing ? null : (node.file ?? "").replace(/^src\//, ""), nodes: [node] });
	}
	const data = [...(database ? [database] : []), ...map.nodes.filter(node => DATA_KINDS.has(node.kind) && node.kind !== "table")];
	const columns = new Map<string, number>();
	for (const node of map.nodes) columns.set(node.id, node.kind === "page" || node.kind === "widget" || node.kind === "site" ? 0 : LOGIC_KINDS.has(node.kind) ? 1 : 2);
	columns.set(DATABASE_ID, 2);
	const pages = map.nodes.filter(node => node.kind === "page" || node.kind === "widget" || node.kind === "site").sort((left, right) => Number(left.kind === "site") - Number(right.kind === "site"));
	const outside = map.nodes.filter(node => OUTSIDE_KINDS.has(node.kind));
	const edges = [...merged.values()].map(({ edge, labels }) => ({ ...edge, label: mergedLabel(labels) }));
	const byId = new Map([...map.nodes, ...(database ? [database] : [])].map(node => [node.id, node]));
	const nodesOf = (ids: string[]) => ids.flatMap(id => byId.get(id) ?? []);
	const idsOf = (nodes: MapNode[]) => nodes.map(node => node.id);
	const [pageOrder, fileOrder, sideOrder] = orderColumns([[idsOf(pages)], groups.map(group => idsOf(group.nodes)), [idsOf(data), idsOf(outside)]], edges, [false, true, false]);
	return {
		interface: nodesOf(pageOrder[0].ids),
		groups: fileOrder.map(list => ({ ...groups[list.index], nodes: nodesOf(list.ids) })).sort((left, right) => Number(left.key === "missing") - Number(right.key === "missing")),
		data: nodesOf(sideOrder[0].ids),
		outside: nodesOf(sideOrder[1].ids),
		edges,
		rows: database ? { [DATABASE_ID]: tables.map(table => table.label) } : {},
		columnOf: id => columns.get(id) ?? 1
	}
}