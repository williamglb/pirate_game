import { describe, expect, it } from 'vitest';

import { MissionResolutionsService } from '../src/modules/missions/mission-resolutions.service';

describe('MissionResolutionsService', () => {
	it('stores and queries mission resolutions', () => {
		const service = new MissionResolutionsService();
		service.record({
			dilemmaIndex: 1,
			teamId: 3,
			teamName: 'Team Rouge',
			islandId: 'island-fog',
			missionId: 'secondary-1',
			missionCategory: 'secondary',
			missionTitle: 'Cartographier la brume',
			rewardTreasures: 3,
		});

		expect(service.hasResolution(1, 3, 'secondary-1')).toBe(true);
		expect(service.hasResolution(1, 3, 'primary')).toBe(false);
		expect(service.hasResolution(1, 99, 'secondary-1')).toBe(false);
		expect(service.getByDilemma(1)).toEqual([
			expect.objectContaining({
				teamId: 3,
				missionId: 'secondary-1',
				missionCategory: 'secondary',
				rewardTreasures: 3,
			}),
		]);
		expect(service.getAll()).toHaveLength(1);
	});

	it('clears all resolution history', () => {
		const service = new MissionResolutionsService();
		service.record({
			dilemmaIndex: 0,
			teamId: 1,
			teamName: 'Team Bleu',
			islandId: 'island-skull',
			missionId: 'secret',
			missionCategory: 'secret',
			missionTitle: 'Mutinerie invisible',
			rewardTreasures: 2,
		});

		service.clear();
		expect(service.getAll()).toEqual([]);
	});
});
