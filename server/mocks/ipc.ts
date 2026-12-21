import type { SectionDataMap, Source } from '../../shared/schema.ts'

export const ipcSources: Source[] = [
  { id: 'S1', url: 'https://patents.example.org/search?q=vibration+sensor+wireless', title: '[샘플] 특허 검색 결과' },
  { id: 'S2', url: 'https://ipc-guide.example.int/scheme/G01H', title: '[샘플] IPC 분류 해설' },
]

export const ipcMock: SectionDataMap['ipc'] = {
  summary: '샘플 데이터입니다. 진동 측정, 기계 상태 시험, 무선 원격 측정, 기계학습 분야의 IPC 코드 후보 6개를 제시합니다.',
  codes: [
    { code: 'G01H 1/00', title: '[샘플] 기계적 진동 측정', reason: '진동 센서의 핵심 측정 기술 (샘플)', sourceIds: ['S2'] },
    { code: 'G01M 13/04', title: '[샘플] 베어링 시험', reason: '회전체 베어링 결함 진단 (샘플)', sourceIds: ['S1', 'S2'] },
    { code: 'G08C 17/02', title: '[샘플] 무선 링크를 이용한 측정값 전송', reason: '무선 센서 노드 데이터 전송 (샘플)', sourceIds: ['S1'] },
    { code: 'H04W 4/38', title: '[샘플] 센서 네트워크 관련 서비스', reason: 'IoT 게이트웨이 연동 (샘플)', sourceIds: ['S1'] },
    { code: 'G05B 23/02', title: '[샘플] 고장 감시 및 진단', reason: '예지보전 알고리즘 (샘플)', sourceIds: [] },
    { code: 'G06N3', title: '[샘플] 신경망 기반 계산 모델', reason: '엣지 AI 이상 탐지 (샘플, 서브그룹 형식 확인용)', sourceIds: [] },
  ],
}
