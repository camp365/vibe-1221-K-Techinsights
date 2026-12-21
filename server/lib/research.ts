import OpenAI from 'openai'
import { zodTextFormat } from 'openai/helpers/zod'
import { insightsSchema, sectionSchemas, type SectionDataMap, type SectionId, type Source } from '../../shared/schema.ts'

export const DEFAULT_MODEL = 'gpt-6-luna'

type Prompts = { researchRules: string; task: string; structureRules: string }

export class EmptyResultError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EmptyResultError'
  }
}

export async function runSection<K extends SectionId>(id: K, p: Prompts) {
  const client = new OpenAI({ maxRetries: 0 })
  const model = process.env.OPENAI_MODEL || DEFAULT_MODEL

  // ① 웹 검색 조사
  const research = await client.responses.create({
    model, store: false, reasoning: { effort: 'low' }, max_output_tokens: 12000,
    tools: [{ type: 'web_search', search_context_size: 'medium' }],
    tool_choice: 'required', max_tool_calls: 6,
    instructions: p.researchRules, input: p.task,
  }, { timeout: 170_000 })

  if (research.status === 'incomplete') {
    throw new EmptyResultError(`research incomplete: ${research.incomplete_details?.reason ?? 'unknown'}`)
  }
  const { text, sources } = markSources(research)
  if (!text.trim()) throw new EmptyResultError('research returned empty text')

  // ② 구조화 (검색 도구 없음)
  const structured = await client.responses.parse({
    model, store: false, reasoning: { effort: 'low' }, max_output_tokens: 12000,
    instructions: p.structureRules, input: text,
    text: { format: zodTextFormat(sectionSchemas[id], id) },
  }, { timeout: 100_000 })

  if (structured.status === 'incomplete') {
    throw new EmptyResultError(`structure incomplete: ${structured.incomplete_details?.reason ?? 'unknown'}`)
  }
  if (structured.output_parsed == null) throw new EmptyResultError('structure returned no parsed output')

  return { data: structured.output_parsed as SectionDataMap[K], sources, model }
}

export async function runInsights(p: { instructions: string; input: string }) {
  const client = new OpenAI({ maxRetries: 0 })
  const model = process.env.OPENAI_MODEL || DEFAULT_MODEL

  const res = await client.responses.parse({
    model, store: false, reasoning: { effort: 'low' }, max_output_tokens: 12000,
    instructions: p.instructions, input: p.input,
    text: { format: zodTextFormat(insightsSchema, 'insights') },
  }, { timeout: 100_000 })

  if (res.status === 'incomplete') {
    throw new EmptyResultError(`insights incomplete: ${res.incomplete_details?.reason ?? 'unknown'}`)
  }
  if (res.output_parsed == null) throw new EmptyResultError('insights returned no parsed output')

  return { data: res.output_parsed, model }
}

const cleanUrl = (raw: string): string | null => {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    u.searchParams.delete('utm_source')
    return u.href
  } catch {
    return null
  }
}

// 본문의 인용을 [S1] 표시로 바꾸고 출처 목록을 만든다
export function markSources(res: OpenAI.Responses.Response) {
  const sources: Source[] = []
  let text = ''
  for (const item of res.output) {
    if (item.type !== 'message') continue
    for (const part of item.content) {
      if (part.type !== 'output_text') continue
      const cites = part.annotations
        .filter((a) => a.type === 'url_citation')
        .map((c) => ({ ...c, url: cleanUrl(c.url) }))
        .filter((c): c is typeof c & { url: string } => c.url !== null)
      for (const c of cites) {
        if (!sources.some((s) => s.url === c.url)) sources.push({ id: `S${sources.length + 1}`, url: c.url, title: c.title })
      }
      let t = part.text
      for (const c of [...cites].sort((a, b) => b.start_index - a.start_index)) {
        const id = sources.find((s) => s.url === c.url)!.id
        t = `${t.slice(0, c.start_index)}[${id}]${t.slice(c.end_index)}`
      }
      text += t
    }
  }
  return { text, sources }
}
