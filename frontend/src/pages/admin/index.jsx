import React, { useEffect, useState } from 'react';
import {
	adminGet,
	adminPost,
	applyDelayedSilentEvent,
	getGameState,
	getRandomChallenge,
	getTeams,
	sendSilentEvent,
} from '../../services/api';
import { onVoteUpdate } from '../../services/socket';

const SESSION_KEY = 'admin_password';

function LoginScreen({ onLogin }) {
	const [input, setInput] = useState('');
	const [error, setError] = useState('');

	async function handleSubmit(e) {
		e.preventDefault();
		try {
			await adminGet('/admin/events', input);
			sessionStorage.setItem(SESSION_KEY, input);
			onLogin(input);
		} catch {
			setError('Mot de passe incorrect.');
		}
	}

	return (
		<section className="page-card" style={{ maxWidth: 420, margin: '4rem auto' }}>
			<h2>Espace Admin</h2>
			<form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
				<label htmlFor="pwd">Mot de passe</label>
				<input
					id="pwd"
					type="password"
					value={input}
					onChange={(e) => setInput(e.target.value)}
					autoFocus
				/>
				<button type="submit">Connexion</button>
				{error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}
			</form>
		</section>
	);
}

function AdminDashboard({ password, onLogout }) {
	const [state, setState] = useState(null);
	const [teams, setTeams] = useState([]);
	const [challenge, setChallenge] = useState(null);
	const [events, setEvents] = useState([]);
	const [error, setError] = useState('');
	const [voteDurationSeconds, setVoteDurationSeconds] = useState(60);
	const [totalDilemmasToPlay, setTotalDilemmasToPlay] = useState(1);
	const [now, setNow] = useState(Date.now());
	const [silentTeamsInput, setSilentTeamsInput] = useState('');
	const [silentMessage, setSilentMessage] = useState('');
	const [silentImmediateTreasures, setSilentImmediateTreasures] = useState(0);
	const [silentImmediateCards, setSilentImmediateCards] = useState(0);
	const [silentImmediateItems, setSilentImmediateItems] = useState('');
	const [silentDelayedTreasures, setSilentDelayedTreasures] = useState(0);
	const [silentDelayedCards, setSilentDelayedCards] = useState(0);
	const [silentDelayedItems, setSilentDelayedItems] = useState('');
	const [silentDelayedTurns, setSilentDelayedTurns] = useState(1);
	const [silentDelayedNotificationId, setSilentDelayedNotificationId] = useState('');

	useEffect(() => {
		refreshAll();
		const unsubscribe = onVoteUpdate(() => {
			refreshAll();
		});

		return () => {
			unsubscribe();
		};
	}, []);

	useEffect(() => {
		if (!state?.voteOpen || !state?.voteEndsAt) return;

		const interval = window.setInterval(() => {
			setNow(Date.now());
		}, 1000);

		return () => {
			window.clearInterval(interval);
		};
	}, [state?.voteOpen, state?.voteEndsAt]);

	function parseCsvItems(value) {
		return value
			.split(',')
			.map((item) => item.trim())
			.filter(Boolean);
	}

	async function refreshAll() {
		try {
			setError('');
			const [gameState, teamsData, eventsData] = await Promise.all([
				getGameState(),
				getTeams(),
				adminGet('/admin/events', password),
			]);
			setState(gameState);
			setTotalDilemmasToPlay(gameState.totalDilemmasToPlay ?? 1);
			setTeams(teamsData);
			setEvents(eventsData);
		} catch (err) {
			setError(err.message || 'Échec du rafraîchissement');
		}
	}

	async function action(path, body = {}) {
		try {
			setError('');
			await adminPost(path, password, body);
			await refreshAll();
		} catch (err) {
			setError(err.message || 'Échec de l\'action');
		}
	}

	async function triggerChallenge() {
		try {
			setError('');
			setChallenge(await getRandomChallenge(password));
			await refreshAll();
		} catch (err) {
			setError(err.message || 'Échec du tirage de défi');
		}
	}

	async function handleConfigureEndGame() {
		await action('/gamestate/configure-end', { totalDilemmasToPlay });
	}

	async function handleFinishGame() {
		await action('/gamestate/finish');
	}

	async function handleRevealNextResult() {
		await action('/gamestate/reveal-next-result');
	}

	async function handleSendSilentEvent() {
		try {
			setError('');
			const teamIds = parseCsvItems(silentTeamsInput).map((value) => Number(value));
			await sendSilentEvent(password, {
				teamIds,
				message: silentMessage,
				immediateEffect: {
					treasures: Number(silentImmediateTreasures) || 0,
					cards: Number(silentImmediateCards) || 0,
					addItems: parseCsvItems(silentImmediateItems),
				},
				delayedEffect: {
					treasures: Number(silentDelayedTreasures) || 0,
					cards: Number(silentDelayedCards) || 0,
					addItems: parseCsvItems(silentDelayedItems),
				},
				delayedTurns: Number(silentDelayedTurns) || 1,
			});
			setSilentMessage('');
			setSilentImmediateItems('');
			setSilentDelayedItems('');
			await refreshAll();
		} catch (err) {
			setError(err.message || 'Échec envoi événement silencieux');
		}
	}

	async function handleApplyDelayedSilentEvent() {
		try {
			setError('');
			if (!silentDelayedNotificationId.trim()) {
				setError('ID de notification requis');
				return;
			}
			await applyDelayedSilentEvent(password, silentDelayedNotificationId.trim());
			setSilentDelayedNotificationId('');
			await refreshAll();
		} catch (err) {
			setError(err.message || 'Échec application effet différé');
		}
	}

	const hasClosedVoteResult = Boolean(
		state &&
		!state.voteOpen &&
		((state.voteCounts?.A ?? 0) + (state.voteCounts?.B ?? 0) > 0),
	);
	const totalVotes = (state?.voteCounts?.A ?? 0) + (state?.voteCounts?.B ?? 0);
	const canRestartVoteAfterNoVotes = Boolean(state) && !state.voteOpen && totalVotes === 0;
	const remainingVoteSeconds = state?.voteOpen && state?.voteEndsAt
		? Math.max(0, Math.ceil((new Date(state.voteEndsAt).getTime() - now) / 1000))
		: null;
	const reachedConfiguredEnd = Boolean(state) && state.currentDilemmaIndex >= (state.totalDilemmasToPlay ?? 1) - 1;
	const canStartVote = Boolean(state) && !state.voteOpen && !hasClosedVoteResult && !state.gameOver;
	const canCloseVote = Boolean(state?.voteOpen);
	const canAdvanceAfterClose = hasClosedVoteResult && !reachedConfiguredEnd && !state?.gameOver;
	const canManualResourceEdit = Boolean(state) && !state.voteOpen && !hasClosedVoteResult && !state.gameOver;
	const canRevealNextResult = Boolean(state?.gameOver) && (state?.revealedResultsCount ?? 0) < teams.length;

	async function handleStartVote() {
		await action('/gamestate/start-vote', { durationSeconds: voteDurationSeconds });
	}

	return (
		<section className="page-card admin-grid admin-compact">
			<div>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
				<h2 style={{ margin: 0 }}>Tableau de bord</h2>
				<button type="button" onClick={onLogout}>Déconnexion</button>
			</div>

			{error && <p style={{ color: 'crimson' }}>{error}</p>}

			{/* Contrôles du jeu */}
			<fieldset style={{ marginBottom: 16 }}>
				<legend>Contrôle du jeu</legend>
				{canRestartVoteAfterNoVotes && (
					<p className="soft-text" style={{ margin: '0 0 10px' }}>
						Aucune équipe n'a voté sur ce dilemme. Tu peux lancer le vote.
					</p>
				)}
				{state?.gameOver && (
					<p className="soft-text" style={{ margin: '0 0 10px' }}>
						Partie terminée. Révèle les résultats équipe par équipe.
					</p>
				)}
				<div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
					<label htmlFor="vote-duration" style={{ fontWeight: 700 }}>Timer vote (sec)</label>
					<input
						id="vote-duration"
						type="number"
						min={5}
						max={600}
						value={voteDurationSeconds}
						onChange={(event) => setVoteDurationSeconds(Number(event.target.value) || 0)}
						disabled={!canStartVote}
						style={{ width: 110 }}
					/>
					{state?.voteOpen && (
						<span className="pill" style={{ background: 'rgba(197,139,42,0.18)', color: '#7a540f' }}>
							⏳ {remainingVoteSeconds}s
						</span>
					)}
				</div>
				<div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
					<label htmlFor="dilemmas-count" style={{ fontWeight: 700 }}>Nombre de dilemmes avant fin</label>
					<input
						id="dilemmas-count"
						type="number"
						min={1}
						max={20}
						value={totalDilemmasToPlay}
						onChange={(event) => setTotalDilemmasToPlay(Number(event.target.value) || 1)}
						disabled={state?.voteOpen || state?.gameOver}
						style={{ width: 130 }}
					/>
					<button type="button" onClick={handleConfigureEndGame} disabled={state?.voteOpen || state?.gameOver}>Appliquer</button>
				</div>
				<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
					<button type="button" onClick={handleStartVote} disabled={!canStartVote}>
						Lancer le vote
					</button>
					<button type="button" onClick={() => action('/gamestate/close-vote')} disabled={!canCloseVote}>Clôturer le vote</button>
					<button type="button" onClick={() => action('/gamestate/next')} disabled={!canAdvanceAfterClose}>Dilemme suivant</button>
					<button type="button" onClick={triggerChallenge} disabled={!canAdvanceAfterClose}>Tirage de défi</button>
					<button type="button" onClick={handleFinishGame} disabled={state?.gameOver}>Finir la partie</button>
					<button type="button" onClick={handleRevealNextResult} disabled={!canRevealNextResult}>Révéler équipe suivante</button>
					<button type="button" onClick={refreshAll} disabled={state?.voteOpen || hasClosedVoteResult}>Actualiser</button>
				</div>
			</fieldset>

			{/* Défi actif */}
			{challenge && (
				<article style={{ border: '1px solid #d0d7de', borderRadius: 8, padding: 12, marginBottom: 16 }}>
					<h3 style={{ marginTop: 0 }}>Défi actif : {challenge.title}</h3>
					<p>{challenge.description}</p>
					<p>Difficulté : <strong>{challenge.difficulty}</strong> | Récompense : +{challenge.reward.treasures} trésor(s), +{challenge.reward.cards} carte(s)</p>
				</article>
			)}

			{/* Dilemme courant */}
			{state?.currentDilemma && (
				<fieldset style={{ marginBottom: 16 }}>
					<legend>Dilemme en cours</legend>
					<p><strong>{state.currentDilemma.title}</strong></p>
					<p>{state.currentDilemma.description}</p>
					<p>A : {state.currentDilemma.optionA.label} &nbsp;|&nbsp; B : {state.currentDilemma.optionB.label}</p>
					<p>Votes — A : {state.voteCounts?.A ?? 0} &nbsp;|&nbsp; B : {state.voteCounts?.B ?? 0} &nbsp;|&nbsp; Ouvert : {state.voteOpen ? 'Oui' : 'Non'}</p>
					<p>Dilemme {Math.min((state.currentDilemmaIndex ?? 0) + 1, state.totalDilemmasToPlay ?? 1)} / {state.totalDilemmasToPlay ?? 1}</p>
					<p>Parcours : {state.path?.length > 0 ? state.path.join(' → ') : 'Départ'}</p>
				</fieldset>
			)}

			<fieldset style={{ marginBottom: 16 }}>
				<legend>Événement silencieux</legend>
				<p className="soft-text" style={{ marginBottom: 8 }}>Cibler 1 à 3 équipes (IDs séparés par virgule), message privé et effets.</p>
				<div style={{ display: 'grid', gap: 8 }}>
					<input
						type="text"
						placeholder="IDs équipes (ex: 1,3,5)"
						value={silentTeamsInput}
						onChange={(event) => setSilentTeamsInput(event.target.value)}
					/>
					<input
						type="text"
						placeholder="Message privé"
						value={silentMessage}
						onChange={(event) => setSilentMessage(event.target.value)}
					/>
					<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
						<input type="number" placeholder="+/- trésors immédiat" value={silentImmediateTreasures} onChange={(event) => setSilentImmediateTreasures(Number(event.target.value) || 0)} style={{ width: 180 }} />
						<input type="number" placeholder="+/- cartes immédiat" value={silentImmediateCards} onChange={(event) => setSilentImmediateCards(Number(event.target.value) || 0)} style={{ width: 170 }} />
						<input type="text" placeholder="items immédiats (a,b)" value={silentImmediateItems} onChange={(event) => setSilentImmediateItems(event.target.value)} style={{ minWidth: 220 }} />
					</div>
					<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
						<input type="number" placeholder="+/- trésors différé" value={silentDelayedTreasures} onChange={(event) => setSilentDelayedTreasures(Number(event.target.value) || 0)} style={{ width: 180 }} />
						<input type="number" placeholder="+/- cartes différé" value={silentDelayedCards} onChange={(event) => setSilentDelayedCards(Number(event.target.value) || 0)} style={{ width: 170 }} />
						<input type="text" placeholder="items différés (a,b)" value={silentDelayedItems} onChange={(event) => setSilentDelayedItems(event.target.value)} style={{ minWidth: 220 }} />
						<input type="number" min={1} value={silentDelayedTurns} onChange={(event) => setSilentDelayedTurns(Number(event.target.value) || 1)} style={{ width: 120 }} />
					</div>
					<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
						<button type="button" onClick={handleSendSilentEvent}>Envoyer événement silencieux</button>
						<input
							type="text"
							placeholder="ID notification différée"
							value={silentDelayedNotificationId}
							onChange={(event) => setSilentDelayedNotificationId(event.target.value)}
							style={{ minWidth: 220 }}
						/>
						<button type="button" onClick={handleApplyDelayedSilentEvent}>Appliquer effet différé</button>
					</div>
				</div>
			</fieldset>

			{/* Équipes */}
			<fieldset style={{ marginBottom: 16 }}>
				<legend>Équipes</legend>
				<div className="table-scroll">
				<table className="admin-table">
					<thead>
						<tr>
							<th>ID</th>
							<th>Équipe</th>
							<th>Trésors</th>
							<th>Cartes</th>
							<th>Actions</th>
						</tr>
					</thead>
					<tbody>
						{teams.map((team) => (
							<tr key={team.id}>
								<td><strong>#{team.id}</strong></td>
								<td>{team.name}</td>
								<td>{team.treasures}</td>
								<td>{team.cards}</td>
								<td>
									<div className="tiny-actions">
									<button type="button" onClick={() => action(`/teams/${team.id}/give`, { treasures: 1 })} disabled={!canManualResourceEdit}>+1 trésor</button>
									<button type="button" onClick={() => action(`/teams/${team.id}/take`, { treasures: 1 })} disabled={!canManualResourceEdit}>-1 trésor</button>
									<button type="button" onClick={() => action(`/teams/${team.id}/give`, { cards: 1 })} disabled={!canManualResourceEdit}>+1 carte</button>
									<button type="button" onClick={() => action(`/teams/${team.id}/take`, { cards: 1 })} disabled={!canManualResourceEdit}>-1 carte</button>
									</div>
								</td>
							</tr>
						))}
					</tbody>
				</table>
				</div>
			</fieldset>
			</div>

			{/* Journal des événements */}
			<fieldset>
				<legend>Journal des événements</legend>
				{events.length === 0
					? <p>Aucun événement.</p>
					: (
						<ol style={{ margin: 0, paddingLeft: 20, maxHeight: 200, overflowY: 'auto' }}>
							{events.map((ev) => (
								<li key={ev.timestamp + ev.type} style={{ marginBottom: 4 }}>
									<code style={{ fontSize: 12 }}>{ev.timestamp.slice(11, 19)}</code>
									{' '}<strong>{ev.type}</strong>{' — '}{ev.message}
								</li>
							))}
						</ol>
					)}
			</fieldset>
		</section>
	);
}

export default function Admin() {
	const [password, setPassword] = useState(() => sessionStorage.getItem(SESSION_KEY) ?? null);

	if (!password) {
		return <LoginScreen onLogin={setPassword} />;
	}

	return (
		<AdminDashboard
			password={password}
			onLogout={() => {
				sessionStorage.removeItem(SESSION_KEY);
				setPassword(null);
			}}
		/>
	);
}
