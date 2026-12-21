import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const applicationsSources: Source[] = [
  { id: 'S1', url: 'https://research-alpha.example.com/vibration-sensor-market', title: '[샘플] 알파리서치 진동 센서 시장 보고서' },
  { id: 'S2', url: 'https://energy.example.org/wind-om-report', title: '[샘플] 풍력 운영·유지보수 보고서' },
  { id: 'S3', url: 'https://rail.example.eu/predictive-maintenance', title: '[샘플] 철도 예지보전 도입 사례' },
]

export const applicationsMock: SectionDataMap['applications'] = {
  summary: '샘플 데이터에서는 풍력 발전과 반도체 팹 유틸리티의 성장률이 가장 높습니다. 석유화학은 방폭 인증이 주요 도입 장벽입니다.',
  fields: [
    { name: '풍력 발전', growthPct: 18.2, period: '2025~2030', drivers: ['해상 풍력 확대', '유지보수 비용 절감 요구'], barriers: ['혹독한 설치 환경'], sourceIds: ['S2'] },
    { name: '반도체 팹 유틸리티', growthPct: 15.4, period: '2025~2030', drivers: ['설비 가동률 관리'], barriers: ['폐쇄적 구매 절차'], sourceIds: ['S1'] },
    { name: '철도 차량', growthPct: 11.0, period: '2024~2029', drivers: ['상태 기반 정비 전환'], barriers: ['철도 안전 인증'], sourceIds: ['S3'] },
    { name: '석유화학 플랜트', growthPct: 8.5, period: '2025~2030', drivers: ['노후 설비 증가'], barriers: ['방폭 인증', '보수적 운영 문화'], sourceIds: ['S1'] },
    { name: '식품·음료 공장', growthPct: null, period: null, drivers: ['위생 설비 자동화'], barriers: ['낮은 투자 여력'], sourceIds: [] },
  ],
}
