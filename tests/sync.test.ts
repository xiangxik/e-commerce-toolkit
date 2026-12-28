import assert from 'node:assert/strict'
import test from 'node:test'
import type { Product } from '../src/catalog.ts'
import { applyBatch, preview, ruleSchema, sampleWorkspace, statusOf, workspaceSchema } from '../src/sync.ts'

const pdd: Product = {
  code: 'P1', source: 'pdd', title: '短袖', art: 0,
  skus: [
    { label: '白', price: 1800, single: 1999, stock: 8 },
    { label: '黑', price: 2000, single: 2500, stock: 16 },
  ],
}
const taobao: Product = {
  code: 'T1', source: 'taobao', title: '手表', art: 1,
  skus: [{ label: '棕', price: 3501, stock: 33 }],
}

test('mixed batches use the right source prices and only link the selected products', () => {
  const initial = sampleWorkspace()
  const rules = { ...initial.rules, base: 'single' as const, percent: 20, extra: 0.05 }
  const changes = [pdd, taobao].map(product => preview(product, undefined, rules))
  const result = applyBatch(initial, changes, 100)
  assert.equal(statusOf(pdd, initial.targets), 'new')
  assert.equal(statusOf(pdd, result.targets), 'done')
  assert.equal(Object.keys(result.targets).length, Object.keys(initial.targets).length + 2)
  assert.deepEqual(result.targets.P1.skus.map(s => [s.price, s.single, s.stock]), [
    [2404, undefined, 0], [3005, undefined, 0],
  ])
  assert.deepEqual(result.targets.T1.skus, [{ label: '棕', price: 4206, single: 4627, stock: 0 }])
  assert.deepEqual(result.history[0].changes.map(c => c.source), ['pdd', 'taobao'])
})

test('after reopening, re-sync updates the same listing, keeps target stock by SKU and preserves history', () => {
  const initial = sampleWorkspace()
  const first = preview(pdd, undefined, { ...initial.rules, copyStock: true })
  first.listing.title = '目标店商品'
  const stored = JSON.stringify(applyBatch(initial, [first], 100))
  const before = workspaceSchema.parse(JSON.parse(stored))
  const updated = { ...pdd, skus: [
    { label: '黑', price: 2200, single: 2600, stock: 1 },
    { label: '白', price: 1800, single: 1999, stock: 0 },
  ] }
  assert.equal(statusOf(updated, before.targets), 'changed')
  const next = preview(updated, before.targets.P1, before.rules)
  assert.equal(next.update, true)
  const after = applyBatch(before, [next], 200)
  assert.equal(statusOf(updated, after.targets), 'done')
  assert.equal(after.targets.P1.id, first.listing.id)
  assert.equal(after.targets.P1.title, '目标店商品')
  assert.deepEqual(after.targets.P1.skus.map(s => s.stock), [16, 8])
  assert.equal(after.history[1].changes[0].listing.skus[0].price, 1800)
})

test('invalid price inputs and blank target titles cannot be saved', () => {
  const initial = sampleWorkspace()
  for (const invalid of [{ percent: '' }, { percent: -100 }, { extra: 0.001 }]) {
    assert.equal(ruleSchema.safeParse({ ...initial.rules, ...invalid }).success, false)
  }
  const change = preview(taobao, undefined, initial.rules)
  change.listing.title = '   '
  assert.throws(() => applyBatch(initial, [change], 100), /title/)
  assert.equal(statusOf(taobao, initial.targets), 'new')
})
