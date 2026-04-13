import dilemmasJson from '../../data/dilemmas.json';

export type DilemmaOption = {
	label: string;
	effects: {
		treasures: number;
		cards: number;
		risk: string;
	};
};

export type Dilemma = {
	id: string;
	title: string;
	description: string;
	optionA: DilemmaOption;
	optionB: DilemmaOption;
};

export class DilemmasService {
	private dilemmas: Dilemma[] = dilemmasJson as Dilemma[];

	getAll(): Dilemma[] {
		return this.dilemmas;
	}

	getById(id: string): Dilemma | undefined {
		return this.dilemmas.find((dilemma) => dilemma.id === id);
	}

	getByIndex(index: number): Dilemma | undefined {
		return this.dilemmas[index];
	}

	count(): number {
		return this.dilemmas.length;
	}
}