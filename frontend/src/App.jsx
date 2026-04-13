import React from 'react';
import Home from './pages/home/index';
import TeamHome from './pages/team/index';
import TeamConnect from './pages/team/connect';
import Admin from './pages/admin/index';
import MapScreen from './pages/screen/map';

function NotFound() {
	return (
		<div style={{ padding: 24 }}>
			<h2>Page non trouvée</h2>
			<p><a href="/">Retour à l'accueil</a></p>
		</div>
	);
}

const routes = {
	'/': Home,
	'/team': TeamHome,
	'/team/index': TeamHome,
	'/team/connect': TeamConnect,
	'/admin': Admin,
	'/screen/map': MapScreen,
};

export default function App() {
	const Component = routes[window.location.pathname] || NotFound;
	const pathname = window.location.pathname;
	const isHome = pathname === '/';
	const isMap = pathname === '/screen/map';
	// Show the back-header only on admin page
	const showHeader = pathname === '/admin';

	// La page d'accueil sort du shell (plein écran)
	if (isHome) return <Home />;
	if (isMap) return <MapScreen />;

	return (
		<main className="app-shell">
			{showHeader && (
				<header className="app-header app-header--minimal">
					<a href="/" className="app-back-link">← Accueil</a>
					<h1 className="app-title app-title--small">🏴‍☠️ Pirate Game</h1>
				</header>
			)}
			<Component />
		</main>
	);
}