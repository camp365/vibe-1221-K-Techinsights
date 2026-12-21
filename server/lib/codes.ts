import ksicRaw from '../../data/ksic11.json' with { type: 'json' }

export type KsicEntry = { code: string; name: string }

export const ksicTable: KsicEntry[] = ksicRaw as KsicEntry[]
