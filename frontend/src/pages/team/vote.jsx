import React, { useEffect, useState } from 'react';
import { getGameState } from '../../services/api';
import { emitVote, onVoteUpdate } from '../../services/socket';

import { getActiveTeamId } from '../../services/team-session';

export default function Vote({ embedded = false, teamId: teamIdProp }) {
	const teamId = teamIdProp ?? getActiveTeamId();
	const [state, setState] = useState(null);
	const [status, setStatus] = useState('');
	const [error, setError] = useState('');

	useEffect(() => {
		refreshState();
		const unsubscribe = onVoteUpdate(() => {
			refreshState();
		});

		return () => {
			unsubscribe();
		};
	}, []);

	async function refreshState() {
		try {
			setError('');
			const gameState = await getGameState();
			setState(gameState);
		} catch (err) {
			setError(err.message || 'Unable to load vote state');
		}
	}

	async function handleVote(choice) {
		if (!teamId) {
			setStatus('Aucune equipe selectionnee.');
			return;
		}

		if (!state?.voteOpen) {
			setStatus('Le vote est ferme pour le moment.');
			return;
		}

		try {
			emitVote({ teamId: String(teamId), choice });
			setStatus(`Vote ${choice} envoye.`);
		} catch (err) {
			setError(err.message || 'Vote impossible');
		}
	}

	if (error) return <p className="danger-text">{error}</p>;
	if (!state) return <p>Chargement du vote...</p>;

	return (
		<section className="stack">
			{!embedded && <h2>Vote d'equipe</h2>}
			<div className="list-card">
				<strong>{state.currentDilemma?.title || 'Aucun dilemme actif'}</strong>
				<p className="soft-text">Vote ouvert: {state.voteOpen ? 'Oui' : 'Non'}</p>
			</div>
			<div className="action-grid">
				<button type="button" onClick={() => handleVote('A')} disabled={!state.voteOpen}>
					Voter A
				</button>
				<button type="button" onClick={() => handleVote('B')} disabled={!state.voteOpen}>
					Voter B
				</button>
				<button type="button" onClick={refreshState} style={{ gridColumn: embedded ? '1 / -1' : undefined }}>
					Rafraichir
				</button>
			</div>
			{status && <p className="soft-text">{status}</p>}
			<div className="action-grid">
				<div className="list-card">
					<strong>Votes A</strong>
					<p className="soft-text">{state.voteCounts?.A ?? 0}</p>
				</div>
				<div className="list-card">
					<strong>Votes B</strong>
					<p className="soft-text">{state.voteCounts?.B ?? 0}</p>
				</div>
			</div>
		</section>
	);
}