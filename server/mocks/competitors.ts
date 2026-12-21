import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const competitorsSources: Source[] = [
  { id: 'S1', url: 'https://sample-a.example.com/investor/annual-report', title: '[샘플] 샘플기업 A 연차 보고서' },
  { id: 'S2', url: 'https://sample-b.example.de/press/new-wireless-node', title: '[샘플] 샘플기업 B 보도자료' },
  { id: 'S3', url: 'https://news.example.kr/industry/vibration-sensor', title: '[샘플] 산업 뉴스: 국내 진동 센서 업계 동향' },
  { id: 'S4', url: 'https://sample-d.example.jp/products/edge-ai', title: '[샘플] 샘플기업 D 제품 페이지' },
]

export const competitorsMock: SectionDataMap['competitors'] = {
  summary: '샘플 데이터에서는 글로벌 계측 대기업 2곳이 시장을 주도하고, 한국·일본 기업은 엣지 AI 분석 기능으로 차별화를 시도합니다. 최근 12개월 동향은 배터리 수명 연장과 클라우드 연동 강화에 집중됩니다.',
  companies: [
    {
      name: '샘플기업 A (Sample Corp A)', country: '미국', position: '글로벌 선도 기업',
      keyProducts: ['무선 진동 센서 WV-100', '상태 모니터링 플랫폼'],
      strengths: ['넓은 설치 기반', '플랜트 자동화 시스템과 통합'],
      weaknesses: ['높은 가격', '중소 공장용 제품군 부족'],
      recentMove: '2026년 3분기 배터리 수명 10년 모델 출시 (샘플)', sourceIds: ['S1'],
    },
    {
      name: '샘플기업 B (Sample GmbH B)', country: '독일', position: '베어링·회전체 전문',
      keyProducts: ['베어링 일체형 센서', '원격 진단 서비스'],
      strengths: ['회전체 도메인 지식', '진단 서비스 매출'],
      weaknesses: ['타사 설비 호환성 제한'],
      recentMove: '무선 노드 신제품 발표 (샘플)', sourceIds: ['S2'],
    },
    {
      name: '샘플기업 C (Sample Tech C)', country: '한국', position: '국내 중견 센서 기업',
      keyProducts: ['산업용 MEMS 진동 센서'],
      strengths: ['국내 고객 대응 속도', '가격 경쟁력'],
      weaknesses: ['해외 인증 부족', '소프트웨어 역량'],
      recentMove: null, sourceIds: ['S3'],
    },
    {
      name: '샘플기업 D (Sample KK D)', country: '일본', position: '엣지 AI 분석 특화',
      keyProducts: ['엣지 AI 진동 분석 모듈'],
      strengths: ['저전력 온디바이스 추론'],
      weaknesses: ['판매 채널이 아시아에 집중'],
      recentMove: '국내 대리점 계약 체결 (샘플)', sourceIds: ['S4', 'S3'],
    },
    {
      name: '샘플스타트업 E (Sample Startup E)', country: '한국', position: '신생 기업',
      keyProducts: ['구독형 예지보전 서비스'],
      strengths: ['빠른 기능 개발'],
      weaknesses: ['양산 경험 부족'],
      recentMove: null, sourceIds: [],
    },
  ],
}
