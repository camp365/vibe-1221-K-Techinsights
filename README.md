# K-R&D TechInsight

기술명이나 제품명을 입력하면 GPT가 웹을 검색해 8개 항목(시장 규모, 경쟁사, 가격·스펙, KSIC, IPC, R&D 트렌드, 공급망 리스크, 적용 분야)을 조사하고, 종합 인사이트와 출처가 달린 `.md` 보고서를 만듭니다.

- 모든 수치 옆에 출처 번호가 붙고, 근거가 없는 값은 "근거 없음 · 확인 필요"로 표시합니다.
- 출처 번호 정리, 근거 배지, CAGR 검산, KSIC·IPC 검증은 GPT가 아니라 코드가 처리합니다.

## 실행 방법

필요한 것: Node.js 22 이상, OpenAI API 키(샘플 모드에서는 없어도 됨)

```bash
npm install
cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
npm run dev             # http://localhost:3000 (화면과 API가 함께 뜹니다)
```

처음에는 `MOCK_MODE=true`라서 OpenAI를 호출하지 않고 샘플 데이터로 전체 흐름을 볼 수 있습니다. 실제 조사를 하려면 `.env`에 `OPENAI_API_KEY`를 넣고 `MOCK_MODE=false`로 바꾼 뒤 개발 서버를 다시 시작합니다.

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 검사와 배포용 빌드 |
| `npm test` | 단위 테스트 |
| `npm run ksic:import -- <CSV 경로>` | KSIC 코드표 가져오기 (아래 참조) |

## 환경변수

| 이름 | 설명 | 예시 |
|---|---|---|
| `OPENAI_API_KEY` | OpenAI API 키. 서버에서만 쓰며 브라우저로 보내지 않습니다. | `sk-...` |
| `OPENAI_MODEL` | 사용할 모델 | `gpt-6-luna` (기본값) |
| `APP_ACCESS_CODE` | 접속 코드. 화면에서 같은 값을 입력해야 API를 쓸 수 있습니다. 배포 환경에서 비어 있으면 모든 요청을 거부합니다. 로컬에서 비어 있으면 검사를 생략합니다. | 추측하기 어려운 긴 문자열 |
| `MOCK_MODE` | `true`이면 OpenAI 대신 샘플 데이터를 반환합니다. | `true` / `false` |

- 어떤 변수에도 `VITE_` 접두사를 붙이지 마세요. 붙이면 브라우저 코드에 값이 들어갑니다.
- `.env`는 `.gitignore`에 있어 커밋되지 않습니다. 예시는 `.env.example`에 있습니다.

## KSIC 코드표

`data/ksic11.json`은 처음에 빈 배열이며, 이때 KSIC 코드는 모두 "미검증"으로 표시됩니다. 통계분류포털(https://kssc.mods.go.kr:8443)에서 제11차 한국표준산업분류 CSV를 받아 가져오면 "공식 코드표 확인"이 표시되고 항목명이 공식 명칭으로 바뀝니다.

```bash
npm run ksic:import -- ./ksic11.csv
npm run ksic:import -- ./ksic11.csv --code=분류코드 --name=분류명   # 열 이름이나 1부터 시작하는 열 번호로 지정
```

- UTF-8과 CP949(엑셀 기본 저장)를 모두 읽습니다.
- 5자리 세세분류 코드만 저장하고 중복은 제거합니다. 저장한 개수가 1,205개가 아니면 경고합니다.
- 엑셀에서 앞자리 0이 빠진 코드(예: `1110`)가 있으면 경고합니다. 코드 열을 텍스트 형식으로 저장해 주세요.
- 가져온 뒤 개발 서버를 다시 시작하고, 배포 환경에도 반영하려면 커밋 후 다시 배포합니다.

## 배포 (GitHub → Vercel)

1. `.env`가 커밋되지 않았는지 확인합니다.
   ```bash
   git status          # .env가 목록에 없어야 합니다
   git log --all --oneline -- .env   # 아무것도 나오지 않아야 합니다
   ```
2. GitHub에 비공개(private) 저장소를 만들고 push합니다.
3. [Vercel](https://vercel.com/new)에서 저장소를 Import합니다. 빌드 설정(Framework, Build Command, Output)은 자동 감지값을 그대로 둡니다.
4. Vercel 프로젝트의 Settings → Environment Variables에 아래 값을 넣고 배포합니다.
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` = `gpt-6-luna`
   - `APP_ACCESS_CODE` = 접속 코드
   - `MOCK_MODE` = `false`

   환경변수를 바꾸면 **다시 배포해야** 반영됩니다 (Deployments → 최신 배포 → Redeploy).
5. 확인
   - `https://<배포 주소>/api/health`가 `{"ok":true,"hasApiKey":true,...}`를 반환합니다. 키 값은 반환하지 않습니다.
   - 브라우저 개발자 도구(Network, Sources)에서 API 키가 보이지 않습니다.
   - 접속 코드를 입력하고 1건을 분석한 뒤 보고서를 내려받습니다.

참고

- Node.js 버전은 `package.json`의 `engines`에 따라 22.x로 배포됩니다.
- 조사 항목은 하나씩 별도 요청으로 처리하고 화면에서 최대 3개씩 동시에 보냅니다. Vercel 함수 실행 한도(300초) 안에서 끝나도록 나눈 것입니다.
- 공개 URL에서 다른 사람이 API 요금을 쓰지 않도록 `APP_ACCESS_CODE`는 반드시 설정하세요.

## 폴더 구조

```
server/api/        health, analyze/section, analyze/insights API
server/lib/        GPT 호출(research), 프롬프트(prompts), KSIC·IPC 검증(codes), 접속 코드·오류 변환(guard)
server/mocks/      샘플 데이터
shared/            zod 스키마, 표시 형식, 검증 함수, 보고서 생성 (서버·화면 공용)
src/               화면 (입력 → 분석 결과 → 인사이트 → 리포트)
scripts/           KSIC CSV 가져오기
data/ksic11.json   KSIC 코드표
```
