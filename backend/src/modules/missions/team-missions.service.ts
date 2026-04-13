import type {
	TeamMissionState,
	PirateMission,
	GameMissionState,
	MissionObjective,
} from '../missions/mission.types';
import * as missionsData from '../../data/missions-pirate.json';

/**
 * Service pour gérer l'état et la progression des missions d'équipe.
 * Responsable de:
 * - Assignation des missions à une équipe
 * - Suivi de la progression
 * - Résolution de l'objectif
 * - Évaluation des conditions de réussite/échec
 */
export class TeamMissionsService {
	private missions: Map<string, PirateMission> = new Map();
	private teamMissions: Map<string, TeamMissionState[]> = new Map(); // teamId -> missions
	private gameMissionState: GameMissionState = {
		activeMissions: [],
		completedEvents: new Set(),
		teamAlliances: new Map(),
		currentEventQueue: [],
	};

	constructor() {
		this.initializeMissions();
	}

	/**
	 * Charge toutes les missions disponibles
	 */
	private initializeMissions() {
		const missionList = ((Array.isArray(missionsData)
			? missionsData
			: (missionsData as { default?: unknown[] }).default) ?? [])
			.filter((mission): mission is PirateMission => typeof mission === 'object' && mission !== null)
			.filter((mission) => mission.type === 'primary' || mission.type === 'secondary');

		missionList.forEach((mission) => {
			this.missions.set(mission.id, mission);
		});

		const hasSecondary = missionList.some((mission) => mission.type === 'secondary');
		if (hasSecondary) {
			return;
		}

		const primaryMissions = missionList.filter((mission) => mission.type === 'primary');
		primaryMissions.forEach((mission) => {
			const secondaryFallback: PirateMission = {
				...mission,
				id: `${mission.id}__secondary`,
				type: 'secondary',
			};
			this.missions.set(secondaryFallback.id, secondaryFallback);
		});
	}

	/**
	 * Récupère une mission par ID
	 */
	getMissionById(missionId: string): PirateMission | null {
		return this.missions.get(missionId) || null;
	}

	/**
	 * Retourne toutes les missions principales disponibles
	 */
	getMainMissions(): PirateMission[] {
		return Array.from(this.missions.values()).filter((m) => m.type === 'primary');
	}

	/**
	 * Retourne toutes les missions secondaires disponibles
	 */
	getSecondaryMissions(): PirateMission[] {
		return Array.from(this.missions.values()).filter((m) => m.type === 'secondary');
	}

	/**
	 * Assigne des missions à une équipe (1 principale + 2 secondaires)
	 * Peut être appelé au début du jeu ou lors d'un renouvellement
	 */
	assignMissionsToTeam(teamId: string, primary?: string, secondary1?: string, secondary2?: string) {
		// Sélectionner les missions si non spécifiées
		const mainMissions = this.getMainMissions();
		const secondaryMissions = this.getSecondaryMissions();
		const assignedMissionIds = new Set(
			Array.from(this.teamMissions.values())
				.flat()
				.map((mission) => mission.missionId),
		);

		const pickRandom = (list: PirateMission[]): PirateMission | undefined => {
			if (!list.length) return undefined;
			return list[Math.floor(Math.random() * list.length)];
		};

		const availablePrimary = mainMissions.filter((mission) => !assignedMissionIds.has(mission.id));
		const availableSecondary = secondaryMissions.filter((mission) => !assignedMissionIds.has(mission.id));

		const primaryMission = primary
			? this.missions.get(primary)
			: pickRandom(availablePrimary.length ? availablePrimary : mainMissions);

		const sec1 = secondary1
			? this.missions.get(secondary1)
			: pickRandom(availableSecondary.length ? availableSecondary : secondaryMissions);

		const secondaryPoolForSecondPick = secondaryMissions.filter((mission) => mission.id !== sec1?.id);
		const availableSecondaryForSecondPick = availableSecondary.filter((mission) => mission.id !== sec1?.id);

		const sec2 = secondary2
			? this.missions.get(secondary2)
			: pickRandom(
				availableSecondaryForSecondPick.length
					? availableSecondaryForSecondPick
					: secondaryPoolForSecondPick.length
						? secondaryPoolForSecondPick
						: secondaryMissions,
			);

		if (!primaryMission || !sec1 || !sec2) {
			throw new Error('Impossible d\'assigner les missions: missions non trouvées');
		}

		const missionStates: TeamMissionState[] = [primaryMission, sec1, sec2].map((mission) => ({
			missionId: mission.id,
			teamId,
			status: 'incomplete',
			progress: this.initializeProgress(mission.objective),
			inventory: [],
			failureCounter: 0,
			turnCounter: 0,
			alliances: [],
			cursed: false,
			power: 0,
			infamy: 0,
		}));

		this.teamMissions.set(teamId, missionStates);
		return missionStates;
	}

	/**
	 * Initialise la progression pour une mission donnée
	 */
	private initializeProgress(objective: MissionObjective): Record<string, boolean | number> {
		const progress: Record<string, boolean | number> = {};

		switch (objective.type) {
			case 'collect_items':
			case 'collect_unique_items':
				if (objective.requiredItems) {
					objective.requiredItems.forEach((item) => {
						progress[item] = false;
					});
				}
				break;

			case 'neutralize_target':
				if (objective.requiredConditions) {
					objective.requiredConditions.forEach((cond) => {
						progress[cond] = false;
					});
				}
				break;

			case 'solve_puzzle':
				progress.cluesFound = 0;
				if (objective.cluesRequired) {
					progress.cluesNeeded = objective.cluesRequired;
				}
				break;

			case 'build_relationship':
				progress.relationship = 0;
				progress.maxRelationship = 100;
				break;

			case 'break_curse':
				if (objective.requiredItems) {
					objective.requiredItems.forEach((item) => {
						progress[item] = false;
					});
				}
				break;

			case 'win_votes':
				progress.winningVotes = 0;
				progress.votesNeeded = objective.voteWinsRequired ?? 0;
				break;

			case 'accumulate_cursed_treasures':
				progress.cursedTreasures = 0;
				progress.cursedTreasuresNeeded = objective.treasuresRequired ?? 0;
				break;

			case 'accumulate_influence':
				progress.influence = 0;
				progress.influenceNeeded = objective.influenceRequired ?? 0;
				break;
		}

		return progress;
	}

	/**
	 * Récupère les missions d'une équipe
	 */
	getTeamMissions(teamId: string): TeamMissionState[] {
		return this.teamMissions.get(teamId) || [];
	}

	/**
	 * Récupère une mission spécifique d'une équipe
	 */
	getTeamMission(teamId: string, missionId: string): TeamMissionState | null {
		const missions = this.getTeamMissions(teamId);
		return missions.find((m) => m.missionId === missionId) || null;
	}

	/**
	 * Met à jour l'inventaire d'une mission d'équipe
	 */
	updateMissionInventory(teamId: string, missionId: string, items: string[]) {
		const mission = this.getTeamMission(teamId, missionId);
		if (mission) {
			mission.inventory = items;
		}
	}

	/**
	 * Ajoute un item à l'inventaire de mission
	 */
	addMissionItem(teamId: string, missionId: string, item: string) {
		const mission = this.getTeamMission(teamId, missionId);
		if (mission && !mission.inventory.includes(item)) {
			mission.inventory.push(item);
		}
	}

	/**
	 * Retire un item de l'inventaire de mission
	 */
	removeMissionItem(teamId: string, missionId: string, item: string) {
		const mission = this.getTeamMission(teamId, missionId);
		if (mission) {
			const idx = mission.inventory.indexOf(item);
			if (idx >= 0) {
				mission.inventory.splice(idx, 1);
			}
		}
	}

	/**
	 * Met à jour la progression d'une mission
	 */
	updateMissionProgress(teamId: string, missionId: string, progressUpdates: Record<string, unknown>) {
		const mission = this.getTeamMission(teamId, missionId);
		if (mission) {
			mission.progress = { ...mission.progress, ...progressUpdates } as Record<string, boolean | number>;
		}
	}

	/**
	 * Vérifie si une mission est complète (objectif atteint)
	 */
	isMissionComplete(teamId: string, missionId: string): boolean {
		const mission = this.getTeamMission(teamId, missionId);
		if (!mission) {
			return false;
		}

		const missionDef = this.getMissionById(missionId);
		if (!missionDef) {
			return false;
		}

		// Vérifier chaque type d'objectif
		switch (missionDef.objective.type) {
			case 'collect_items':
			case 'collect_unique_items':
				if (missionDef.objective.requiredItems) {
					return missionDef.objective.requiredItems.every((item) => mission.progress[item]);
				}
				break;

			case 'neutralize_target':
				if (missionDef.objective.requiredConditions) {
					return missionDef.objective.requiredConditions.every((cond) => mission.progress[cond]);
				}
				break;

			case 'solve_puzzle':
				return (mission.progress.cluesFound as number) >= (mission.progress.cluesNeeded as number);

			case 'build_relationship':
				return (mission.progress.relationship as number) >= (mission.progress.maxRelationship as number);

			case 'break_curse':
				if (missionDef.objective.requiredItems) {
					return missionDef.objective.requiredItems.every((item) => mission.progress[item]);
				}
				break;

			case 'win_votes':
				return (mission.progress.winningVotes as number) >= (mission.progress.votesNeeded as number);

			case 'accumulate_cursed_treasures':
				return (mission.progress.cursedTreasures as number) >= (mission.progress.cursedTreasuresNeeded as number);

			case 'accumulate_influence':
				return (mission.progress.influence as number) >= (mission.progress.influenceNeeded as number);
		}

		return false;
	}

	/**
	 * Vérifie si une mission a échoué (conditions d'échec atteintes)
	 */
	isMissionFailed(teamId: string, missionId: string): boolean {
		const mission = this.getTeamMission(teamId, missionId);
		if (!mission) {
			return false;
		}

		const missionDef = this.getMissionById(missionId);
		if (!missionDef) {
			return false;
		}

		const failCond = missionDef.failureConditions;

		// Vérifier les conditions d'échec
		if (failCond.maxLostItems && mission.inventory.length === 0) {
			return true;
		}

		if (failCond.failedConfrontations && mission.failureCounter >= failCond.failedConfrontations) {
			return true;
		}

		if (failCond.turnLimit && mission.turnCounter >= failCond.turnLimit) {
			return true;
		}

		if (failCond.angryEncounters && mission.failureCounter >= failCond.angryEncounters) {
			return true;
		}

		// Condition générale par défaut: si trop d'échecs, la mission échoue
		if (mission.failureCounter >= 3) {
			return true;
		}

		return false;
	}

	/**
	 * Met à jour le statut d'une mission
	 */
	updateMissionStatus(teamId: string, missionId: string, status: 'incomplete' | 'active' | 'success' | 'failed') {
		const mission = this.getTeamMission(teamId, missionId);
		if (mission) {
			mission.status = status;
		}
	}

	/**
	 * Récupère le résumé des missions d'une équipe
	 */
	getMissionsSummary(teamId: string): {
		primary: TeamMissionState | null;
		secondary: TeamMissionState[];
		completionPercentage: number;
	} {
		const missions = this.getTeamMissions(teamId);
		const primary = missions.find((m) => {
			const def = this.getMissionById(m.missionId);
			return def?.type === 'primary';
		}) || null;

		const secondary = missions.filter((m) => {
			const def = this.getMissionById(m.missionId);
			return def?.type === 'secondary';
		});

		const completed = missions.filter((m) => m.status === 'success').length;
		const completionPercentage = (completed / missions.length) * 100;

		return { primary, secondary, completionPercentage };
	}

	/**
	 * Applique les effets d'une résolution d'incident à une mission
	 */
	applyEventEffectsToMission(teamId: string, missionId: string, effects: Record<string, unknown>) {
		const mission = this.getTeamMission(teamId, missionId);
		if (!mission) {
			return;
		}

		for (const [key, value] of Object.entries(effects)) {
			switch (key) {
				case 'addItem':
					this.addMissionItem(teamId, missionId, value as string);
					break;

				case 'removeGold':
					// Gold n'est pas dans la mission locale, mais dans GlobalTeamState
					break;

				case 'unlockProgress':
					this.updateMissionProgress(teamId, missionId, {
						[value as string]: true,
					});
					break;

				case 'completeMission':
					this.updateMissionStatus(teamId, missionId, 'success');
					break;

				case 'incrementFailure':
					mission.failureCounter += value as number;
					break;

				case 'triggerCurse':
					mission.cursed = true;
					break;

				case 'addPower':
					mission.power += value as number;
					break;

				case 'addInfamy':
					mission.infamy += value as number;
					break;
			}
		}
	}

	/**
	 * Réinitialise l'état des missions (nouvelle partie)
	 */
	resetAllMissions() {
		this.teamMissions.clear();
		this.gameMissionState = {
			activeMissions: [],
			completedEvents: new Set(),
			teamAlliances: new Map(),
			currentEventQueue: [],
		};
	}

	/**
	 * Récupère les statistiques globales des missions
	 */
	getGlobalMissionStats(): {
		totalTeamMissions: number;
		activeMissions: number;
		completedMissions: number;
		failedMissions: number;
	} {
		let active = 0;
		let completed = 0;
		let failed = 0;

		for (const missions of this.teamMissions.values()) {
			for (const mission of missions) {
				if (mission.status === 'active') {
					active++;
				} else if (mission.status === 'success') {
					completed++;
				} else if (mission.status === 'failed') {
					failed++;
				}
			}
		}

		return {
			totalTeamMissions: this.teamMissions.size * 3,
			activeMissions: active,
			completedMissions: completed,
			failedMissions: failed,
		};
	}
}
