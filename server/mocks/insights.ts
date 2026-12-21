import type { Insights } from '../../shared/schema.ts'

export const insightsMock: Insights = {
  headline: '[샘플] 배터리 수명과 엣지 AI 분석을 결합한 중소 공장용 저가형 무선 진동 센서를 단기 과제로 개발하고, MEMS 소자 2차 공급망을 동시에 확보해야 합니다.',
  summary: '샘플 데이터 기준으로 시장은 정의 범위에 따라 연 7~15% 성장하며, 글로벌 선도 기업은 고가 제품에 집중하고 있습니다. 중소 공장용 가격대와 온디바이스 분석 기능이 비어 있는 영역이며, 핵심 부품의 해외 의존도가 가장 큰 위험입니다.',
  opportunities: [
    { title: '중소 공장용 가격대 공백', detail: '선도 기업 제품은 USD 1,200 이상으로, 50만 원대 국산 제품이 진입할 여지가 있습니다.', evidence: ['products', 'competitors'] },
    { title: '풍력·반도체 팹 수요 성장', detail: '두 분야의 성장률이 15% 이상으로 다른 분야보다 높습니다.', evidence: ['applications', 'market'] },
    { title: '온디바이스 AI 기술 성숙', detail: 'TinyML 연구가 진행 중이며 선점 시 차별화가 가능합니다.', evidence: ['trends'] },
  ],
  risks: [
    { title: 'MEMS 소자 공급 집중', detail: '소수 해외 공급사 의존으로 납기 지연 시 생산이 멈출 수 있습니다.', evidence: ['supplyChain'] },
    { title: '해외 인증 부족', detail: '국내 기업은 방폭·철도 인증이 부족해 고성장 분야 진입이 늦어질 수 있습니다.', evidence: ['competitors', 'applications'] },
    { title: '시장 규모 추정치 편차', detail: '조사기관별 정의가 달라 사업성 판단 시 기준 정의를 먼저 정해야 합니다.', evidence: ['market'] },
  ],
  recommendations: [
    { title: '저가형 3축 무선 센서 시제품', why: '가격대 공백을 가장 빨리 공략할 수 있습니다.', horizon: '단기', nextStep: '목표 원가와 배터리 수명 사양 확정', evidence: ['products', 'competitors'] },
    { title: 'MEMS 소자 2차 공급사 인증', why: '단일 공급 위험을 줄입니다.', horizon: '단기', nextStep: '후보 공급사 3곳 샘플 평가', evidence: ['supplyChain'] },
    { title: '엣지 AI 이상 탐지 모듈', why: '전송량과 전력 절감으로 차별화합니다.', horizon: '중기', nextStep: '대학 연구실과 공동 과제 기획', evidence: ['trends'] },
    { title: '진동 에너지 하베스팅 적용', why: '배터리 교체 부담을 없앱니다.', horizon: '장기', nextStep: '기술 성숙도 조사와 정부 과제 탐색', evidence: ['trends', 'supplyChain'] },
  ],
  dataGaps: [
    '[샘플] 델타마켓의 시장 정의 범위와 금액이 공개되지 않았습니다.',
    '[샘플] 식품·음료 공장 분야의 성장률 자료가 없습니다.',
  ],
}
