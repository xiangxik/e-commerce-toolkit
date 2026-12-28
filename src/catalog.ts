export const shops = {
  pdd: { name: '拼多多', store: '拾光生活馆' },
  taobao: { name: '淘宝', store: '木白杂货铺' },
}
export type Platform = keyof typeof shops
export const platforms = ['pdd', 'taobao'] as const
export const destination = (from: Platform) => from === 'pdd' ? 'taobao' : 'pdd'

export interface Sku {
  label: string
  price: number
  single?: number | undefined
  stock: number
}

export interface Product {
  code: string
  title: string
  source: Platform
  art: number
  skus: Sku[]
}

export const catalog: Product[] = [
  {
    code: 'HP-1024', title: '雾白头戴式无线蓝牙耳机', source: 'pdd', art: 0,
    skus: [
      { label: '雾白', price: 26900, single: 29900, stock: 86 },
      { label: '深灰', price: 26900, single: 29900, stock: 42 },
    ],
  },
  {
    code: 'BG-2031', title: '日系大容量帆布托特包', source: 'taobao', art: 1,
    skus: [{ label: '原麻色', price: 8900, stock: 156 }, { label: '墨黑色', price: 8900, stock: 80 }],
  },
  {
    code: 'MG-3016', title: '手作陶瓷马克杯 350ml', source: 'pdd', art: 2,
    skus: [{ label: '鼠尾草绿', price: 3990, single: 4500, stock: 85 }],
  },
  {
    code: 'SH-1250', title: '复古拼色休闲运动鞋', source: 'taobao', art: 3,
    skus: [
      { label: '米蓝 / 38', price: 19900, stock: 18 },
      { label: '米蓝 / 39', price: 19900, stock: 20 },
      { label: '米蓝 / 40', price: 20900, stock: 14 },
    ],
  },
  {
    code: 'LT-4028', title: '奶油风蘑菇氛围台灯', source: 'taobao', art: 4,
    skus: [{ label: '暖杏色', price: 12900, stock: 67 }],
  },
  {
    code: 'TS-1102', title: '纯棉落肩宽松短袖 T 恤', source: 'pdd', art: 5,
    skus: [
      { label: '松柏绿 / M', price: 5900, single: 6900, stock: 145 },
      { label: '松柏绿 / L', price: 5900, single: 6900, stock: 175 },
    ],
  },
  {
    code: 'WT-5105', title: '简约皮带石英腕表', source: 'taobao', art: 6,
    skus: [{ label: '栗棕 / 38mm', price: 35900, stock: 31 }],
  },
  {
    code: 'SK-6100', title: '雪松木质香氛洗手液', source: 'pdd', art: 7,
    skus: [{ label: '500ml', price: 6800, single: 7600, stock: 212 }],
  },
  {
    code: 'HP-1027', title: '轻量降噪耳机 旅行版', source: 'taobao', art: 0,
    skus: [{ label: '月岩白', price: 36900, stock: 36 }],
  },
  {
    code: 'BG-2086', title: '亚麻通勤单肩购物袋', source: 'pdd', art: 1,
    skus: [{ label: '浅卡其', price: 4990, single: 5590, stock: 132 }],
  },
  {
    code: 'MG-3030', title: '青釉咖啡杯 双只装', source: 'taobao', art: 2,
    skus: [{ label: '青釉 / 2 只', price: 9800, stock: 64 }],
  },
  {
    code: 'SH-1298', title: '轻便透气慢跑鞋', source: 'pdd', art: 3,
    skus: [{ label: '浅蓝 / 41', price: 15900, single: 18900, stock: 95 }],
  },
]

export const money = (cents: number) => `¥${(cents / 100).toFixed(2)}`
export const quantity = (skus: Sku[]) => skus.reduce((total, sku) => total + sku.stock, 0)
export function priceLabel(skus: Sku[]) {
  const prices = skus.map(sku => sku.price)
  const low = Math.min(...prices)
  return money(low) + (low !== Math.max(...prices) ? ' 起' : '')
}
