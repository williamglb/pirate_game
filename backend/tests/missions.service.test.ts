import { describe, expect, it } from 'vitest';

import { DilemmasService } from '../src/modules/dilemmas/dilemmas.service';
import { GamestateService } from '../src/modules/gamestate/gamestate.service';
import { IslandsService } from '../src/modules/islands/islands.service';
import { MissionsService } from '../src/modules/missions/missions.service';

describe('MissionsService', () => {
	it('returns a mission for the current island', () => {
		const gamestate = new GamestateService(new DilemmasService());
		const service = new MissionsService(gamestate, new IslandsService());

		const mission = service.getCurrentMission();

		expect(mission).toBeTruthy();
		expect(mission?.islandId).toBeTruthy();
		expect(mission?.missions).toHaveLength(3);
		expect(mission?.missions.map((item) => item.id)).toEqual([
			'primary',
			'secondary-1',
			'secondary-2',
		]);
		expect(mission?.missions.find((item) => item.id === 'primary')?.rewardTreasures).toBe(5);
		expect(mission?.missions.filter((item) => item.category === 'secondary')).toHaveLength(2);
	});

	it('adds a journey hint after votes', () => {
		const gamestate = new GamestateService(new DilemmasService());
		gamestate.startVote(30);
		gamestate.registerVote('team-1', 'A');
		gamestate.closeVote();

		const service = new MissionsService(gamestate, new IslandsService());
		const mission = service.getCurrentMission();

		expect(mission?.journeyHint).toContain('approche audacieuse');
	});
});
