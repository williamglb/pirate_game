import React, { useEffect, useRef, useState } from 'react';
import { getTeams, joinTeam, registerTeam } from '../../services/api';
import { setActiveTeamId } from '../../services/team-session';

export default function TeamConnect() {
	const [teams, setTeams] = useState([]);
	const [newTeamName, setNewTeamName] = useState('');
	const [logoDataUrl, setLogoDataUrl] = useState(null);
	const [status, setStatus] = useState('');
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const fileInputRef = useRef(null);
	const cameraInputRef = useRef(null);

	useEffect(() => {
		refreshTeams();
	}, []);

	async function refreshTeams() {
		try {
			setError('');
			setTeams(await getTeams());
		} catch (err) {
			setError(err.message || 'Impossible de charger les équipes');
		}
	}

	function handleImageFile(file) {
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (e) => setLogoDataUrl(e.target.result);
		reader.readAsDataURL(file);
	}

	async function handleCreateTeam(event) {
		event.preventDefault();
		if (!newTeamName.trim()) {
			setError('Le nom de l\'équipe est obligatoire.');
			return;
		}

		try {
			setBusy(true);
			setError('');
			setStatus('');
			const team = await registerTeam(newTeamName.trim());
			if (logoDataUrl) {
				localStorage.setItem(`team_logo_${team.id}`, logoDataUrl);
			}
			setActiveTeamId(team.id);
			setStatus(`Équipe ${team.name} créée !`);
			window.location.href = '/team';
		} catch (err) {
			setError(err.message || 'Création d\'équipe impossible');
		} finally {
			setBusy(false);
		}
	}

	async function handleJoinTeam(teamId) {
		try {
			setBusy(true);
			setError('');
			setStatus('');
			const team = await joinTeam(teamId);
			setActiveTeamId(team.id);
			setStatus(`Connexion à ${team.name} réussie !`);
			window.location.href = '/team';
		} catch (err) {
			setError(err.message || 'Connexion à l\'équipe impossible');
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className="page-card stack">
			<h2>Rejoindre le jeu</h2>
			<p className="soft-text">Crée une nouvelle équipe ou rejoins une équipe existante.</p>

			<form className="connect-form" onSubmit={handleCreateTeam}>
				<label htmlFor="new-team-name">Nom de ton équipe</label>
				<input
					id="new-team-name"
					type="text"
					value={newTeamName}
					onChange={(event) => setNewTeamName(event.target.value)}
					placeholder="Ex : Team Perle Noire"
					disabled={busy}
				/>

				{/* Choix du logo */}
				<label>Logo de l'équipe <span className="soft-text" style={{ fontWeight: 400 }}>(optionnel)</span></label>
				<div className="logo-picker">
					{logoDataUrl ? (
						<div className="logo-preview-wrap">
							<img src={logoDataUrl} alt="Logo équipe" className="logo-preview" />
							<button
								type="button"
								className="logo-remove-btn"
								onClick={() => setLogoDataUrl(null)}
								disabled={busy}
							>
								✕ Retirer
							</button>
						</div>
					) : (
						<div className="logo-picker-buttons">
							<button
								type="button"
								onClick={() => fileInputRef.current?.click()}
								disabled={busy}
								className="logo-pick-btn"
							>
								🖼️ Choisir une image
							</button>
							<button
								type="button"
								onClick={() => cameraInputRef.current?.click()}
								disabled={busy}
								className="logo-pick-btn"
							>
								📷 Prendre une photo
							</button>
						</div>
					)}
					{/* input galerie */}
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						style={{ display: 'none' }}
						onChange={(e) => handleImageFile(e.target.files?.[0])}
					/>
					{/* input caméra */}
					<input
						ref={cameraInputRef}
						type="file"
						accept="image/*"
						capture="environment"
						style={{ display: 'none' }}
						onChange={(e) => handleImageFile(e.target.files?.[0])}
					/>
				</div>

				<button type="submit" disabled={busy}>Créer l'équipe</button>
			</form>

			<div className="stack">
				<h3 style={{ margin: 0 }}>Équipes existantes</h3>
				{teams.length === 0 ? (
					<p className="soft-text">Aucune équipe disponible.</p>
				) : (
					<ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
						{teams.map((team) => (
							<li key={team.id} className="list-card connect-row">
								<div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
									{localStorage.getItem(`team_logo_${team.id}`) && (
										<img
											src={localStorage.getItem(`team_logo_${team.id}`)}
											alt="logo"
											className="team-logo-sm"
										/>
									)}
									<div>
										<strong>{team.name}</strong>
										<p className="soft-text">Trésors : {team.treasures} | Cartes : {team.cards}</p>
									</div>
								</div>
								<button type="button" onClick={() => handleJoinTeam(team.id)} disabled={busy}>
									Rejoindre
								</button>
							</li>
						))}
					</ul>
				)}
			</div>

			{status ? <p className="soft-text">{status}</p> : null}
			{error ? <p className="danger-text">{error}</p> : null}
		</section>
	);
}
