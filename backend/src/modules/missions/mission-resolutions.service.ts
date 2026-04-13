import type { MissionCategory, MissionId } from './missions.service';

export type MissionResolution = {
	dilemmaIndex: number;
	teamId: number;
	teamName: string;
	islandId: string;
	missionId: MissionId;
	missionCategory: MissionCategory;
	missionTitle: string;
	rewardTreasures: number;
	resolvedAt: string;
};

export class MissionResolutionsService {
	private resolutions: MissionResolution[] = [];

	hasResolution(dilemmaIndex: number, teamId: number, missionId: MissionId): boolean {
		return this.resolutions.some(
			(item) => item.dilemmaIndex === dilemmaIndex && item.teamId === teamId && item.missionId === missionId,
		);
	}

	record(input: Omit<MissionResolution, 'resolvedAt'>): MissionResolution {
		const resolution: MissionResolution = {
			...input,
			resolvedAt: new Date().toISOString(),
		};
		this.resolutions.push(resolution);
		return resolution;
	}

	getAll(): MissionResolution[] {
		return [...this.resolutions];
	}

	getByDilemma(dilemmaIndex: number): MissionResolution[] {
		return this.resolutions.filter((item) => item.dilemmaIndex === dilemmaIndex);
	}

	clear(): void {
		this.resolutions = [];
	}
}
