// The script of the welcome page's report replay: what the research agent
// does and when, in milliseconds from the start. It follows the agent's real
// routine on a goal page (pages/Workspace.tsx, goalPrompt): write a plan, put
// a short answer first, add the evidence as charts, key numbers and a table,
// each with a caption, then suggest next steps. Later, when the report is
// opened again, it checks what changed and puts a "Since you last looked"
// note at the top (refreshPrompt). The modules are the Workspace's own kinds:
// note, chart (price or fundamental), metrics and table.

export const GOAL = 'Compare NVDA and AMD over the last year and show me the risk';
export const REPORT_NAME = 'NVDA vs AMD';

export const T = {
  typeStart: 400,
  typeEnd: 2700,
  send: 3000,
  title: 3200,
  props: 3600,
  quote: 3800,
  answer: 4700,
  answerEnd: 7700,
  ret: 8000,
  retEnd: 9600,
  risk: 9900,
  riskCharts: 10600,
  riskEnd: 11900,
  table: 12200,
  tableEnd: 13000,
  quarters: 13300,
  quartersEnd: 14600,
  watch: 14900,
  watchEnd: 16000,
  done: 16400,
  later: 19000,
  laterEnd: 20400,
  since: 20700,
  sinceDone: 21900,
  end: 25000,
} as const;

/** How long a new module keeps the agent's accent outline, as in the app. */
export const ARRIVING_MS = 1300;

/** The plan the agent writes first (at most 8 steps, as the app allows). */
export const PLAN: { text: string; start: number }[] = [
  { text: 'Get a year of prices and fundamentals for NVDA and AMD', start: T.send + 300 },
  { text: 'Write the short answer', start: T.answer },
  { text: 'Chart the return, both rebased to 0%', start: T.ret },
  { text: 'Measure the risk: swings and drawdowns', start: T.risk },
  { text: 'Compare valuation, growth and margins', start: T.table },
  { text: 'Chart revenue and gross margin by quarter', start: T.quarters },
  { text: 'Note what to watch, with sources', start: T.watch },
  { text: 'Suggest next steps', start: T.watchEnd },
];

/** The plan for the check when the report is opened again. */
export const REFRESH_PLAN: { text: string; start: number }[] = [
  { text: 'Read prices and filings since Friday', start: T.later + 300 },
  { text: 'Add what changed at the top', start: T.since },
  { text: 'Keep the answer unless the conclusion changed', start: T.since + 700 },
];

/** The chips under the replay jump to these moments. */
export const PHASES: { label: string; at: number }[] = [
  { label: 'Ask', at: 0 },
  { label: 'Plan', at: T.send },
  { label: 'Build', at: T.answer },
  { label: 'Review', at: T.done },
  { label: 'Refresh', at: T.later },
];

/** What the agent did, newest last, in the words of the app's activity rail. */
export const ACTIVITY: { at: number; text: string; request?: boolean; time: string }[] = [
  { at: T.send, text: GOAL, request: true, time: '09:41' },
  { at: T.answer - 300, text: 'Read 252 days of prices and the latest ratios for NVDA and AMD', time: '09:41' },
  { at: T.answer, text: 'Added a note: The short answer', time: '09:41' },
  { at: T.ret, text: 'Added a chart: Return over the last year', time: '09:41' },
  { at: T.risk, text: 'Added key numbers: Risk over the year', time: '09:42' },
  { at: T.riskCharts, text: 'Added 2 charts: Drawdown and volatility', time: '09:42' },
  { at: T.table, text: 'Added a table: Valuation, growth and margins', time: '09:42' },
  { at: T.quarters, text: 'Added 2 charts: Revenue and gross margin by quarter', time: '09:42' },
  { at: T.watch, text: 'Added a note: What to watch', time: '09:43' },
  { at: T.done, text: 'Suggested 2 next steps', time: '09:43' },
  { at: T.later + 300, text: 'Checked what changed since your last visit', request: true, time: 'Wed 08:02' },
  { at: T.since, text: 'Added a note: Since you last looked', time: 'Wed 08:02' },
];

/** Where each module's numbers came from; a source chip outlines the modules that used it. */
export const SOURCES: Record<string, { detail: string; modules: string[] }> = {
  'Daily prices': { detail: 'Daily closes for NVDA and AMD, the last 252 trading days, read by get_prices', modules: ['ret', 'risk', 'drawdown', 'volatility'] },
  'FMP ratios': { detail: 'Market cap, P/E, margins and ROE from Financial Modeling Prep, read by get_fundamentals', modules: ['table'] },
  'SEC 10-Q': { detail: 'Quarterly income statements from the latest 10-Q filings on SEC EDGAR', modules: ['revenue', 'margin'] },
  'Analyst estimates': { detail: "Next quarter's revenue and margin estimates from Financial Modeling Prep", modules: ['revenue', 'margin'] },
};

export const NEXT_STEPS = [
  { label: 'Stress-test both valuations with a DCF', kind: 'Build' },
  { label: 'Alert me when either falls 10% from its high', kind: 'Watch' },
];

export const SECTIONS: { id: string; label: string; at: number }[] = [
  { id: 'answer', label: 'The short answer', at: T.answer },
  { id: 'ret', label: 'Return over the last year', at: T.ret },
  { id: 'risk', label: 'Risk over the year', at: T.risk },
  { id: 'drawdown', label: 'Drawdown from peak', at: T.riskCharts },
  { id: 'volatility', label: 'Volatility, 21-day', at: T.riskCharts + 250 },
  { id: 'table', label: 'Valuation, growth and margins', at: T.table },
  { id: 'revenue', label: 'Revenue by quarter', at: T.quarters },
  { id: 'margin', label: 'Gross margin by quarter', at: T.quarters + 250 },
  { id: 'watch', label: 'What to watch', at: T.watch },
];
