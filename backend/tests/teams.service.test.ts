import { describe, expect, it } from 'vitest';

import { TeamsService } from '../src/modules/teams/teams.service';

describe('TeamsService', () => {
	it('starts with no team by default', () => {
		const service = new TeamsService();

		expect(service.getAll()).toEqual([]);
	});

	it('creates a team with incremented id and default resources', () => {
		const service = new TeamsService();

		const team = service.create({ name: 'Team Noir' });

		expect(team.id).toBe(1);
		expect(team.name).toBe('Team Noir');
		expect(team.treasures).toBe(0);
		expect(team.cards).toBe(0);
		expect(team.inventory).toEqual([]);
	});

	it('updates an existing team', () => {
		const service = new TeamsService();
		service.create({ name: 'Team Rouge' });

		const updated = service.update(1, { treasures: 5, cards: 2, inventory: ['carte'] });

		expect(updated).toBeDefined();
		expect(updated?.treasures).toBe(5);
		expect(updated?.cards).toBe(2);
		expect(updated?.inventory).toEqual(['carte']);
	});

	it('applies rewards without dropping below zero', () => {
		const service = new TeamsService();
		service.create({ name: 'Team Rouge' });
		service.create({ name: 'Team Bleu' });

		service.applyRewardToAll({ treasures: -10, cards: -10 });
		const allTeams = service.getAll();

		expect(allTeams.every((team) => team.treasures >= 0)).toBe(true);
		expect(allTeams.every((team) => team.cards >= 0)).toBe(true);
	});
});
