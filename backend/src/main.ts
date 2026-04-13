import cors from 'cors';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { requireAdmin } from './middleware/auth';
import { ChallengesService } from './modules/challenges/challenges.service';
import { DilemmasService } from './modules/dilemmas/dilemmas.service';
import { EventLogService } from './modules/events/events.service';
import { GamestateService } from './modules/gamestate/gamestate.service';
import { IslandsService } from './modules/islands/islands.service';
import { MissionResolutionsService } from './modules/missions/mission-resolutions.service';
import { MissionsService, type MissionId } from './modules/missions/missions.service';
import { TeamMissionsService } from './modules/missions/team-missions.service';
import { EventsService } from './modules/events/events-resolution.service';
import { CrossTeamInteractionsService } from './modules/interactions/cross-team-interactions.service';
import { TeamsService, type Team } from './modules/teams/teams.service';
import { VotesService } from './modules/votes/votes.service';
import type { GameTheme } from './modules/gamestate/gamestate.service';
import type { MissionObjective } from './modules/missions/mission.types';

const app = express();
const port = 3001;
const httpServer = createServer(app);
const io = new Server(httpServer, {
	cors: {
		origin: '*',
	},
});

const teamsService = new TeamsService();
const dilemmasService = new DilemmasService();
const challengesService = new ChallengesService();
const islandsService = new IslandsService();
const gamestateService = new GamestateService(dilemmasService);
const votesService = new VotesService(gamestateService);
const eventLog = new EventLogService();
const missionsService = new MissionsService(gamestateService, islandsService);
const missionResolutionsService = new MissionResolutionsService();
const teamMissionsService = new TeamMissionsService();
const eventsService = new EventsService();
const crossTeamInteractionsService = new CrossTeamInteractionsService();

type SilentEventEffect = {
	treasures?: number;
	cards?: number;
	addItems?: string[];
	removeItems?: string[];
};

type SilentEventNotification = {
	id: string;
	message: string;
	createdAt: string;
	immediateEffect?: SilentEventEffect;
	delayedEffect?: SilentEventEffect;
	delayedTurns?: number;
	delayedApplied: boolean;
	seen: boolean;
};

type GlobalChallengeReward = {
	treasures?: number;
	cards?: number;
	items?: string[];
};

type GlobalChallengeState = {
	id: number;
	name: string;
	narrative: string;
	rules: string;
	victoryCondition: string;
	rewardsByRank: Record<string, GlobalChallengeReward>;
	status: 'launched' | 'resolved';
	launchedAt: string;
	resolvedAt?: string;
	results?: Array<{ teamId: number; rank: number }>;
};

const silentEventsByTeam = new Map<number, SilentEventNotification[]>();
const globalChallenges: GlobalChallengeState[] = [];
let nextGlobalChallengeId = 1;

function emitGameUpdate(eventType: string) {
	io.emit('game-update', { eventType, at: new Date().toISOString() });
}

function isGameOver() {
	const state = gamestateService.getState();
	if (state.gameOver) return true;
	const isFinalDilemma = state.currentDilemmaIndex >= state.totalDilemmasToPlay - 1;
	return isFinalDilemma && !state.voteOpen && ((state.voteCounts.A + state.voteCounts.B) > 0 || state.path.length > 0);
}

function applyTeamEffect(team: Team, effect?: SilentEventEffect): Team | undefined {
	if (!effect) {
		return team;
	}

	const currentInventory = [...team.inventory];
	for (const item of effect.addItems ?? []) {
		if (!currentInventory.includes(item)) {
			currentInventory.push(item);
		}
	}

	for (const item of effect.removeItems ?? []) {
		const index = currentInventory.indexOf(item);
		if (index >= 0) {
			currentInventory.splice(index, 1);
		}
	}

	return teamsService.update(team.id, {
		treasures: Math.max(0, team.treasures + (effect.treasures ?? 0)),
		cards: Math.max(0, team.cards + (effect.cards ?? 0)),
		inventory: currentInventory,
	});
}

function buildMissionHowTo(objective: MissionObjective): string {
	switch (objective.type) {
		case 'collect_items':
			return objective.requiredItems?.length
				? `Pour réussir: trouvez tous les éléments requis (${objective.requiredItems.join(', ')}) via exploration, échanges ou événements.`
				: 'Pour réussir: collectez tous les éléments requis de la mission.';
			case 'collect_unique_items':
				return objective.requiredItems?.length
					? `Pour réussir: détenez simultanément les objets uniques (${objective.requiredItems.join(', ')}) au même tour, via échanges, négociations ou vols validés.`
					: 'Pour réussir: détenez plusieurs objets uniques en même temps.';
		case 'neutralize_target':
			return objective.requiredConditions?.length
				? `Pour réussir: remplissez les conditions (${objective.requiredConditions.join(', ')}) puis neutralisez la cible ${objective.target ?? 'désignée'}.`
				: `Pour réussir: neutralisez la cible ${objective.target ?? 'désignée'}.`;
		case 'break_curse':
			return objective.requiredItems?.length
				? `Pour réussir: rassemblez les composants du rituel (${objective.requiredItems.join(', ')}) pour briser la malédiction.`
				: 'Pour réussir: complétez le rituel de levée de malédiction.';
		case 'solve_puzzle':
			return `Pour réussir: récupérez ${objective.cluesRequired ?? 0} indice(s) puis résolvez l\'énigme.`;
		case 'build_relationship':
			return 'Pour réussir: enchaînez des actions favorables jusqu\'à gagner la confiance nécessaire.';
			case 'win_votes':
				return `Pour réussir: soyez du côté gagnant de ${objective.voteWinsRequired ?? 0} vote(s) d'île en influençant les décisions des autres équipes.`;
			case 'accumulate_cursed_treasures':
				return `Pour réussir: accumulez ${objective.treasuresRequired ?? 0} trésor(s) maudit(s), même temporairement, via actions risquées et interactions.`;
			case 'accumulate_influence':
				return `Pour réussir: obtenez ${objective.influenceRequired ?? 0} point(s) d'influence via échanges validés, aide d'équipe, événements silencieux et artefacts.`;
		default:
			return 'Pour réussir: progressez via événements et interactions jusqu\'à remplir tous les critères.';
	}
}

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
	res.json({
		ok: true,
		service: 'pirate-backend',
		routes: ['/health', '/teams', '/gamestate', '/islands', '/challenges'],
	});
});

app.get('/health', (_req, res) => {
	res.json({ ok: true, service: 'pirate-backend' });
});

app.get('/teams', (_req, res) => {
	res.json(teamsService.getAll());
});

app.post('/teams', requireAdmin, (req, res) => {
	const { name } = req.body ?? {};
	if (typeof name !== 'string' || !name.trim()) {
		res.status(400).json({ error: 'name is required' });
		return;
	}

	const team = teamsService.create({ name: name.trim() });
	teamMissionsService.assignMissionsToTeam(String(team.id));
	eventLog.log('team_created', `Team "${team.name}" created`, { teamId: team.id });
	emitGameUpdate('team_created');
	res.status(201).json(team);
});

app.post('/teams/register', (req, res) => {
	const { name } = req.body ?? {};
	if (typeof name !== 'string' || !name.trim()) {
		res.status(400).json({ error: 'name is required' });
		return;
	}

	const team = teamsService.create({ name: name.trim() });
	teamMissionsService.assignMissionsToTeam(String(team.id));
	eventLog.log('team_registered', `Team "${team.name}" registered from mobile`, { teamId: team.id });
	emitGameUpdate('team_registered');
	res.status(201).json(team);
});

app.post('/teams/join', (req, res) => {
	const id = Number(req.body?.teamId);
	if (Number.isNaN(id)) {
		res.status(400).json({ error: 'invalid team id' });
		return;
	}

	const team = teamsService.getById(id);
	if (!team) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	if (teamMissionsService.getTeamMissions(String(id)).length === 0) {
		teamMissionsService.assignMissionsToTeam(String(id));
	}

	eventLog.log('team_joined', `Team ${id} joined from mobile`, { teamId: id });
	res.json(team);
});

app.patch('/teams/:id', requireAdmin, (req, res) => {
	const id = Number(req.params.id);
	if (Number.isNaN(id)) {
		res.status(400).json({ error: 'invalid team id' });
		return;
	}

	const updated = teamsService.update(id, req.body ?? {});
	if (!updated) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	eventLog.log('team_updated', `Team ${id} updated`, { teamId: id, changes: req.body });
	emitGameUpdate('team_updated');
	res.json(updated);
});

app.post('/teams/:id/give', requireAdmin, (req, res) => {
	const id = Number(req.params.id);
	const { treasures = 0, cards = 0 } = req.body ?? {};
	const team = teamsService.getById(id);
	if (!team) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	const updated = teamsService.update(id, {
		treasures: team.treasures + Number(treasures),
		cards: team.cards + Number(cards),
	});
	eventLog.log('resources_given', `Admin gave resources to team ${id}`, { teamId: id, treasures, cards });
	emitGameUpdate('resources_given');
	res.json(updated);
});

app.post('/teams/:id/take', requireAdmin, (req, res) => {
	const id = Number(req.params.id);
	const { treasures = 0, cards = 0 } = req.body ?? {};
	const team = teamsService.getById(id);
	if (!team) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	const updated = teamsService.update(id, {
		treasures: Math.max(0, team.treasures - Number(treasures)),
		cards: Math.max(0, team.cards - Number(cards)),
	});
	eventLog.log('resources_taken', `Admin took resources from team ${id}`, { teamId: id, treasures, cards });
	emitGameUpdate('resources_taken');
	res.json(updated);
});

app.post('/game/new', (_req, res) => {
	const requestedTheme = _req.body?.theme;
	const theme: GameTheme = requestedTheme === 'one-piece' ? 'one-piece' : 'pirate';

	teamsService.reset();
	gamestateService.reset();
	gamestateService.setTheme(theme);
	missionResolutionsService.clear();
	eventLog.clear();
	teamMissionsService.resetAllMissions();
	eventsService.resetCompletedEvents();
	crossTeamInteractionsService.reset();
	silentEventsByTeam.clear();
	globalChallenges.length = 0;
	nextGlobalChallengeId = 1;
	eventLog.log('new_game', `New game started (${theme})`, { theme });

	// Assigner les missions à chaque équipe
	const teams = teamsService.getAll();
	for (const team of teams) {
		teamMissionsService.assignMissionsToTeam(String(team.id));
	}

	io.emit('vote-update', votesService.getSnapshot());
	emitGameUpdate('new_game');

	const state = gamestateService.getState();
	const currentDilemma = state.currentDilemmaId
		? dilemmasService.getById(state.currentDilemmaId)
		: null;

	res.json({ ok: true, state: { ...state, currentDilemma }, teams: teamsService.getAll() });
});

app.get('/game/summary', (_req, res) => {
	const teams = teamsService.getAll();
	const resolutions = missionResolutionsService.getAll();
	const resolutionStatsByTeam = new Map<number, { completed: number; earnedTreasures: number }>();

	for (const item of resolutions) {
		const stats = resolutionStatsByTeam.get(item.teamId) ?? { completed: 0, earnedTreasures: 0 };
		stats.completed += 1;
		stats.earnedTreasures += item.rewardTreasures;
		resolutionStatsByTeam.set(item.teamId, stats);
	}

	const leaderboard = teams
		.map((team) => {
			const stats = resolutionStatsByTeam.get(team.id) ?? { completed: 0, earnedTreasures: 0 };
			return {
				...team,
				score: team.treasures,
				missions: stats,
			};
		})
		.sort((a, b) => b.treasures - a.treasures || b.missions.completed - a.missions.completed || b.cards - a.cards);

	const winner = leaderboard[0] ?? null;

	const state = gamestateService.getState();
	res.json({
		gameOver: isGameOver(),
		currentDilemmaIndex: state.currentDilemmaIndex,
		totalDilemmasToPlay: state.totalDilemmasToPlay,
		revealedResultsCount: state.revealedResultsCount,
		path: state.path,
		winnerTeamId: winner?.id ?? null,
		winnerTeamName: winner?.name ?? null,
		leaderboard,
	});
});

app.get('/dilemmas/:id', (req, res) => {
	const dilemma = dilemmasService.getById(req.params.id);
	if (!dilemma) {
		res.status(404).json({ error: 'dilemma not found' });
		return;
	}

	res.json(dilemma);
});

app.get('/challenges', (_req, res) => {
	const theme = gamestateService.getState().gameTheme;
	res.json(challengesService.getAll(theme));
});

app.get('/challenges/:id', (req, res) => {
	const theme = gamestateService.getState().gameTheme;
	const challenge = challengesService.getById(req.params.id, theme);
	if (!challenge) {
		res.status(404).json({ error: 'challenge not found' });
		return;
	}

	res.json(challenge);
});

app.get('/missions/current', (_req, res) => {
	const mission = missionsService.getCurrentMission();
	if (!mission) {
		res.status(404).json({ error: 'no mission available' });
		return;
	}

	const state = gamestateService.getState();
	const isFinalDilemma = state.currentDilemmaIndex >= dilemmasService.count() - 1;
	const gameOver = isFinalDilemma && !state.voteOpen && ((state.voteCounts.A + state.voteCounts.B) > 0 || state.path.length > 0);

	res.json({
		mission,
		meta: {
			currentDilemmaIndex: state.currentDilemmaIndex,
			isFinalDilemma,
			gameOver,
			resolutionsByTeam: missionResolutionsService.getByDilemma(state.currentDilemmaIndex).reduce<Record<string, string[]>>((acc, item) => {
				const key = String(item.teamId);
				acc[key] = [...(acc[key] ?? []), item.missionId];
				return acc;
			}, {}),
		},
	});
});

app.get('/missions/team/:teamId', (_req, res) => {
	const teamId = _req.params.teamId;
	let missions = teamMissionsService.getTeamMissions(teamId);
	if (!missions || missions.length === 0) {
		missions = teamMissionsService.assignMissionsToTeam(teamId);
	}

	if (!missions || missions.length === 0) {
		res.status(404).json({ error: 'no missions assigned for this team' });
		return;
	}

	const summary = teamMissionsService.getMissionsSummary(teamId);

	res.json({
		teamId,
		missions: missions
			.map((state) => {
				const definition = teamMissionsService.getMissionById(state.missionId);
				if (!definition) {
					return null;
				}

				return {
					id: definition.id,
					category: definition.type,
					title: definition.title,
					description: definition.description,
					rewardTreasures: definition.reward.treasures,
					status: state.status,
					objectiveType: definition.objective.type,
					howToResolve: buildMissionHowTo(definition.objective),
				};
			})
			.filter((item): item is NonNullable<typeof item> => item !== null),
		summary: {
			primary: summary.primary,
			secondary: summary.secondary,
			completionPercentage: summary.completionPercentage,
		},
	});
});

app.get('/events/random/:biome', (_req, res) => {
	const biome = _req.params.biome as string;

	const event = eventsService.getRandomEventForBiome(biome);
	if (!event) {
		res.status(404).json({ error: `no events available for biome: ${biome}` });
		return;
	}

	res.json(event);
});

app.get('/events/biome/:biome', (_req, res) => {
	const biome = _req.params.biome as string;

	const events = eventsService.getEventsByBiome(biome);
	if (!events || events.length === 0) {
		res.status(404).json({ error: `no events found for biome: ${biome}`, availableBiomes: ['jungle', 'volcanique', 'lagon', 'marais'] });
		return;
	}

	res.json({ biome, count: events.length, events });
});

app.post('/events/resolve', requireAdmin, (req, res) => {
	const { eventId, choiceId, teamId, missionId } = req.body as {
		eventId: string;
		choiceId: string;
		teamId: string;
		missionId: string;
	};

	if (!eventId || !choiceId || !teamId || !missionId) {
		res.status(400).json({ error: 'missing required fields: eventId, choiceId, teamId, missionId' });
		return;
	}

	// Récupérer l'état de la mission de l'équipe
	const missionState = teamMissionsService.getTeamMission(teamId, missionId);
	if (!missionState) {
		res.status(404).json({ error: 'mission not found for team' });
		return;
	}

	// Résoudre l'événement
	const resolution = eventsService.resolveEventChoice(
		eventId,
		choiceId,
		missionState.inventory,
		missionState.progress,
	);

	if (!resolution) {
		res.status(400).json({ error: 'invalid event choice or requirements not met' });
		return;
	}

	// Appliquer les effets à la mission
	teamMissionsService.applyEventEffectsToMission(teamId, missionId, resolution.effectsApplied);

	// Vérifier complétion/échec
	const isComplete = teamMissionsService.isMissionComplete(teamId, missionId);
	const isFailed = teamMissionsService.isMissionFailed(teamId, missionId);

	if (isComplete) {
		teamMissionsService.updateMissionStatus(teamId, missionId, 'success');
	} else if (isFailed) {
		teamMissionsService.updateMissionStatus(teamId, missionId, 'failed');
	}

	const updatedMission = teamMissionsService.getTeamMission(teamId, missionId);

	res.json({
		resolution,
		updatedMissionState: updatedMission,
		missionStatus: updatedMission?.status,
	});

	emitGameUpdate('event_resolved');
});

app.post('/missions/:teamId/resolve', requireAdmin, (req, res) => {
	const teamId = Number(req.params.teamId);
	const missionId = req.body?.missionId as MissionId | undefined;

	if (Number.isNaN(teamId)) {
		res.status(400).json({ error: 'invalid team id' });
		return;
	}

	if (!missionId || !['primary', 'secondary-1', 'secondary-2'].includes(missionId)) {
		res.status(400).json({ error: 'missionId must be primary, secondary-1 or secondary-2' });
		return;
	}

	const state = gamestateService.getState();
	if (state.voteOpen) {
		res.status(409).json({ error: 'close vote before resolving missions' });
		return;
	}

	if (missionResolutionsService.hasResolution(state.currentDilemmaIndex, teamId, missionId)) {
		res.status(409).json({ error: 'mission already resolved for this team on current dilemma' });
		return;
	}

	const team = teamsService.getById(teamId);
	if (!team) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	const mission = missionsService.getCurrentMission();
	if (!mission) {
		res.status(404).json({ error: 'no mission available' });
		return;
	}

	const missionItem = mission.missions.find((item) => item.id === missionId);
	if (!missionItem) {
		res.status(404).json({ error: 'mission option not found' });
		return;
	}

	const updatedTeam = teamsService.update(teamId, {
		treasures: Math.max(0, team.treasures + missionItem.rewardTreasures),
	});

	if (!updatedTeam) {
		res.status(500).json({ error: 'unable to update team resources' });
		return;
	}

	const resolution = missionResolutionsService.record({
		dilemmaIndex: state.currentDilemmaIndex,
		teamId,
		teamName: updatedTeam.name,
		islandId: mission.islandId,
		missionId,
		missionCategory: missionItem.category,
		missionTitle: missionItem.title,
		rewardTreasures: missionItem.rewardTreasures,
	});

	eventLog.log('mission_resolved', `Mission resolved for team ${teamId}`, {
		teamId,
		missionId,
		rewardTreasures: resolution.rewardTreasures,
	});
	emitGameUpdate('mission_resolved');

	res.json({ resolution, team: updatedTeam });
});

app.post('/challenges/random', requireAdmin, (_req, res) => {
	const theme = gamestateService.getState().gameTheme;
	const challenge = challengesService.getRandom(theme);
	if (!challenge) {
		res.status(404).json({ error: 'no challenges available' });
		return;
	}

	res.json(challenge);
});

app.get('/islands', (_req, res) => {
	res.json(islandsService.getAll(gamestateService.getState().gameTheme));
});

app.get('/islands/:id', (req, res) => {
	const island = islandsService.getById(req.params.id, gamestateService.getState().gameTheme);
	if (!island) {
		res.status(404).json({ error: 'island not found' });
		return;
	}

	res.json(island);
});

app.get('/gamestate', (_req, res) => {
	const state = gamestateService.getState();
	const currentDilemma = state.currentDilemmaId
		? dilemmasService.getById(state.currentDilemmaId)
		: null;
	res.json({ ...state, currentDilemma });
});

app.post('/gamestate/start-vote', requireAdmin, (req, res) => {
	if (gamestateService.getState().gameOver) {
		res.status(409).json({ error: 'game is over' });
		return;
	}

	const requestedDuration = Number(req.body?.durationSeconds);
	const state = gamestateService.startVote(requestedDuration);
	eventLog.log('vote_started', 'Vote opened by admin', {
		dilemmaId: state.currentDilemmaId,
		durationSeconds: state.voteDurationSeconds,
	});
	io.emit('vote-update', votesService.getSnapshot());
	emitGameUpdate('vote_started');
	res.json(state);
});

app.post('/gamestate/close-vote', requireAdmin, (_req, res) => {
	if (gamestateService.getState().gameOver) {
		res.status(409).json({ error: 'game is over' });
		return;
	}

	const result = gamestateService.closeVote();
	const currentDilemma = result.state.currentDilemmaId
		? dilemmasService.getById(result.state.currentDilemmaId)
		: null;

	if (result.winner !== 'TIE' && currentDilemma) {
		const reward = result.winner === 'A' ? currentDilemma.optionA.effects : currentDilemma.optionB.effects;
		teamsService.applyRewardToAll({ treasures: reward.treasures, cards: reward.cards });
	}

	eventLog.log('vote_closed', `Vote closed — winner: ${result.winner}`, { winner: result.winner });
	io.emit('vote-update', votesService.getSnapshot());
	emitGameUpdate('vote_closed');
	res.json({ ...result.state, winner: result.winner });
});

app.post('/gamestate/next', requireAdmin, (_req, res) => {
	if (gamestateService.getState().gameOver) {
		res.status(409).json({ error: 'game is over' });
		return;
	}

	const state = gamestateService.nextDilemma();
	eventLog.log('dilemma_next', `Moved to dilemma index ${state.currentDilemmaIndex}`, { dilemmaId: state.currentDilemmaId });
	io.emit('vote-update', votesService.getSnapshot());
	emitGameUpdate('dilemma_next');
	res.json(state);
});

app.post('/gamestate/configure-end', requireAdmin, (req, res) => {
	const requestedTotal = Number(req.body?.totalDilemmasToPlay);
	if (!Number.isFinite(requestedTotal)) {
		res.status(400).json({ error: 'totalDilemmasToPlay is required' });
		return;
	}

	const state = gamestateService.setTotalDilemmasToPlay(requestedTotal);
	eventLog.log('game_config_updated', 'Updated number of dilemmas before end game', {
		totalDilemmasToPlay: state.totalDilemmasToPlay,
	});
	io.emit('vote-update', votesService.getSnapshot());
	emitGameUpdate('game_config_updated');
	res.json(state);
});

app.post('/gamestate/finish', requireAdmin, (_req, res) => {
	const state = gamestateService.finishGame();
	eventLog.log('game_finished', 'Game finished manually by admin');
	io.emit('vote-update', votesService.getSnapshot());
	emitGameUpdate('game_finished');
	res.json(state);
});

app.post('/gamestate/reveal-next-result', requireAdmin, (_req, res) => {
	const totalTeams = teamsService.getAll().length;
	const state = gamestateService.revealNextResult(totalTeams);
	eventLog.log('result_revealed', 'Revealed next team result', {
		revealedResultsCount: state.revealedResultsCount,
	});
	emitGameUpdate('result_revealed');
	res.json(state);
});

app.post('/admin/events/silent', requireAdmin, (req, res) => {
	const body = req.body as {
		teamIds?: Array<number | string>;
		message?: string;
		immediateEffect?: SilentEventEffect;
		delayedEffect?: SilentEventEffect;
		delayedTurns?: number;
	};

	const message = body.message?.trim();
	const teamIds = (body.teamIds ?? [])
		.map((value) => Number(value))
		.filter((value) => Number.isFinite(value));
	const uniqueTeamIds = Array.from(new Set(teamIds));

	if (!message || uniqueTeamIds.length < 1 || uniqueTeamIds.length > 3) {
		res.status(400).json({ error: 'message and teamIds (1 to 3 teams) are required' });
		return;
	}

	const notificationId = `silent_${Date.now()}_${Math.random().toString(16).slice(2)}`;
	const createdAt = new Date().toISOString();
	const targetedTeams: Team[] = [];

	for (const teamId of uniqueTeamIds) {
		const team = teamsService.getById(teamId);
		if (!team) {
			res.status(404).json({ error: `team ${teamId} not found` });
			return;
		}
		targetedTeams.push(team);
	}

	for (const team of targetedTeams) {
		const existing = silentEventsByTeam.get(team.id) ?? [];
		const notification: SilentEventNotification = {
			id: notificationId,
			message,
			createdAt,
			immediateEffect: body.immediateEffect,
			delayedEffect: body.delayedEffect,
			delayedTurns: body.delayedTurns,
			delayedApplied: false,
			seen: false,
		};

		silentEventsByTeam.set(team.id, [...existing, notification]);
		applyTeamEffect(team, body.immediateEffect);
	}

	eventLog.log('silent_event_sent', `Silent event sent to ${targetedTeams.length} team(s)`, {
		notificationId,
		teamIds: uniqueTeamIds,
		message,
	});
	io.emit('game-update', { eventType: 'silent_event_sent', at: new Date().toISOString(), teamIds: uniqueTeamIds });

	res.status(201).json({
		id: notificationId,
		teamIds: uniqueTeamIds,
		message,
		immediateEffect: body.immediateEffect,
		delayedEffect: body.delayedEffect,
		delayedTurns: body.delayedTurns,
	});
});

app.post('/admin/events/silent/:id/apply-delayed', requireAdmin, (req, res) => {
	const notificationId = req.params.id;
	const updatedTeams: number[] = [];

	for (const [teamId, notifications] of silentEventsByTeam.entries()) {
		const notification = notifications.find((item) => item.id === notificationId);
		if (!notification || notification.delayedApplied || !notification.delayedEffect) {
			continue;
		}

		const team = teamsService.getById(teamId);
		if (!team) {
			continue;
		}

		applyTeamEffect(team, notification.delayedEffect);
		notification.delayedApplied = true;
		updatedTeams.push(teamId);
	}

	if (!updatedTeams.length) {
		res.status(404).json({ error: 'silent event not found or no delayed effects pending' });
		return;
	}

	eventLog.log('silent_event_delayed_applied', `Delayed silent effect applied to ${updatedTeams.length} team(s)`, {
		notificationId,
		teamIds: updatedTeams,
	});
	emitGameUpdate('silent_event_delayed_applied');

	res.json({ ok: true, notificationId, teamIds: updatedTeams });
});

app.get('/teams/:id/notifications', (req, res) => {
	const teamId = Number(req.params.id);
	if (!Number.isFinite(teamId)) {
		res.status(400).json({ error: 'invalid team id' });
		return;
	}

	const team = teamsService.getById(teamId);
	if (!team) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	res.json(silentEventsByTeam.get(teamId) ?? []);
});

app.post('/teams/:id/notifications/:notificationId/ack', (req, res) => {
	const teamId = Number(req.params.id);
	if (!Number.isFinite(teamId)) {
		res.status(400).json({ error: 'invalid team id' });
		return;
	}

	const notifications = silentEventsByTeam.get(teamId) ?? [];
	const notification = notifications.find((item) => item.id === req.params.notificationId);
	if (!notification) {
		res.status(404).json({ error: 'notification not found' });
		return;
	}

	notification.seen = true;
	res.json(notification);
});

app.post('/admin/challenges/global/launch', requireAdmin, (req, res) => {
	const body = req.body as {
		name?: string;
		narrative?: string;
		rules?: string;
		victoryCondition?: string;
		rewardsByRank?: Record<string, GlobalChallengeReward>;
	};

	const name = body.name?.trim();
	const narrative = body.narrative?.trim();
	const rules = body.rules?.trim();
	const victoryCondition = body.victoryCondition?.trim();

	if (!name || !narrative || !rules || !victoryCondition) {
		res.status(400).json({ error: 'name, narrative, rules and victoryCondition are required' });
		return;
	}

	const challenge: GlobalChallengeState = {
		id: nextGlobalChallengeId++,
		name,
		narrative,
		rules,
		victoryCondition,
		rewardsByRank: body.rewardsByRank ?? {},
		status: 'launched',
		launchedAt: new Date().toISOString(),
	};

	globalChallenges.unshift(challenge);
	eventLog.log('global_challenge_launched', `Global challenge launched: ${challenge.name}`, {
		challengeId: challenge.id,
	});
	emitGameUpdate('global_challenge_launched');

	res.status(201).json(challenge);
});

app.post('/admin/challenges/global/:id/resolve', requireAdmin, (req, res) => {
	const challengeId = Number(req.params.id);
	const challenge = globalChallenges.find((item) => item.id === challengeId);
	if (!challenge) {
		res.status(404).json({ error: 'global challenge not found' });
		return;
	}

	if (challenge.status === 'resolved') {
		res.status(409).json({ error: 'global challenge already resolved' });
		return;
	}

	const body = req.body as {
		results?: Array<{ teamId: number; rank: number }>;
		rewardsByRank?: Record<string, GlobalChallengeReward>;
	};
	const results = body.results ?? [];
	if (!Array.isArray(results) || !results.length) {
		res.status(400).json({ error: 'results are required' });
		return;
	}

	const rewardsByRank = body.rewardsByRank ?? challenge.rewardsByRank;

	for (const result of results) {
		const team = teamsService.getById(Number(result.teamId));
		if (!team) {
			res.status(404).json({ error: `team ${result.teamId} not found` });
			return;
		}
		const reward = rewardsByRank[String(result.rank)];
		if (reward) {
			applyTeamEffect(team, {
				treasures: reward.treasures,
				cards: reward.cards,
				addItems: reward.items,
			});
		}
	}

	challenge.status = 'resolved';
	challenge.rewardsByRank = rewardsByRank;
	challenge.results = results;
	challenge.resolvedAt = new Date().toISOString();

	eventLog.log('global_challenge_resolved', `Global challenge resolved: ${challenge.name}`, {
		challengeId: challenge.id,
		results,
	});
	emitGameUpdate('global_challenge_resolved');

	res.json(challenge);
});

app.get('/admin/challenges/global', requireAdmin, (_req, res) => {
	res.json(globalChallenges);
});

app.post('/admin/interactions/offer', requireAdmin, (req, res) => {
	const body = req.body as {
		fromTeamId?: number | string;
		toTeamId?: number | string;
		type?: 'alliance' | 'trade' | 'gift' | 'steal' | 'information_share';
		items?: string[];
		information?: string;
		expiresInSeconds?: number;
	};

	const fromTeamId = String(body.fromTeamId ?? '');
	const toTeamId = String(body.toTeamId ?? '');
	if (!fromTeamId || !toTeamId || !body.type) {
		res.status(400).json({ error: 'fromTeamId, toTeamId and type are required' });
		return;
	}

	const fromTeam = teamsService.getById(Number(fromTeamId));
	const toTeam = teamsService.getById(Number(toTeamId));
	if (!fromTeam || !toTeam) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	const offer = crossTeamInteractionsService.createInteractionOffer(fromTeamId, toTeamId, body.type, {
		items: body.items,
		information: body.information,
		expiresInSeconds: body.expiresInSeconds,
	});

	eventLog.log('interaction_offer_created', `Interaction offer created (${body.type})`, {
		offerId: offer.id,
		fromTeamId,
		toTeamId,
		type: body.type,
	});
	res.status(201).json(offer);
});

app.get('/interactions/team/:teamId', (req, res) => {
	const teamId = req.params.teamId;
	res.json(crossTeamInteractionsService.getPendingOffersForTeam(teamId));
});

app.post('/admin/interactions/:offerId/accept', requireAdmin, (req, res) => {
	const offerId = Array.isArray(req.params.offerId) ? req.params.offerId[0] : req.params.offerId;
	const offer = crossTeamInteractionsService.acceptInteractionOffer(offerId);
	if (!offer) {
		res.status(404).json({ error: 'offer not found or expired' });
		return;
	}

	const fromTeam = teamsService.getById(Number(offer.fromTeamId));
	const toTeam = teamsService.getById(Number(offer.toTeamId));
	if (!fromTeam || !toTeam) {
		res.status(404).json({ error: 'team not found' });
		return;
	}

	const { team1StateChanges, team2StateChanges } = crossTeamInteractionsService.executeInteractionEffect(
		offer,
		{ inventory: [...fromTeam.inventory], alliances: [] },
		{ inventory: [...toTeam.inventory], alliances: [] },
	);

	teamsService.update(fromTeam.id, {
		inventory: Array.isArray(team1StateChanges.inventory)
			? (team1StateChanges.inventory as string[])
			: fromTeam.inventory,
	});
	teamsService.update(toTeam.id, {
		inventory: Array.isArray(team2StateChanges.inventory)
			? (team2StateChanges.inventory as string[])
			: toTeam.inventory,
	});

	eventLog.log('interaction_offer_accepted', `Interaction offer accepted (${offer.type})`, {
		offerId: offer.id,
		fromTeamId: offer.fromTeamId,
		toTeamId: offer.toTeamId,
	});
	res.json({ offer, team1StateChanges, team2StateChanges });
});

app.post('/admin/interactions/:offerId/reject', requireAdmin, (req, res) => {
	const offerId = Array.isArray(req.params.offerId) ? req.params.offerId[0] : req.params.offerId;
	const offer = crossTeamInteractionsService.rejectInteractionOffer(offerId);
	if (!offer) {
		res.status(404).json({ error: 'offer not found' });
		return;
	}

	eventLog.log('interaction_offer_rejected', `Interaction offer rejected (${offer.type})`, {
		offerId: offer.id,
		fromTeamId: offer.fromTeamId,
		toTeamId: offer.toTeamId,
	});
	res.json(offer);
});

app.get('/admin/events', requireAdmin, (_req, res) => {
	res.json(eventLog.getAll());
});

app.post('/vote', (req, res) => {
	const { teamId, choice } = req.body ?? {};
	if (!teamId || (choice !== 'A' && choice !== 'B')) {
		res.status(400).json({ error: 'teamId and choice(A|B) are required' });
		return;
	}

	votesService.vote(String(teamId), choice);
	const snapshot = votesService.getSnapshot();
	io.emit('vote-update', snapshot);
	emitGameUpdate('vote_cast');
	res.status(201).json(snapshot);
});

io.on('connection', (socket) => {
	socket.emit('vote-update', votesService.getSnapshot());

	socket.on('vote', (payload: { teamId?: string; choice?: 'A' | 'B' }) => {
		if (!payload?.teamId || (payload.choice !== 'A' && payload.choice !== 'B')) {
			return;
		}

		votesService.vote(payload.teamId, payload.choice);
		io.emit('vote-update', votesService.getSnapshot());
			emitGameUpdate('vote_cast');
	});
});

httpServer.listen(port, () => {
	console.log(`Pirate backend listening on http://localhost:${port}`);
});