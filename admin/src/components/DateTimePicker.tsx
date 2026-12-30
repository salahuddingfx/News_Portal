import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock } from 'lucide-react'

interface DateTimePickerProps {
  /** 'YYYY-MM-DDTHH:mm' — খালি মানে সময় নির্ধারিত হয়নি। */
  value: string
  onChange: (value: string) => void
}

const MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
]

const SHORT_MONTHS = [
  'জানু',
  'ফেব',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
]

// JS-এর getDay(): 0 = রবিবার
const WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার']
const SHORT_WEEKDAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র', 'শনি']

const HOURS12 = Array.from({ length: 12 }, (_, i) => i + 1)
const MINUTES = Array.from({ length: 60 }, (_, i) => i)

function bnNum(input: string | number) {
  return String(input).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function localDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function localTime(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function shiftDay(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d
}

/** "2026-12-20" → { y, m (1-12), d } */
function parseDatePart(datePart: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart)
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null
  return { y, m, d }
}

/** বাংলা সময়কাল: সকাল/দুপুর/বিকাল/সন্ধ্যা/রাত */
function timePeriod(hour: number) {
  if (hour >= 4 && hour < 12) return 'সকাল'
  if (hour >= 12 && hour < 16) return 'দুপুর'
  if (hour >= 16 && hour < 18) return 'বিকাল'
  if (hour >= 18 && hour < 20) return 'সন্ধ্যা'
  return 'রাত'
}

/** "23:05" → "রাত ১১:০৫" */
function bnClock(hhmm: string) {
  const [hRaw, m = '00'] = hhmm.split(':')
  const hour = Number(hRaw) || 0
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  return `${timePeriod(hour)} ${bnNum(h12)}:${bnNum(m)}`
}

/** "2026-12-20" → "২০ ডিসে ২০২৬" */
function bnDateLabel(datePart: string) {
  const parsed = parseDatePart(datePart)
  if (!parsed) return datePart
  return `${bnNum(parsed.d)} ${SHORT_MONTHS[parsed.m - 1]} ${bnNum(parsed.y)}`
}

function relativeLabel(datePart: string) {
  if (datePart === localDate(new Date())) return 'আজ'
  if (datePart === localDate(shiftDay(1))) return 'কাল'
  if (datePart === localDate(shiftDay(-1))) return 'গতকাল'
  return null
}

/** "2026-12-20T23:05" → "আজ, রাত ১১:০৫" / "২০ ডিসেম্বর ২০২৬ (রবিবার), রাত ১১:০৫" */
function formatPreview(value: string) {
  if (!value) return ''
  const [datePart, timePart = '00:00'] = value.split('T')
  const parsed = parseDatePart(datePart)
  if (!parsed) return ''
  const rel = relativeLabel(datePart)
  if (rel) return `${rel}, ${bnClock(timePart)}`
  const weekday = WEEKDAYS[new Date(parsed.y, parsed.m - 1, parsed.d).getDay()]
  return `${bnNum(parsed.d)} ${MONTHS[parsed.m - 1]} ${bnNum(parsed.y)} (${weekday}), ${bnClock(
    timePart
  )}`
}

interface CalendarCell {
  key: string
  date: Date
  day: number
  inMonth: boolean
}

function buildCalendarCells(year: number, monthIndex: number): CalendarCell[] {
  const first = new Date(year, monthIndex, 1)
  const startDay = first.getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const totalCells = Math.ceil((startDay + daysInMonth) / 7) * 7
  const cells: CalendarCell[] = []
  for (let i = 0; i < totalCells; i++) {
    const date = new Date(year, monthIndex, 1 - startDay + i)
    cells.push({
      key: localDate(date),
      date,
      day: date.getDate(),
      inMonth: date.getMonth() === monthIndex,
    })
  }
  return cells
}

function scrollSelectedIntoView(container: HTMLDivElement | null) {
  if (!container) return
  const selected = container.querySelector<HTMLElement>('.is-selected')
  if (!selected) return
  container.scrollTop = selected.offsetTop - container.clientHeight / 2 + selected.offsetHeight / 2
}

/**
 * Fully custom Bengali date + time picker (no native browser date/time inputs):
 * a calendar popover and a scrollable 24-hour clock popover, both with Bengali
 * numerals, plus quick actions (এখন/আজ/কাল/মুছুন) and a live preview.
 * Emits 'YYYY-MM-DDTHH:mm' (backend accepts it as-is).
 */
export function DateTimePicker({ value, onChange }: DateTimePickerProps) {
  const [datePart = '', timePart = ''] = value.split('T')
  const [open, setOpen] = useState<'date' | 'time' | null>(null)
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const rootRef = useRef<HTMLDivElement>(null)
  const hourListRef = useRef<HTMLDivElement>(null)
  const minuteListRef = useRef<HTMLDivElement>(null)

  const todayPart = localDate(new Date())
  const selectedDate = parseDatePart(datePart)
  const selectedHour = /^\d{2}/.test(timePart) ? Number(timePart.slice(0, 2)) : null
  const selectedMinute = /^\d{2}:\d{2}$/.test(timePart) ? Number(timePart.slice(3, 5)) : null
  const selectedMeridiem: 'am' | 'pm' = (selectedHour ?? 0) < 12 ? 'am' : 'pm'
  const selectedHour12 = selectedHour === null ? null : selectedHour % 12 === 0 ? 12 : selectedHour % 12

  const cells = useMemo(
    () => buildCalendarCells(viewMonth.getFullYear(), viewMonth.getMonth()),
    [viewMonth]
  )

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return
    function handlePointer(event: MouseEvent | TouchEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(null)
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(null)
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('touchstart', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('touchstart', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  // Keep the selected hour / minute centred when the time popover opens.
  useEffect(() => {
    if (open !== 'time') return
    scrollSelectedIntoView(hourListRef.current)
    scrollSelectedIntoView(minuteListRef.current)
  }, [open])

  function toggleDate() {
    if (open === 'date') {
      setOpen(null)
      return
    }
    const parsed = parseDatePart(datePart)
    const base = parsed ? new Date(parsed.y, parsed.m - 1, 1) : new Date()
    setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1))
    setOpen('date')
  }

  function toggleTime() {
    if (open === 'time') {
      setOpen(null)
      return
    }
    if (!datePart) {
      const now = new Date()
      onChange(`${localDate(now)}T${timePart || localTime(now)}`)
    } else if (!timePart) {
      onChange(`${datePart}T${localTime(new Date())}`)
    }
    setOpen('time')
  }

  function pickDate(nextDate: string) {
    if (!nextDate) {
      onChange('')
      return
    }
    // তারিখ বাছলে আগের সময় থাকলে সেটি, নাহলে এখনকার সময়
    onChange(`${nextDate}T${timePart || localTime(new Date())}`)
    setOpen(null)
  }

  function pickHour(hour12: number) {
    const minute = selectedMinute ?? new Date().getMinutes()
    const hour24 = (hour12 % 12) + (selectedMeridiem === 'pm' ? 12 : 0)
    onChange(`${datePart || localDate(new Date())}T${pad(hour24)}:${pad(minute)}`)
  }

  function pickMeridiem(meridiem: 'am' | 'pm') {
    const minute = selectedMinute ?? new Date().getMinutes()
    const base = selectedHour ?? new Date().getHours()
    const hour12 = base % 12 === 0 ? 12 : base % 12
    const hour24 = (hour12 % 12) + (meridiem === 'pm' ? 12 : 0)
    onChange(`${datePart || localDate(new Date())}T${pad(hour24)}:${pad(minute)}`)
  }

  function pickMinute(minute: number) {
    const hour = selectedHour ?? new Date().getHours()
    onChange(`${datePart || localDate(new Date())}T${pad(hour)}:${pad(minute)}`)
  }

  function setNow() {
    const now = new Date()
    onChange(`${localDate(now)}T${localTime(now)}`)
  }

  function setDay(offset: number) {
    onChange(`${localDate(shiftDay(offset))}T${timePart || localTime(new Date())}`)
  }

  function shiftMonth(delta: number) {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1))
  }

  function goToday() {
    const now = new Date()
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1))
    pickDate(localDate(now))
  }

  const preview = formatPreview(value)
  const monthTitle = `${MONTHS[viewMonth.getMonth()]} ${bnNum(viewMonth.getFullYear())}`

  return (
    <div className="dt" ref={rootRef}>
      {open && (
        <div
          className="dt-sheet-backdrop"
          aria-hidden="true"
          onMouseDown={() => setOpen(null)}
        />
      )}
      <div className="dt-inputs-wrap">
        <div className="dt-inputs">
          <button
            type="button"
            className={`dt-trigger${open === 'date' ? ' is-open' : ''}`}
            onClick={toggleDate}
            aria-haspopup="dialog"
            aria-expanded={open === 'date'}
          >
            <CalendarDays size={16} className="dt-ic" />
            <span className={`dt-trigger-value${datePart ? '' : ' is-placeholder'}`}>
              {datePart ? bnDateLabel(datePart) : 'তারিখ বাছুন'}
            </span>
            <ChevronDown size={14} className="dt-caret" />
          </button>
          <button
            type="button"
            className={`dt-trigger${open === 'time' ? ' is-open' : ''}`}
            onClick={toggleTime}
            aria-haspopup="dialog"
            aria-expanded={open === 'time'}
          >
            <Clock size={16} className="dt-ic" />
            <span className={`dt-trigger-value${timePart ? '' : ' is-placeholder'}`}>
              {timePart ? bnClock(timePart) : 'সময় বাছুন'}
            </span>
            <ChevronDown size={14} className="dt-caret" />
          </button>
        </div>

        {open === 'date' && (
          <div className="dt-pop dt-cal" role="dialog" aria-label="তারিখ নির্বাচন">
            <div className="dt-cal-head">
              <button
                type="button"
                className="dt-nav"
                onClick={() => shiftMonth(-1)}
                aria-label="আগের মাস"
              >
                <ChevronLeft size={17} />
              </button>
              <span className="dt-cal-title">{monthTitle}</span>
              <button
                type="button"
                className="dt-nav"
                onClick={() => shiftMonth(1)}
                aria-label="পরের মাস"
              >
                <ChevronRight size={17} />
              </button>
            </div>
            <div className="dt-weekdays" aria-hidden="true">
              {SHORT_WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="dt-days" role="grid">
              {cells.map((cell) => {
                const key = localDate(cell.date)
                const isSelected = datePart === key
                const isToday = todayPart === key
                return (
                  <button
                    key={cell.key}
                    type="button"
                    className={`dt-day${cell.inMonth ? '' : ' is-outside'}${
                      isSelected ? ' is-selected' : ''
                    }${isToday ? ' is-today' : ''}`}
                    onClick={() => pickDate(key)}
                    aria-pressed={isSelected}
                    aria-label={`${bnNum(cell.day)} ${MONTHS[cell.date.getMonth()]} ${bnNum(
                      cell.date.getFullYear()
                    )}`}
                  >
                    {bnNum(cell.day)}
                  </button>
                )
              })}
            </div>
            <div className="dt-pop-foot">
              <span className="dt-pop-note">{selectedDate ? bnDateLabel(datePart) : 'তারিখ নির্বাচন করা হয়নি'}</span>
              <button type="button" className="chip" onClick={goToday}>
                আজ
              </button>
            </div>
          </div>
        )}

        {open === 'time' && (
          <div className="dt-pop dt-time-pop" role="dialog" aria-label="সময় নির্বাচন">
            <div className="dt-cal-head">
              <span className="dt-cal-title">{timePart ? bnClock(timePart) : 'সময় বাছুন'}</span>
              <span className="muted small">১২ ঘণ্টা (AM/PM)</span>
            </div>
            <div className="dt-time-cols">
              <div className="dt-time-col">
                <span className="dt-col-label">ঘণ্টা</span>
                <div className="dt-list" ref={hourListRef}>
                  {HOURS12.map((hour) => (
                    <button
                      key={hour}
                      type="button"
                      className={`dt-opt${selectedHour12 === hour ? ' is-selected' : ''}`}
                      onClick={() => pickHour(hour)}
                    >
                      {bnNum(pad(hour))}
                    </button>
                  ))}
                </div>
              </div>
              <div className="dt-time-col">
                <span className="dt-col-label">মিনিট</span>
                <div className="dt-list" ref={minuteListRef}>
                  {MINUTES.map((minute) => (
                    <button
                      key={minute}
                      type="button"
                      className={`dt-opt${selectedMinute === minute ? ' is-selected' : ''}`}
                      onClick={() => pickMinute(minute)}
                    >
                      {bnNum(pad(minute))}
                    </button>
                  ))}
                </div>
              </div>
              <div className="dt-time-col">
                <span className="dt-col-label">AM/PM</span>
                <div className="dt-list">
                  {(['am', 'pm'] as const).map((meridiem) => (
                    <button
                      key={meridiem}
                      type="button"
                      className={`dt-opt${selectedMeridiem === meridiem ? ' is-selected' : ''}`}
                      onClick={() => pickMeridiem(meridiem)}
                    >
                      {meridiem === 'am' ? 'AM' : 'PM'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="dt-pop-foot">
              <button
                type="button"
                className="chip"
                onClick={() => {
                  setNow()
                  setOpen(null)
                }}
              >
                এখন
              </button>
              <button type="button" className="btn btn-primary dt-done" onClick={() => setOpen(null)}>
                ঠিক আছে
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="dt-bar">
        <span className={`dt-preview${preview ? '' : ' is-empty'}`}>
          {preview || 'সময় নির্বাচন করা হয়নি — সংরক্ষণের মুহূর্তে বসবে'}
        </span>
        <span className="dt-quick">
          <button type="button" className="chip" onClick={setNow}>
            এখন
          </button>
          <button type="button" className="chip" onClick={() => setDay(0)}>
            আজ
          </button>
          <button type="button" className="chip" onClick={() => setDay(1)}>
            কাল
          </button>
          <button
            type="button"
            className="chip chip-danger"
            onClick={() => onChange('')}
            disabled={!value}
          >
            মুছুন
          </button>
        </span>
      </div>
    </div>
  )
}
