import type { GamestateService } from '../gamestate/gamestate.service';
import type { Island, IslandsService } from '../islands/islands.service';
import type { PirateMission } from './mission.types';
import * as missionsData from '../../data/missions-pirate.json';

export type MissionCategory = 'primary' | 'secondary';
export type MissionId = 'primary' | 'secondary-1' | 'secondary-2';

export type TeamMission = {
	id: MissionId;
	category: MissionCategory;
	title: string;
	description: string;
	rewardTreasures: number;
};

export type CurrentMissionPack = {
	act: number;
	islandId: string;
	islandName: string;
	biome: string;
	dangerLevel: number;
	islandDescription: string;
	arrivalEvent: string;
	intro: string;
	journeyHint: string;
	missions: TeamMission[];
};

type IslandMissionTheme = {
	intro: string;
	secondaryOne: {
		title: string;
		description: string;
	};
	secondaryTwo: {
		title: string;
		description: string;
	};
	secret: {
		title: string;
		description: string;
	};
};

const PIRATE_THEME_BY_BIOME: Record<string, IslandMissionTheme> = {
	jungle: {
		intro: 'La jungle est dense, humide et pleine de cachettes. Chaque équipe peut mener sa propre expédition sur l\'île.',
		secondaryOne: {
			title: 'Retrouver le totem perdu',
			description: 'Repérez un ancien totem pirate caché dans la végétation et ramenez une preuve de votre découverte.',
		},
		secondaryTwo: {
			title: 'Tracer un passage sûr',
			description: 'Balisez un chemin discret pour le reste de l\'équipage sans attirer l\'attention des autres.',
		},
		secret: {
			title: 'Faire rugir la jungle',
			description: 'Réussissez à faire imiter un cri de singe à l\'admin ou à une autre équipe sans vous faire repérer.',
		},
	},
	volcanique: {
		intro: 'Le sol tremble et des cendres tombent. Les équipes doivent agir vite mais rester organisées.',
		secondaryOne: {
			title: 'Ramener une pierre de chaleur',
			description: 'Trouvez un objet ou un symbole représentant la lave ou le feu pour prouver votre passage.',
		},
		secondaryTwo: {
			title: 'Sécuriser le campement',
			description: 'Imaginez et présentez une solution pour protéger le camp d\'une pluie de cendres.',
		},
		secret: {
			title: 'Déclencher une fausse alerte',
			description: 'Faites croire discrètement à une mini-éruption à une autre équipe, sans vous faire démasquer.',
		},
	},
	lagon: {
		intro: 'Le lagon paraît calme, mais il cache mille ressources. Les équipes peuvent y briller par l\'organisation.',
		secondaryOne: {
			title: 'Repérer l\'épave engloutie',
			description: 'Dessinez ou mimez où se trouverait une épave pirate dans le lagon.',
		},
		secondaryTwo: {
			title: 'Récupérer des vivres',
			description: 'Rassemblez ou simulez une collecte de ressources utiles pour nourrir l\'équipage.',
		},
		secret: {
			title: 'Faire danser la marée',
			description: 'Faites faire un petit pas de danse à l\'admin ou à un autre groupe, sans révéler votre mission.',
		},
	},
	marais: {
		intro: 'Le brouillard rend tout suspect. Il faut communiquer avec précision et rester très attentif.',
		secondaryOne: {
			title: 'Cartographier la brume',
			description: 'Inventez un mini-plan des passages sûrs dans le marais et présentez-le à l\'admin.',
		},
		secondaryTwo: {
			title: 'Retrouver le fanal éteint',
			description: 'Ramenez un indice symbolique montrant que vous avez retrouvé la lanterne perdue du marais.',
		},
		secret: {
			title: 'Embuscade silencieuse',
			description: 'Surprenez une autre équipe avec une petite action drôle et discrète, sans vous faire identifier.',
		},
	},
	plage: {
		intro: 'Cette île semble plus paisible. C\'est le bon endroit pour s\'organiser, reconstruire et préparer la suite.',
		secondaryOne: {
			title: 'Réparer le navire',
			description: 'Proposez une courte démonstration de réparation de voile, de coque ou d\'ancre.',
		},
		secondaryTwo: {
			title: 'Cacher le trésor',
			description: 'Créez une cache crédible sur la plage et expliquez pourquoi elle serait difficile à trouver.',
		},
		secret: {
			title: 'Sabotage de serviette pirate',
			description: 'Déplacez discrètement un objet ou changez un détail chez l\'admin ou une équipe, sans vous faire voir.',
		},
	},
	rocheuse: {
		intro: 'Les falaises dominent la mer. Les équipes doivent montrer courage, précision et esprit de repérage.',
		secondaryOne: {
			title: 'Trouver le poste de vigie',
			description: 'Identifiez le meilleur point d\'observation et justifiez votre choix à l\'admin.',
		},
		secondaryTwo: {
			title: 'Explorer la grotte du crâne',
			description: 'Incarnez ou décrivez ce que votre équipe découvre dans une grotte cachée.',
		},
		secret: {
			title: 'Mutinerie invisible',
			description: 'Lancez une mini-provocation drôle vers une autre équipe sans laisser de preuve.',
		},
	},
};

const ONE_PIECE_THEME_BY_BIOME: Record<string, IslandMissionTheme> = {
	jungle: {
		intro: 'Une île sauvage de Grand Line. Les équipages doivent improviser comme de vrais aventuriers.',
		secondaryOne: {
			title: 'Repérer le Poneglyphe caché',
			description: 'Trouvez et décrivez un ancien indice gravé qui pourrait mener vers un trésor légendaire.',
		},
		secondaryTwo: {
			title: 'Ouvrir une route dans la jungle',
			description: 'Organisez une traversée sûre et rapide pour votre équipage malgré les pièges naturels.',
		},
		secret: {
			title: 'Mise en scène de prime',
			description: 'Faites une petite scène dramatique “avis de recherche” sans annoncer votre mission.',
		},
	},
	volcanique: {
		intro: 'La chaleur de Grand Line impose des choix rapides. L\'équipage doit garder son sang-froid.',
		secondaryOne: {
			title: 'Ramener un fragment ardent',
			description: 'Présentez une preuve symbolique d\'exploration au cœur de la zone volcanique.',
		},
		secondaryTwo: {
			title: 'Protéger le navire des cendres',
			description: 'Proposez un plan concret pour préserver le navire et l\'équipage de l\'éruption.',
		},
		secret: {
			title: 'Alerte de faux Buster Call',
			description: 'Lancez une fausse alerte drôle et discrète à une autre équipe.',
		},
	},
	lagon: {
		intro: 'Les courants sont capricieux mais remplis d\'opportunités. Coordonnez l\'équipage avec précision.',
		secondaryOne: {
			title: 'Tracer la route du courant',
			description: 'Identifiez un passage maritime malin pour gagner du temps sur les autres équipages.',
		},
		secondaryTwo: {
			title: 'Ravitaillement express',
			description: 'Organisez une collecte rapide de ressources pour tenir la traversée suivante.',
		},
		secret: {
			title: 'Danse de victoire pirate',
			description: 'Faites exécuter une mini danse de victoire à quelqu\'un sans révéler votre mission.',
		},
	},
	marais: {
		intro: 'Le brouillard de Grand Line brouille tout. Seule une équipe disciplinée avancera vite.',
		secondaryOne: {
			title: 'Baliser la route fantôme',
			description: 'Concevez un mini plan anti-perte pour éviter de tourner en rond dans la brume.',
		},
		secondaryTwo: {
			title: 'Retrouver le log perdu',
			description: 'Mettez la main sur un indice de navigation et justifiez son importance.',
		},
		secret: {
			title: 'Message codé de l\'équipage',
			description: 'Faites passer un message codé à votre capitaine sans être repéré.',
		},
	},
	plage: {
		intro: 'Une escale plus calme. C\'est le moment idéal pour renforcer l\'équipage avant la tempête.',
		secondaryOne: {
			title: 'Réparer le navire en urgence',
			description: 'Présentez une réparation prioritaire qui sécurise la prochaine traversée.',
		},
		secondaryTwo: {
			title: 'Cacher les provisions',
			description: 'Protégez les ressources de l\'équipage avec une cache crédible et discrète.',
		},
		secret: {
			title: 'Défi d\'équipage discret',
			description: 'Lancez un mini défi drôle à une autre équipe sans vous faire griller.',
		},
	},
	rocheuse: {
		intro: 'Les falaises dominent la mer: un excellent terrain pour les stratégies d\'observation.',
		secondaryOne: {
			title: 'Installer la vigie',
			description: 'Choisissez le meilleur point d\'observation et défendez votre décision.',
		},
		secondaryTwo: {
			title: 'Explorer la caverne cachée',
			description: 'Décrivez votre exploration d\'une grotte et ce qu\'elle apporte à l\'équipage.',
		},
		secret: {
			title: 'Provocation de prime',
			description: 'Faites une provocation drôle vers une autre équipe sans vous faire identifier.',
		},
	},
};

const DEFAULT_THEME: IslandMissionTheme = {
	intro: 'Une nouvelle île se présente. Chaque équipe doit remplir ses objectifs pour aider l\'équipage.',
	secondaryOne: {
		title: 'Trouver un point clé',
		description: 'Repérez un lieu important de l\'île et expliquez son intérêt.',
	},
	secondaryTwo: {
		title: 'Sécuriser une ressource',
		description: 'Mettez la main sur une ressource utile pour la suite du voyage.',
	},
	secret: {
		title: 'Mission secrète pirate',
		description: 'Réalisez une action drôle sans vous faire repérer.',
	},
};

const rawMissionList = (Array.isArray(missionsData)
	? missionsData
	: (missionsData as { default?: unknown[] }).default) ?? [];

const MISSION_LIST: PirateMission[] = rawMissionList
	.filter((mission): mission is Record<string, unknown> => typeof mission === 'object' && mission !== null)
	.filter((mission) => mission.type === 'primary' || mission.type === 'secondary')
	.map((mission) => mission as unknown as PirateMission);

export class MissionsService {
	constructor(
		private readonly gamestateService: GamestateService,
		private readonly islandsService: IslandsService,
	) {}

	getCurrentMission(): CurrentMissionPack | null {
		const state = this.gamestateService.getState();
		const gameTheme = state.gameTheme;
		const islands = this.islandsService.getAll(gameTheme);
		if (islands.length === 0) return null;

		const island = this.getIslandForCurrentDilemma(islands, state.currentDilemmaIndex, state.path);
		const themesByBiome = gameTheme === 'one-piece' ? ONE_PIECE_THEME_BY_BIOME : PIRATE_THEME_BY_BIOME;
		const theme = themesByBiome[island.biome] ?? DEFAULT_THEME;
		const structuredMissions = this.getStructuredMissions(state.currentDilemmaIndex);

		const primaryMission = structuredMissions?.primary;
		const secondaryOneMission = structuredMissions?.secondaryOne;
		const secondaryTwoMission = structuredMissions?.secondaryTwo;

		return {
			act: Math.min(3, Math.floor(state.currentDilemmaIndex / 2) + 1),
			islandId: island.id,
			islandName: island.name,
			biome: island.biome,
			dangerLevel: island.dangerLevel,
			islandDescription: this.buildIslandDescription(gameTheme, island),
			arrivalEvent: this.buildArrivalEvent(gameTheme, island),
			intro: theme.intro,
			journeyHint: this.buildJourneyHint(state.path, island),
			missions: [
				{
					id: 'primary',
					category: 'primary',
					title: primaryMission?.title
						?? (gameTheme === 'one-piece'
							? `Mission principale — Expédition Grand Line sur ${island.name}`
							: `Mission principale — Explorer ${island.name}`),
					description: primaryMission?.description
						?? (gameTheme === 'one-piece'
							? `Menez l'expédition principale sur ${island.name}, revenez avec un indice de navigation et racontez comment votre équipage a progressé sur Grand Line. Cette mission est toujours faisable.`
							: `Menez l'expédition principale sur ${island.name}, ramenez une preuve claire de votre passage et racontez ce que votre équipe a découvert. Cette mission est toujours réalisable quel que soit le chemin pris.`),
					rewardTreasures: primaryMission?.reward.treasures ?? 5,
				},
				{
					id: 'secondary-1',
					category: 'secondary',
					title: secondaryOneMission?.title ?? theme.secondaryOne.title,
					description: secondaryOneMission?.description ?? theme.secondaryOne.description,
					rewardTreasures: secondaryOneMission?.reward.treasures ?? 3,
				},
				{
					id: 'secondary-2',
					category: 'secondary',
					title: secondaryTwoMission?.title ?? theme.secondaryTwo.title,
					description: secondaryTwoMission?.description ?? theme.secondaryTwo.description,
					rewardTreasures: secondaryTwoMission?.reward.treasures ?? 3,
				},
			],
		};
	}

	private getStructuredMissions(currentDilemmaIndex: number): {
		primary: PirateMission;
		secondaryOne: PirateMission;
		secondaryTwo: PirateMission;
	} | null {
		const primaryMissions = MISSION_LIST.filter((mission) => mission.type === 'primary');
		const secondaryMissions = MISSION_LIST.filter((mission) => mission.type === 'secondary');

		if (!primaryMissions.length || !secondaryMissions.length) {
			return null;
		}

		const primary = primaryMissions[currentDilemmaIndex % primaryMissions.length];
		const secondaryOne = secondaryMissions[currentDilemmaIndex % secondaryMissions.length];
		const secondaryTwo = secondaryMissions.length > 1
			? secondaryMissions[(currentDilemmaIndex + 1) % secondaryMissions.length]
			: secondaryOne;

		return {
			primary,
			secondaryOne,
			secondaryTwo,
		};
	}

	private buildJourneyHint(path: string[], island: Island): string {
		const previousChoice = path.at(-1);
		if (!previousChoice) {
			return `Première vraie escale: ${island.name} sert de point de départ pour lancer les habitudes de l'équipage.`;
		}
		if (path.length >= 3) {
			return `L'équipage commence à fatiguer après ${path.length} choix de route: valorisez des missions courtes et bien organisées.`;
		}
		if (previousChoice === 'A') {
			return `Le dernier choix a poussé l'équipage vers une approche audacieuse: encouragez l'initiative et les prises de risque maîtrisées.`;
		}
		return `Le dernier choix a favorisé une route prudente: les équipes peuvent miser sur la discrétion et l'organisation.`;
	}

	private getIslandForCurrentDilemma(islands: Island[], currentDilemmaIndex: number, path: string[]): Island {
		const excludedIslandId = this.getLastVisitedIslandId(islands, currentDilemmaIndex, path);
		if (!excludedIslandId) {
			return islands[currentDilemmaIndex % islands.length];
		}

		const available = islands.filter((island) => island.id !== excludedIslandId);
		if (!available.length) {
			return islands[currentDilemmaIndex % islands.length];
		}

		return available[currentDilemmaIndex % available.length];
	}

	private getLastVisitedIslandId(islands: Island[], currentDilemmaIndex: number, path: string[]): string | null {
		if (currentDilemmaIndex <= 0) return null;

		const previousChoice = path.at(-1);
		if (previousChoice !== 'A' && previousChoice !== 'B') return null;

		const previousIndex = currentDilemmaIndex - 1;
		const optionA = islands[previousIndex % islands.length];
		const optionB = islands[(previousIndex + 1) % islands.length];
		return previousChoice === 'A' ? optionA.id : optionB.id;
	}

	private buildIslandDescription(gameTheme: 'pirate' | 'one-piece', island: Island): string {
		const dangerText = island.dangerLevel >= 4
			? 'Le niveau de danger est élevé: prévoyez une narration tendue et des choix rapides.'
			: island.dangerLevel >= 2
				? 'Le niveau de danger est modéré: l\'exploration reste faisable mais demande de la vigilance.'
				: 'Le niveau de danger est faible: idéal pour installer une ambiance d\'exploration progressive.';

		if (gameTheme === 'one-piece') {
			return `${island.description} Sur cette escale Grand Line, les enfants approchent une zone ${island.biome} où chaque équipe peut jouer un rôle d\'équipage en mission. ${dangerText}`;
		}

		return `${island.description} Cette île ${island.biome} ouvre une nouvelle étape du voyage pirate. ${dangerText}`;
	}

	private buildArrivalEvent(gameTheme: 'pirate' | 'one-piece', island: Island): string {
		const pirateEventByBiome: Record<string, string> = {
			jungle: 'À l\'arrivée, un cri lointain résonne dans la canopée et une piste de totems mène vers l\'intérieur de l\'île.',
			volcanique: 'À l\'arrivée, un grondement secoue la plage et des cendres commencent à tomber autour du campement.',
			lagon: 'À l\'arrivée, la marée révèle une zone peu profonde avec des objets échoués et des traces récentes.',
			marais: 'À l\'arrivée, un brouillard épais tombe soudainement et les sons semblent venir de toutes les directions.',
			plage: 'À l\'arrivée, la houle dépose des caisses et du matériel utile, mais il faut agir vite avant la marée montante.',
			rocheuse: 'À l\'arrivée, la vigie repère une silhouette sur les falaises: il faut choisir rapidement un point d\'observation.',
		};

		const onePieceEventByBiome: Record<string, string> = {
			jungle: 'À l\'arrivée, un signal mystérieux attire l\'équipage vers un ancien site caché au cœur de la jungle.',
			volcanique: 'À l\'arrivée, une secousse frappe la zone et l\'équipage doit sécuriser le navire avant d\'avancer.',
			lagon: 'À l\'arrivée, les courants changent brusquement et dévoilent un passage maritime inattendu.',
			marais: 'À l\'arrivée, le log pose affiche une variation étrange: l\'équipage doit se repérer avant de se séparer.',
			plage: 'À l\'arrivée, une fenêtre météo courte ouvre une opportunité pour réparer, ravitailler et repartir.',
			rocheuse: 'À l\'arrivée, une vigie aperçoit des traces de passage sur les falaises, signe qu\'une autre équipe est proche.',
		};

		const source = gameTheme === 'one-piece' ? onePieceEventByBiome : pirateEventByBiome;
		return source[island.biome] ?? 'À l\'arrivée, un événement inattendu oblige l\'équipage à s\'adapter avant de poursuivre sa mission.';
	}
}
