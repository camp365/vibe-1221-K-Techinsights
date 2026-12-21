import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const marketSources: Source[] = [
  { id: 'S1', url: 'https://research-alpha.example.com/vibration-sensor-market', title: '[샘플] 알파리서치 진동 센서 시장 보고서' },
  { id: 'S2', url: 'https://beta-insights.example.org/industrial-iot-sensing', title: '[샘플] 베타인사이트 산업용 IoT 센싱 전망' },
  { id: 'S3', url: 'https://gamma-consulting.example.net/condition-monitoring', title: '[샘플] 감마컨설팅 상태 모니터링 시장 분석' },
]

export const marketMock: SectionDataMap['market'] = {
  summary: '샘플 조사기관 3곳의 시장 규모 추정치가 정의 범위에 따라 다르게 나타납니다. 무선 진동 센서만 보면 규모가 작고, 상태 모니터링 시스템 전체를 포함하면 규모가 커집니다.',
  estimates: [
    {
      publisher: '알파리서치 (Alpha Research, 가상)',
      scope: '산업용 무선 진동 센서 하드웨어',
      baseYear: 2025, baseValueUsdB: 1.8, forecastYear: 2030, forecastValueUsdB: 3.6,
      publishedCagrPct: 14.9, sourceIds: ['S1'],
    },
    {
      publisher: '베타인사이트 (Beta Insights, 가상)',
      scope: '산업용 IoT 진동·온도 복합 센서와 게이트웨이',
      baseYear: 2024, baseValueUsdB: 2.4, forecastYear: 2031, forecastValueUsdB: 5.1,
      publishedCagrPct: 13.5, sourceIds: ['S2'],
    },
    {
      publisher: '감마컨설팅 (Gamma Consulting, 가상)',
      scope: '진동 기반 상태 모니터링 시스템 (센서, 소프트웨어, 서비스 포함)',
      baseYear: 2025, baseValueUsdB: 4.2, forecastYear: 2032, forecastValueUsdB: 7.9,
      publishedCagrPct: 7.0, sourceIds: ['S3', 'S1'],
    },
    {
      publisher: '델타마켓 (Delta Market, 가상)',
      scope: '정의 범위 미공개',
      baseYear: 2025, baseValueUsdB: null, forecastYear: 2030, forecastValueUsdB: null,
      publishedCagrPct: 12.0, sourceIds: [],
    },
  ],
}
