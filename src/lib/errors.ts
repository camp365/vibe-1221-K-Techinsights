import { MESSAGES, type Messages } from '../../shared/messages.ts'
import { ERROR_MESSAGES } from '../../shared/format.ts'
import { INPUT_FIELD_LABELS } from '../../shared/schema.ts'

const ko = MESSAGES.ko

// Stored errors keep the Korean text they were created with, so map known texts to the selected language.
export function localizeError(message: string | undefined, t: Messages): string {
  if (!message) return t.errors.unknown
  const exact: Record<string, string> = {
    [ERROR_MESSAGES[401]]: t.errors[401],
    [ERROR_MESSAGES[429]]: t.errors[429],
    [ERROR_MESSAGES[502]]: t.errors[502],
    [ERROR_MESSAGES[503]]: t.errors[503],
    [ERROR_MESSAGES[504]]: t.errors[504],
    [ko.errors.network]: t.errors.network,
    [ko.errors.unknown]: t.errors.unknown,
    [ko.errors.stopped]: t.errors.stopped,
    [ko.errors.interrupted]: t.errors.interrupted,
    [ko.errors.unreadable]: t.errors.unreadable,
    [ko.errors.switched]: t.errors.switched,
    [ko.errors.server]: t.errors.server,
    [ko.errors.invalidJson]: t.errors.invalidJson,
  }
  if (exact[message]) return exact[message]

  for (const [source, target] of Object.entries(exact)) {
    if (message.startsWith(`${source} (상세: `) && message.endsWith(')')) {
      const detail = message.slice(`${source} (상세: `.length, -1)
      return `${target} ${t.errors.detail(detail)}`
    }
  }

  const http = message.match(/^요청을 처리하지 못했습니다\. \(HTTP (\d+)\)$/)
  if (http) return t.errors.request(Number(http[1]))

  if (message.startsWith(ko.errors.invalidInput)) {
    if (t === ko) return message
    let detail = message.slice(ko.errors.invalidInput.length).trim()
    const replacements: [string, string][] = [
      ...Object.entries(INPUT_FIELD_LABELS).map(([key, label]) => [label, t.fields[key as keyof typeof INPUT_FIELD_LABELS]] as [string, string]),
      ['조사 항목 ID가 올바르지 않습니다.', t.errors.invalidSectionId],
      ['조사 항목 ID', t.errors.sectionId],
      [ko.validation.topicMin, t.validation.topicMin],
      [ko.validation.topicMax, t.validation.topicMax],
      [ko.validation.descriptionMax, t.validation.descriptionMax],
      [ko.validation.applicationFieldMax, t.validation.applicationFieldMax],
      [ko.validation.competitorsMax, t.validation.competitorsMax],
      [ko.validation.region, t.validation.region],
      [ko.validation.sections, t.validation.sections],
    ]
    for (const [source, target] of replacements.sort((a, b) => b[0].length - a[0].length)) {
      detail = detail.split(source).join(target)
    }
    return /[가-힣]/.test(detail) ? t.errors.invalidInput : `${t.errors.invalidInput} ${detail}`.trim()
  }
  if (message.endsWith(ko.errors.invalidSection)) return t.errors.invalidSection

  return message
}
