import clsx from "clsx";
import { TFunction } from "i18next";
import React, { useEffect, useRef, useState } from "react";
import islandStyles from "./island.module.scss";
import { Agent, AgentKind, agentsApi, AgentState } from "@/api/agents.api";

const DONE_SHOWN_MS = 8_000;
const ASK_REPEAT_MS = 30_000;
const ASK_REPEATS = 3;

const EDIT_TOOLS = ["Edit", "Write", "MultiEdit", "NotebookEdit", "apply_patch"];
const READ_TOOLS = ["Read", "NotebookRead"];
const RUN_TOOLS = ["Bash", "PowerShell", "shell"];
const SEARCH_TOOLS = ["Grep", "Glob", "LS"];
const WEB_TOOLS = ["WebFetch", "WebSearch"];
const TASK_TOOLS = ["Task", "Agent"];

export const AGENT_NAMES: Record<AgentKind, string> = { claude: "Claude Code", codex: "Codex" }

const elapsed = (from: number, to: number): string => {
	const seconds = Math.max(0, Math.floor((to - from) / 1000));
	const minutes = Math.floor(seconds / 60);
	return minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}` : `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export const agentTime = (agent: Agent, now: number): string => elapsed(agent.startedAt, agent.state === "done" ? agent.updatedAt : now);

export const agentText = (agent: Agent, t: TFunction): string => {
	const tool = agent.tool ?? "";
	const detail = agent.detail ?? "";
	if (agent.state === "done") {
		return agent.agent === "codex" && agent.startedAt === agent.updatedAt ? t("island.agents.done-codex") : t("island.agents.done", { time: elapsed(agent.startedAt, agent.updatedAt) });
	}
	if (agent.state === "asking") {
		if (!tool) return t("island.agents.question", { agent: AGENT_NAMES[agent.agent] });
		if (RUN_TOOLS.includes(tool) && detail) return t("island.agents.ask-run", { detail });
		if (EDIT_TOOLS.includes(tool) && detail) return t("island.agents.ask-edit", { detail });
		return t("island.agents.ask-tool", { tool });
	}
	if (!tool) return t("island.agents.think");
	if (EDIT_TOOLS.includes(tool)) return detail ? t("island.agents.edit", { detail }) : t("island.agents.work");
	if (READ_TOOLS.includes(tool)) return detail ? t("island.agents.read", { detail }) : t("island.agents.work");
	if (RUN_TOOLS.includes(tool)) return detail ? t("island.agents.run", { detail }) : t("island.agents.work");
	if (SEARCH_TOOLS.includes(tool)) return t("island.agents.search");
	if (WEB_TOOLS.includes(tool)) return t("island.agents.web");
	if (TASK_TOOLS.includes(tool)) return t("island.agents.task");
	return t("island.agents.tool", { tool });
}

const figurePose = (state: AgentState, isThinking: boolean): string => state === "asking" ? "ask" : state === "done" ? "happy" : isThinking ? "think" : "walk";

export const AgentFigure: React.FC<{ agent: Agent; isLarge?: boolean }> = ({ agent, isLarge = false }) => {
	const pose = figurePose(agent.state, agent.state === "working" && !agent.tool);
	const className = clsx(
		islandStyles.figure,
		islandStyles[`figure--${pose}`],
		islandStyles[`figure--${agent.agent}`],
		{
			[islandStyles["figure--large"]]: isLarge
		}
	);
	if (agent.agent === "codex") {
		return (
			<span className={className}>
				<svg
					viewBox="0 0 13 12"
					aria-hidden
				>
					<rect className={islandStyles.figure__antenna} x="6" y="0.6" width="1" height="1.4" />
					<rect className={islandStyles.figure__tip} x="5.5" y="-0.4" width="2" height="1.2" />
					<rect className={clsx(islandStyles.figure__arm, islandStyles["figure__arm--left"])} x="0" y="5" width="1" height="2" />
					<rect className={clsx(islandStyles.figure__arm, islandStyles["figure__arm--right"])} x="12" y="5" width="1" height="2" />
					<rect className={clsx(islandStyles.figure__leg, islandStyles["figure__leg--a"])} x="3" y="9" width="2" height="2" />
					<rect className={clsx(islandStyles.figure__leg, islandStyles["figure__leg--b"])} x="8" y="9" width="2" height="2" />
					<rect className={islandStyles.figure__body} x="1" y="2" width="11" height="7" />
					<rect className={islandStyles.figure__screen} x="2" y="3" width="9" height="5" />
					<g className={islandStyles.figure__eyes}>
						<rect className={islandStyles.figure__eye} x="4" y="4" width="1" height="1.6" />
						<rect className={islandStyles.figure__eye} x="8" y="4" width="1" height="1.6" />
					</g>
					<path className={islandStyles.figure__prompt} d="M4.4 6.3 L5.1 6.8 L4.4 7.3" />
					<rect className={islandStyles.figure__cursor} x="5.6" y="7" width="1.4" height=".45" />
					<path className={islandStyles.figure__smile} d="M3.8 5.2 L4.5 4.3 L5.2 5.2 M7.8 5.2 L8.5 4.3 L9.2 5.2" />
				</svg>
			</span>
		);
	}
	return (
		<span className={className}>
			<svg
				viewBox="0 0 15 10"
				aria-hidden
			>
				<rect className={clsx(islandStyles.figure__arm, islandStyles["figure__arm--left"])} x="0" y="3" width="2" height="2" />
				<rect className={clsx(islandStyles.figure__arm, islandStyles["figure__arm--right"])} x="13" y="3" width="2" height="2" />
				<rect className={clsx(islandStyles.figure__leg, islandStyles["figure__leg--a"])} x="3" y="7" width="1" height="2" />
				<rect className={clsx(islandStyles.figure__leg, islandStyles["figure__leg--b"])} x="5" y="7" width="1" height="2" />
				<rect className={clsx(islandStyles.figure__leg, islandStyles["figure__leg--a"])} x="9" y="7" width="1" height="2" />
				<rect className={clsx(islandStyles.figure__leg, islandStyles["figure__leg--b"])} x="11" y="7" width="1" height="2" />
				<rect className={islandStyles.figure__body} x="2" y="1" width="11" height="6" />
				<g className={islandStyles.figure__eyes}>
					<rect className={islandStyles.figure__eye} x="4" y="3" width="1" height="2" />
					<rect className={islandStyles.figure__eye} x="10" y="3" width="1" height="2" />
				</g>
				<path className={islandStyles.figure__smile} d="M3.8 4.4 L4.5 3.5 L5.2 4.4 M9.8 4.4 L10.5 3.5 L11.2 4.4" />
			</svg>
		</span>
	);
}

type Sound = "ask" | "done";

let audio: AudioContext | null = null;

const tone = (context: AudioContext, at: number, frequency: number, length: number, type: OscillatorType, volume: number, slide = 0) => {
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = type;
	oscillator.frequency.setValueAtTime(frequency, at);
	if (slide) oscillator.frequency.linearRampToValueAtTime(frequency + slide, at + length);
	gain.gain.setValueAtTime(volume, at);
	gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
	oscillator.connect(gain).connect(context.destination);
	oscillator.start(at);
	oscillator.stop(at + length + 0.02);
}

const play = (kind: AgentKind, sound: Sound) => {
	try {
		audio = audio ?? new AudioContext();
		const context = audio;
		void context.resume();
		const now = context.currentTime + 0.02;
		if (sound === "done") {
			[523, 659, 784, 1047].forEach((note, index) => tone(context, now + index * 0.07, note, 0.12, "square", 0.06));
			return;
		}
		if (kind === "codex") {
			tone(context, now, 740, 0.08, "sawtooth", 0.04);
			tone(context, now + 0.12, 988, 0.1, "sawtooth", 0.04);
			return;
		}
		tone(context, now, 880, 0.09, "square", 0.06, 120);
		tone(context, now + 0.14, 1175, 0.12, "square", 0.06, 180);
	} catch {
		audio = null;
	}
}

export interface AgentsView {
	agents: Agent[];
	lead: Agent | null;
	now: number;
}

const visibleOf = (agents: Agent[], now: number): Agent[] => agents.filter(agent => agent.state !== "done" || now - agent.updatedAt < DONE_SHOWN_MS);

const leadOf = (agents: Agent[]): Agent | null => {
	const newest = (state: AgentState) => agents.filter(agent => agent.state === state).sort((left, right) => right.updatedAt - left.updatedAt)[0];
	return newest("asking") ?? newest("done") ?? newest("working") ?? null;
}

export const useAgents = (): AgentsView => {
	const [agents, setAgents] = useState<Agent[]>([]);
	const [now, setNow] = useState(Date.now());
	const hasSoundsRef = useRef(true);
	const statesRef = useRef<Map<string, AgentState>>(new Map());
	const repeatsRef = useRef<Map<string, number>>(new Map());

	useEffect(() => {
		void agentsApi.list().then(setAgents).catch(() => undefined);
		void agentsApi.state().then(state => { hasSoundsRef.current = state.hasSounds }).catch(() => undefined);
		const stopState = agentsApi.onState(state => { hasSoundsRef.current = state.hasSounds });
		const stopChanged = agentsApi.onChanged(setAgents);
		const repeats = repeatsRef.current;
		return () => {
			stopState();
			stopChanged();
			repeats.forEach(timer => window.clearInterval(timer));
			repeats.clear();
		}
	}, []);

	useEffect(() => {
		const states = statesRef.current;
		const repeats = repeatsRef.current;
		for (const agent of agents) {
			const previous = states.get(agent.key);
			states.set(agent.key, agent.state);
			if (previous === agent.state || previous === undefined && agent.state !== "asking") continue;
			if (agent.state === "asking") {
				if (hasSoundsRef.current) play(agent.agent, "ask");
				let count = 1;
				window.clearInterval(repeats.get(agent.key));
				repeats.set(agent.key, window.setInterval(() => {
					if (states.get(agent.key) !== "asking" || count >= ASK_REPEATS) {
						window.clearInterval(repeats.get(agent.key));
						repeats.delete(agent.key);
						return;
					}
					count += 1;
					if (hasSoundsRef.current) play(agent.agent, "ask");
				}, ASK_REPEAT_MS));
			}
			if (agent.state === "done" && hasSoundsRef.current) play(agent.agent, "done");
		}
		for (const key of [...states.keys()]) {
			if (agents.some(agent => agent.key === key)) continue;
			states.delete(key);
			window.clearInterval(repeats.get(key));
			repeats.delete(key);
		}
	}, [agents]);

	useEffect(() => {
		if (agents.length === 0) return;
		const timer = window.setInterval(() => setNow(Date.now()), 1000);
		return () => window.clearInterval(timer);
	}, [agents.length]);

	const visible = visibleOf(agents, now);
	return { agents: visible, lead: leadOf(visible), now }
}