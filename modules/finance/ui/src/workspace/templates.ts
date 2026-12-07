/** Starting workspaces. Users (and later the AI) change them from here. */
import { newId, type PanelSpec, type WorkspaceSpec } from './spec';
import { getPanelType } from './registry';

function panel(type: string, size?: { w?: number; h?: number }, props: Record<string, unknown> = {}): PanelSpec {
  const t = getPanelType(type);
  if (!t) throw new Error(`Unknown panel type in template: ${type}`);
  return { id: newId(), type, props, w: size?.w ?? t.defaultW, h: size?.h ?? t.defaultH };
}

export interface WorkspaceTemplate {
  key: string;
  name: string;
  description: string;
  build: () => Omit<WorkspaceSpec, 'id' | 'updatedAt' | 'goal' | 'activity' | 'suggestions'>;
}

export const TEMPLATES: WorkspaceTemplate[] = [
  {
    key: 'market',
    name: 'Market',
    description: 'Indices, today\'s insight, heatmap, macro, movers and standouts.',
    build: () => ({
      name: 'Market',
      focusSymbol: null,
      panels: [
        panel('indices'),
        panel('market-insight'),
        panel('heatmap'),
        panel('macro-indicators'),
        panel('top-movers'),
        panel('standouts'),
      ],
    }),
  },
  {
    key: 'stock',
    name: 'Stock',
    description: 'Quote, chart and news that follow the ticker you type.',
    build: () => ({
      name: 'Stock',
      focusSymbol: 'AAPL',
      panels: [panel('stock-chart', { w: 12 }), panel('stock-quote', { w: 6 }), panel('company-news', { w: 6 })],
    }),
  },
  {
    key: 'earnings',
    name: 'Earnings',
    description: 'Earnings calendar, recent developments and headlines.',
    build: () => ({
      name: 'Earnings',
      focusSymbol: null,
      panels: [panel('earnings'), panel('recent-developments', { w: 6 }), panel('market-news')],
    }),
  },
  {
    key: 'blank',
    name: 'Blank',
    description: 'An empty workspace to build from scratch.',
    build: () => ({ name: 'New workspace', focusSymbol: null, panels: [] }),
  },
];

export function fromTemplate(key: string, name?: string): WorkspaceSpec {
  const t = TEMPLATES.find((x) => x.key === key) ?? TEMPLATES[0];
  const base = t.build();
  return {
    ...base,
    name: name ?? base.name,
    id: newId('ws'),
    updatedAt: new Date().toISOString(),
    goal: null,
    activity: [],
    suggestions: [],
  };
}

/** A blank page that the AI builds to answer a question. */
export function fromGoal(goal: string): WorkspaceSpec {
  const clean = goal.trim().replace(/\s+/g, ' ').slice(0, 300);
  const name = clean.length > 40 ? `${clean.slice(0, 38).trimEnd()}...` : clean;
  return { ...fromTemplate('blank', name || 'New page'), goal: clean };
}
