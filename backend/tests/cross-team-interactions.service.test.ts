import { describe, it, expect, beforeEach } from 'vitest';
import { CrossTeamInteractionsService } from '../src/modules/interactions/cross-team-interactions.service';

describe('CrossTeamInteractionsService', () => {
	let service: CrossTeamInteractionsService;

	beforeEach(() => {
		service = new CrossTeamInteractionsService();
		service.reset();
	});

	describe('Alliances', () => {
		it('devrait créer une alliance entre deux équipes', () => {
			const alliance = service.createAlliance('team_red', 'team_blue', 'bonus_movement', 3);

			expect(alliance).toBeDefined();
			expect(alliance.team1Id).toBe('team_red');
			expect(alliance.team2Id).toBe('team_blue');
			expect(alliance.turnsRemaining).toBe(3);
		});

		it('devrait vérifier si deux équipes sont alliées', () => {
			service.createAlliance('team_red', 'team_blue');
			expect(service.areAllied('team_red', 'team_blue')).toBe(true);
			expect(service.areAllied('team_blue', 'team_red')).toBe(true);
		});

		it('ne devrait pas être allié si pas d\'alliance créée', () => {
			expect(service.areAllied('team_red', 'team_yellow')).toBe(false);
		});

		it('devrait casser une alliance', () => {
			service.createAlliance('team_red', 'team_blue');
			service.breakAlliance('team_red', 'team_blue');

			expect(service.areAllied('team_red', 'team_blue')).toBe(false);
		});

		it('devrait retourner les alliances actives', () => {
			service.createAlliance('team_red', 'team_blue');
			service.createAlliance('team_yellow', 'team_green');

			const alliances = service.getActiveAlliances();
			expect(alliances.length).toBe(2);
		});

		it('devrait supprimer les alliances expirées', () => {
			service.createAlliance('team_red', 'team_blue', 'bonus_movement', 1);
			expect(service.getActiveAlliances().length).toBe(1);

			service.decrementAllianceDurations();
			expect(service.getActiveAlliances().length).toBe(0);
		});
	});

	describe('Offres d\'interaction', () => {
		it('devrait créer une offre de trade', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'trade',
				{ items: ['sword', 'shield'] },
			);

			expect(offer.fromTeamId).toBe('team_red');
			expect(offer.toTeamId).toBe('team_blue');
			expect(offer.type).toBe('trade');
			expect(offer.status).toBe('pending');
		});

		it('devrait accepter une offre', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'trade',
			);

			const accepted = service.acceptInteractionOffer(offer.id);
			expect(accepted?.status).toBe('accepted');
		});

		it('devrait rejeter une offre', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'trade',
			);

			const rejected = service.rejectInteractionOffer(offer.id);
			expect(rejected?.status).toBe('rejected');
		});

		it('devrait retourner les offres en attente pour une équipe', () => {
			service.createInteractionOffer('team_red', 'team_blue', 'trade');
			service.createInteractionOffer('team_yellow', 'team_blue', 'trade');
			service.createInteractionOffer('team_blue', 'team_green', 'trade');

			const pending = service.getPendingOffersForTeam('team_blue');
			expect(pending.length).toBe(2);
			expect(pending.every((o) => o.toTeamId === 'team_blue')).toBe(true);
		});
	});

	describe('Exécution d\'interaction', () => {
		it('devrait créer une alliance via interaction', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'alliance',
			);

			service.acceptInteractionOffer(offer.id);

			const { team1StateChanges, team2StateChanges } = service.executeInteractionEffect(
				{...offer, status: 'accepted'},
				{},
				{},
			);

			expect(team1StateChanges).toHaveProperty('alliances');
			expect(team2StateChanges).toHaveProperty('alliances');
		});

		it('devrait exécuter un trade d\'items', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'trade',
				{ items: ['sword'] },
			);

			const team1State = { inventory: ['sword', 'shield'] };
			const team2State = { inventory: ['compass'] };

			const { team1StateChanges, team2StateChanges } = service.executeInteractionEffect(
				{...offer, status: 'accepted'},
				team1State,
				team2State,
			);

			expect(team1StateChanges.inventory).not.toContain('sword');
			expect(team2StateChanges.inventory).toContain('sword');
		});

		it('devrait exécuter un gift unidirectionnel', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'gift',
				{ items: ['health_potion'] },
			);

			const team1State = { inventory: ['health_potion'] };
			const team2State = { inventory: [] };

			const { team1StateChanges, team2StateChanges } = service.executeInteractionEffect(
				{...offer, status: 'accepted'},
				team1State,
				team2State,
			);

			expect(team2StateChanges.inventory).toContain('health_potion');
		});

		it('devrait exécuter le partage d\'information', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'information_share',
				{ information: 'Le trésor est à l\'est' },
			);

			const { team1StateChanges, team2StateChanges } = service.executeInteractionEffect(
				{...offer, status: 'accepted'},
				{},
				{},
			);

			expect(team2StateChanges.sharedInformation).toBe('Le trésor est à l\'est');
		});
	});

	describe('Relations entre équipes', () => {
		it('devrait initialiser la relation à 0', () => {
			const relation = service.getTeamRelation('team_red', 'team_blue');
			expect(relation).toBe(0);
		});

		it('devrait mettre à jour la relation après acceptation d\'alliance', () => {
			service.createAlliance('team_red', 'team_blue');
			const relation = service.getTeamRelation('team_red', 'team_blue');

			expect(relation).toBeGreaterThan(0);
		});

		it('devrait mettre à jour la relation après rejet d\'offre', () => {
			const offer = service.createInteractionOffer(
				'team_red',
				'team_blue',
				'trade',
			);
			service.rejectInteractionOffer(offer.id);

			const relation = service.getTeamRelation('team_blue', 'team_red');
			expect(relation).toBeLessThan(0);
		});
	});

	describe('Validation des interactions par mission rules', () => {
		it('devrait autoriser le trade si règles le permettent', () => {
			const rules = { allowTrade: true, description: '' };
			const allowed = service.isInteractionAllowedByMission(rules, 'trade');

			expect(allowed).toBe(true);
		});

		it('devrait interdire le vol si règles ne le permettent pas', () => {
			const rules = { allowSteal: false, description: '' };
			const allowed = service.isInteractionAllowedByMission(rules, 'steal');

			expect(allowed).toBe(false);
		});

		it('devrait retourner false pour les interactions non autorisées', () => {
			const rules = { allowAlliance: false, description: '' };
			const allowed = service.isInteractionAllowedByMission(rules, 'alliance');

			expect(allowed).toBe(false);
		});
	});

	describe('Réinitialisation', () => {
		it('devrait réinitialiser l\'état complet', () => {
			service.createAlliance('team_red', 'team_blue');
			service.createInteractionOffer('team_red', 'team_blue', 'trade');

			service.reset();

			expect(service.getActiveAlliances().length).toBe(0);
			expect(service.areAllied('team_red', 'team_blue')).toBe(false);
		});
	});
});
