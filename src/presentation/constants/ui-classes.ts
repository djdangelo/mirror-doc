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
  appRoot: 'flex min-h-screen flex-col bg-slate-50 lg:h-screen',
  main: 'flex flex-1 flex-col gap-4 p-6 lg:min-h-0',
  toolbar: 'flex flex-wrap items-end justify-between gap-4',
  columns: 'grid flex-1 gap-6 lg:min-h-0 lg:grid-cols-2 lg:grid-rows-1',
  column: 'flex min-h-0 flex-col gap-4',
  header:
    'flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4',
  appTitle: 'text-2xl font-bold text-slate-900',
  panel: 'flex min-h-0 flex-1 flex-col gap-2',
  editor:
    'min-h-80 flex-1 resize-none rounded-md border border-slate-300 bg-white p-3 font-mono text-sm text-slate-800 shadow-inner focus:border-blue-500 focus:outline-none',
  previewViewport:
    'max-h-[80vh] min-h-80 flex-1 overflow-auto lg:max-h-none rounded-md border border-slate-200 bg-slate-100 p-4',
  previewSheet: 'mx-auto w-fit bg-white shadow-md',
  previewEmpty: 'text-sm text-slate-500 text-center',
  hiddenInput: 'hidden',
  sourceBar: 'flex flex-wrap items-center gap-2',
  sourceStatus: 'text-sm text-slate-500 ml-2',
  optionsBar: 'flex flex-wrap items-end gap-3',
  errorBox:
    'flex items-start justify-between gap-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800',
  errorTitle: 'font-semibold',
  doneNotice:
    'rounded-md border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800',
  warningsPanel: 'flex flex-col gap-2',
  warningsList: 'flex max-h-48 flex-col gap-1 overflow-auto',
  warningRow: 'flex items-start gap-2 text-sm text-slate-700',
  severityBadge: 'shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold',
  warningReference:
    'break-all rounded bg-slate-100 px-1 text-xs text-slate-600',
} as const;

export const SEVERITY_CLASSES = {
  info: 'bg-sky-100 text-sky-800',
  warning: 'bg-amber-100 text-amber-900',
} as const;
