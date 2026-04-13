import { describe, expect, it } from 'vitest';

import { ChallengesService } from '../src/modules/challenges/challenges.service';

describe('ChallengesService', () => {
	it('loads challenge data', () => {
		const service = new ChallengesService();
		const challenges = service.getAll();

		expect(challenges.length).toBeGreaterThan(0);
		expect(challenges[0]?.id).toBeTruthy();
	});

	it('returns undefined for unknown challenge id', () => {
		const service = new ChallengesService();

		expect(service.getById('missing-challenge')).toBeUndefined();
	});

	it('returns a random challenge from the list', () => {
		const service = new ChallengesService();
		const all = service.getAll().map((item) => item.id);
		const random = service.getRandom();

		expect(random).toBeDefined();
		expect(all.includes(random!.id)).toBe(true);
	});

	it('returns One Piece challenges when one-piece theme is selected', () => {
		const service = new ChallengesService();
		const pirateIds = service.getAll('pirate').map((item) => item.id);
		const onePieceIds = service.getAll('one-piece').map((item) => item.id);

		expect(onePieceIds.length).toBeGreaterThan(0);
		expect(onePieceIds.every((id) => id.startsWith('op-challenge-'))).toBe(true);
		expect(onePieceIds.some((id) => pirateIds.includes(id))).toBe(false);

		const randomOnePiece = service.getRandom('one-piece');
		expect(randomOnePiece).toBeDefined();
		expect(onePieceIds.includes(randomOnePiece!.id)).toBe(true);
	});
});
