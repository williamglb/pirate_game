import React, { useEffect, useState } from 'react';
import { getGameState, getGameSummary, getIslands, getTeams } from '../../services/api';
import { onVoteUpdate } from '../../services/socket';

const ISLAND_SLOTS = [
	0,
	1,
];

function biomeToClass(biome) {
	if (biome === 'jungle') return 'island-jungle';
	if (biome === 'volcanique') return 'island-volcano';
	if (biome === 'lagon') return 'island-lagoon';
	if (biome === 'marais') return 'island-swamp';
	if (biome === 'plage') return 'island-beach';
	if (biome === 'rocheuse') return 'island-rock';
	return 'island-generic';
}

function getIslandImage(island, gameTheme) {
	const pirateImageByIslandId = {
		'island-skull': '/pirates/ile_crane.png',
		'island-turtle': '/pirates/ile_tortue.png',
		'island-fog': '/pirates/ile_brouillard.png',
		'island-ember': '/pirates/ile_volcan.png',
		'island-whale': '/pirates/ile_baleine.png',
		'island-crown': '/pirates/ile_couronne.png',
	};
	const onePieceImageByIslandId = {
		'island-skull': '/one_piece/marineford.png',
		'island-turtle': '/one_piece/water7.png',
		'island-fog': '/one_piece/drum.png',
		'island-ember': '/one_piece/wano.png',
		'island-whale': '/one_piece/foosha.png',
		'island-crown': '/one_piece/Skypiea.png',
	};

	if (gameTheme === 'one-piece') {
		return {
			src: onePieceImageByIslandId[island.id] || pirateImageByIslandId[island.id] || '/pirates/ile_crane.png',
			fallback: pirateImageByIslandId[island.id] || '/pirates/ile_crane.png',
		};
	}

	return {
		src: pirateImageByIslandId[island.id] || '/pirates/ile_crane.png',
		fallback: '/pirates/ile_crane.png',
	};
}

function buildVisibleIslands(allIslands, currentIndex, gameTheme = 'pirate') {
	if (!allIslands.length) return [];

	return ISLAND_SLOTS.map((slotOffset, idx) => {
		const island = allIslands[(currentIndex + slotOffset) % allIslands.length];
		return {
			...island,
			isCurrent: idx === 0,
			optionKey: idx === 0 ? 'A' : 'B',
			biomeClass: biomeToClass(island.biome),
			image: getIslandImage(island, gameTheme),
		};
	});
}

function getLastVisitedIslandId(allIslands, gameState) {
	if (!allIslands.length || !gameState) return null;
	if (gameState.currentDilemmaIndex <= 0) return null;

	const previousChoice = gameState.path?.at(-1);
	if (previousChoice !== 'A' && previousChoice !== 'B') return null;

	const previousIndex = gameState.currentDilemmaIndex - 1;
	const previousOptions = buildVisibleIslands(allIslands, previousIndex);
	const previousIsland = previousOptions.find((item) => item.optionKey === previousChoice);
	return previousIsland?.id ?? null;
}

function buildVisibleIslandsWithoutRepeat(allIslands, currentIndex, excludedIslandId, gameTheme = 'pirate') {
	if (!allIslands.length) return [];
	if (!excludedIslandId) return buildVisibleIslands(allIslands, currentIndex, gameTheme);

	const available = allIslands.filter((island) => island.id !== excludedIslandId);
	if (available.length < 2) return buildVisibleIslands(allIslands, currentIndex, gameTheme);

	const startIndex = currentIndex % available.length;
	return ISLAND_SLOTS.map((slotOffset, idx) => {
		const island = available[(startIndex + slotOffset) % available.length];
		return {
			...island,
			isCurrent: idx === 0,
			optionKey: idx === 0 ? 'A' : 'B',
			biomeClass: biomeToClass(island.biome),
			image: getIslandImage(island, gameTheme),
		};
	});
}

function getClosedVoteWinner(gameState) {
	if (!gameState || gameState.voteOpen) return null;

	const votesA = gameState.voteCounts?.A ?? 0;
	const votesB = gameState.voteCounts?.B ?? 0;
	if (votesA === 0 && votesB === 0) return null;
	if (votesA === votesB) return 'TIE';
	return votesA > votesB ? 'A' : 'B';
}

export default function MapScreen() {
	const [state, setState] = useState(null);
	const [islandsData, setIslandsData] = useState([]);
	const [teams, setTeams] = useState([]);
	const [showTeams, setShowTeams] = useState(false);
	const [error, setError] = useState('');
	const [now, setNow] = useState(Date.now());
	const [summary, setSummary] = useState(null);
	const [resolvedChoice, setResolvedChoice] = useState(null);
	const [resolvedDilemmaIndex, setResolvedDilemmaIndex] = useState(null);
	const [arrivalPhase, setArrivalPhase] = useState('idle');

	useEffect(() => {
		async function loadMap() {
			try {
				setError('');
				const [gameState, teamsData, allIslands, gameSummary] = await Promise.all([
					getGameState(),
					getTeams(),
					getIslands(),
					getGameSummary().catch(() => null),
				]);
				setState(gameState);
				setTeams(teamsData);
				setIslandsData(allIslands);
				setSummary(gameSummary);
			} catch (err) {
				setError(err.message || 'Impossible de charger la carte');
			}
		}

		loadMap();
		const unsubscribe = onVoteUpdate(() => {
			loadMap();
		});

		return () => {
			unsubscribe();
		};
	}, []);

	useEffect(() => {
		if (!state) return;

		const currentIndex = state.currentDilemmaIndex;
		if (resolvedDilemmaIndex !== null && resolvedDilemmaIndex !== currentIndex) {
			setResolvedChoice(null);
			setResolvedDilemmaIndex(null);
			setArrivalPhase('idle');
			return;
		}

		const winner = getClosedVoteWinner(state);
		if (winner !== 'A' && winner !== 'B') return;

		const shouldStartAnimation = resolvedDilemmaIndex !== currentIndex || resolvedChoice !== winner;
		if (shouldStartAnimation) {
			setResolvedChoice(winner);
			setResolvedDilemmaIndex(currentIndex);
			setArrivalPhase('sailing');
		}
	}, [state, resolvedChoice, resolvedDilemmaIndex]);

	useEffect(() => {
		if (arrivalPhase !== 'sailing') return;

		const timeout = window.setTimeout(() => {
			setArrivalPhase('arrived');
		}, 2600);

		return () => {
			window.clearTimeout(timeout);
		};
	}, [arrivalPhase]);

	useEffect(() => {
		if (!state?.voteOpen || !state?.voteEndsAt) return;

		const interval = window.setInterval(() => {
			setNow(Date.now());
		}, 1000);

		return () => {
			window.clearInterval(interval);
		};
	}, [state?.voteOpen, state?.voteEndsAt]);

	if (error) return <p style={{ color: 'crimson' }}>{error}</p>;
	if (!state) return <div className="page-card"><p>Chargement de la carte...</p></div>;

	const currentIslandIndex = islandsData.length > 0
		? state.currentDilemmaIndex % islandsData.length
		: 0;
	const lastVisitedIslandId = getLastVisitedIslandId(islandsData, state);
	const gameTheme = state.gameTheme ?? 'pirate';
	const islands = buildVisibleIslandsWithoutRepeat(islandsData, currentIslandIndex, lastVisitedIslandId, gameTheme);
	const remainingVoteSeconds = state?.voteOpen && state?.voteEndsAt
		? Math.max(0, Math.ceil((new Date(state.voteEndsAt).getTime() - now) / 1000))
		: null;
	const resolvedIsland = resolvedChoice
		? islands.find((island) => island.optionKey === resolvedChoice) ?? null
		: null;
	const boatMotionClass = resolvedChoice
		? arrivalPhase === 'sailing'
			? `map-boat-wrap--sailing-${resolvedChoice.toLowerCase()}`
			: arrivalPhase === 'arrived'
				? `map-boat-wrap--arrived-${resolvedChoice.toLowerCase()}`
				: ''
		: '';
	const boatImage = gameTheme === 'one-piece'
		? { src: '/one_piece/bateau.png', fallback: '/pirates/bateau.png' }
		: { src: '/pirates/bateau.png', fallback: '/pirates/bateau.png' };

	return (
		<div className="map-screen-layout">
			<div className="map-outer-decor" aria-hidden="true">
				<div className="map-outer-beach" />
				<div className="map-outer-rope map-outer-rope-left" />
				<div className="map-outer-rope map-outer-rope-right" />
			</div>

			<a href="/" className="map-back-link">← Accueil</a>

			<div className="map-dilemma-banner">
				<span className="pill map-pill">Dilemme en cours</span>
				<h2 className="map-title">{state.currentDilemma?.title || 'En attente du prochain dilemme'}</h2>
				<p className="map-soft-text">{state.currentDilemma?.description || 'Le voyage continue...'}</p>
				{state.voteOpen && (
					<p className="map-vote-timer">⏳ Vote en cours : {remainingVoteSeconds}s</p>
				)}
			</div>

			<section className="map-main-area map-ocean-scene">
				<div className="map-scene-overlay" />

				<div className="map-scene-content">
					<div className={`map-boat-wrap ${boatMotionClass}`} aria-hidden="true">
						<img
							src={boatImage.src}
							alt=""
							className={`map-boat-image${gameTheme === 'one-piece' ? ' map-boat-image--one-piece' : ''}`}
							data-fallback={boatImage.fallback}
							onError={(event) => {
								const fallback = event.currentTarget.getAttribute('data-fallback');
								if (fallback) {
									event.currentTarget.src = fallback;
									event.currentTarget.removeAttribute('data-fallback');
								}
							}}
						/>
					</div>

					<div className="map-islands-column">
						{islands.map((island, idx) => (
							<div
								key={`${island.id}-${idx}`}
								className={`map-island-card ${island.biomeClass}${resolvedChoice === island.optionKey ? ' map-island-card--selected' : ''}${resolvedChoice && resolvedChoice !== island.optionKey ? ' map-island-card--dimmed' : ''}${arrivalPhase === 'arrived' && resolvedChoice === island.optionKey ? ' map-island-card--arrived' : ''}`}
							>
								<div className="map-island-image-wrap">
									<img
										src={island.image.src}
										alt={island.name}
										className="map-island-full-image"
										data-fallback={island.image.fallback}
										onError={(event) => {
											const fallback = event.currentTarget.getAttribute('data-fallback');
											if (fallback) {
												event.currentTarget.src = fallback;
												event.currentTarget.removeAttribute('data-fallback');
											}
										}}
									/>
								</div>
								<p className="map-island-name">{island.name}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{resolvedIsland && arrivalPhase === 'arrived' && !summary?.gameOver && (
				<section className="map-result-island" aria-live="polite">
					<p className="map-result-label">Destination choisie</p>
					<div className="map-result-image-wrap">
						<img
							src={resolvedIsland.image.src}
							alt={resolvedIsland.name}
							className="map-result-image"
							data-fallback={resolvedIsland.image.fallback}
							onError={(event) => {
								const fallback = event.currentTarget.getAttribute('data-fallback');
								if (fallback) {
									event.currentTarget.src = fallback;
									event.currentTarget.removeAttribute('data-fallback');
								}
							}}
						/>
					</div>
					<h3 className="map-result-name">{resolvedIsland.name}</h3>
				</section>
			)}

			{summary?.gameOver && (
				<section className="map-result-island" aria-live="polite">
					<p className="map-result-label">Fin de partie</p>
					<h3 className="map-result-name" style={{ marginBottom: 12 }}>Classement final des équipages</h3>
					<p className="soft-text" style={{ marginBottom: 10 }}>
						Résultats révélés : {state.revealedResultsCount ?? 0}/{(summary.leaderboard ?? []).length}
					</p>
					<div className="table-scroll" style={{ width: '100%' }}>
						<table className="admin-table" style={{ minWidth: 420, margin: 0 }}>
							<thead>
								<tr>
									<th>#</th>
									<th>Équipe</th>
									<th>Trésors</th>
									<th>Missions</th>
								</tr>
							</thead>
							<tbody>
								{(summary.leaderboard ?? []).slice(0, state.revealedResultsCount ?? 0).map((team, index) => (
									<tr key={team.id}>
										<td>{index + 1}</td>
										<td>{team.name}</td>
										<td>{team.score}</td>
										<td>{team.missions?.completed ?? 0} validée(s) · +{team.missions?.earnedTreasures ?? 0} trésors</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</section>
			)}

			<div className="map-controls">
				<button
					type="button"
					className="teams-summary-toggle"
					onClick={() => setShowTeams((v) => !v)}
				>
					{showTeams ? '▲ Masquer les équipes' : '🚢 Résumé des équipes'}
				</button>
			</div>

			{showTeams && (
				<section className="page-card map-teams-panel">
					<h3 style={{ margin: '0 0 0.75rem' }}>Équipes ({teams.length})</h3>
					{teams.length === 0 ? (
						<p className="soft-text">Aucune équipe inscrite.</p>
					) : (
						<div className="teams-summary-grid">
							{teams.map((team) => {
								const logo = localStorage.getItem(`team_logo_${team.id}`);
								return (
									<div key={team.id} className="list-card teams-summary-card">
										{logo && <img src={logo} alt="logo" className="team-logo-sm" />}
										<div>
											<strong>{team.name}</strong>
											<p className="soft-text">🐎 {team.treasures} trésor(s) &nbsp;·&nbsp; 🃏 {team.cards} carte(s)</p>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</section>
			)}
		</div>
	);
}