# Techlnsight

기술명이나 제품명을 입력하면 GPT가 웹을 검색해 8개 항목(시장 규모, 경쟁사, 가격·스펙, KSIC, IPC, R&D 트렌드, 공급망 리스크, 적용 분야)을 조사하고, 종합 인사이트와 출처가 달린 `.md` 보고서를 만듭니다.

화면 제목과 브라우저 탭 제목은 `Techlnsight`입니다.

- 모든 수치 옆에 출처 번호가 붙고, 근거가 없는 값은 "근거 없음 · 확인 필요"로 표시합니다.
- 공개된 정보가 없으면 해당 값을 확인할 수 없다고 표시합니다.
- 출처 번호 정리, 근거 배지, CAGR 검산, KSIC·IPC 검증은 GPT가 아니라 코드가 처리합니다.

배포 주소: https://vibe-1221-k-techinsights.vercel.app  
소스 코드: https://github.com/camp365/vibe-1221-K-Techinsights

## 주요 기능

### 조사와 보고서

- 입력 화면에서 기술·제품명(필수, 2~100자), 기술 설명, 관심 적용 분야, 알고 있는 경쟁사, 대상 지역, 조사 항목을 입력합니다.
- 대상 지역은 글로벌, 한국, 북미, 유럽, 아시아 중에서 고릅니다.
- 조사 항목은 글로벌 시장 규모, 경쟁사 분석, 가격대·제품 스펙, 한국표준산업분류, 특허 국제분류, R&D 트렌드, 공급망 리스크, 적용 분야별 성장성입니다.
- 조사 항목은 최대 3개씩 동시에 요청합니다. 4개 이상 선택하면 나머지 항목은 `대기` 상태로 있다가 앞선 항목이 끝나는 대로 이어서 조사합니다.
- 분석 중에는 중지할 수 있고, 실패한 항목만 다시 시도할 수 있습니다.
- 분석 결과에서 `인사이트 보기 →`로 종합 인사이트를 확인합니다.
- 인사이트 화면의 `인사이트 복사`는 인사이트 내용만 복사합니다.
- 인사이트 화면의 `리포트 보기 →`로 보고서 화면으로 이동합니다.
- 리포트 화면에서 `리포트 복사`와 `리포트 다운로드(.md)`를 사용할 수 있습니다.

### 언어, 테마, 기록

- 헤더에서 한국어, 영어, 일본어를 선택합니다. 언어 선택 문구는 항상 `Korean`, `English`, `Japanese`로 표시되고, 옆에 지구 아이콘이 있습니다. 선택한 언어는 `krnd.language`에 저장됩니다.
- 앱 문구와 조사 결과가 선택한 언어로 표시됩니다. 이미 받은 조사 결과는 번역 API로 바꾸고, 지금 보고 있는 항목을 먼저 번역합니다. 번역이 끝난 항목부터 화면에 보여 줍니다. 번역 요청은 최대 6개씩 동시에 보내고, 선택하지 않은 언어는 뒤에서 최대 2개씩 미리 번역합니다.
- 언어를 바꾸는 동안 헤더에 로딩 아이콘이 움직입니다. 번역 결과는 `krnd.translations.v1`에 최대 120개까지 저장됩니다.
- 라이트 테마와 다크 테마를 선택할 수 있습니다. 테마 선택 문구는 항상 `Light`, `Dark`로 표시되고, 값은 `krnd.theme`에 저장됩니다.
- 분석 기록은 브라우저에 최근 20건까지 저장됩니다(`krnd.history.v1`). 입력 화면에서 기록을 다시 열거나 삭제할 수 있습니다.
- 마지막으로 보던 분석은 `krnd.analysis.v1`에 저장됩니다. 앱을 다시 열거나 새로고침하면 입력 화면이 먼저 보이고, 입력란에는 마지막 분석의 조건이 채워집니다. 마지막 결과는 상단의 `분석 결과` 단계에서 다시 볼 수 있습니다.
- 조사가 진행되는 중에 페이지를 닫거나 새로고침하면 진행 중이던 항목은 다시 시도할 수 있는 실패 상태로 남습니다.

### 표, 입력, 하단 정보

- 표는 본문 길이와 줄바꿈 정도를 보고 열 너비를 나눠, 빈 여백을 줄입니다.
- Windows Chromium 계열 브라우저에서 한글 조합 중 `분석 시작`을 처음 눌렀을 때 클릭이 빠지는 경우를 복구합니다. 제출할 때는 입력창의 현재 값을 읽습니다.
- 화면 하단에는 기술 스택과 개발자 정보를 가운데 정렬로 보여 줍니다. 기술 스택은 React, TypeScript, Vite, Tailwind CSS, Nitro, OpenAI, Zod, Recharts, react-markdown입니다. 개발자는 전종현, `jeon902@gmail.com`입니다. 화면이 넓으면 각 내용을 한 줄로 두고, 폭이 부족할 때만 줄을 바꿉니다.

## 사용 흐름

1. 앱을 열면 입력 화면이 나옵니다. 조사 조건을 넣고 `분석 시작`을 누릅니다.
2. 분석 결과 화면에서 항목별 조사 내용과 출처를 확인합니다.
3. 조사가 끝나면 인사이트가 생성됩니다. 필요하면 인사이트 화면에서 다시 만들 수 있습니다.
4. 리포트 화면에서 보고서를 확인하고 `.md` 파일로 내려받습니다.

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
| `MOCK_MODE` | `true`이면 OpenAI 대신 샘플 데이터를 반환합니다. | `true` / `false` |

- 어떤 변수에도 `VITE_` 접두사를 붙이지 마세요. 붙이면 브라우저 코드에 값이 들어갑니다.
- `.env`는 `.gitignore`에 있어 커밋되지 않습니다. 예시는 `.env.example`에 있습니다.
- Vercel CLI로 프로젝트를 연결하면 `.env.local`에 `VERCEL_OIDC_TOKEN`이 생길 수 있습니다. 이 앱은 그 값을 사용하지 않으며, `.env.local`도 커밋되지 않습니다.

## KSIC 코드표

`data/ksic11.json`은 처음에 빈 배열이며, 이때 KSIC 코드는 모두 "미검증"으로 표시됩니다. 통계분류포털(https://kssc.mods.go.kr:8443)에서 제11차 한국표준산업분류 CSV를 받아 가져오면 "공식 코드표 확인"이 표시되고 항목명이 공식 명칭으로 바뀝니다.

```bash
npm run ksic:import -- ./ksic11.csv
npm run ksic:import -- ./ksic11.csv --code=분류코드 --name=분류명   # 열 이름이나 1부터 시작하는 열 번호로 지정
```

- UTF-8과 CP949(엑셀 기본 저장)를 모두 읽습니다.
- 5자리 세세분류 코드만 저장하고 중복은 제거합니다. 저장한 개수가 1,205개가 아니면 경고합니다.
- 엑셀에서 앞자리 0이 빠진 코드(예: `1110`)가 있으면 경고합니다. 코드 열을 텍스트 형식으로 저장해 주세요.
- 가져온 뒤 개발 서버를 다시 시작하고, 배포 환경에도 반영하려면 커밋한 뒤 GitHub `main`에 올립니다.

## 배포

현재 상태

- GitHub 저장소 `camp365/vibe-1221-K-Techinsights`의 `main`에 코드가 올라가 있습니다.
- Vercel 팀 `edu-a4f8`의 프로젝트 `vibe-1221-k-techinsights`에 배포되어 있습니다.
- 프로덕션 주소는 https://vibe-1221-k-techinsights.vercel.app 입니다.
- Vercel 프로젝트는 Node.js `22.x`, Framework `Nitro`로 설정되어 있습니다.
- Vercel 프로젝트는 GitHub 저장소와 연결되어 있고, 프로덕션 브랜치는 `main`입니다. `main`에 코드를 올리면 Vercel이 자동으로 프로덕션에 배포합니다.
- 배포 진행 상태는 GitHub 커밋의 Vercel 상태에서도 확인할 수 있습니다.

다시 배포할 때

1. `.env`가 커밋되지 않았는지 확인합니다.
   ```bash
   git status          # .env가 목록에 없어야 합니다
   git log --all --oneline -- .env   # 아무것도 나오지 않아야 합니다
   ```
2. GitHub 저장소 `camp365/vibe-1221-K-Techinsights`의 `main`에 코드를 올리고 Vercel 자동 배포가 끝날 때까지 기다립니다.
3. Vercel 프로젝트의 Settings → Environment Variables에 아래 값을 확인합니다.
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` = `gpt-6-luna`
   - `MOCK_MODE` = `false`

   환경변수를 바꾸면 **다시 배포해야** 반영됩니다 (Deployments → 최신 배포 → Redeploy).
4. 확인
   - `https://vibe-1221-k-techinsights.vercel.app/api/health`가 `{"ok":true,"hasApiKey":true,...}`를 반환합니다. 키 값은 반환하지 않습니다.
   - 브라우저 개발자 도구(Network, Sources)에서 API 키가 보이지 않습니다.
   - 1건을 분석한 뒤 보고서를 내려받습니다.

참고

- Node.js 버전은 `package.json`의 `engines`에 따라 22.x로 배포됩니다.
- 조사 항목마다 별도 요청을 보내 Vercel 함수 실행 한도(300초) 안에서 끝나도록 했습니다. 화면에서는 최대 3개씩 동시에 보내 OpenAI 호출이 한꺼번에 몰리지 않게 합니다. 동시 실행 수는 `src/hooks/useAnalysis.ts`의 `MAX_CONCURRENCY`에서 정합니다.

## 폴더 구조

```
server/api/        health, analyze/section, analyze/insights, translate API
server/lib/        GPT 호출(research), 프롬프트(prompts), 번역(translate), KSIC·IPC 검증(codes), 오류 변환(guard)
server/mocks/      샘플 데이터
shared/            zod 스키마, 언어 문구, 표시 형식, 검증 함수, 보고서 생성 (서버·화면 공용)
src/               화면 (입력 → 분석 결과 → 인사이트 → 리포트), 테마, 언어, 기록, 하단 정보
scripts/           KSIC CSV 가져오기
data/ksic11.json   KSIC 코드표
```
