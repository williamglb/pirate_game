import { describe, expect, it } from 'vitest';

import { requireAdmin } from '../src/middleware/auth';

type FakeRes = {
	statusCode: number;
	body: unknown;
	status(code: number): FakeRes;
	json(body: unknown): void;
};

function makeReq(headers: Record<string, string> = {}, body: Record<string, unknown> = {}) {
	return { headers, body } as any;
}

function makeRes(): FakeRes {
	const res: FakeRes = {
		statusCode: 200,
		body: null,
		status(code) {
			res.statusCode = code;
			return res;
		},
		json(b) {
			res.body = b;
		},
	};
	return res;
}

describe('requireAdmin middleware', () => {
	it('calls next() with correct password in header', () => {
		process.env.ADMIN_PASSWORD = 'admin';
		const req = makeReq({ 'x-admin-password': 'admin' });
		const res = makeRes();
		let nextCalled = false;

		requireAdmin(req, res as any, () => { nextCalled = true; });

		expect(nextCalled).toBe(true);
		expect(res.statusCode).toBe(200);
	});

	it('returns 401 with wrong password', () => {
		process.env.ADMIN_PASSWORD = 'admin';
		const req = makeReq({ 'x-admin-password': 'wrong' });
		const res = makeRes();

		requireAdmin(req, res as any, () => {});

		expect(res.statusCode).toBe(401);
	});

	it('returns 401 with missing header', () => {
		process.env.ADMIN_PASSWORD = 'admin';
		const req = makeReq();
		const res = makeRes();

		requireAdmin(req, res as any, () => {});

		expect(res.statusCode).toBe(401);
	});

	it('accepts password from request body', () => {
		process.env.ADMIN_PASSWORD = 'admin';
		const req = makeReq({}, { adminPassword: 'admin' });
		const res = makeRes();
		let nextCalled = false;

		requireAdmin(req, res as any, () => { nextCalled = true; });

		expect(nextCalled).toBe(true);
	});
});
