import { describe, expect, it } from 'vitest';

import { IslandsService } from '../src/modules/islands/islands.service';

describe('IslandsService', () => {
	it('loads islands data', () => {
		const service = new IslandsService();
		const islands = service.getAll();

		expect(islands.length).toBeGreaterThan(0);
		expect(islands[0]?.name).toBeTruthy();
	});

	it('returns island by id', () => {
		const service = new IslandsService();
		const first = service.getAll()[0];
		const island = service.getById(first.id);

		expect(island?.id).toBe(first.id);
	});

	it('returns undefined for unknown island id', () => {
		const service = new IslandsService();

		expect(service.getById('missing-island')).toBeUndefined();
	});
});
