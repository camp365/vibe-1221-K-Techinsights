import { useId, useRef, useState, type FormEvent } from 'react'
import {
  REGIONS, SECTION_IDS, SECTION_LABELS, analysisInputSchema,
  type AnalysisInput, type HealthResponse, type SectionId,
} from '../../shared/schema.ts'
import { getAccessCode, setAccessCode } from '../lib/api.ts'

type Props = {
  initial: AnalysisInput | null
  hasPrevious: boolean
  health: HealthResponse | null
  onSubmit: (input: AnalysisInput) => void
}

type Errors = Partial<Record<keyof AnalysisInput, string>>

const EMPTY: AnalysisInput = {
  topic: '', description: '', applicationField: '', competitors: '', region: '글로벌', sections: [...SECTION_IDS],
}

export function InputScreen({ initial, hasPrevious, health, onSubmit }: Props) {
  const [form, setForm] = useState<AnalysisInput>(initial ?? EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [code, setCode] = useState(getAccessCode)
  const formRef = useRef<HTMLFormElement>(null)
  const uid = useId()
  const fid = (name: string) => `${uid}-${name}`

  const set = <K extends keyof AnalysisInput>(key: K, value: AnalysisInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const toggleSection = (id: SectionId) =>
    set('sections', form.sections.includes(id) ? form.sections.filter((s) => s !== id) : SECTION_IDS.filter((s) => s === id || form.sections.includes(s)))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = analysisInputSchema.safeParse(form)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof AnalysisInput
        next[key] ??= issue.message
      }
      setErrors(next)
      const first = Object.keys(next)[0]
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus())
      return
    }
    onSubmit(parsed.data)
  }

  const n = form.sections.length
  const errProps = (key: keyof AnalysisInput) => ({
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? fid(`${key}-err`) : undefined,
    'data-field': key,
  })
  const errorText = (field: keyof AnalysisInput) =>
    errors[field] ? <p id={fid(`${field}-err`)} className="mt-1 text-sm font-medium text-warn">입력 오류: {errors[field]}</p> : null

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">기술·제품 리서치 요청</h1>
        <p className="mt-1 text-muted">기술명이나 제품명을 입력하면 항목별로 웹을 조사해 출처가 달린 보고서를 만듭니다.</p>
      </div>

      <div className="card space-y-5">
        <div>
          <label htmlFor={fid('topic')} className="block font-semibold">
            기술·제품명 <span className="text-sm font-normal text-warn">(필수)</span>
          </label>
          <input
            id={fid('topic')} className="field mt-1" maxLength={100} placeholder="예: 산업용 AIoT 진동 센서"
            value={form.topic} onChange={(e) => set('topic', e.target.value)} {...errProps('topic')}
          />
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>2~100자</span><span className="tabular-nums">{form.topic.length}/100</span>
          </div>
          {errorText('topic')}
        </div>

        <div>
          <label htmlFor={fid('description')} className="block font-semibold">
            기술 설명 <span className="text-sm font-normal text-muted">(선택)</span>
          </label>
          <textarea
            id={fid('description')} className="field mt-1 min-h-28" maxLength={1000}
            placeholder="핵심 원리, 사용 환경, 차별점 등을 간단히 적어 주세요."
            value={form.description} onChange={(e) => set('description', e.target.value)} {...errProps('description')}
          />
          <div className="mt-1 text-right text-xs text-muted tabular-nums">{form.description.length}/1,000</div>
          {errorText('description')}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={fid('applicationField')} className="block font-semibold">
              관심 적용 분야 <span className="text-sm font-normal text-muted">(선택)</span>
            </label>
            <input
              id={fid('applicationField')} className="field mt-1" maxLength={200} placeholder="예: 풍력 발전, 반도체 팹"
              value={form.applicationField} onChange={(e) => set('applicationField', e.target.value)} {...errProps('applicationField')}
            />
            {errorText('applicationField')}
          </div>
          <div>
            <label htmlFor={fid('competitors')} className="block font-semibold">
              알고 있는 경쟁사 <span className="text-sm font-normal text-muted">(선택)</span>
            </label>
            <input
              id={fid('competitors')} className="field mt-1" maxLength={300} placeholder="쉼표로 구분"
              value={form.competitors} onChange={(e) => set('competitors', e.target.value)} {...errProps('competitors')}
            />
            {errorText('competitors')}
          </div>
        </div>

        <fieldset>
          <legend className="font-semibold">대상 지역</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {REGIONS.map((r) => (
              <label key={r} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 has-checked:border-accent has-checked:bg-accent-soft">
                <input type="radio" name={fid('region')} value={r} checked={form.region === r} onChange={() => set('region', r)} className="accent-accent" />
                {r}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset className="card">
        <legend className="sr-only">조사 항목</legend>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span aria-hidden="true" className="font-semibold">조사 항목</span>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary min-h-9 px-3" onClick={() => set('sections', [...SECTION_IDS])}>전체 선택</button>
            <button type="button" className="btn-secondary min-h-9 px-3" onClick={() => set('sections', [])}>전체 해제</button>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {SECTION_IDS.map((id, i) => (
            <label key={id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 has-checked:border-accent">
              <input
                type="checkbox" checked={form.sections.includes(id)} onChange={() => toggleSection(id)}
                className="size-4 accent-accent" {...(i === 0 ? errProps('sections') : {})}
              />
              <span>{SECTION_LABELS[id]}</span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted tabular-nums" aria-live="polite">
          선택 항목 {n}개 · 웹 검색 최대 {n * 6}회
        </p>
        {errorText('sections')}
      </fieldset>

      <div className="card space-y-2">
        <label htmlFor={fid('code')} className="block font-semibold">접속 코드</label>
        <input
          id={fid('code')} type="password" autoComplete="off" className="field max-w-sm"
          value={code} onChange={(e) => { setCode(e.target.value); setAccessCode(e.target.value) }}
        />
        <p className="text-sm text-muted">관리자에게 받은 코드를 입력하세요. 이 브라우저 탭을 닫으면 지워집니다.</p>
      </div>

      <p className="rounded-md border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-ink">
        <strong className="text-warn">주의</strong> 입력 내용은 OpenAI API로 전송됩니다. 미공개 기술이나 영업비밀은 입력하지 마세요.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary min-h-11 px-6 text-base">분석 시작</button>
        {hasPrevious && <span className="text-sm text-muted">새로 분석하면 이전 결과가 지워집니다.</span>}
        {health && (
          <span className="text-sm text-muted">
            서버: {health.mock ? '샘플 모드' : health.hasApiKey ? `모델 ${health.model}` : 'API 키 미설정'}
          </span>
        )}
      </div>
    </form>
  )
}
