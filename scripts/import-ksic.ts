// Usage: npm run ksic:import -- <CSV path> [--code=<column>] [--name=<column>]
// <column> is a 1-based column number or a header name.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { KSIC11_DETAIL_COUNT, decodeCsv, extractKsic, parseCsv, resolveColumn } from './ksic-csv.ts'

const OUT = fileURLToPath(new URL('../data/ksic11.json', import.meta.url))

function main(argv: string[]) {
  const opts = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => {
    const [k, ...v] = a.slice(2).split('=')
    return [k, v.join('=')]
  }))
  const file = argv.find((a) => !a.startsWith('--'))
  if (!file) {
    console.error('사용법: npm run ksic:import -- <CSV 경로> [--code=열이름|열번호] [--name=열이름|열번호]')
    process.exit(1)
  }

  const { text, encoding } = decodeCsv(readFileSync(file))
  const [header, ...rows] = parseCsv(text)
  if (!header) throw new Error('CSV가 비어 있습니다.')
  const codeCol = resolveColumn(header, opts.code, [/코드/, /code/i])
  const nameCol = resolveColumn(header, opts.name, [/항목명/, /분류명/, /명칭/, /name/i])

  const { entries, skipped, duplicates, maybeLostZero } = extractKsic(rows, codeCol, nameCol)
  writeFileSync(OUT, `[\n${entries.map((e) => `  ${JSON.stringify(e)}`).join(',\n')}\n]\n`, 'utf-8')

  console.log(`인코딩: ${encoding}, 코드 열: "${header[codeCol]}", 항목명 열: "${header[nameCol]}"`)
  console.log(`저장: ${OUT}`)
  console.log(`5자리 세세분류 ${entries.length}개 저장 (건너뜀 ${skipped}줄, 중복 ${duplicates}개)`)
  if (maybeLostZero > 0) {
    console.warn(`경고: 4자리 숫자 코드 ${maybeLostZero}개를 건너뛰었습니다. 엑셀에서 앞자리 0이 빠졌을 수 있습니다. 코드 열을 텍스트로 저장해 주세요.`)
  }
  if (entries.length !== KSIC11_DETAIL_COUNT) {
    console.warn(`경고: 제11차 세세분류 수는 ${KSIC11_DETAIL_COUNT}개인데 ${entries.length}개를 저장했습니다. CSV와 열 지정을 확인해 주세요.`)
  }
}

main(process.argv.slice(2))
