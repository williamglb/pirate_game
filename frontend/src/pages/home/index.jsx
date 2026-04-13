import React, { useEffect, useState } from 'react';
import './home.css';
import { getGameState, getTeams, startNewGame } from '../../services/api';

// SVG vagues
function Waves() {
	return (
		<div className="ocean-waves" aria-hidden="true">
			<svg className="wave wave-1" viewBox="0 0 1440 120" preserveAspectRatio="none">
				<path d="M0,60 C240,110 480,10 720,60 C960,110 1200,10 1440,60 L1440,120 L0,120 Z" fill="rgba(15,55,80,0.7)" />
			</svg>
			<svg className="wave wave-2" viewBox="0 0 1440 120" preserveAspectRatio="none">
				<path d="M0,70 C200,20 400,100 600,60 C800,20 1100,100 1440,50 L1440,120 L0,120 Z" fill="rgba(10,40,65,0.85)" />
			</svg>
			<svg className="wave wave-3" viewBox="0 0 1440 100" preserveAspectRatio="none">
				<path d="M0,50 C360,100 720,0 1080,50 C1260,80 1380,30 1440,50 L1440,100 L0,100 Z" fill="rgba(8,30,52,0.95)" />
			</svg>
		</div>
	);
}

// Particules de brume/éclats dorés
function Particles() {
	const dots = Array.from({ length: 18 }, (_, i) => i);
	return (
		<div className="particles" aria-hidden="true">
			{dots.map((i) => (
				<span key={i} className="particle" style={{
					'--x': `${Math.random() * 100}%`,
					'--y': `${Math.random() * 70}%`,
					'--d': `${(Math.random() * 4 + 2).toFixed(1)}s`,
					'--s': `${(Math.random() * 4 + 2).toFixed(1)}px`,
				}} />
			))}
		</div>
	);
}

export default function Home() {
	const [startingNewGame, setStartingNewGame] = useState(false);
	const [newGameError, setNewGameError] = useState('');
	const [canContinue, setCanContinue] = useState(false);
	const [showThemeChoice, setShowThemeChoice] = useState(false);
	const connectUrl = `${window.location.origin}/team/connect`;
	const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(connectUrl)}`;

	useEffect(() => {
		async function loadGameAvailability() {
			try {
				const [state, teams] = await Promise.all([getGameState(), getTeams()]);
				const hasVotes = (state.voteCounts?.A ?? 0) > 0 || (state.voteCounts?.B ?? 0) > 0;
				const hasProgress = state.currentDilemmaIndex > 0 || state.path.length > 0 || state.voteOpen || hasVotes;
				setCanContinue(teams.length > 0 || hasProgress);
			} catch {
				setCanContinue(false);
			}
		}

		loadGameAvailability();
	}, []);

	async function handleNewGame(event, theme) {
		event.preventDefault();
		try {
			setStartingNewGame(true);
			setNewGameError('');
			await startNewGame(theme);
			window.location.href = '/screen/map';
		} catch (error) {
			setNewGameError(error.message || 'Impossible de lancer une nouvelle partie');
		} finally {
			setStartingNewGame(false);
		}
	}

	return (
		<div className="home-root">
			{/* Fond étoiles */}
			<div className="stars" aria-hidden="true" />

			{/* Particules d'or */}
			<Particles />

			{/* Contenu central */}
			<div className="home-center">
				{/* Emblème */}
				<div className="home-emblem" aria-hidden="true">
					<span className="home-emblem-icon">🧭</span>
				</div>

				{/* Titre */}
				<div className="home-title-block">
					<div className="home-skull" aria-hidden="true">🏴‍☠️</div>
					<h1 className="home-title">Pirate Game</h1>
					<p className="home-subtitle">Bienvenue à bord, capitaine.<br />Prêt à appareiller ?</p>
				</div>

				{/* Boutons parchemin */}
				<div className="home-actions">
					<button
						type="button"
						onClick={() => setShowThemeChoice((value) => !value)}
						className="parchment-btn parchment-btn--primary"
						disabled={startingNewGame}
					>
						<span className="btn-icon">⚓</span>
						{startingNewGame ? 'Nouvelle partie...' : showThemeChoice ? 'Choisir un thème' : 'Nouveau jeu'}
					</button>
					{showThemeChoice && !startingNewGame && (
						<div className="theme-choice-grid">
							<button
								type="button"
								className="parchment-btn parchment-btn--theme"
								onClick={(event) => handleNewGame(event, 'pirate')}
							>
								🏴‍☠️ Thème Pirate
							</button>
							<button
								type="button"
								className="parchment-btn parchment-btn--theme"
								onClick={(event) => handleNewGame(event, 'one-piece')}
							>
								🧢 Thème One Piece
							</button>
						</div>
					)}
					<a
						href={canContinue ? '/screen/map' : '#'}
						className="parchment-btn parchment-btn--qr"
						onClick={(event) => {
							if (!canContinue) {
								event.preventDefault();
							}
						}}
						aria-disabled={!canContinue}
					>
						<span className="btn-icon">🧭</span>
						{canContinue ? 'Continuer' : 'Continuer (aucune partie)'}
					</a>
					<div className="embedded-qr-panel">
						<div className="embedded-qr-header">
							<span className="btn-icon" aria-hidden="true">📱</span>
							Rejoindre une équipe
						</div>
						<p className="embedded-qr-text">Scannez ce QR code avec votre téléphone.</p>
						<img src={qrCodeUrl} alt="QR code connexion équipe" className="embedded-qr-image" />
						<a href={connectUrl} className="embedded-qr-link">{connectUrl}</a>
					</div>
					<a href="/admin" className="parchment-btn parchment-btn--secondary">
						<span className="btn-icon">⚙️</span>
						Configuration
					</a>
					{newGameError ? <p className="danger-text" style={{ margin: 0 }}>{newGameError}</p> : null}
				</div>
			</div>

			{/* Vagues */}
			<Waves />
		</div>
	);
}
