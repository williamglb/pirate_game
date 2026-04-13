const STORAGE_KEY = 'pirate-team-id';

export function getActiveTeamId() {
	if (typeof window === 'undefined') {
		return null;
	}

	const teamId = window.localStorage.getItem(STORAGE_KEY);
	if (!teamId) {
		return null;
	}

	const parsed = Number(teamId);
	if (Number.isNaN(parsed)) {
		window.localStorage.removeItem(STORAGE_KEY);
		return null;
	}

	return parsed;
}

export function setActiveTeamId(teamId) {
	if (typeof window === 'undefined') {
		return;
	}

	window.localStorage.setItem(STORAGE_KEY, String(teamId));
}

export function clearActiveTeamId() {
	if (typeof window === 'undefined') {
		return;
	}

	window.localStorage.removeItem(STORAGE_KEY);
}
