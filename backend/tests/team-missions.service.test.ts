import { describe, it, expect, beforeEach } from 'vitest';
import { TeamMissionsService } from '../src/modules/missions/team-missions.service';

describe('TeamMissionsService', () => {
	let service: TeamMissionsService;

	beforeEach(() => {
		service = new TeamMissionsService();
	});

	describe('Assignment et récupération', () => {
		it('devrait assigner 1 mission principale + 2 secondaires à une équipe', () => {
			const missions = service.assignMissionsToTeam('team_red');

			expect(missions).toHaveLength(3);
			const primary = missions.find((m) => {
				const def = service.getMissionById(m.missionId);
				return def?.type === 'primary';
			});
			expect(primary).toBeDefined();
		});

		it('devrait retourner les missions d\'une équipe', () => {
			service.assignMissionsToTeam('team_blue');
			const missions = service.getTeamMissions('team_blue');

			expect(missions.length).toBeGreaterThan(0);
		});

		it('devrait récupérer une mission spécifique', () => {
			const assigned = service.assignMissionsToTeam('team_green');
			const missionId = assigned[0].missionId;

			const mission = service.getTeamMission('team_green', missionId);
			expect(mission).toBeDefined();
			expect(mission?.missionId).toBe(missionId);
		});

		it('devrait retourner null pour une mission inexistante', () => {
			service.assignMissionsToTeam('team_yellow');
			const mission = service.getTeamMission('team_yellow', 'mission_inexistante');

			expect(mission).toBeNull();
		});
	});

	describe('Gestion d\'inventaire', () => {
		it('devrait ajouter un item à l\'inventaire de mission', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.addMissionItem('team_red', missionId, 'magic_vial');
			const mission = service.getTeamMission('team_red', missionId);

			expect(mission?.inventory).toContain('magic_vial');
		});

		it('devrait retirer un item de l\'inventaire de mission', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.addMissionItem('team_red', missionId, 'magic_vial');
			service.removeMissionItem('team_red', missionId, 'magic_vial');
			const mission = service.getTeamMission('team_red', missionId);

			expect(mission?.inventory).not.toContain('magic_vial');
		});

		it('ne devrait pas ajouter d\'item dupliqué', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.addMissionItem('team_red', missionId, 'magic_vial');
			service.addMissionItem('team_red', missionId, 'magic_vial');
			const mission = service.getTeamMission('team_red', missionId);

			const count = mission?.inventory.filter((i) => i === 'magic_vial').length;
			expect(count).toBe(1);
		});
	});

	describe('Progression de mission', () => {
		it('devrait mettre à jour la progression d\'une mission', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.updateMissionProgress('team_red', missionId, {
				power_artifact: true,
				ancient_knowledge: false,
			});

			const mission = service.getTeamMission('team_red', missionId);
			expect(mission?.progress.power_artifact).toBe(true);
			expect(mission?.progress.ancient_knowledge).toBe(false);
		});

		it('devrait vérifier si une mission de collecte est complète', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			// Chercher une mission de collecte
			const collectMission = assigned.find((m) => {
				const def = service.getMissionById(m.missionId);
				return def?.objective.type === 'collect_items';
			});

			if (collectMission) {
				// Marquer tous les items comme trouvés
				const def = service.getMissionById(collectMission.missionId);
				const items = def?.objective.requiredItems || [];

				const progress: Record<string, boolean> = {};
				items.forEach((item) => {
					progress[item] = true;
				});

				service.updateMissionProgress(
					'team_red',
					collectMission.missionId,
					progress,
				);

				const isComplete = service.isMissionComplete('team_red', collectMission.missionId);
				expect(isComplete).toBe(true);
			}
		});

		it('devrait vérifier si une mission a échoué', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			// Mettre le compteur d'échec très haut
			const mission = service.getTeamMission('team_red', missionId);
			if (mission) {
				mission.failureCounter = 10;

				const isFailed = service.isMissionFailed('team_red', missionId);
				expect(isFailed).toBeTruthy();
			}
		});
	});

	describe('Statut de mission', () => {
		it('devrait mettre à jour le statut d\'une mission', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.updateMissionStatus('team_red', missionId, 'active');
			const mission = service.getTeamMission('team_red', missionId);

			expect(mission?.status).toBe('active');
		});

		it('devrait initialiser le statut comme "incomplete"', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			expect(assigned[0].status).toBe('incomplete');
		});
	});

	describe('Résumé de missions', () => {
		it('devrait retourner un résumé des missions d\'une équipe', () => {
			service.assignMissionsToTeam('team_red');
			const summary = service.getMissionsSummary('team_red');

			expect(summary.primary).toBeDefined();
			expect(summary.secondary.length).toBe(2);
			expect(summary.completionPercentage).toBeGreaterThanOrEqual(0);
		});

		it('devrait calculer le pourcentage de complétion correctement', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.updateMissionStatus('team_red', missionId, 'success');
			const summary = service.getMissionsSummary('team_red');

			expect(summary.completionPercentage).toBeGreaterThan(0);
			expect(summary.completionPercentage).toBeLessThanOrEqual(100);
		});
	});

	describe('Effets d\'événement', () => {
		it('devrait appliquer les effets d\'événement à une mission', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.applyEventEffectsToMission('team_red', missionId, {
				addItem: 'magic_vial',
				unlockProgress: 'power_artifact',
				incrementFailure: 1,
			});

			const mission = service.getTeamMission('team_red', missionId);
			expect(mission?.inventory).toContain('magic_vial');
			expect(mission?.progress.power_artifact).toBe(true);
			expect(mission?.failureCounter).toBe(1);
		});

		it('devrait marquer une mission comme réussie via effets', () => {
			const assigned = service.assignMissionsToTeam('team_red');
			const missionId = assigned[0].missionId;

			service.applyEventEffectsToMission('team_red', missionId, {
				completeMission: true,
			});

			const mission = service.getTeamMission('team_red', missionId);
			expect(mission?.status).toBe('success');
		});
	});

	describe('Statistiques globales', () => {
		it('devrait retourner les statistiques globales des missions', () => {
			service.assignMissionsToTeam('team_red');
			service.assignMissionsToTeam('team_blue');

			const stats = service.getGlobalMissionStats();
			expect(stats.totalTeamMissions).toBeGreaterThanOrEqual(6);
			expect(stats.activeMissions).toBeGreaterThanOrEqual(0);
		});
	});

	describe('Réinitialisation', () => {
		it('devrait réinitialiser l\'état des missions', () => {
			service.assignMissionsToTeam('team_red');
			expect(service.getTeamMissions('team_red').length).toBeGreaterThan(0);

			service.resetAllMissions();
			expect(service.getTeamMissions('team_red').length).toBe(0);
		});
	});
});
