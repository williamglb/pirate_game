import type { PirateEvent, EventChoice, EventResolutionResult } from '../missions/mission.types';
import * as eventsData from '../../data/events.json';

/**
 * Service responsable de la résolution des événements.
 * Gère la logique de probabilités, les effets, et les interactions croisées.
 * V1: Support des choix simples, des probabilités de succès/échec
 * V2: Event chaining, conditions dynamiques, état global des événements
 */
export class EventsService {
	private events: Map<string, PirateEvent> = new Map();
	private completedEvents: Set<string> = new Set();

	constructor() {
		this.initializeEvents();
	}

	/**
	 * Charge tous les événements disponibles
	 */
	private initializeEvents() {
		const eventList = Array.isArray(eventsData) ? eventsData : (eventsData as any).default;
		eventList.forEach((event: PirateEvent) => {
			this.events.set(event.id, event);
		});
	}

	/**
	 * Récupère un événement par ID
	 */
	getEvent(eventId: string): PirateEvent | null {
		return this.events.get(eventId) || null;
	}

	/**
	 * Récupère tous les événements possibles pour une biome donnée
	 */
	getEventsByBiome(biome: string): PirateEvent[] {
		return Array.from(this.events.values()).filter((event) => {
			if (typeof event.biome === 'string') {
				return event.biome === 'all' || event.biome === biome;
			}
			return event.biome.includes(biome) || event.biome.includes('all');
		});
	}

	/**
	 * Récupère un événement aléatoire pour une biome
	 * Exclut les événements uniques déjà complétés
	 */
	getRandomEventForBiome(biome: string, excludeOnce = true): PirateEvent | null {
		const availableEvents = this.getEventsByBiome(biome).filter((event) => {
			if (excludeOnce && event.once && this.completedEvents.has(event.id)) {
				return false;
			}
			return true;
		});

		if (availableEvents.length === 0) {
			return null;
		}

		return availableEvents[Math.floor(Math.random() * availableEvents.length)];
	}

	/**
	 * Vérifie si une équipe peut effectuer un choix (satisfait les requirements)
	 */
	canPerformChoice(
		choice: EventChoice,
		teamInventory: string[],
		teamProgress: Record<string, boolean | number>,
	): boolean {
		if (!choice.requirements || choice.requirements.length === 0) {
			return true;
		}

		return choice.requirements.every((req: string) => {
			// Vérifier l'inventaire
			if (teamInventory.includes(req)) {
				return true;
			}
			// Vérifier la progression
			if (teamProgress[req]) {
				return true;
			}
			return false;
		});
	}

	/**
	 * Résout un événement: calcule si le choix réussit et prépare les effets
	 * @returns Objet avec succès/échec et les effets à appliquer
	 */
	resolveEventChoice(
		eventId: string,
		choiceId: string,
		teamInventory: string[],
		teamProgress: Record<string, boolean | number>,
	): EventResolutionResult | null {
		const event = this.getEvent(eventId);
		if (!event) {
			return null;
		}

		const choice = event.choices.find((c: EventChoice) => c.id === choiceId);
		if (!choice) {
			return null;
		}

		// Vérifier les requirements
		if (!this.canPerformChoice(choice, teamInventory, teamProgress)) {
			return null;
		}

		// Calculer le succès basé sur la probabilité
		const successChance = choice.chance ?? 1;
		const wasSuccessful = Math.random() <= successChance;

		// Préparer les résultats
		const result: EventResolutionResult = {
			eventId,
			choiceId,
			successChance,
			wasSuccessful,
			effectsApplied: {},
			teamStatesAffected: [],
		};

		// Appliquer les effets appropriés
		if (wasSuccessful && choice.successEffects) {
			result.effectsApplied = choice.successEffects;
		} else if (!wasSuccessful && choice.failureEffects) {
			result.effectsApplied = choice.failureEffects;
		} else if (choice.effects && !choice.successEffects && !choice.failureEffects) {
			// Choix sans probabilité
			result.effectsApplied = choice.effects;
		}

		// Marquer l'événement comme complété si c'est un événement unique
		if (event.once) {
			this.completedEvents.add(eventId);
		}

		return result;
	}

	/**
	 * Applique les effets d'une résolution d'événement à l'état d'une équipe
	 * @returns Map des changements effectués
	 */
	applyEffectsToTeamState(
		effects: Record<string, unknown>,
		currentTeamState: Record<string, unknown>,
	): Record<string, unknown> {
		const updatedState = { ...currentTeamState };

		for (const [key, value] of Object.entries(effects)) {
			switch (key) {
				case 'addItem':
					if (!Array.isArray(updatedState.inventory)) {
						updatedState.inventory = [];
					}
					(updatedState.inventory as string[]).push(value as string);
					break;

				case 'removeItem':
					if (Array.isArray(updatedState.inventory)) {
						const idx = (updatedState.inventory as string[]).indexOf(value as string);
						if (idx >= 0) {
							(updatedState.inventory as string[]).splice(idx, 1);
						}
					}
					break;

				case 'removeGold':
					updatedState.gold = Math.max(0, ((updatedState.gold as number) || 0) - (value as number));
					break;

				case 'addGold':
					updatedState.gold = ((updatedState.gold as number) || 0) + (value as number);
					break;

				case 'addPower':
					updatedState.power = ((updatedState.power as number) || 0) + (value as number);
					break;

				case 'addInfamy':
					updatedState.infamy = ((updatedState.infamy as number) || 0) + (value as number);
					break;

				case 'incrementFailure':
					updatedState.failureCounter = ((updatedState.failureCounter as number) || 0) + (value as number);
					break;

				case 'unlockProgress':
					if (!updatedState.progress) {
						updatedState.progress = {};
					}
					(updatedState.progress as Record<string, unknown>)[value as string] = true;
					break;

				case 'completeMission':
					updatedState.missionStatus = 'success';
					break;

				case 'triggerCurse':
					updatedState.cursed = true;
					break;

				case 'createAlliance':
					if (!Array.isArray(updatedState.alliances)) {
						updatedState.alliances = [];
					}
					// Cette valeur sera resolue au niveau du service croisé
					break;

				case 'breakAlliance':
					updatedState.alliances = [];
					break;

				case 'loseTurn':
					updatedState.skipNextTurn = true;
					break;

				case 'removeRandomMissionItem':
					if (Array.isArray(updatedState.inventory) && (updatedState.inventory as string[]).length > 0) {
						const idx = Math.floor(Math.random() * (updatedState.inventory as string[]).length);
						(updatedState.inventory as string[]).splice(idx, 1);
					}
					break;

				default:
					// Les clés non reconnues sont préservées
					updatedState[key] = value;
			}
		}

		return updatedState;
	}

	/**
	 * Réinitialise les événements complétés (par ex., au démarrage d'une nouvelle partie)
	 */
	resetCompletedEvents() {
		this.completedEvents.clear();
	}

	/**
	 * Retourne les statistiques des événements
	 */
	getEventStats(): { totalEvents: number; completedOnceEvents: number; activeEvents: number } {
		const onceEvents = Array.from(this.events.values()).filter((e) => e.once).length;
		return {
			totalEvents: this.events.size,
			completedOnceEvents: this.completedEvents.size,
			activeEvents: this.events.size - this.completedEvents.size,
		};
	}
}
