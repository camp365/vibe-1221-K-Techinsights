import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const productsSources: Source[] = [
  { id: 'S1', url: 'https://sample-a.example.com/products/wv-100/datasheet.pdf', title: '[샘플] WV-100 데이터시트' },
  { id: 'S2', url: 'https://sample-b.example.de/shop/bearing-node', title: '[샘플] 샘플기업 B 온라인 스토어' },
  { id: 'S3', url: 'https://sample-c.example.kr/products/mems-vs', title: '[샘플] 샘플기업 C 제품 사양' },
  { id: 'S4', url: 'https://sample-d.example.jp/products/edge-ai', title: '[샘플] 샘플기업 D 제품 페이지' },
]

const specKeys = ['측정 주파수 범위 (Hz)', '측정 축', '배터리 수명 (년)', '무선 통신', '방진·방수 등급']

export const productsMock: SectionDataMap['products'] = {
  summary: '샘플 제품 4종 중 3종만 가격이 공개되어 있으며 통화가 서로 다릅니다(USD 1,200~1,500, EUR 890, KRW 550,000~650,000). 배터리 수명과 측정 주파수 범위가 주요 차별화 요소입니다.',
  specKeys,
  items: [
    {
      name: 'WV-100', maker: '샘플기업 A',
      priceMin: 1200, priceMax: 1500, currency: 'USD', priceNote: '게이트웨이 별도',
      specs: [
        { key: specKeys[0], value: '2 ~ 10,000' }, { key: specKeys[1], value: '3축' },
        { key: specKeys[2], value: '10' }, { key: specKeys[3], value: 'WirelessHART' }, { key: specKeys[4], value: 'IP67' },
      ],
      sourceIds: ['S1'],
    },
    {
      name: 'Bearing Node BN-2', maker: '샘플기업 B',
      priceMin: 890, priceMax: 890, currency: 'EUR', priceNote: null,
      specs: [
        { key: specKeys[0], value: '10 ~ 5,000' }, { key: specKeys[1], value: '1축' },
        { key: specKeys[2], value: '5' }, { key: specKeys[3], value: 'Bluetooth LE' }, { key: specKeys[4], value: 'IP66' },
      ],
      sourceIds: ['S2'],
    },
    {
      name: 'MEMS-VS3', maker: '샘플기업 C',
      priceMin: 550000, priceMax: 650000, currency: 'KRW', priceNote: '수량 할인 있음',
      specs: [
        { key: specKeys[0], value: '5 ~ 6,400' }, { key: specKeys[1], value: '3축' },
        { key: specKeys[2], value: null }, { key: specKeys[3], value: 'LoRaWAN' }, { key: specKeys[4], value: 'IP67' },
      ],
      sourceIds: ['S3'],
    },
    {
      name: 'EdgeSense AI', maker: '샘플기업 D',
      priceMin: null, priceMax: null, currency: null, priceNote: '가격 비공개 (견적 문의)',
      specs: [
        { key: specKeys[0], value: '1 ~ 12,800' }, { key: specKeys[1], value: '3축' },
        { key: specKeys[2], value: '3' }, { key: specKeys[3], value: 'Wi-Fi, LTE-M' }, { key: specKeys[4], value: null },
      ],
      sourceIds: ['S4'],
    },
  ],
}
