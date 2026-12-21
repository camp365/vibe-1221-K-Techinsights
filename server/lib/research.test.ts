import type OpenAI from 'openai'
import { describe, expect, it } from 'vitest'
import { markSources } from './research.ts'

type Cite = { cite: string; url: string; title?: string }

function message(...parts: (string | Cite)[]) {
  let text = ''
  const annotations: unknown[] = []
  for (const p of parts) {
    if (typeof p === 'string') {
      text += p
      continue
    }
    const start = text.length
    text += p.cite
    annotations.push({ type: 'url_citation', start_index: start, end_index: text.length, url: p.url, title: p.title ?? p.url })
  }
  return { type: 'message', role: 'assistant', content: [{ type: 'output_text', text, annotations }] }
}

const response = (...output: unknown[]) => ({ output }) as unknown as OpenAI.Responses.Response

describe('markSources', () => {
  it('numbers sources in order of appearance and reuses the id for the same URL', () => {
    const res = response(message(
      'A는 10이다',
      { cite: ' (a.com)', url: 'https://a.com/x', title: 'A' },
      '. B는 20이다',
      { cite: ' (b.com)', url: 'https://b.com/y', title: 'B' },
      '. C',
      { cite: ' (a.com)', url: 'https://a.com/x', title: 'A' },
    ))
    const { text, sources } = markSources(res)
    expect(sources).toEqual([
      { id: 'S1', url: 'https://a.com/x', title: 'A' },
      { id: 'S2', url: 'https://b.com/y', title: 'B' },
    ])
    expect(text).toBe('A는 10이다[S1]. B는 20이다[S2]. C[S1]')
  })

  it('removes utm_source only and merges URLs that differ by it', () => {
    const res = response(message(
      'x', { cite: '(1)', url: 'https://a.com/p?id=3&utm_source=openai' },
      'y', { cite: '(2)', url: 'https://a.com/p?id=3' },
    ))
    const { text, sources } = markSources(res)
    expect(sources).toHaveLength(1)
    expect(sources[0].url).toBe('https://a.com/p?id=3')
    expect(text).toBe('x[S1]y[S1]')
  })

  it('skips citations whose URL is invalid or not http(s) without throwing', () => {
    const res = response(message(
      'a', { cite: '(bad)', url: 'not a url' },
      'b', { cite: '(js)', url: 'javascript:alert(1)' },
      'c', { cite: '(ok)', url: 'http://ok.org/' },
    ))
    const { text, sources } = markSources(res)
    expect(sources).toEqual([{ id: 'S1', url: 'http://ok.org/', title: 'http://ok.org/' }])
    expect(text).toBe('a(bad)b(js)c[S1]')
  })

  it('ignores non-message output and joins multiple messages', () => {
    const res = response(
      { type: 'web_search_call', id: 'ws_1', status: 'completed' },
      message('first', { cite: '.', url: 'https://a.com/' }),
      message(' second', { cite: '.', url: 'https://b.com/' }),
    )
    const { text, sources } = markSources(res)
    expect(text).toBe('first[S1] second[S2]')
    expect(sources.map((s) => s.id)).toEqual(['S1', 'S2'])
  })
})
