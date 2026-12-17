import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, errorMessage } from '../../api/client'
import type { DailyUsage, UsageCount, UsageReport } from '../../api/types'
import { PageTitle } from '../../components/common'

const PRESETS = [
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
  { days: 0, label: 'Tudo' },
]
const TOP_ACTIONS = 10

const fmt = (n: number) => n.toLocaleString('pt-BR')
const pct = (n: number, total: number) => (total ? `${((n / total) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%` : '—')
/** yyyy-mm-dd no fuso local (toISOString usaria UTC e trocaria o dia à noite). */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const parseDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`)
const shortDay = (iso: string) => parseDay(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

function daysAgo(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days + 1)
  return isoDay(d)
}

/** Todos os dias do período, com zero onde não houve interação, para o eixo não pular dias. */
function fillDays(days: DailyUsage[], from: string, until: string): DailyUsage[] {
  const first = from || days[0]?.day.slice(0, 10)
  const last = until || days[days.length - 1]?.day.slice(0, 10)
  if (!first || !last) return []
  const byDay = new Map(days.map((d) => [d.day.slice(0, 10), d]))
  const result: DailyUsage[] = []
  for (const d = parseDay(first); d <= parseDay(last); d.setDate(d.getDate() + 1))
    result.push(byDay.get(isoDay(d)) ?? { day: isoDay(d), interactions: 0, users: 0 })
  return result
}

/** Barras horizontais de uma série: o nome na linha, o número na ponta e o resto no tooltip (e na tabela). */
function BarList({ items, total, label, selected, onSelect }: {
  items: UsageCount[]
  total: number
  label: (item: UsageCount) => string
  selected?: string | null
  onSelect?: (item: UsageCount) => void
}) {
  const max = Math.max(1, ...items.map((i) => i.interactions))
  if (!items.length) return <p className="muted">Nenhuma interação no período.</p>
  return (
    <ul className="bar-list">
      {items.map((item) => {
        const name = label(item)
        const content = (
          <>
            <span className="bar-name">{name}</span>
            <span className="bar-track">
              <span className="bar" style={{ width: `calc((100% - 4rem) * ${item.interactions / max})` }} />
              <span className="bar-value">{fmt(item.interactions)}</span>
            </span>
            <span className="chart-tip" role="tooltip">
              <strong>{fmt(item.interactions)}</strong> interações ({pct(item.interactions, total)})
              <br />
              {fmt(item.users)} usuários · {fmt(item.sessions)} sessões
            </span>
          </>
        )
        return (
          <li key={name}>
            {onSelect ? (
              <button type="button" className="bar-row" aria-pressed={selected === item.screen} onClick={() => onSelect(item)}>{content}</button>
            ) : (
              <div className="bar-row" tabIndex={0}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Colunas por dia; o dia e os números aparecem ao passar o mouse ou navegar pelas colunas com o teclado. */
function DayColumns({ days }: { days: DailyUsage[] }) {
  if (!days.length) return <p className="muted">Nenhuma interação no período.</p>
  return (
    <div className="day-chart">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={days} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickFormatter={shortDay} tickLine={false} minTickGap={16} />
          <YAxis allowDecimals={false} tickFormatter={fmt} tickLine={false} axisLine={false} width={40} />
          <Tooltip
            content={({ active, payload }) => {
              const day = payload?.[0]?.payload as DailyUsage | undefined
              if (!active || !day) return null
              return (
                <div className="chart-tip">
                  <strong>{fmt(day.interactions)}</strong> interações
                  <br />
                  {parseDay(day.day).toLocaleDateString('pt-BR')} · {fmt(day.users)} usuários
                </div>
              )
            }}
          />
          <Bar dataKey="interactions" name="Interações" maxBarSize={24} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Uso do sistema (só administradores): telas e funções mais usadas, a partir do log INTERACTIONS. */
export function UsagePage() {
  const [from, setFrom] = useState(daysAgo(30))
  const [until, setUntil] = useState(isoDay(new Date()))
  const [studentsOnly, setStudentsOnly] = useState(false)
  const [report, setReport] = useState<UsageReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [screen, setScreen] = useState<string | null>(null)

  useEffect(() => {
    const query = new URLSearchParams({ studentsOnly: String(studentsOnly) })
    if (from) query.set('from', from)
    if (until) query.set('until', until)
    let current = true
    setLoading(true)
    api<UsageReport>(`/usage?${query}`)
      .then((r) => {
        if (!current) return
        setReport(r)
        setError(null)
      })
      .catch((e) => {
        if (current) setError(errorMessage(e, 'Não foi possível carregar o uso do sistema.'))
      })
      .finally(() => {
        if (current) setLoading(false)
      })
    return () => {
      current = false
    }
  }, [from, until, studentsOnly])

  const preset = PRESETS.find((p) => (p.days ? from === daysAgo(p.days) && until === isoDay(new Date()) : !from && !until))
  const days = useMemo(() => (report ? fillDays(report.days, from, until) : []), [report, from, until])
  const actions = report?.actions.filter((a) => screen == null || a.screen === screen) ?? []
  const total = report?.interactions ?? 0

  function choose(count: number) {
    setFrom(count ? daysAgo(count) : '')
    setUntil(count ? isoDay(new Date()) : '')
  }

  return (
    <main className="usage">
      <PageTitle>Uso do sistema</PageTitle>

      <div className="row usage-filters">
        {PRESETS.map((p) => (
          <button key={p.days} type="button" aria-pressed={preset === p} onClick={() => choose(p.days)}>{p.label}</button>
        ))}
        <label className="inline">De <input type="date" value={from} max={until || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="inline">Até <input type="date" value={until} min={from || undefined} onChange={(e) => setUntil(e.target.value)} /></label>
        <label className="inline"><input type="checkbox" checked={studentsOnly} onChange={(e) => setStudentsOnly(e.target.checked)} /> Só alunos</label>
      </div>

      {error && <p className="notice error">{error}</p>}
      {!report && loading && <p className="notice">Carregando…</p>}

      {report && (
        <div className={loading ? 'usage-body refreshing' : 'usage-body'}>
          <div className="stat-tiles">
            <div className="stat"><span>Interações</span><strong>{fmt(total)}</strong></div>
            <div className="stat"><span>Usuários</span><strong>{fmt(report.users)}</strong></div>
            <div className="stat"><span>Sessões</span><strong>{fmt(report.sessions)}</strong></div>
            <div className="stat">
              <span>Interações por sessão</span>
              <strong>{report.sessions ? (total / report.sessions).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—'}</strong>
            </div>
          </div>

          <div className="usage-grid">
            <section className="card">
              <h2>Telas mais usadas</h2>
              <p className="muted">Clique numa tela para ver as funções dela.</p>
              <BarList
                items={report.screens}
                total={total}
                label={(s) => s.screen}
                selected={screen}
                onSelect={(s) => setScreen(screen === s.screen ? null : s.screen)}
              />
            </section>
            <section className="card">
              <h2>{screen ? `Funções de ${screen}` : `Funções mais usadas (${TOP_ACTIONS} primeiras)`}</h2>
              {screen && <button type="button" className="link" onClick={() => setScreen(null)}>Ver todas as telas</button>}
              <BarList
                items={screen ? actions : actions.slice(0, TOP_ACTIONS)}
                total={total}
                label={(a) => (screen ? a.action ?? '' : `${a.screen} › ${a.action}`)}
              />
            </section>
          </div>

          <section className="card">
            <h2>Interações por dia</h2>
            <DayColumns days={days} />
          </section>

          <section className="card">
            <h2>Telas</h2>
            <table className="data-table">
              <thead>
                <tr><th>Tela</th><th className="num">Interações</th><th className="num">% do total</th><th className="num">Usuários</th><th className="num">Sessões</th></tr>
              </thead>
              <tbody>
                {report.screens.map((s) => (
                  <tr key={s.screen} className={s.screen === screen ? 'selected' : undefined}>
                    <td>{s.screen}</td><td className="num">{fmt(s.interactions)}</td><td className="num">{pct(s.interactions, total)}</td><td className="num">{fmt(s.users)}</td><td className="num">{fmt(s.sessions)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card">
            <h2>{screen ? `Funções de ${screen}` : 'Funções'}</h2>
            <table className="data-table">
              <thead>
                <tr><th>Tela</th><th>Função</th><th className="num">Interações</th><th className="num">% do total</th><th className="num">Usuários</th><th className="num">Sessões</th></tr>
              </thead>
              <tbody>
                {actions.map((a) => (
                  <tr key={`${a.screen}|${a.action}`}>
                    <td>{a.screen}</td><td>{a.action}</td><td className="num">{fmt(a.interactions)}</td><td className="num">{pct(a.interactions, total)}</td><td className="num">{fmt(a.users)}</td><td className="num">{fmt(a.sessions)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </main>
  )
}
