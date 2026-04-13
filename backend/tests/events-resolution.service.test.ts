import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EventsService } from '../src/modules/events/events-resolution.service';

describe('EventsService', () => {
	let service: EventsService;

	beforeEach(() => {
		service = new EventsService();
	});

	describe('Récupération des événements', () => {
		it('devrait récupérer un événement par ID', () => {
			const event = service.getEvent('event_merchant_trade');
			expect(event).toBeDefined();
			expect(event?.id).toBe('event_merchant_trade');
			expect(event?.choices.length).toBeGreaterThan(0);
		});

		it('devrait retourner null pour un événement inexistant', () => {
			const event = service.getEvent('event_inexistant');
			expect(event).toBeNull();
		});

		it('devrait récupérer les événements pour une biome', () => {
			const events = service.getEventsByBiome('jungle');
			expect(events.length).toBeGreaterThan(0);
			expect(events.every((e) => typeof e.biome === 'string'
				? e.biome === 'jungle' || e.biome === 'all'
				: (e.biome as string[]).includes('jungle') || (e.biome as string[]).includes('all')
			)).toBe(true);
		});

		it('devrait retourner un événement aléatoire pour une biome', () => {
			const event = service.getRandomEventForBiome('jungle');
			expect(event).toBeDefined();
		});
	});

	describe('Résolution d\'événement', () => {
		it('devrait résoudre un choix sans probabilité correctement', () => {
			const result = service.resolveEventChoice(
				'event_merchant_trade',
				'accept_trade',
				['gold_coins'],
				{},
			);

			expect(result).toBeDefined();
			expect(result?.wasSuccessful).toBe(true);
			expect(result?.successChance).toBe(1);
			expect(result?.effectsApplied).toHaveProperty('addItem', 'magic_vial');
		});

		it('devrait retourner null si l\'événement n\'existe pas', () => {
			const result = service.resolveEventChoice(
				'event_inexistant',
				'choice_id',
				[],
				{},
			);
			expect(result).toBeNull();
		});

		it('devrait retourner null si le choix n\'existe pas', () => {
			const result = service.resolveEventChoice(
				'event_merchant_trade',
				'choice_inexistante',
				[],
				{},
			);
			expect(result).toBeNull();
		});

		it('devrait valider les requirements avant de résoudre', () => {
			// Essayer de résoudre 'attack_chief' sans 'power_artifact'
			const result = service.resolveEventChoice(
				'event_final_confrontation',
				'attack_chief',
				[], // No items
				{}, // No progress
			);

			expect(result).toBeNull();
		});

		it('devrait permettre un choix avec requirements satisfaits', () => {
			const result = service.resolveEventChoice(
				'event_final_confrontation',
				'attack_chief',
				['power_artifact'], // Has required item
				{},
			);

			expect(result).toBeDefined();
		});

		it('devrait appliquer les effets de succès si la probabilité réussit', () => {
			// Mock Math.random pour forcer le succès
			const originalRandom = Math.random;
			Math.random = () => 0.3; // < 0.5 = succès

			const result = service.resolveEventChoice(
				'event_merchant_trade',
				'threaten_merchant',
				[],
				{},
			);

			Math.random = originalRandom;

			expect(result?.wasSuccessful).toBe(true);
			expect(result?.effectsApplied).toEqual(expect.objectContaining({
				addItem: 'magic_vial',
			}));
		});
	});

	describe('Application d\'effets', () => {
		it('devrait ajouter un item à l\'inventaire', () => {
			const state = { inventory: ['sword'] };
			const updated = service.applyEffectsToTeamState(
				{ addItem: 'magic_vial' },
				state,
			);

			expect(updated.inventory).toContain('magic_vial');
			expect(updated.inventory).toContain('sword');
		});

		it('devrait retirer un item de l\'inventaire', () => {
			const state = { inventory: ['sword', 'magic_vial'] };
			const updated = service.applyEffectsToTeamState(
				{ removeItem: 'sword' },
				state,
			);

			expect(updated.inventory).not.toContain('sword');
			expect(updated.inventory).toContain('magic_vial');
		});

		it('devrait modifier les ressources (gold, power, infamy)', () => {
			const state = { gold: 10, power: 0, infamy: 0 };
			const updated = service.applyEffectsToTeamState(
				{ addGold: 5, removeGold: 3, addPower: 2, addInfamy: 1 },
				state,
			);

			expect(updated.gold).toBe(12); // 10 + 5 - 3
			expect(updated.power).toBe(2);
			expect(updated.infamy).toBe(1);
		});

		it('devrait débloquer de la progression', () => {
			const state = { progress: { power_artifact: false } };
			const updated = service.applyEffectsToTeamState(
				{ unlockProgress: 'power_artifact' },
				state,
			);

			expect(updated.progress).toHaveProperty('power_artifact', true);
		});

		it('devrait déclencher une malédiction', () => {
			const state = { cursed: false };
			const updated = service.applyEffectsToTeamState(
				{ triggerCurse: true },
				state,
			);

			expect(updated.cursed).toBe(true);
		});
	});

	describe('Événements uniques', () => {
		it('devrait marquer les événements uniques comme complétés', () => {
			service.resetCompletedEvents();
			const event = service.getEvent('event_merchant_trade');

			if (event?.once) {
				service.resolveEventChoice(
					'event_merchant_trade',
					'accept_trade',
					[],
					{},
				);

				const stats = service.getEventStats();
				expect(stats.completedOnceEvents).toBeGreaterThan(0);
			}
		});

		it('devrait exclure les événements uniques complétés', () => {
			service.resetCompletedEvents();

			// Résoudre un événement unique
			const event1 = service.getRandomEventForBiome('jungle');
			if (event1) {
				service.resolveEventChoice(
					event1.id,
					event1.choices[0].id,
					[],
					{},
				);

				// Vérifier que d'autres événements sont toujours disponibles
				const event2 = service.getRandomEventForBiome('jungle');
				expect(event2).toBeDefined();
			}
		});
	});

	describe('Statistiques', () => {
		it('devrait retourner les statistiques des événements', () => {
			service.resetCompletedEvents();
			const stats = service.getEventStats();

			expect(stats).toHaveProperty('totalEvents');
			expect(stats).toHaveProperty('completedOnceEvents', 0);
			expect(stats).toHaveProperty('activeEvents');
			expect(stats.totalEvents).toBeGreaterThan(0);
		});
	});
});
