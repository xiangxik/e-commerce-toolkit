import { z } from 'zod'
import { catalog, destination, type Product } from './catalog.ts'

export const ruleSchema = z.object({
  base: z.enum(['group', 'single']),
  percent: z.int().min(-90).max(500),
  extra: z.number().min(0).max(9999).multipleOf(0.01),
  copyStock: z.boolean(),
})
export type Rules = z.infer<typeof ruleSchema>
const defaults: Rules = { base: 'group', percent: 0, extra: 0, copyStock: false }

const listingSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1).max(60),
  sourcePrices: z.array(z.int()),
  skus: z.array(z.object({
    label: z.string(),
    price: z.int().positive(),
    single: z.int().positive().optional(),
    stock: z.int().nonnegative(),
  })).min(1),
})
type Listing = z.infer<typeof listingSchema>
const changeSchema = z.object({
  code: z.string(),
  source: z.enum(['pdd', 'taobao']),
  update: z.boolean(),
  listing: listingSchema,
})
export type Change = z.infer<typeof changeSchema>
export const workspaceSchema = z.object({
  rules: ruleSchema,
  targets: z.record(z.string(), listingSchema),
  history: z.array(z.object({ at: z.number(), changes: z.array(changeSchema) })),
})
export type Workspace = z.infer<typeof workspaceSchema>
export const statuses = { new: '未同步', done: '已同步', changed: '待更新' }
export type Status = keyof typeof statuses

export function statusOf(item: Product, targets: Workspace['targets']): Status {
  const target = targets[item.code]
  if (!target) return 'new'
  return item.skus.some((sku, i) => sku.price !== target.sourcePrices[i]) ? 'changed' : 'done'
}

export function preview(item: Product, previous: Listing | undefined, rules: Rules): Change {
  const target = destination(item.source)
  const skus = item.skus.map(sku => {
    const base = rules.base === 'single' && sku.single !== undefined ? sku.single : sku.price
    const price = Math.round(base * (100 + rules.percent) / 100) + Math.round(rules.extra * 100)
    const kept = previous?.skus.find(other => other.label === sku.label)?.stock
    return {
      label: sku.label,
      price,
      single: target === 'pdd' ? Math.ceil(price * 110 / 100) : undefined,
      stock: rules.copyStock ? sku.stock : kept ?? 0,
    }
  })
  return {
    code: item.code, source: item.source, update: !!previous,
    listing: {
      id: previous?.id ?? `DEMO-${target.toUpperCase()}-${item.code}`,
      title: previous?.title ?? item.title,
      sourcePrices: item.skus.map(sku => sku.price),
      skus,
    },
  }
}

export function applyBatch(workspace: Workspace, changes: Change[], at: number): Workspace {
  const targets = { ...workspace.targets }
  for (const change of changes) targets[change.code] = change.listing
  return workspaceSchema.parse({
    ...workspace, targets, history: [{ at, changes }, ...workspace.history],
  })
}

export function sampleWorkspace(): Workspace {
  const targets: Workspace['targets'] = {}
  for (const item of catalog) {
    if (!['BG-2031', 'SH-1250', 'TS-1102', 'HP-1027', 'BG-2086'].includes(item.code)) continue
    const change = preview(item, undefined, { ...defaults, copyStock: true })
    if (item.code === 'SH-1250') {
      // The source price has changed since this sample listing was last copied.
      change.listing.sourcePrices[0] = 18900
      change.listing.skus[0] = { label: '米蓝 / 38', price: 18900, single: 20790, stock: 18 }
    }
    targets[item.code] = change.listing
  }
  return { targets, rules: { ...defaults }, history: [] }
}
