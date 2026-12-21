import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const ksicSources: Source[] = [
  { id: 'S1', url: 'https://classification.example.go.kr/ksic11/search', title: '[샘플] 산업분류 검색 결과' },
]

export const ksicMock: SectionDataMap['ksic'] = {
  summary: '샘플 데이터입니다. 센서 하드웨어 제조와 측정·분석 기기 제조 관련 세세분류 후보 3개를 제시합니다. 코드는 공식 코드표로 확인해야 합니다.',
  codes: [
    { code: '27211', name: '[샘플] 측정·시험용 기기 제조업', reason: '진동 측정 센서 완제품 제조 시 해당 가능 (샘플)', sourceIds: ['S1'] },
    { code: '26299', name: '[샘플] 그 외 기타 전자부품 제조업', reason: 'MEMS 센서 소자를 부품으로 공급하는 경우 (샘플)', sourceIds: ['S1'] },
    { code: '58221', name: '[샘플] 시스템 소프트웨어 개발 및 공급업', reason: '분석 플랫폼을 별도 사업으로 운영하는 경우 (샘플)', sourceIds: [] },
  ],
}
