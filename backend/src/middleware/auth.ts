import type { NextFunction, Request, Response } from 'express';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin';

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
	const password = req.headers['x-admin-password'] ?? req.body?.adminPassword;
	if (password !== ADMIN_PASSWORD) {
		res.status(401).json({ error: 'Unauthorized: invalid admin password' });
		return;
	}

	next();
}
