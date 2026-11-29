/**
 * Command bar parser. Turns short terminal-style commands into workspace
 * actions instantly, with no AI involved. Pure: it only reads the workspace
 * it is given and returns what should happen.
 *
 * Examples:
 *   AAPL              focus AAPL (adds quote, chart and news if none follow a ticker)
 *   AAPL CHART        add a price chart pinned to AAPL
 *   HEATMAP           add the S&P 500 heatmap
 *   CLOSE 2           close the second panel (CLOSE CHART also works)
 *   NEW Earnings week new blank workspace with that name (NEW STOCK, NEW MARKET use templates)
 *   OPEN Market       switch workspace
 *   RENAME My desk    rename the current workspace
 *   UNDO, REDO, HELP, GO NEWS
 */
import { SymbolSchema, type WorkspaceAction, type WorkspaceSpec } from './spec';
import { findPanelTypeByAlias, getPanelType, listAddablePanelTypes } from './registry';
import { TEMPLATES } from './templates';

export type CommandResult =
  | { kind: 'actions'; actions: WorkspaceAction[]; message: string }
  | { kind: 'undo' }
  | { kind: 'redo' }
  | { kind: 'new_workspace'; templateKey: string; name?: string; message: string }
  | { kind: 'open_workspace'; id: string; message: string }
  | { kind: 'delete_workspace'; id: string; message: string }
  | { kind: 'restore_defaults'; message: string }
  | { kind: 'navigate'; path: string; message: string }
  | { kind: 'help' }
  | { kind: 'error'; message: string; /** Not command-shaped: probably a question for the copilot. */ plainLanguage?: boolean };

const PAGES: Record<string, string> = {
  OVERVIEW: '/',
  HOME: '/',
  NEWS: '/news',
  INTELLIGENCE: '/intelligence',
  CHAT: '/intelligence',
  SCREENER: '/screener',
  EARNINGS: '/earnings',
  POLITICIANS: '/politicians',
  WATCHLIST: '/watchlist',
  PORTFOLIO: '/portfolio',
  OPTIMIZER: '/optimizer',
  NOTEBOOK: '/notebook',
  SETTINGS: '/settings',
};

export const COMMAND_HELP: [string, string][] = [
  ['AAPL', 'Focus a ticker. Quote, chart and news panels follow it.'],
  ['AAPL CHART', 'Add a panel pinned to that ticker (CHART, QUOTE, NEWS).'],
  ['HEATMAP', 'Add a panel by name. Type ADD to list them all.'],
  ['CLOSE 2', 'Close a panel by number or name.'],
  ['NEW name', 'New blank workspace. NEW STOCK, NEW MARKET, NEW EARNINGS use a template.'],
  ['OPEN name', 'Switch to another workspace.'],
  ['NOTE text', 'Pin a note to the workspace. Markdown works.'],
  ['RENAME name', 'Rename this workspace.'],
  ['DELETE', 'Delete this workspace.'],
  ['UNDO, REDO', 'Step back or forward through changes.'],
  ['GO NEWS', 'Go to a page (NEWS, SCREENER, EARNINGS, CHAT, ...).'],
  ['RESET', 'Restore the starting workspaces.'],
];

function tickerPanels(ws: WorkspaceSpec) {
  return ws.panels.filter((p) => getPanelType(p.type)?.usesSymbol && !p.props.symbol);
}

function findPanelIndex(ws: WorkspaceSpec, ref: string): number {
  const n = Number(ref);
  if (Number.isInteger(n) && n >= 1 && n <= ws.panels.length) return n - 1;
  const upper = ref.toUpperCase();
  const byAlias = findPanelTypeByAlias(upper);
  // Last matching panel first: closing usually targets the one just added.
  for (let i = ws.panels.length - 1; i >= 0; i--) {
    const p = ws.panels[i];
    if (byAlias && p.type === byAlias.type) return i;
    if (p.title && p.title.toUpperCase() === upper) return i;
    if (getPanelType(p.type)?.label.toUpperCase() === upper) return i;
  }
  return -1;
}

function looksLikeTicker(word: string): boolean {
  return /^[A-Z][A-Z0-9.^=-]{0,9}$/.test(word) && SymbolSchema.safeParse(word).success;
}

export function parseCommand(input: string, ws: WorkspaceSpec, all: WorkspaceSpec[]): CommandResult {
  const text = input.trim();
  if (!text) return { kind: 'error', message: 'Type a command, or HELP.' };
  const words = text.split(/\s+/);
  const head = words[0].toUpperCase();
  const rest = words.slice(1).join(' ');

  switch (head) {
    case 'HELP':
    case '?':
      return { kind: 'help' };
    case 'UNDO':
      return { kind: 'undo' };
    case 'REDO':
      return { kind: 'redo' };
    case 'RESET':
      return { kind: 'restore_defaults', message: 'Restored the starting workspaces.' };
    case 'ADD': {
      if (!rest) {
        const names = listAddablePanelTypes().map((t) => t.aliases[0]).join(', ');
        return { kind: 'error', message: `Panels: ${names}` };
      }
      return parseCommand(rest, ws, all);
    }
    case 'CLOSE':
    case 'X': {
      if (!rest) return { kind: 'error', message: 'Which panel? For example CLOSE 2 or CLOSE CHART.' };
      const i = findPanelIndex(ws, rest);
      if (i < 0) return { kind: 'error', message: `No panel matches "${rest}".` };
      const label = ws.panels[i].title ?? getPanelType(ws.panels[i].type)?.label ?? 'panel';
      return { kind: 'actions', actions: [{ type: 'remove_panel', panelId: ws.panels[i].id }], message: `Closed ${label}.` };
    }
    case 'NEW': {
      const tpl = TEMPLATES.find((t) => t.key.toUpperCase() === rest.toUpperCase());
      if (tpl) return { kind: 'new_workspace', templateKey: tpl.key, message: `New ${tpl.name} workspace.` };
      return { kind: 'new_workspace', templateKey: 'blank', name: rest || undefined, message: `New workspace${rest ? ` "${rest}"` : ''}.` };
    }
    case 'OPEN': {
      const target = all.find((w) => w.name.toUpperCase() === rest.toUpperCase());
      if (!target) return { kind: 'error', message: `No workspace named "${rest}".` };
      return { kind: 'open_workspace', id: target.id, message: `Opened ${target.name}.` };
    }
    case 'RENAME': {
      if (!rest) return { kind: 'error', message: 'Give the new name, for example RENAME My desk.' };
      return { kind: 'actions', actions: [{ type: 'rename_workspace', name: rest }], message: `Renamed to ${rest}.` };
    }
    case 'DELETE': {
      if (all.length <= 1) return { kind: 'error', message: 'This is the only workspace, so it stays.' };
      return { kind: 'delete_workspace', id: ws.id, message: `Deleted ${ws.name}.` };
    }
    case 'NOTE':
    case 'MEMO': {
      if (!rest) break; // a bare NOTE adds an empty note to type into (handled below)
      return {
        kind: 'actions',
        actions: [{ type: 'add_panel', panelType: 'note', props: { text: rest.slice(0, 4000) } }],
        message: 'Added a note.',
      };
    }
    case 'GO': {
      const path = PAGES[rest.toUpperCase()];
      if (!path) return { kind: 'error', message: `Unknown page. Try ${Object.keys(PAGES).join(', ')}.` };
      return { kind: 'navigate', path, message: '' };
    }
  }

  // A panel by name, for example HEATMAP or NEWS (follows the focus ticker).
  if (words.length === 1) {
    const t = findPanelTypeByAlias(head);
    if (t) return { kind: 'actions', actions: [{ type: 'add_panel', panelType: t.type }], message: `Added ${t.label}.` };
  }

  // Ticker, optionally followed by a panel: AAPL, AAPL CHART.
  if (looksLikeTicker(head)) {
    const symbol = head;
    if (words.length === 1) {
      const actions: WorkspaceAction[] = [{ type: 'set_focus', symbol }];
      if (tickerPanels(ws).length === 0) {
        actions.push(
          { type: 'add_panel', panelType: 'stock-quote' },
          { type: 'add_panel', panelType: 'stock-chart' },
          { type: 'add_panel', panelType: 'company-news', w: 12, h: 5 },
        );
      }
      return { kind: 'actions', actions, message: `Focused ${symbol}.` };
    }
    if (words.length === 2) {
      const t = findPanelTypeByAlias(words[1]);
      if (t?.usesSymbol) {
        return {
          kind: 'actions',
          actions: [{ type: 'add_panel', panelType: t.type, props: { symbol }, title: `${symbol} ${t.label}` }],
          message: `Added ${symbol} ${t.label}.`,
        };
      }
    }
  }

  return {
    kind: 'error',
    message: `"${text}" is not a command. Type HELP for the list.`,
    // Three or more words, or a question mark, reads as a sentence rather than a typo.
    plainLanguage: words.length >= 3 || text.includes('?'),
  };
}
