/**
 * Modèle de données unifié pour missions et événements
 * Compatible avec la structure existante, extensible pour V2+
 */

// ============ MISSIONS ============

export type MissionObjectiveType =
	| 'collect_items'
	| 'collect_unique_items'
	| 'neutralize_target'
	| 'break_curse'
	| 'solve_puzzle'
	| 'build_relationship'
	| 'win_votes'
	| 'accumulate_cursed_treasures'
	| 'accumulate_influence';

export interface MissionObjective {
	type: MissionObjectiveType;
	requiredItems?: string[];
	target?: string;
	requiredConditions?: string[];
	cluesRequired?: number;
	requiredActions?: string[];
	voteWinsRequired?: number;
	treasuresRequired?: number;
	influenceRequired?: number;
}

export interface MissionFailureConditions {
	maxLostItems?: number;
	failedConfrontations?: number;
	turnLimit?: number;
	angryEncounters?: number;
}

export interface MissionReward {
	treasures: number;
	bonus_gold?: number;
	unlock?: string;
}

export interface CrossTeamInteraction {
	allowTrade?: boolean;
	allowSteal?: boolean;
	allowAlliance?: boolean;
	allowBetrayal?: boolean;
	allowInformationSteal?: boolean;
	allowInformationShare?: boolean;
	allowNegotiation?: boolean;
	affectOtherTeams?: boolean;
	blockEventForOthers?: boolean;
	description: string;
}

export interface PirateMission {
	id: string;
	type: 'primary' | 'secondary';
	title: string;
	description: string;
	objective: MissionObjective;
	failureConditions: MissionFailureConditions;
	reward: MissionReward;
	crossTeamInteractions: CrossTeamInteraction;
}

export interface TeamMissionState {
	missionId: string;
	teamId: string;
	status: 'incomplete' | 'active' | 'success' | 'failed';
	progress: Record<string, boolean | number>;
	inventory: string[];
	failureCounter: number;
	turnCounter: number;
	alliances: string[]; // List of allied team IDs
	cursed: boolean;
	power: number;
	infamy: number;
}

// ============ ÉVÉNEMENTS ============

export type EventContext = 'island' | 'sea' | 'map';

export interface EventChoice {
	id: string;
	label: string;
	chance?: number; // 0 to 1, default 1 (always success)
	requirements?: string[]; // Prerequisites (items, conditions)
	effects?: Record<string, unknown>;
	successEffects?: Record<string, unknown>;
	failureEffects?: Record<string, unknown>;
}

export interface PirateEvent {
	id: string;
	context: EventContext;
	biome: string | string[]; // 'jungle', 'volcanique', 'lagon', 'marais', or 'all'
	title: string;
	narrative: string;
	choices: EventChoice[];
	once?: boolean; // Can only happen once per game?
	crossTeamEffect?: boolean; // Affects other teams if true
}

export interface EventResolutionResult {
	eventId: string;
	choiceId: string;
	successChance: number;
	wasSuccessful: boolean;
	effectsApplied: Record<string, unknown>;
	teamStatesAffected: string[]; // List of team IDs affected
}

// ============ ÉTAT DE JEU LIÉ AUX MISSIONS ============

export interface GameMissionState {
	activeMissions: TeamMissionState[];
	completedEvents: Set<string>;
	teamAlliances: Map<string, Set<string>>;
	currentEventQueue: string[];
}
