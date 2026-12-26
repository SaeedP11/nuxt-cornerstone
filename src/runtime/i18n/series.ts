import { getCornerstoneLocale, n, t } from './index'

const modalities: Record<string, string> = {
  MR: 'ام‌آر‌آی', MRI: 'ام‌آر‌آی', CT: 'سی‌تی‌اسکن', US: 'سونوگرافی',
  CR: 'رادیوگرافی رایانه‌ای', DX: 'رادیوگرافی دیجیتال', XR: 'رادیوگرافی',
  RF: 'فلوروسکوپی', MG: 'ماموگرافی', XA: 'آنژیوگرافی', NM: 'پزشکی هسته‌ای',
  PT: 'پت اسکن', PET: 'پت اسکن', PX: 'پانورامای دندان', IO: 'رادیوگرافی داخل دهان',
  OCT: 'توموگرافی انسجام نوری', OPT: 'توموگرافی چشم', OP: 'عکاسی چشم',
  ES: 'آندوسکوپی', SM: 'میکروسکوپی اسلاید', GM: 'میکروسکوپی', XC: 'عکاسی پزشکی',
  SC: 'تصویر ثانویه', OT: 'سایر تصاویر', SR: 'گزارش ساختاریافته', PR: 'حالت نمایش',
  RTIMAGE: 'تصویر پرتودرمانی', RTDOSE: 'دوز پرتودرمانی', SEG: 'بخش‌بندی تصویر',
}

export const modalityCodes = Object.keys(modalities)

const descriptions: Record<string, string> = {
  AX: 'محوری', AXIAL: 'محوری', SAG: 'ساژیتال', SAGITTAL: 'ساژیتال',
  COR: 'کرونال', CORONAL: 'کرونال', LOCALIZER: 'تصویر راهنما', SCOUT: 'تصویر راهنما',
  BRAIN: 'مغز', HEAD: 'سر', CHEST: 'قفسه سینه', ABDOMEN: 'شکم', PELVIS: 'لگن',
  'MRI BRAIN': 'ام‌آر‌آی مغز', 'MR BRAIN': 'ام‌آر‌آی مغز', 'CT BRAIN': 'سی‌تی‌اسکن مغز',
}

function persian() {
  return /^fa(?:$|[-_])/i.test(getCornerstoneLocale())
}

export function modalityName(code: string | null | undefined): string {
  if (!code) return ''
  const key = code.trim().toUpperCase()
  if (persian()) return modalities[key] ?? code
  return key === 'MR' ? 'MRI' : code
}

// Preserve scanner-specific protocol names and sequence identifiers verbatim.
export function seriesName(description: string | null, number: number | null): string {
  const title = number == null ? t('series.unnamed') : t('series.numbered', { number })
  if (!description) return title
  if (!persian()) return description
  const key = description.trim().toUpperCase()
  const words = key.split(/\s+/)
  const knownSequence = words.every(word => descriptions[word] || /^(?:T[12]W?|FLAIR|DWI|ADC)$/.test(word))
  const translated = descriptions[key] ?? (knownSequence
    ? words.map(word => descriptions[word] ?? word).join(' ')
    : description)
  return number == null ? translated : `${title} — ${translated}`
}

export function frameLabel(index: number, count: number) {
  return `${n(index + 1)} / ${n(count)}`
}
