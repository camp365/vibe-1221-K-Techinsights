import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const supplyChainSources: Source[] = [
  { id: 'S1', url: 'https://trade.example.gov/export-controls/semiconductors', title: '[샘플] 반도체 수출 규제 안내' },
  { id: 'S2', url: 'https://supply-watch.example.com/mems-lead-times', title: '[샘플] MEMS 부품 납기 동향' },
  { id: 'S3', url: 'https://battery-news.example.net/lithium-thionyl', title: '[샘플] 리튬 1차 전지 공급 현황' },
]

export const supplyChainMock: SectionDataMap['supplyChain'] = {
  summary: '샘플 데이터에서는 MEMS 가속도계 소자와 저전력 무선 칩의 특정 국가 의존도가 가장 큰 위험입니다. 리튬 1차 전지는 납기 변동이 큽니다.',
  risks: [
    { item: 'MEMS 가속도계 소자', risk: '소수 공급사 집중, 납기 장기화', dependentCountries: ['미국', '일본'], likelihood: 4, impact: 5, mitigation: '2차 공급사 인증, 안전 재고 확보', sourceIds: ['S2'] },
    { item: '저전력 무선 SoC', risk: '수출 규제 대상 확대 가능성', dependentCountries: ['미국', '대만'], likelihood: 3, impact: 4, mitigation: '복수 통신 모듈 설계, 국산 칩 검토', sourceIds: ['S1'] },
    { item: '리튬 염화티오닐 1차 전지', risk: '원료 가격 변동, 항공 운송 제한', dependentCountries: ['중국', '프랑스'], likelihood: 3, impact: 3, mitigation: '에너지 하베스팅 병행, 장기 계약', sourceIds: ['S3'] },
    { item: '방수 하우징 사출', risk: '국내 조달 가능, 위험 낮음', dependentCountries: ['한국'], likelihood: 1, impact: 2, mitigation: '현행 유지', sourceIds: [] },
    { item: '분석 클라우드 인프라', risk: '해외 클라우드 의존, 데이터 주권 요구', dependentCountries: ['미국'], likelihood: 2, impact: 3, mitigation: '온프레미스 옵션 제공', sourceIds: [] },
  ],
}
