import challengesJson from '../../data/challenges.json';
import onePieceChallengesJson from '../../data/challenges-one-piece.json';
import type { GameTheme } from '../gamestate/gamestate.service';

export type Challenge = {
	id: string;
	title: string;
	description: string;
	difficulty: 'easy' | 'medium' | 'hard';
	reward: {
		treasures: number;
		cards: number;
	};
};

export class ChallengesService {
	private pirateChallenges: Challenge[] = challengesJson as Challenge[];
	private onePieceChallenges: Challenge[] = onePieceChallengesJson as Challenge[];

	private getChallengesForTheme(theme: GameTheme = 'pirate'): Challenge[] {
		return theme === 'one-piece' ? this.onePieceChallenges : this.pirateChallenges;
	}

	getAll(theme: GameTheme = 'pirate'): Challenge[] {
		return this.getChallengesForTheme(theme);
	}

	getById(id: string, theme: GameTheme = 'pirate'): Challenge | undefined {
		return this.getChallengesForTheme(theme).find((challenge) => challenge.id === id);
	}

	getRandom(theme: GameTheme = 'pirate'): Challenge | undefined {
		const challenges = this.getChallengesForTheme(theme);

		if (challenges.length === 0) {
			return undefined;
		}

		const index = Math.floor(Math.random() * challenges.length);
		return challenges[index];
	}
}
