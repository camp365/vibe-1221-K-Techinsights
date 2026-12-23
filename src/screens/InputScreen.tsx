import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  REGIONS, SECTION_IDS, analysisInputSchema,
  type AnalysisInput, type HealthResponse, type SectionId,
} from '../../shared/schema.ts'
import type { Language } from '../../shared/language.ts'
import type { Messages } from '../../shared/messages.ts'
import { getAccessCode, setAccessCode } from '../lib/api.ts'
import { isStartButtonHit, shouldRecoverImeSubmit } from '../lib/imeClickRecovery.ts'
import { useLanguage } from '../lib/language.ts'
import { HistoryList } from '../components/HistoryList.tsx'
import type { Analysis } from '../hooks/useAnalysis.ts'

type Props = {
  initial: AnalysisInput | null
  hasPrevious: boolean
  health: HealthResponse | null
  onSubmit: (input: AnalysisInput) => void
  history: Analysis[]
  currentId: string | null
  onOpenHistory: (id: string) => void
  onRemoveHistory: (id: string) => void
  onClearHistory: () => void
}

type Errors = Partial<Record<keyof AnalysisInput, string>>

type ErrorCodes = Partial<Record<keyof AnalysisInput, string>>

const EMPTY = (language: Language): AnalysisInput => ({
  topic: '', description: '', applicationField: '', competitors: '', region: '글로벌', sections: [...SECTION_IDS], language,
})

function validationMessage(key: string, code: string, t: Messages) {
  if (key === 'topic') return code === 'too_small' ? t.validation.topicMin : t.validation.topicMax
  if (key === 'description') return t.validation.descriptionMax
  if (key === 'applicationField') return t.validation.applicationFieldMax
  if (key === 'competitors') return t.validation.competitorsMax
  if (key === 'region') return t.validation.region
  if (key === 'sections') return t.validation.sections
  return t.errors.invalidInput
}

function fieldValue(root: HTMLFormElement | null, field: string, fallback: string) {
  return root?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-field="${field}"]`)?.value ?? fallback
}

// Read the live controls so autofill and an unfinished IME composition are included.
function readForm(root: HTMLFormElement | null, form: AnalysisInput, language: Language): AnalysisInput {
  return {
    ...form,
    topic: fieldValue(root, 'topic', form.topic),
    description: fieldValue(root, 'description', form.description),
    applicationField: fieldValue(root, 'applicationField', form.applicationField),
    competitors: fieldValue(root, 'competitors', form.competitors),
    language,
  }
}

export function InputScreen({
  initial, hasPrevious, health, onSubmit, history, currentId, onOpenHistory, onRemoveHistory, onClearHistory,
}: Props) {
  const { language, t } = useLanguage()
  const [form, setForm] = useState<AnalysisInput>(initial ?? EMPTY(language))
  const [errorCodes, setErrorCodes] = useState<ErrorCodes>({})
  const errors: Errors = Object.fromEntries(
    Object.entries(errorCodes).map(([key, code]) => [key, code ? validationMessage(key, code, t) : undefined]),
  )
  const [code, setCode] = useState(getAccessCode)
  const formRef = useRef<HTMLFormElement>(null)
  const submittedRef = useRef(false)
  const uid = useId()
  const fid = (name: string) => `${uid}-${name}`

  const set = <K extends keyof AnalysisInput>(key: K, value: AnalysisInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errorCodes[key]) setErrorCodes((e) => ({ ...e, [key]: undefined }))
  }

  const toggleSection = (id: SectionId) =>
    set('sections', form.sections.includes(id) ? form.sections.filter((s) => s !== id) : SECTION_IDS.filter((s) => s === id || form.sections.includes(s)))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (submittedRef.current) return
    const nextForm = readForm(formRef.current, form, language)
    setForm(nextForm)
    const parsed = analysisInputSchema.safeParse(nextForm)
    if (!parsed.success) {
      const next: ErrorCodes = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof AnalysisInput
        next[key] ??= issue.code
      }
      setErrorCodes(next)
      const first = Object.keys(next)[0]
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus())
      return
    }
    submittedRef.current = true
    onSubmit(parsed.data)
  }

  // Windows Chromium drops the first click while Hangul is composing and scrolls back to the field.
  useEffect(() => {
    const form = formRef.current
    if (!form) return
    const pointer = { x: 0, y: 0, seen: false, overStart: false }
    let modality: 'keyboard' | 'pointer' = 'pointer'
    let composing = false
    let compositionEndedAt = 0
    let recoverTimer = 0
    let recoverHit = false

    const rememberPointer = (e: PointerEvent) => {
      const button = form.querySelector<HTMLButtonElement>('[data-ime-recover="start"]')
      const hit = document.elementFromPoint(e.clientX, e.clientY)
      const overStart = isStartButtonHit(hit, button)
      const sameSpot = pointer.seen && Math.abs(e.clientX - pointer.x) < 3 && Math.abs(e.clientY - pointer.y) < 3
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.seen = true
      // Keep the pre-scroll hit if Chromium moves the page under a stationary pointer.
      if (overStart) pointer.overStart = true
      else if (!sameSpot) pointer.overStart = false
      modality = 'pointer'
    }
    const onKeyDown = () => { modality = 'keyboard' }
    const onCompositionStart = (e: Event) => {
      if (form.contains(e.target as Node)) composing = true
    }
    const recover = () => {
      const button = form.querySelector<HTMLButtonElement>('[data-ime-recover="start"]')
      if (!shouldRecoverImeSubmit({
        alreadySubmitted: submittedRef.current,
        pointerModality: modality === 'pointer',
        hitStartButton: pointer.seen && recoverHit,
      })) return
      form.requestSubmit(button ?? undefined)
    }
    const scheduleRecover = () => {
      recoverHit = pointer.overStart
      window.clearTimeout(recoverTimer)
      recoverTimer = window.setTimeout(recover, 0)
    }
    const imeFieldStillFocused = () => {
      const active = document.activeElement
      return Boolean(active && form.contains(active) && (active as HTMLElement).matches('[data-ime-field]'))
    }
    const onCompositionEnd = (e: Event) => {
      if (!form.contains(e.target as Node)) return
      composing = false
      compositionEndedAt = Date.now()
      // Space or Enter can end composition while the field stays focused.
      if (!imeFieldStillFocused()) scheduleRecover()
    }
    const onFocusOut = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null
      if (!target?.matches('[data-ime-field]')) return
      const recentlyComposing = composing || Date.now() - compositionEndedAt <= 500
      composing = false
      if (recentlyComposing) scheduleRecover()
    }

    window.addEventListener('pointermove', rememberPointer)
    window.addEventListener('pointerdown', rememberPointer)
    window.addEventListener('keydown', onKeyDown)
    form.addEventListener('compositionstart', onCompositionStart)
    form.addEventListener('compositionend', onCompositionEnd)
    form.addEventListener('focusout', onFocusOut)
    return () => {
      window.clearTimeout(recoverTimer)
      window.removeEventListener('pointermove', rememberPointer)
      window.removeEventListener('pointerdown', rememberPointer)
      window.removeEventListener('keydown', onKeyDown)
      form.removeEventListener('compositionstart', onCompositionStart)
      form.removeEventListener('compositionend', onCompositionEnd)
      form.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  const n = form.sections.length
  const errProps = (key: keyof AnalysisInput) => ({
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? fid(`${key}-err`) : undefined,
    'data-field': key,
  })
  const errorText = (field: keyof AnalysisInput) =>
    errors[field] ? <p id={fid(`${field}-err`)} className="mt-1 text-sm font-medium text-warn">{t.validation.errorPrefix} {errors[field]}</p> : null

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t.input.title}</h1>
        <p className="mt-1 text-muted">{t.input.intro}</p>
      </div>

      <div className="card space-y-5">
        <div>
          <label htmlFor={fid('topic')} className="block font-semibold">
            {t.fields.topic} <span className="text-sm font-normal text-warn">{t.input.required}</span>
          </label>
          <input
            id={fid('topic')} name="topic" className="field mt-1" maxLength={100} placeholder={t.input.topicPlaceholder}
            value={form.topic}
            onChange={(e) => set('topic', e.target.value)}
            onInput={(e) => set('topic', e.currentTarget.value)}
            onCompositionEnd={(e) => set('topic', e.currentTarget.value)}
            data-ime-field=""
            {...errProps('topic')}
          />
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>{t.input.topicLength}</span><span className="tabular-nums">{form.topic.length}/100</span>
          </div>
          {errorText('topic')}
        </div>

        <div>
          <label htmlFor={fid('description')} className="block font-semibold">
            {t.fields.description} <span className="text-sm font-normal text-muted">{t.input.optional}</span>
          </label>
          <textarea
            id={fid('description')} className="field mt-1 min-h-28" maxLength={1000}
            placeholder={t.input.descriptionPlaceholder}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            onInput={(e) => set('description', e.currentTarget.value)}
            onCompositionEnd={(e) => set('description', e.currentTarget.value)}
            data-ime-field=""
            {...errProps('description')}
          />
          <div className="mt-1 text-right text-xs text-muted tabular-nums">{form.description.length}/1,000</div>
          {errorText('description')}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={fid('applicationField')} className="block font-semibold">
              {t.fields.applicationField} <span className="text-sm font-normal text-muted">{t.input.optional}</span>
            </label>
            <input
              id={fid('applicationField')} className="field mt-1" maxLength={200} placeholder={t.input.applicationPlaceholder}
              value={form.applicationField}
              onChange={(e) => set('applicationField', e.target.value)}
              onInput={(e) => set('applicationField', e.currentTarget.value)}
              onCompositionEnd={(e) => set('applicationField', e.currentTarget.value)}
              data-ime-field=""
              {...errProps('applicationField')}
            />
            {errorText('applicationField')}
          </div>
          <div>
            <label htmlFor={fid('competitors')} className="block font-semibold">
              {t.fields.competitors} <span className="text-sm font-normal text-muted">{t.input.optional}</span>
            </label>
            <input
              id={fid('competitors')} className="field mt-1" maxLength={300} placeholder={t.input.competitorsPlaceholder}
              value={form.competitors}
              onChange={(e) => set('competitors', e.target.value)}
              onInput={(e) => set('competitors', e.currentTarget.value)}
              onCompositionEnd={(e) => set('competitors', e.currentTarget.value)}
              data-ime-field=""
              {...errProps('competitors')}
            />
            {errorText('competitors')}
          </div>
        </div>

        <fieldset>
          <legend className="font-semibold">{t.fields.region}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {REGIONS.map((r) => (
              <label key={r} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-3 has-checked:border-accent has-checked:bg-accent-soft">
                <input type="radio" name={fid('region')} value={r} checked={form.region === r} onChange={() => set('region', r)} className="accent-accent" />
                {t.regions[r]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset className="card">
        <legend className="sr-only">{t.fields.sections}</legend>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span aria-hidden="true" className="font-semibold">{t.fields.sections}</span>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary min-h-9 px-3" onClick={() => set('sections', [...SECTION_IDS])}>{t.input.selectAll}</button>
            <button type="button" className="btn-secondary min-h-9 px-3" onClick={() => set('sections', [])}>{t.input.clearAll}</button>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {SECTION_IDS.map((id, i) => (
            <label key={id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 has-checked:border-accent">
              <input
                type="checkbox" checked={form.sections.includes(id)} onChange={() => toggleSection(id)}
                className="size-4 accent-accent" {...(i === 0 ? errProps('sections') : {})}
              />
              <span>{t.sections[id]}</span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted tabular-nums" aria-live="polite">
          {t.input.selectedCount(n, n * 6)}
        </p>
        {errorText('sections')}
      </fieldset>

      <div className="card space-y-2">
        <label htmlFor={fid('code')} className="block font-semibold">{t.input.accessCode}</label>
        <input
          id={fid('code')} type="password" autoComplete="off" className="field max-w-sm"
          value={code} onChange={(e) => { setCode(e.target.value); setAccessCode(e.target.value) }}
        />
        <p className="text-sm text-muted">{t.input.accessCodeHelp}</p>
      </div>

      <p className="rounded-md border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-ink">
        <strong className="text-warn">{t.input.caution}</strong> {t.input.cautionText}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" data-ime-recover="start" className="btn-primary min-h-11 px-6 text-base">{t.input.start}</button>
        {hasPrevious && <span className="text-sm text-muted">{t.input.previousKept}</span>}
        {health && (
          <span className="text-sm text-muted">
            {t.input.server} {health.mock ? t.input.mockMode : health.hasApiKey ? t.input.model(health.model) : t.input.noApiKey}
          </span>
        )}
      </div>

      <HistoryList
        history={history}
        currentId={currentId}
        onOpen={onOpenHistory}
        onRemove={onRemoveHistory}
        onClear={onClearHistory}
      />
    </form>
  )
}
