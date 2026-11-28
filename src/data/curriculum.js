import { PHASES_0_1 } from './phases01.js';
import { PHASES_2_3_4 } from './phases234.js';

export const CURRICULUM = [...PHASES_0_1, ...PHASES_2_3_4];

export const ALL_MODULES = CURRICULUM.flatMap((phase) =>
  phase.modules.map((mod) => ({
    ...mod,
    phaseId: phase.id,
    phaseNumber: phase.number,
    phaseTitle: phase.title,
    accent: phase.accent,
  }))
);

export const TOTAL_MODULES = ALL_MODULES.length;

export function getModuleById(moduleId) {
  return ALL_MODULES.find((m) => m.id === moduleId) || null;
}

export function getNextModuleId(moduleId) {
  const idx = ALL_MODULES.findIndex((m) => m.id === moduleId);
  if (idx === -1 || idx + 1 >= ALL_MODULES.length) return null;
  return ALL_MODULES[idx + 1].id;
}
