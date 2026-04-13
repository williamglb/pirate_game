import type { DilemmasService } from '../dilemmas/dilemmas.service';

export type VoteChoice = 'A' | 'B';
export type GameTheme = 'pirate' | 'one-piece';

export type GameState = {
	voteOpen: boolean;
	voteDurationSeconds: number | null;
	voteEndsAt: string | null;
	currentDilemmaIndex: number;
	currentDilemmaId: string | null;
	gameTheme: GameTheme;
	totalDilemmasToPlay: number;
	gameOver: boolean;
	revealedResultsCount: number;
	path: string[];
	votes: Record<string, VoteChoice>;
	voteCounts: {
		A: number;
		B: number;
	};
};

export class GamestateService {
	private state: GameState;

	constructor(private dilemmasService: DilemmasService) {
		this.state = this.createInitialState();
	}

	getState(): GameState {
		return this.state;
	}

	startVote(durationSeconds = 60): GameState {
		if (this.state.gameOver) {
			return this.state;
		}

		const sanitizedDuration = Number.isFinite(durationSeconds)
			? Math.min(600, Math.max(5, Math.floor(durationSeconds)))
			: 60;
		const endsAt = new Date(Date.now() + sanitizedDuration * 1000);

		this.state.voteOpen = true;
		this.state.voteDurationSeconds = sanitizedDuration;
		this.state.voteEndsAt = endsAt.toISOString();
		this.state.votes = {};
		this.state.voteCounts = { A: 0, B: 0 };
		return this.state;
	}

	registerVote(teamId: string, choice: VoteChoice): GameState {
		if (!this.state.voteOpen) {
			return this.state;
		}

		this.state.votes[teamId] = choice;
		this.recountVotes();
		return this.state;
	}

	closeVote(): { state: GameState; winner: VoteChoice | 'TIE' } {
		if (this.state.gameOver) {
			return { state: this.state, winner: 'TIE' };
		}

		this.state.voteOpen = false;
		this.state.voteEndsAt = null;
		const winner = this.getWinner();
		if (winner !== 'TIE') {
			this.state.path.push(winner);
		}
		if (this.state.currentDilemmaIndex >= this.state.totalDilemmasToPlay - 1) {
			this.state.gameOver = true;
			this.state.revealedResultsCount = 0;
		}
		return { state: this.state, winner };
	}

	nextDilemma(): GameState {
		if (this.state.gameOver) {
			return this.state;
		}

		if (this.state.currentDilemmaIndex >= this.state.totalDilemmasToPlay - 1) {
			this.state.gameOver = true;
			this.state.revealedResultsCount = 0;
			return this.state;
		}

		const nextIndex = this.state.currentDilemmaIndex + 1;
		const next = this.dilemmasService.getByIndex(nextIndex);
		if (!next) {
			this.state.gameOver = true;
			this.state.revealedResultsCount = 0;
			return this.state;
		}

		this.state.currentDilemmaIndex = nextIndex;
		this.state.currentDilemmaId = next.id;
		this.state.votes = {};
		this.state.voteCounts = { A: 0, B: 0 };
		this.state.voteOpen = false;
		this.state.voteDurationSeconds = null;
		this.state.voteEndsAt = null;
		return this.state;
	}

	setTotalDilemmasToPlay(totalDilemmas: number): GameState {
		const max = this.dilemmasService.count();
		const sanitizedTotal = Number.isFinite(totalDilemmas)
			? Math.min(max, Math.max(1, Math.floor(totalDilemmas)))
			: max;

		this.state.totalDilemmasToPlay = sanitizedTotal;
		if (this.state.currentDilemmaIndex >= sanitizedTotal) {
			this.state.currentDilemmaIndex = sanitizedTotal - 1;
			const dilemma = this.dilemmasService.getByIndex(this.state.currentDilemmaIndex);
			this.state.currentDilemmaId = dilemma?.id ?? null;
		}
		const hasProgress = (this.state.voteCounts.A + this.state.voteCounts.B) > 0 || this.state.path.length > 0;
		if (this.state.currentDilemmaIndex >= sanitizedTotal - 1 && !this.state.voteOpen && hasProgress) {
			this.state.gameOver = true;
			this.state.revealedResultsCount = 0;
		} else if (!this.state.gameOver) {
			this.state.revealedResultsCount = 0;
		}
		return this.state;
	}

	finishGame(): GameState {
		this.state.gameOver = true;
		this.state.voteOpen = false;
		this.state.voteEndsAt = null;
		this.state.revealedResultsCount = 0;
		return this.state;
	}

	setTheme(theme: GameTheme): GameState {
		this.state.gameTheme = theme;
		return this.state;
	}

	revealNextResult(totalTeams: number): GameState {
		if (!this.state.gameOver) {
			return this.state;
		}

		const maxTeams = Number.isFinite(totalTeams)
			? Math.max(0, Math.floor(totalTeams))
			: 0;
		this.state.revealedResultsCount = Math.min(maxTeams, this.state.revealedResultsCount + 1);
		return this.state;
	}

	reset(): GameState {
		this.state = this.createInitialState();
		return this.state;
	}

	private createInitialState(): GameState {
		const firstDilemma = this.dilemmasService.getByIndex(0);
		const dilemmaCount = this.dilemmasService.count();
		return {
			voteOpen: false,
			voteDurationSeconds: null,
			voteEndsAt: null,
			currentDilemmaIndex: 0,
			currentDilemmaId: firstDilemma?.id ?? null,
			gameTheme: 'pirate',
			totalDilemmasToPlay: dilemmaCount,
			gameOver: false,
			revealedResultsCount: 0,
			path: [],
			votes: {},
			voteCounts: { A: 0, B: 0 },
		};
	}

	private recountVotes(): void {
		const counts = { A: 0, B: 0 };
		for (const vote of Object.values(this.state.votes)) {
			if (vote === 'A') counts.A += 1;
			if (vote === 'B') counts.B += 1;
		}
		this.state.voteCounts = counts;
	}

	private getWinner(): VoteChoice | 'TIE' {
		if (this.state.voteCounts.A > this.state.voteCounts.B) return 'A';
		if (this.state.voteCounts.B > this.state.voteCounts.A) return 'B';
		return 'TIE';
	}
}