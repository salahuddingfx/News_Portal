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

// JS-এর getDay(): 0 = রবিবার
const WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার']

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
  const [y, m, d] = datePart.split('-').map(Number)
  if (!y || !m || !d) return ''
  const rel = relativeLabel(datePart)
  if (rel) return `${rel}, ${bnClock(timePart)}`
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()]
  return `${bnNum(d)} ${MONTHS[m - 1]} ${bnNum(y)} (${weekday}), ${bnClock(timePart)}`
}

/**
 * Custom date + time picker: separate date/time inputs (browser calendar),
 * quick actions (এখন/আজ/কাল/মুছুন) and a live Bengali preview of the
 * chosen moment. Emits 'YYYY-MM-DDTHH:mm' (backend accepts it as-is).
 */
export function DateTimePicker({ value, onChange }: DateTimePickerProps) {
  const [datePart, timePart = ''] = value.split('T')

  function pickDate(nextDate: string) {
    if (!nextDate) {
      onChange('')
      return
    }
    // তারিখ বাছলে আগের সময় থাকলে সেটি, নাহলে এখনকার সময়
    onChange(`${nextDate}T${timePart || localTime(new Date())}`)
  }

  function pickTime(nextTime: string) {
    if (!nextTime) {
      onChange('')
      return
    }
    onChange(`${datePart || localDate(new Date())}T${nextTime}`)
  }

  function setNow() {
    const now = new Date()
    onChange(`${localDate(now)}T${localTime(now)}`)
  }

  function setDay(offset: number) {
    onChange(`${localDate(shiftDay(offset))}T${timePart || localTime(new Date())}`)
  }

  const preview = formatPreview(value)

  return (
    <div className="dt">
      <div className="dt-inputs">
        <input
          type="date"
          value={datePart}
          onChange={(event) => pickDate(event.target.value)}
          aria-label="তারিখ"
        />
        <input
          type="time"
          step={60}
          value={timePart}
          onChange={(event) => pickTime(event.target.value)}
          aria-label="সময়"
        />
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
