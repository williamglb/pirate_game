import islandsJson from '../../data/islands.json';
import onePieceIslandsJson from '../../data/islands-one-piece.json';
import type { GameTheme } from '../gamestate/gamestate.service';

export type Island = {
	id: string;
	name: string;
	biome: string;
	dangerLevel: number;
	description: string;
};

export class IslandsService {
	private islands: Island[] = islandsJson as Island[];
	private onePieceIslands: Island[] = onePieceIslandsJson as Island[];

	getAll(theme: GameTheme = 'pirate'): Island[] {
		return theme === 'one-piece' ? this.onePieceIslands : this.islands;
	}

	getById(id: string, theme: GameTheme = 'pirate'): Island | undefined {
		return this.getAll(theme).find((island) => island.id === id);
	}
}
