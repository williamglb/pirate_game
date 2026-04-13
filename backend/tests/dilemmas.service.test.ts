import { describe, expect, it } from 'vitest';

import { DilemmasService } from '../src/modules/dilemmas/dilemmas.service';

describe('DilemmasService', () => {
	it('loads dilemmas from json data', () => {
		const service = new DilemmasService();

		expect(service.count()).toBeGreaterThan(0);
		expect(service.getAll()[0]?.id).toBeTruthy();
	});

	it('returns undefined for unknown id', () => {
		const service = new DilemmasService();

		expect(service.getById('missing-id')).toBeUndefined();
	});
});
