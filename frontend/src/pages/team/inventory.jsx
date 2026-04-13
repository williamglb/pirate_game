import React, { useEffect, useState } from 'react';
import { getTeamById } from '../../services/api';
import { onVoteUpdate } from '../../services/socket';

import { getActiveTeamId } from '../../services/team-session';

export default function Inventory({ embedded = false, teamId: teamIdProp }) {
	const teamId = teamIdProp ?? getActiveTeamId();
	const [team, setTeam] = useState(null);
	const [error, setError] = useState('');

	useEffect(() => {
		if (!teamId) {
			setError('Aucune equipe selectionnee.');
			setTeam(null);
			return () => {};
		}

		async function loadInventory() {
			try {
				setError('');
				const result = await getTeamById(teamId);
				setTeam(result);
			} catch (err) {
				setError(err.message || 'Unable to load inventory');
			}
		}

		loadInventory();
		const unsubscribe = onVoteUpdate(() => {
			loadInventory();
		});

		return () => {
			unsubscribe();
		};
	}, [teamId]);

	if (error) return <p className="danger-text">{error}</p>;
	if (!team) return <p>Chargement de l'inventaire...</p>;

	return (
		<section className="stack">
			{!embedded && <h2>Inventaire - {team.name}</h2>}
			<div className="action-grid">
				<div className="list-card">
					<strong>Tresors</strong>
					<p className="soft-text">{team.treasures}</p>
				</div>
				<div className="list-card">
					<strong>Cartes</strong>
					<p className="soft-text">{team.cards}</p>
				</div>
			</div>
			<div>
				<h3 style={{ marginBottom: 12 }}>Objets</h3>
				<ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
					{team.inventory.length === 0
						? <li className="list-card">Aucun objet</li>
						: team.inventory.map((item) => <li key={item} className="list-card">{item}</li>)}
				</ul>
			</div>
		</section>
	);
}