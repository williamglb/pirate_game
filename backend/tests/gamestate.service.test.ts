import { describe, expect, it } from 'vitest';

import { DilemmasService } from '../src/modules/dilemmas/dilemmas.service';
import { GamestateService } from '../src/modules/gamestate/gamestate.service';

describe('GamestateService', () => {
	it('starts vote and resets vote counts', () => {
		const service = new GamestateService(new DilemmasService());

		service.startVote();
		service.registerVote('1', 'A');
		service.startVote();
		const state = service.getState();

		expect(state.voteOpen).toBe(true);
		expect(state.voteCounts).toEqual({ A: 0, B: 0 });
		expect(state.votes).toEqual({});
	});

	it('does not count votes when vote is closed', () => {
		const service = new GamestateService(new DilemmasService());

		service.registerVote('1', 'A');
		const state = service.getState();

		expect(state.voteCounts).toEqual({ A: 0, B: 0 });
		expect(state.votes).toEqual({});
	});

	it('closes vote and stores winner in path', () => {
		const service = new GamestateService(new DilemmasService());
		service.startVote();
		service.registerVote('1', 'A');
		service.registerVote('2', 'A');
		service.registerVote('3', 'B');

		const result = service.closeVote();

		expect(result.winner).toBe('A');
		expect(result.state.voteOpen).toBe(false);
		expect(result.state.path.at(-1)).toBe('A');
	});

	it('moves to next dilemma when available', () => {
		const service = new GamestateService(new DilemmasService());
		const before = service.getState().currentDilemmaId;

		const state = service.nextDilemma();

		expect(state.currentDilemmaId).not.toBe(before);
		expect(state.currentDilemmaIndex).toBe(1);
	});

	it('can configure dilemmas count and finish manually', () => {
		const service = new GamestateService(new DilemmasService());

		service.setTotalDilemmasToPlay(3);
		service.finishGame();
		const state = service.getState();

		expect(state.totalDilemmasToPlay).toBe(3);
		expect(state.gameOver).toBe(true);
		expect(state.voteOpen).toBe(false);
	});

	it('reveals results one by one when game is over', () => {
		const service = new GamestateService(new DilemmasService());

		service.finishGame();
		service.revealNextResult(3);
		service.revealNextResult(3);
		service.revealNextResult(3);
		service.revealNextResult(3);

		expect(service.getState().revealedResultsCount).toBe(3);
	});
});
