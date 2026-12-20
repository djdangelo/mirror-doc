export const UI = {
  button:
    'inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50',
  primaryButton:
    'inline-flex items-center gap-1 rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60',
  select:
    'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 shadow-sm',
  label: 'flex flex-col gap-1 text-xs font-medium text-slate-500',
  panelTitle: 'text-xs font-semibold uppercase tracking-wide text-slate-500',
  hint: 'text-sm text-slate-500',
} as const;
