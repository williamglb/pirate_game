export const API_URL = 'http://localhost:3001';

async function unwrap(response) {
	if (!response.ok) {
		throw new Error(`Backend error: ${response.status}`);
	}

	return response.json();
}

export async function getTeams() {
	const response = await fetch(`${API_URL}/teams`);
	return unwrap(response);
}

export async function getTeamById(teamId) {
	const teams = await getTeams();
	const team = teams.find((item) => String(item.id) === String(teamId));
	if (!team) {
		throw new Error(`Team ${teamId} not found`);
	}

	return team;
}

export async function registerTeam(name) {
	const response = await fetch(`${API_URL}/teams/register`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ name }),
	});
	return unwrap(response);
}

export async function joinTeam(teamId) {
	const response = await fetch(`${API_URL}/teams/join`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ teamId }),
	});
	return unwrap(response);
}

export async function getGameState() {
	const response = await fetch(`${API_URL}/gamestate`);
	return unwrap(response);
}

export async function getChallenges() {
	const response = await fetch(`${API_URL}/challenges`);
	return unwrap(response);
}

export async function getCurrentMission() {
	const response = await fetch(`${API_URL}/missions/current`);
	return unwrap(response);
}

export async function getTeamMissions(teamId) {
	const response = await fetch(`${API_URL}/missions/team/${teamId}`);
	return unwrap(response);
}

export async function getGameSummary() {
	const response = await fetch(`${API_URL}/game/summary`);
	return unwrap(response);
}

export async function resolveTeamMission(teamId, missionId, password) {
	const response = await fetch(`${API_URL}/missions/${teamId}/resolve`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'x-admin-password': password,
		},
		body: JSON.stringify({ missionId }),
	});
	return unwrap(response);
}

export async function getIslands() {
	const response = await fetch(`${API_URL}/islands`);
	return unwrap(response);
}

export async function startNewGame(theme = 'pirate') {
	const response = await fetch(`${API_URL}/game/new`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ theme }),
	});
	return unwrap(response);
}

export async function getRandomChallenge(password) {
	const response = await fetch(`${API_URL}/challenges/random`, {
		method: 'POST',
		headers: { 'x-admin-password': password },
	});
	return unwrap(response);
}

export async function submitVote({ teamId, choice }) {
	const response = await fetch(`${API_URL}/vote`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ teamId, choice }),
	});
	return unwrap(response);
}

export async function adminPost(path, password, body = {}) {
	const response = await fetch(`${API_URL}${path}`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'x-admin-password': password,
		},
		body: JSON.stringify(body),
	});
	return unwrap(response);
}

export async function adminGet(path, password) {
	const response = await fetch(`${API_URL}${path}`, {
		headers: { 'x-admin-password': password },
	});
	return unwrap(response);
}

export async function sendSilentEvent(password, payload) {
	return adminPost('/admin/events/silent', password, payload);
}

export async function applyDelayedSilentEvent(password, notificationId) {
	return adminPost(`/admin/events/silent/${notificationId}/apply-delayed`, password);
}

export async function getGlobalChallenges(password) {
	return adminGet('/admin/challenges/global', password);
}

export async function launchGlobalChallenge(password, payload) {
	return adminPost('/admin/challenges/global/launch', password, payload);
}

export async function resolveGlobalChallenge(password, challengeId, payload) {
	return adminPost(`/admin/challenges/global/${challengeId}/resolve`, password, payload);
}

export async function createInteractionOffer(password, payload) {
	return adminPost('/admin/interactions/offer', password, payload);
}

export async function getTeamInteractionOffers(teamId) {
	const response = await fetch(`${API_URL}/interactions/team/${teamId}`);
	return unwrap(response);
}

export async function acceptInteractionOffer(password, offerId) {
	return adminPost(`/admin/interactions/${offerId}/accept`, password);
}

export async function rejectInteractionOffer(password, offerId) {
	return adminPost(`/admin/interactions/${offerId}/reject`, password);
}
