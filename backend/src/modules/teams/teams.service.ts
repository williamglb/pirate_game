export type Team = {
	id: number;
	name: string;
	treasures: number;
	cards: number;
	inventory: string[];
};

export type CreateTeamInput = {
	name: string;
};

export type UpdateTeamInput = Partial<{
	name: string;
	treasures: number;
	cards: number;
	inventory: string[];
}>;

export class TeamsService {
	private teams: Team[] = [];

	private nextId = 1;

	getAll(): Team[] {
		return this.teams;
	}

	getById(id: number): Team | undefined {
		return this.teams.find((team) => team.id === id);
	}

	create(input: CreateTeamInput): Team {
		const team: Team = {
			id: this.nextId++,
			name: input.name,
			treasures: 0,
			cards: 0,
			inventory: [],
		};
		this.teams.push(team);
		return team;
	}

	update(id: number, input: UpdateTeamInput): Team | undefined {
		const team = this.getById(id);
		if (!team) {
			return undefined;
		}

		if (typeof input.name === 'string') team.name = input.name;
		if (typeof input.treasures === 'number') team.treasures = input.treasures;
		if (typeof input.cards === 'number') team.cards = input.cards;
		if (Array.isArray(input.inventory)) team.inventory = input.inventory;

		return team;
	}

	applyRewardToAll(reward: { treasures?: number; cards?: number }): Team[] {
		const treasureDelta = reward.treasures ?? 0;
		const cardDelta = reward.cards ?? 0;

		for (const team of this.teams) {
			team.treasures = Math.max(0, team.treasures + treasureDelta);
			team.cards = Math.max(0, team.cards + cardDelta);
		}

		return this.teams;
	}

	reset(): Team[] {
		this.teams = [];
		this.nextId = 1;
		return this.teams;
	}
}