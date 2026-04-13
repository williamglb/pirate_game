import { describe, expect, it } from 'vitest';

import { DilemmasService } from '../src/modules/dilemmas/dilemmas.service';
import { GamestateService } from '../src/modules/gamestate/gamestate.service';
import { VotesService } from '../src/modules/votes/votes.service';

describe('VotesService', () => {
	it('forwards votes to gamestate and exposes snapshot', () => {
		const gamestate = new GamestateService(new DilemmasService());
		const votesService = new VotesService(gamestate);

		gamestate.startVote();
		votesService.vote('team-1', 'B');
		const snapshot = votesService.getSnapshot();

		expect(snapshot.voteOpen).toBe(true);
		expect(snapshot.voteCounts).toEqual({ A: 0, B: 1 });
		expect(snapshot.votes).toEqual({ 'team-1': 'B' });
	});
});
