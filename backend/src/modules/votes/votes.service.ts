import type { GamestateService, VoteChoice } from '../gamestate/gamestate.service';

export class VotesService {
	constructor(private gamestateService: GamestateService) {}

	vote(teamId: string, choice: VoteChoice) {
		return this.gamestateService.registerVote(teamId, choice);
	}

	getSnapshot() {
		const state = this.gamestateService.getState();
		return {
			voteOpen: state.voteOpen,
			voteCounts: state.voteCounts,
			votes: state.votes,
		};
	}
}