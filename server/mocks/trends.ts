import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const trendsSources: Source[] = [
  { id: 'S1', url: 'https://journal.example.edu/papers/tinyml-vibration', title: '[샘플] TinyML 기반 진동 이상 탐지 논문' },
  { id: 'S2', url: 'https://standards.example.org/drafts/wireless-cm', title: '[샘플] 무선 상태 모니터링 표준 초안' },
  { id: 'S3', url: 'https://rnd.example.go.kr/projects/smart-factory-sensor', title: '[샘플] 정부 R&D 과제 공고' },
]

export const trendsMock: SectionDataMap['trends'] = {
  summary: '샘플 데이터에서는 온디바이스 AI 추론과 에너지 하베스팅이 연구 단계에, 무선 표준화가 실증 단계에, 구독형 예지보전 서비스가 상용화 단계에 있습니다.',
  items: [
    { theme: '온디바이스 이상 탐지 (TinyML)', description: '센서 내부에서 경량 모델로 이상을 판별해 전송량과 전력을 줄임 (샘플)', stage: '연구', keyPlayers: ['샘플대학 연구실', '샘플기업 D'], sourceIds: ['S1'] },
    { theme: '진동 에너지 하베스팅', description: '설비 진동으로 센서 전력을 자체 공급 (샘플)', stage: '연구', keyPlayers: ['샘플연구원'], sourceIds: [] },
    { theme: '무선 상태 모니터링 표준화', description: '벤더 간 데이터 호환을 위한 표준 초안 논의 (샘플)', stage: '실증', keyPlayers: ['샘플표준협회'], sourceIds: ['S2'] },
    { theme: '스마트공장 실증 과제', description: '중소 제조 현장 대상 예지보전 실증 (샘플)', stage: '실증', keyPlayers: ['샘플기업 C'], sourceIds: ['S3'] },
    { theme: '구독형 예지보전 서비스', description: '센서와 분석을 묶어 월 구독으로 판매 (샘플)', stage: '상용화', keyPlayers: ['샘플기업 A', '샘플스타트업 E'], sourceIds: ['S3'] },
  ],
}
