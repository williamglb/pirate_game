import React, { useEffect, useState } from 'react';
import { getTeamMissions } from '../../services/api';
import { onVoteUpdate } from '../../services/socket';
import { getActiveTeamId } from '../../services/team-session';

export default function Missions({ embedded = false, teamId: teamIdProp = null }) {
	const [missions, setMissions] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const teamId = teamIdProp ?? getActiveTeamId();

	useEffect(() => {
		if (!teamId) {
			setError('Aucune équipe active.');
			setLoading(false);
			return () => {};
		}

		async function loadMissions() {
			try {
				setError('');
				const result = await getTeamMissions(teamId);
				setMissions(result.missions ?? []);
			} catch (err) {
				setError(err.message || 'Unable to load missions');
			} finally {
				setLoading(false);
			}
		}

		loadMissions();
		const unsubscribe = onVoteUpdate(() => {
			loadMissions();
		});

		return () => {
			unsubscribe();
		};
	}, [teamId]);

	if (error) return <p className="danger-text">{error}</p>;
	if (loading) return <p>Chargement des missions...</p>;
	if (missions.length === 0) return <p className="soft-text">Aucune mission disponible pour le moment.</p>;

	return (
		<section className="stack">
			{!embedded && <h2>Missions</h2>}
			<div className="action-grid">
				{missions.map((missionItem) => (
					<div key={missionItem.id} className="list-card">
						<strong>{missionItem.title}</strong>
						<p className="soft-text" style={{ marginTop: 6 }}>{missionItem.description}</p>
						<p className="soft-text" style={{ marginTop: 6 }}>
							Type: {missionItem.category === 'primary' ? 'Principale' : 'Secondaire'} · Récompense: +{missionItem.rewardTreasures} trésor(s)
						</p>
						<p className="soft-text" style={{ marginTop: 6 }}>
							Comment réussir: {missionItem.howToResolve}
						</p>
					</div>
				))}
			</div>
		</section>
	);
}