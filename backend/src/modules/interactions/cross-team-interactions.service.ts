import type { CrossTeamInteraction } from '../missions/mission.types';

export interface TeamInteractionOffer {
	id: string;
	fromTeamId: string;
	toTeamId: string;
	type: 'alliance' | 'trade' | 'gift' | 'steal' | 'information_share';
	items?: string[];
	information?: string;
	expiresAt: number;
	status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

export interface TeamAlliance {
	team1Id: string;
	team2Id: string;
	effect: 'bonus_movement' | 'shared_inventory' | 'mutual_protection';
	turnsRemaining: number;
	createdAt: number;
}

/**
 * Service responsable des interactions croisées entre équipes.
 * V1: Alliances, échanges, information sharing
 * V2: Vol avec système de réputation, espionnage, trahison forcée
 */
export class CrossTeamInteractionsService {
	private alliances: Map<string, TeamAlliance> = new Map();
	private interactionOffers: Map<string, TeamInteractionOffer> = new Map();
	private teamRelations: Map<string, Map<string, number>> = new Map(); // Relation score between teams

	/**
	 * Crée une alliance entre deux équipes
	 */
	createAlliance(
		team1Id: string,
		team2Id: string,
		effect: 'bonus_movement' | 'shared_inventory' | 'mutual_protection' = 'bonus_movement',
		durationTurns = 3,
	): TeamAlliance {
		const allianceId = `alliance_${team1Id}_${team2Id}`;
		const alliance: TeamAlliance = {
			team1Id,
			team2Id,
			effect,
			turnsRemaining: durationTurns,
			createdAt: Date.now(),
		};

		this.alliances.set(allianceId, alliance);

		// Mettre à jour les relations (positive)
		this.updateTeamRelation(team1Id, team2Id, 10);
		this.updateTeamRelation(team2Id, team1Id, 10);

		return alliance;
	}

	/**
	 * Vérifie si deux équipes sont alliées
	 */
	areAllied(team1Id: string, team2Id: string): boolean {
		for (const alliance of this.alliances.values()) {
			if (
				(alliance.team1Id === team1Id && alliance.team2Id === team2Id && alliance.turnsRemaining > 0) ||
				(alliance.team1Id === team2Id && alliance.team2Id === team1Id && alliance.turnsRemaining > 0)
			) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Rompt une alliance entre deux équipes
	 */
	breakAlliance(team1Id: string, team2Id: string) {
		const allianceId = `alliance_${team1Id}_${team2Id}`;
		if (this.alliances.has(allianceId)) {
			this.alliances.delete(allianceId);
		}

		// Mettre à jour les relations (négative)
		this.updateTeamRelation(team1Id, team2Id, -5);
		this.updateTeamRelation(team2Id, team1Id, -5);
	}

	/**
	 * Crée une offre d'interaction entre deux équipes
	 */
	createInteractionOffer(
		fromTeamId: string,
		toTeamId: string,
		type: 'alliance' | 'trade' | 'gift' | 'steal' | 'information_share',
		options?: { items?: string[]; information?: string; expiresInSeconds?: number },
	): TeamInteractionOffer {
		const offerId = `offer_${Date.now()}_${Math.random()}`;
		const offer: TeamInteractionOffer = {
			id: offerId,
			fromTeamId,
			toTeamId,
			type,
			items: options?.items,
			information: options?.information,
			expiresAt: Date.now() + ((options?.expiresInSeconds ?? 120) * 1000),
			status: 'pending',
		};

		this.interactionOffers.set(offerId, offer);
		return offer;
	}

	getOfferById(offerId: string): TeamInteractionOffer | null {
		return this.interactionOffers.get(offerId) ?? null;
	}

	/**
	 * Accepte une offre d'interaction
	 */
	acceptInteractionOffer(offerId: string): TeamInteractionOffer | null {
		const offer = this.interactionOffers.get(offerId);
		if (!offer || Date.now() > offer.expiresAt) {
			return null;
		}

		offer.status = 'accepted';
		return offer;
	}

	/**
	 * Rejette une offre d'interaction
	 */
	rejectInteractionOffer(offerId: string): TeamInteractionOffer | null {
		const offer = this.interactionOffers.get(offerId);
		if (!offer) {
			return null;
		}

		if (offer.status === 'pending') {
			offer.status = 'rejected';
			// Mettre à jour les relations (légèrement négatives)
			this.updateTeamRelation(offer.toTeamId, offer.fromTeamId, -1);
		}

		return offer;
	}

	/**
	 * Exécute l'effet d'une interaction (après acceptation)
	 * Retourne les changements d'état pour chaque équipe
	 */
	executeInteractionEffect(
		offer: TeamInteractionOffer,
		team1State: Record<string, unknown>,
		team2State: Record<string, unknown>,
	): {
		team1StateChanges: Record<string, unknown>;
		team2StateChanges: Record<string, unknown>;
	} {
		const team1Changes: Record<string, unknown> = {};
		const team2Changes: Record<string, unknown> = {};

		switch (offer.type) {
			case 'alliance':
				this.createAlliance(offer.fromTeamId, offer.toTeamId);
				team1Changes.alliances = (team1State.alliances as string[] || []).concat(offer.toTeamId);
				team2Changes.alliances = (team2State.alliances as string[] || []).concat(offer.fromTeamId);
				break;

			case 'trade':
				// Échange bidirectionnel d'items
				if (offer.items && offer.items.length > 0) {
					const team1Inventory = team1State.inventory as string[] || [];
					const team2Inventory = team2State.inventory as string[] || [];

					// Déplacer items de team1 à team2
					for (const item of offer.items) {
						const idx = team1Inventory.indexOf(item);
						if (idx >= 0) {
							team1Inventory.splice(idx, 1);
							team2Inventory.push(item);
						}
					}

					team1Changes.inventory = team1Inventory;
					team2Changes.inventory = team2Inventory;
				}
				this.updateTeamRelation(offer.fromTeamId, offer.toTeamId, 5);
				break;

			case 'gift':
				// Donation unidirectionnelle
				if (offer.items && offer.items.length > 0) {
					const team2Inventory = team2State.inventory as string[] || [];
					team2Inventory.push(...offer.items);
					team2Changes.inventory = team2Inventory;
				}
				this.updateTeamRelation(offer.toTeamId, offer.fromTeamId, 8);
				break;

			case 'information_share':
				// Partage d'information
				if (offer.information) {
					team2Changes.sharedInformation = offer.information;
				}
				this.updateTeamRelation(offer.toTeamId, offer.fromTeamId, 3);
				break;

			case 'steal':
				// Vol (déjà validé en probabilité ou duel)
				if (offer.items && offer.items.length > 0) {
					const team2Inventory = team2State.inventory as string[] || [];
					const stolenItems: string[] = [];

					for (const item of offer.items) {
						const idx = team2Inventory.indexOf(item);
						if (idx >= 0) {
							team2Inventory.splice(idx, 1);
							stolenItems.push(item);
						}
					}

					const team1Inventory = team1State.inventory as string[] || [];
					team1Inventory.push(...stolenItems);
					team1Changes.inventory = team1Inventory;
					team2Changes.inventory = team2Inventory;

					this.updateTeamRelation(offer.toTeamId, offer.fromTeamId, -10);
				}
				break;
		}

		return { team1StateChanges: team1Changes, team2StateChanges: team2Changes };
	}

	/**
	 * Met à jour la relation entre deux équipes
	 */
	private updateTeamRelation(team1Id: string, team2Id: string, delta: number) {
		if (!this.teamRelations.has(team1Id)) {
			this.teamRelations.set(team1Id, new Map());
		}

		const relations = this.teamRelations.get(team1Id)!;
		const currentRelation = relations.get(team2Id) || 0;
		relations.set(team2Id, Math.max(-100, Math.min(100, currentRelation + delta)));
	}

	/**
	 * Récupère la relation entre deux équipes
	 */
	getTeamRelation(team1Id: string, team2Id: string): number {
		const relations = this.teamRelations.get(team1Id);
		return relations?.get(team2Id) ?? 0;
	}

	/**
	 * Récupère toutes les alliances actives
	 */
	getActiveAlliances(): TeamAlliance[] {
		return Array.from(this.alliances.values()).filter((a) => a.turnsRemaining > 0);
	}

	/**
	 * Met à jour la durée des alliances (appelé chaque tour)
	 */
	decrementAllianceDurations() {
		for (const alliance of this.alliances.values()) {
			alliance.turnsRemaining--;
			if (alliance.turnsRemaining <= 0) {
				this.alliances.delete(`alliance_${alliance.team1Id}_${alliance.team2Id}`);
			}
		}
	}

	/**
	 * Récupère les offres en attente pour une équipe
	 */
	getPendingOffersForTeam(teamId: string): TeamInteractionOffer[] {
		return Array.from(this.interactionOffers.values()).filter(
			(offer) => offer.toTeamId === teamId && offer.status === 'pending' && Date.now() <= offer.expiresAt,
		);
	}

	/**
	 * Valide si une interaction est autorisée par les règles de mission croisée
	 */
	isInteractionAllowedByMission(
		missionCrossTeamRules: CrossTeamInteraction,
		interactionType: 'trade' | 'steal' | 'alliance' | 'information_share' | 'negotiation',
	): boolean {
		switch (interactionType) {
			case 'trade':
				return missionCrossTeamRules.allowTrade ?? false;
			case 'steal':
				return missionCrossTeamRules.allowSteal ?? false;
			case 'alliance':
				return missionCrossTeamRules.allowAlliance ?? false;
			case 'information_share':
				return missionCrossTeamRules.allowInformationShare ?? false;
			case 'negotiation':
				return missionCrossTeamRules.allowNegotiation ?? false;
			default:
				return false;
		}
	}

	/**
	 * Réinitialise complètement l'état des interactions (nouvelle partie)
	 */
	reset() {
		this.alliances.clear();
		this.interactionOffers.clear();
		this.teamRelations.clear();
	}
}
