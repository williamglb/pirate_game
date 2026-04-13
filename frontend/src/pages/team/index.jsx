import React, { useEffect, useRef, useState } from 'react';
import { getGameState, getTeamById } from '../../services/api';
import { onVoteUpdate } from '../../services/socket';
import { clearActiveTeamId, getActiveTeamId } from '../../services/team-session';
import Missions from './missions';
import Inventory from './inventory';
import Vote from './vote';

const tabs = [
	{ id: 'overview', label: 'Accueil' },
	{ id: 'missions', label: 'Missions' },
	{ id: 'inventory', label: 'Inventaire' },
	{ id: 'vote', label: 'Vote' },
];

export default function TeamHome() {
	const [teamId, setTeamId] = useState(() => getActiveTeamId());
	const [team, setTeam] = useState(null);
	const [state, setState] = useState(null);
	const [loading, setLoading] = useState(Boolean(teamId));
	const [error, setError] = useState('');
	const [activeTab, setActiveTab] = useState('overview');
	const [logoDataUrl, setLogoDataUrl] = useState(() => (teamId ? localStorage.getItem(`team_logo_${teamId}`) : null));
	const [logoStatus, setLogoStatus] = useState('');
	const fileInputRef = useRef(null);
	const cameraInputRef = useRef(null);

	useEffect(() => {
		if (!teamId) {
			setLoading(false);
			setTeam(null);
			setState(null);
			return () => {};
		}

		async function loadData() {
			try {
				setError('');
				const [teamData, stateData] = await Promise.all([getTeamById(teamId), getGameState()]);
				setTeam(teamData);
				setState(stateData);
			} catch (err) {
				setError(err.message || 'Unable to load team screen');
			} finally {
				setLoading(false);
			}
		}

		loadData();
		const unsubscribe = onVoteUpdate(() => {
			loadData();
		});

		return () => {
			unsubscribe();
		};
	}, [teamId]);

	useEffect(() => {
		if (!teamId) {
			setLogoDataUrl(null);
			return;
		}

		setLogoDataUrl(localStorage.getItem(`team_logo_${teamId}`));
	}, [teamId]);

	function handleChangeTeam() {
		clearActiveTeamId();
		setTeamId(null);
		window.location.href = '/team/connect';
	}

	function handleImageFile(file) {
		if (!file || !teamId) return;

		const reader = new FileReader();
		reader.onload = (event) => {
			const dataUrl = event.target?.result;
			if (typeof dataUrl !== 'string') return;

			localStorage.setItem(`team_logo_${teamId}`, dataUrl);
			setLogoDataUrl(dataUrl);
			setLogoStatus('Photo d\'équipe mise à jour.');
		};
		reader.readAsDataURL(file);
	}

	function handleRemoveLogo() {
		if (!teamId) return;

		localStorage.removeItem(`team_logo_${teamId}`);
		setLogoDataUrl(null);
		setLogoStatus('Photo d\'équipe supprimée.');
	}

	if (!teamId) {
		const connectUrl = `${window.location.origin}/team/connect`;
		const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(connectUrl)}`;
		return (
			<section className="page-card stack">
				<div className="list-card qr-card">
					<strong>Connexion équipe</strong>
					<p className="soft-text">Scannez ce QR code avec votre téléphone pour rejoindre une équipe.</p>
					<img src={qrCodeUrl} alt="QR code connexion équipe" className="qr-image" />
					<a href={connectUrl} className="soft-text" style={{ wordBreak: 'break-all' }}>{connectUrl}</a>
				</div>
				<a className="app-nav-link active" href="/team/connect">Se connecter à une équipe →</a>
			</section>
		);
	}

	if (loading) return <div className="page-card"><p>Chargement de l'equipe...</p></div>;
	if (error) return <div className="page-card"><p className="danger-text">{error}</p></div>;

	function renderTab() {
		if (activeTab === 'missions') return <Missions embedded teamId={teamId} />;
		if (activeTab === 'inventory') return <Inventory embedded teamId={teamId} />;
		if (activeTab === 'vote') return <Vote embedded teamId={teamId} />;

		return (
			<div className="stack">
				<div className="list-card">
					<span className="pill">Dilemme en cours</span>
					<h3 style={{ marginBottom: 8 }}>{state.currentDilemma?.title || 'Aucun dilemme actif'}</h3>
					<p className="soft-text">{state.currentDilemma?.description || 'En attente de la prochaine decision.'}</p>
				</div>
				<div className="action-grid">
					<div className="list-card">
						<strong>Choix A</strong>
						<p className="soft-text">{state.currentDilemma?.optionA?.label || 'Non defini'}</p>
					</div>
					<div className="list-card">
						<strong>Choix B</strong>
						<p className="soft-text">{state.currentDilemma?.optionB?.label || 'Non defini'}</p>
					</div>
					<div className="list-card">
						<strong>Parcours</strong>
						<p className="soft-text">{state.path.length > 0 ? state.path.join(' -> ') : 'Depart du navire'}</p>
					</div>
				</div>
			</div>
		);
	}

	return (
		<section className="page-card">
			<div className="team-hero">
				<div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
					{logoDataUrl ? <img src={logoDataUrl} alt="logo" className="team-logo-hero" /> : null}
					<div>
						<h2 className="team-hero-title">{team.name}</h2>
						<p className="team-hero-subtitle">
							Tableau de bord de l'équipe.
						</p>
					</div>
				</div>
				<div className="stat-grid">
					<div className="stat-card">
						<span className="stat-label">Tresors</span>
						<div className="stat-value">{team.treasures}</div>
					</div>
					<div className="stat-card">
						<span className="stat-label">Cartes</span>
						<div className="stat-value">{team.cards}</div>
					</div>
					<div className="stat-card">
						<span className="stat-label">Vote</span>
						<div className="stat-value">{state.voteOpen ? 'Ouvert' : 'Ferme'}</div>
					</div>
					<div className="stat-card">
						<span className="stat-label">Dilemme</span>
						<div className="stat-value">#{state.currentDilemmaIndex + 1}</div>
					</div>
				</div>
			</div>
			<div className="list-card" style={{ marginBottom: 12 }}>
				<strong>Photo d'équipe</strong>
				<div className="logo-picker" style={{ marginTop: 10 }}>
					{logoDataUrl ? (
						<div className="logo-preview-wrap">
							<img src={logoDataUrl} alt="Logo équipe" className="logo-preview" />
							<div className="tiny-actions">
								<button type="button" className="logo-pick-btn" onClick={() => fileInputRef.current?.click()}>
									🖼️ Remplacer
								</button>
								<button type="button" className="logo-pick-btn" onClick={() => cameraInputRef.current?.click()}>
									📷 Photo
								</button>
								<button type="button" className="logo-remove-btn" onClick={handleRemoveLogo}>
									✕ Supprimer
								</button>
							</div>
						</div>
					) : (
						<div className="logo-picker-buttons">
							<button type="button" onClick={() => fileInputRef.current?.click()} className="logo-pick-btn">
								🖼️ Choisir une image
							</button>
							<button type="button" onClick={() => cameraInputRef.current?.click()} className="logo-pick-btn">
								📷 Prendre une photo
							</button>
						</div>
					)}
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						style={{ display: 'none' }}
						onChange={(event) => handleImageFile(event.target.files?.[0])}
					/>
					<input
						ref={cameraInputRef}
						type="file"
						accept="image/*"
						capture="environment"
						style={{ display: 'none' }}
						onChange={(event) => handleImageFile(event.target.files?.[0])}
					/>
				</div>
				{logoStatus ? <p className="soft-text" style={{ marginTop: 10 }}>{logoStatus}</p> : null}
			</div>
			<div className="tiny-actions" style={{ marginBottom: 12 }}>
				<button type="button" onClick={handleChangeTeam}>Changer d'equipe</button>
			</div>

			<div className="tabs" role="tablist" aria-label="Team sections">
				{tabs.map((tab) => (
					<button
						key={tab.id}
						type="button"
						className={`tab-button${activeTab === tab.id ? ' active' : ''}`}
						onClick={() => setActiveTab(tab.id)}
						role="tab"
						aria-selected={activeTab === tab.id}
					>
						{tab.label}
					</button>
				))}
			</div>

			<div className="embedded-panel">{renderTab()}</div>
		</section>
	);
}