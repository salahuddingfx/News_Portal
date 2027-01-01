import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  Eye,
  FileText,
  FolderTree,
  Newspaper,
  Trash2,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import {
  getAnalytics,
  getStats,
  type AnalyticsData,
  type DashboardStats,
  type LocationStat,
} from '../api'
import { useAuth } from '../auth'
import { useLiveEvents } from '../live'
import { useTheme } from '../theme'
import PageSkeleton from '../components/PageSkeleton'

const STATUS_LABEL: Record<string, string> = {
  publish: 'প্রকাশিত',
  draft: 'খসড়া',
  trash: 'ট্র্যাশ',
}

/* ------------------------------ formatting ------------------------------ */

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
const BN_MONTHS = ['জানু', 'ফেব', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']
const BN_MONTHS_FULL = [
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

function bn(value: string | number) {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)])
}

function num(value: number) {
  return bn(Math.round(value).toLocaleString('en-US'))
}

function parseDate(value: string) {
  const [y, m, d] = value.split('-').map(Number)
  return { y, m, d }
}

function shortDate(value: string) {
  const { m, d } = parseDate(value)
  if (!m || !d) return value
  return `${bn(d)} ${BN_MONTHS[m - 1] ?? ''}`
}

function fullDate(value: string) {
  const { y, m, d } = parseDate(value)
  if (!m || !d) return value
  return `${bn(d)} ${BN_MONTHS_FULL[m - 1] ?? ''} ${bn(y || '')}`.trim()
}

function truncate(value: string, max: number) {
  const text = String(value ?? '')
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

const CITY_BN: Record<string, string> = {
  "Cox's Bazar": 'কক্সবাজার',
  CoxsBazar: 'কক্সবাজার',
  Chattogram: 'চট্টগ্রাম',
  Chittagong: 'চট্টগ্রাম',
  Dhaka: 'ঢাকা',
  Sylhet: 'সিলেট',
  Khulna: 'খুলনা',
  Rajshahi: 'রাজশাহী',
  Barishal: 'বরিশাল',
  Barisal: 'বরিশাল',
  Rangpur: 'রংপুর',
  Mymensingh: 'ময়মনসিংহ',
  Cumilla: 'কুমিল্লা',
  Comilla: 'কুমিল্লা',
  Teknaf: 'টেকনাফ',
  Ukhiya: 'উখিয়া',
  Ramu: 'রামু',
  Kolkata: 'কলকাতা',
  Delhi: 'দিল্লি',
  London: 'লন্ডন',
  'New York': 'নিউইয়র্ক',
  Dubai: 'দুবাই',
  'Abu Dhabi': 'আবুধাবি',
  Sharjah: 'শারজাহ',
  Riyadh: 'রিয়াদ',
  Jeddah: 'জেদ্দা',
  Doha: 'দোহা',
  'Kuwait City': 'কুয়েত সিটি',
  Muscat: 'মাসকাত',
  Manama: 'মানামা',
  'Kuala Lumpur': 'কুয়ালালামপুর',
  Singapore: 'সিঙ্গাপুর',
  Bangkok: 'ব্যাংকক',
  Tokyo: 'টোকিও',
  Seoul: 'সিউল',
  Beijing: 'বেইজিং',
  Toronto: 'টরন্টো',
  Sydney: 'সিডনি',
  Rome: 'রোম',
  Paris: 'প্যারিস',
  Berlin: 'বার্লিন',
  Malé: 'মালে',
  Male: 'মালে',
}

const COUNTRY_BN: Record<string, string> = {
  BD: 'বাংলাদেশ',
  IN: 'ভারত',
  SA: 'সৌদি আরব',
  AE: 'সংযুক্ত আরব আমিরাত',
  QA: 'কাতার',
  KW: 'কুয়েত',
  OM: 'ওমান',
  BH: 'বাহরাইন',
  MY: 'মালয়েশিয়া',
  SG: 'সিঙ্গাপুর',
  GB: 'যুক্তরাজ্য',
  US: 'যুক্তরাষ্ট্র',
  CA: 'কানাডা',
  AU: 'অস্ট্রেলিয়া',
  IT: 'ইতালি',
  FR: 'ফ্রান্স',
  DE: 'জার্মানি',
  JP: 'জাপান',
  KR: 'দক্ষিণ কোরিয়া',
  CN: 'চীন',
  TH: 'থাইল্যান্ড',
  MV: 'মালদ্বীপ',
  NP: 'নেপাল',
  PK: 'পাকিস্তান',
}

function locationLabel(loc: LocationStat) {
  const city = CITY_BN[loc.city] || loc.city
  const countryCode = loc.country.toUpperCase()
  const country = COUNTRY_BN[countryCode] || loc.country
  if (city) {
    if (countryCode && countryCode !== 'BD') return `${city}, ${country || loc.country}`
    return city
  }
  if (loc.region) return loc.region
  if (country) return country
  return 'অজানা'
}

/* -------------------------------- charts -------------------------------- */

interface TooltipItem {
  name?: string | number
  dataKey?: string | number
  value?: string | number
  color?: string
  payload?: Record<string, unknown>
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: TooltipItem[]
}) {
  if (!active || !payload || payload.length === 0) return null
  const data = (payload[0].payload ?? {}) as Record<string, unknown>
  const title =
    typeof data.fullTitle === 'string'
      ? data.fullTitle
      : typeof data.date === 'string'
        ? fullDate(data.date)
        : String(data.label ?? '')

  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{title}</div>
      {payload.map((item) => (
        <div key={String(item.dataKey)} className="chart-tip-row">
          <span className="chart-tip-dot" style={{ background: item.color || '#D12026' }} />
          <span>{item.name}</span>
          <strong style={{ marginLeft: 'auto' }}>{num(Number(item.value ?? 0))}</strong>
        </div>
      ))}
    </div>
  )
}

const AXIS_TICK = { fontSize: 12, fill: '#7b8491' }

interface ChartRow {
  label: string
  fullTitle?: string
  views: number
  visitors?: number
}

function HorizontalBars({
  rows,
  height,
  color = '#D12026',
  title = 'ভিউ',
  isDark = false,
}: {
  rows: ChartRow[]
  height: number
  color?: string
  title?: string
  isDark?: boolean
}) {
  const isSecondary = color.toUpperCase() !== '#D12026'
  const barColor = isSecondary && isDark ? '#60a5fa' : color
  const gradientEnd = isSecondary ? (isDark ? '#93c5fd' : '#6C7485') : '#F26A6F'
  const cursorFill = isSecondary
    ? isDark ? 'rgba(96,165,250,0.12)' : 'rgba(47,52,63,0.07)'
    : isDark ? 'rgba(209,32,38,0.14)' : 'rgba(209,32,38,0.07)'
  const gridStroke = isDark ? '#262b38' : '#eceef2'
  const tickColor = isDark ? '#9aa3b5' : '#7b8491'
  const catColor = isDark ? '#d7dce5' : '#3f4654'
  const gradientId = `barGrad-${barColor.replace(/[^a-zA-Z0-9]/g, '')}-${isDark ? 'd' : 'l'}`

  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" debounce={80}>
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 6, right: 22, left: 4, bottom: 2 }}
          barCategoryGap={14}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={barColor} stopOpacity={1} />
              <stop offset="100%" stopColor={gradientEnd} stopOpacity={0.95} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 6" stroke={gridStroke} horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 12, fill: tickColor }}
            tickFormatter={(value) => num(Number(value))}
            tickMargin={8}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={140}
            tick={{ fontSize: 12, fill: catColor, fontWeight: 600 }}
            tickMargin={8}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ fill: cursorFill }}
            wrapperStyle={{ outline: 'none' }}
          />
          <Bar
            dataKey="views"
            name={title}
            fill={`url(#${gradientId})`}
            radius={[0, 8, 8, 0]}
            barSize={18}
            animationDuration={700}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/* --------------------------------- page ---------------------------------- */

const EMPTY_ANALYTICS: AnalyticsData = {
  days: 14,
  summary: {
    totalViews: 0,
    totalVisitors: 0,
    todayViews: 0,
    todayVisitors: 0,
    rangeViews: 0,
    rangeVisitors: 0,
  },
  trend: [],
  hotTopics: [],
  hotPosts: [],
  locations: [],
}

function StatCard({
  icon: Icon,
  value,
  label,
  accent,
}: {
  icon: LucideIcon
  value: number
  label: string
  accent?: boolean
}) {
  return (
    <div className={`stat${accent ? ' stat-accent' : ''}`}>
      <span className="stat-ic">
        <Icon size={18} />
      </span>
      <span className="stat-num">{num(value)}</span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

export default function DashboardPage() {
  const { can } = useAuth()
  const { isDark } = useTheme()
  const visitorStroke = isDark ? '#60a5fa' : '#2F343F'
  const gridStroke = isDark ? '#262b38' : '#eceef2'
  const axisTick = { fontSize: 12, fill: isDark ? '#9aa3b5' : AXIS_TICK.fill }
  const dotBg = isDark ? '#171a23' : '#fff'
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [days, setDays] = useState(14)
  const [loading, setLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(true)
  const [error, setError] = useState('')
  const [liveTick, setLiveTick] = useState(0)

  // Refresh counters/charts whenever content, users, roles or traffic change
  // anywhere (this admin, another admin, or the public site).
  useLiveEvents(
    ['post.*', 'category.*', 'user.*', 'role.*', 'visit.created'],
    () => setLiveTick((n) => n + 1)
  )

  useEffect(() => {
    getStats()
      .then((data) => {
        setStats(data)
        setError('')
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'ড্যাশবোর্ড লোড করা যায়নি।'))
      .finally(() => setLoading(false))
  }, [liveTick])

  useEffect(() => {
    let cancelled = false
    if (liveTick === 0) setAnalyticsLoading(true)
    getAnalytics(days)
      .then((data) => {
        if (cancelled) return
        setAnalytics(data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'অ্যানালিটিক্স লোড করা যায়নি।')
        }
      })
      .finally(() => {
        if (!cancelled) setAnalyticsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [days, liveTick])

  if (loading) return <PageSkeleton />
  if (!stats) return <div className="flash flash-error">{error || 'ড্যাশবোর্ড লোড করা যায়নি।'}</div>

  const { recent } = stats
  const a = analytics ?? EMPTY_ANALYTICS
  const { summary } = a
  const hasTraffic = summary.totalViews > 0

  const trendRows = a.trend.map((point) => ({
    ...point,
    label: shortDate(point.date),
  }))

  const postRows: ChartRow[] = a.hotPosts.map((post) => ({
    label: truncate(post.title, 22),
    fullTitle: post.title,
    views: post.views,
    visitors: post.visitors,
  }))

  const locationRows: ChartRow[] = a.locations.map((loc) => {
    const label = locationLabel(loc)
    return {
      label: truncate(label, 20),
      fullTitle: label,
      views: loc.views,
      visitors: loc.visitors,
    }
  })

  const maxTopic = a.hotTopics[0]?.views || 1

  return (
    <>
      <header className="page-head">
        <h1>ড্যাশবোর্ড</h1>
        {can('posts.create') && (
          <Link className="btn btn-primary" to="/posts/new">
            + নতুন খবর
          </Link>
        )}
      </header>

      {error && <div className="flash flash-error">{error}</div>}

      <div className="dash-stats">
        <div className="stat-grid stat-grid-content">
          <StatCard icon={Newspaper} value={stats.stats.published} label="প্রকাশিত খবর" />
          <StatCard icon={FileText} value={stats.stats.draft} label="খসড়া" />
          <StatCard icon={Trash2} value={stats.stats.trash} label="ট্র্যাশ" />
          <StatCard icon={FolderTree} value={stats.stats.categories} label="ক্যাটাগরি" />
        </div>
        <div className="stat-grid stat-grid-traffic">
          <StatCard icon={UserRound} value={stats.stats.users} label="ব্যবহারকারী" />
          <StatCard icon={Users} value={summary.totalVisitors} label="মোট ভিজিটর" accent />
          <StatCard icon={TrendingUp} value={summary.totalViews} label="মোট পেজভিউ" accent />
          <StatCard icon={Activity} value={summary.todayVisitors} label="আজকের ভিজিটর" accent />
          <StatCard icon={Eye} value={summary.todayViews} label="আজকের পেজভিউ" accent />
        </div>
      </div>

      {/* Visitor trend */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>ভিজিটর ট্রেন্ড</h2>
            <p className="muted small" style={{ margin: 0 }}>
              দৈনিক পেজভিউ ও ইউনিক ভিজিটর — শেষ {bn(days)} দিনে {num(summary.rangeViews)} ভিউ,{' '}
              {num(summary.rangeVisitors)} ভিজিটর
            </p>
          </div>
          <div className="range-chips">
            {analyticsLoading && <span className="muted small">লোড হচ্ছে…</span>}
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                className={`chip${days === d ? ' is-active' : ''}`}
                onClick={() => setDays(d)}
                disabled={analyticsLoading}
              >
                {bn(d)} দিন
              </button>
            ))}
          </div>
        </div>
        {!hasTraffic ? (
          <div className="empty">
            এখনো কোনো ভিজিটর ডেটা নেই — সাইটে ভিজিট এলে এখানে ট্রেন্ড দেখা যাবে।
          </div>
        ) : (
          <>
            <div className="chart-legend" aria-hidden="true">
              <span className="chart-legend-item">
                <span className="chart-legend-swatch is-views" /> পেজভিউ
              </span>
              <span className="chart-legend-item">
                <span className="chart-legend-swatch is-visitors" /> ইউনিক ভিজিটর
              </span>
            </div>
            <div className="chart-box" style={{ height: 270 }}>
              <ResponsiveContainer width="100%" height="100%" debounce={80}>
                <AreaChart data={trendRows} margin={{ top: 8, right: 14, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#D12026" stopOpacity={0.34} />
                      <stop offset="55%" stopColor="#D12026" stopOpacity={0.12} />
                      <stop offset="100%" stopColor="#D12026" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="visitorsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={visitorStroke} stopOpacity={isDark ? 0.28 : 0.24} />
                      <stop offset="55%" stopColor={visitorStroke} stopOpacity={0.08} />
                      <stop offset="100%" stopColor={visitorStroke} stopOpacity={0.015} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 6" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={axisTick}
                    tickMargin={10}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={14}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={axisTick}
                    tickFormatter={(value) => num(Number(value))}
                    tickMargin={8}
                    tickLine={false}
                    axisLine={false}
                    width={44}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{
                      stroke: '#D12026',
                      strokeOpacity: 0.35,
                      strokeWidth: 1.5,
                      strokeDasharray: '4 4',
                    }}
                    wrapperStyle={{ outline: 'none' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="পেজভিউ"
                    stroke="#D12026"
                    strokeWidth={2.5}
                    fill="url(#viewsFill)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: dotBg, fill: '#D12026' }}
                    animationDuration={800}
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    name="ইউনিক ভিজিটর"
                    stroke={visitorStroke}
                    strokeWidth={2}
                    fill="url(#visitorsFill)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: dotBg, fill: visitorStroke }}
                    animationDuration={800}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>

      {/* Hot posts + hot topics */}
      <div className="two-col dash-split">
        <section className="panel">
          <div className="panel-head">
            <h2>গরম খবর</h2>
            <span className="muted small">সর্বাধিক পঠিত খবর ({bn(days)} দিন)</span>
          </div>
          {postRows.length === 0 ? (
            <div className="empty">এই সময়ে কোনো খবর পঠিত হয়নি।</div>
          ) : (
            <HorizontalBars
              rows={postRows}
              height={Math.max(190, postRows.length * 38 + 24)}
              isDark={isDark}
            />
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>জনপ্রিয় টপিক</h2>
            <span className="muted small">শীর্ষ ক্যাটাগরি</span>
          </div>
          {a.hotTopics.length === 0 ? (
            <div className="empty">এই সময়ে কোনো টপিক ভিজিট হয়নি।</div>
          ) : (
            <div className="topic-list">
              {a.hotTopics.map((topic, index) => (
                <div className="topic-row" key={topic.category}>
                  <div className="topic-line">
                    <span className="topic-rank">{bn(index + 1)}</span>
                    <span className="topic-name">{topic.category}</span>
                    <span className="topic-count">{num(topic.views)} ভিউ</span>
                  </div>
                  <div className="topic-bar">
                    <span style={{ width: `${Math.max(6, (topic.views / maxTopic) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Location-wise visitors */}
      <section className="panel">
        <div className="panel-head">
          <h2>এলাকাভিত্তিক ভিজিটর</h2>
          <span className="muted small">ভিজিটরের অবস্থান অনুযায়ী ({bn(days)} দিন)</span>
        </div>
        {locationRows.length === 0 ? (
          <div className="empty">এই সময়ে কোনো অবস্থানের ডেটা নেই।</div>
        ) : (
          <HorizontalBars
            rows={locationRows}
            height={Math.max(190, locationRows.length * 38 + 24)}
            color="#2F343F"
            isDark={isDark}
          />
        )}
      </section>

      {/* Recent updates (unchanged) */}
      <section className="panel">
        <h2>সাম্প্রতিক আপডেট</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>শিরোনাম</th>
                <th>অবস্থা</th>
                <th>আপডেট</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty">
                    এখনো কোনো খবর নেই — <Link to="/posts/new">প্রথম খবরটি যোগ করুন</Link>।
                  </td>
                </tr>
              )}
              {recent.map((row) => (
                <tr key={row.id}>
                  <td className="cell-title" data-label="শিরোনাম">{row.title}</td>
                  <td data-label="অবস্থা">
                    <span className={`badge badge-${row.status}`}>{STATUS_LABEL[row.status]}</span>
                  </td>
                  <td className="muted" data-label="আপডেট">{row.updatedAt}</td>
                  <td className="cell-actions">
                    {can('posts.edit') && <Link to={`/posts/${row.id}/edit`}>সম্পাদনা</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
