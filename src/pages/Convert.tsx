import { useState } from 'react'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { convertAll, DENSITY, isVolume, nice, OVEN, panFactor, UNIT_LABEL, type Unit } from '../lib/convert'
import { useSettings } from '../lib/hooks'
import { save } from '../lib/repo'
import type { Settings } from '../lib/types'

const UNITS: Unit[] = ['tsp', 'tbsp', 'cup', 'floz', 'ml', 'l', 'g', 'kg', 'oz', 'lb']
const SIZES = [6, 7, 8, 9, 10, 12]
const BASE = import.meta.env.BASE_URL

function parseAmount(v: string) {
  // Accepts 1.5, 1 1/2, 3/4, ½, 1½
  const map: Record<string, string> = { '½': ' 1/2', '⅓': ' 1/3', '⅔': ' 2/3', '¼': ' 1/4', '¾': ' 3/4', '⅛': ' 1/8' }
  const s = v.replace(/[½⅓⅔¼¾⅛]/g, (c) => map[c]).trim()
  let total = 0
  for (const part of s.split(/\s+/)) {
    if (!part) continue
    const m = part.match(/^(\d+)\/(\d+)$/)
    if (m) total += Number(m[1]) / Number(m[2])
    else if (!isNaN(Number(part))) total += Number(part)
    else return NaN
  }
  return total
}

export function Convert() {
  const settings = useSettings()
  const toast = useToast()
  const [amount, setAmount] = useState('1')
  const [from, setFrom] = useState<Unit>('cup')
  const [ing, setIng] = useState('All-purpose flour')
  const [recipeSize, setRecipeSize] = useState(9)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [rows, setRows] = useState<Settings['custom_conversions'] | null>(null)

  const n = parseAmount(amount)
  const density = DENSITY.find((d) => d.name === ing)?.gPerCup ?? null
  const results = isNaN(n) ? [] : convertAll(n, from, density)
  const mine = rows ?? settings.custom_conversions ?? []

  async function saveMine() {
    await save<Settings>('settings', { ...settings, custom_conversions: (rows ?? []).filter((r) => r.label.trim() || r.value.trim()) })
    setEditing(false)
    setRows(null)
    toast({ text: 'Conversions saved' })
  }

  return (
    <div className="page page-narrow stack">
      <header className="page-head" style={{ marginBottom: 0 }}>
        <h1 className="title">Convert</h1>
      </header>

      {/* Calculator */}
      <section className="card stack" aria-labelledby="calc">
        <h2 id="calc" className="section-title">Calculator</h2>
        <div className="field">
          <label htmlFor="amt">Amount</label>
          <input id="amt" className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 1½ or 0.25" style={{ fontSize: 24, fontWeight: 700 }} />
        </div>
        <div className="field">
          <span className="flabel">From</span>
          <div className="pills" style={{ gap: 8 }}>
            {UNITS.map((u) => (
              <button key={u} type="button" className="pill soft" style={{ minHeight: 46, padding: '0 16px' }} aria-pressed={from === u} onClick={() => setFrom(u)}>
                {UNIT_LABEL[u]}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="ing">Ingredient (for cups ↔ grams)</label>
          <select id="ing" className="select" value={ing} onChange={(e) => setIng(e.target.value)}>
            <option value="">None: same type of unit only</option>
            {DENSITY.map((d) => (
              <option key={d.name} value={d.name}>{d.name}</option>
            ))}
          </select>
        </div>
        {isNaN(n) ? (
          <p className="owing" style={{ margin: 0 }}>Type a number like 2, 1.5, 1 1/2 or ¾.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
            {results.map((r) => (
              <div key={r.unit} className="total-box" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{nice(r.value, r.unit)}</div>
                <div className="small muted">{UNIT_LABEL[r.unit]}</div>
              </div>
            ))}
          </div>
        )}
        {!density && <p className="small muted" style={{ margin: 0 }}>Choose an ingredient to convert between {isVolume(from) ? 'cups and grams' : 'grams and cups'}.</p>}
      </section>

      {/* Her own notes */}
      <section className="card stack" aria-labelledby="mine">
        <div className="row between">
          <h2 id="mine" className="section-title">My conversions</h2>
          {!editing && (
            <button className="btn btn-ghost" onClick={() => { setRows(settings.custom_conversions ?? []); setEditing(true) }}>
              <Icon name="edit" size={18} /> Edit
            </button>
          )}
        </div>
        {editing ? (
          <>
            {mine.map((r, i) => (
              <div key={i} className="row" style={{ gap: 8 }}>
                <input className="input" aria-label="Amount and item" value={r.label} placeholder="½ lb Cherries" onChange={(e) => setRows(mine.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                <input className="input" aria-label="Equals" value={r.value} placeholder="0.227 kg" onChange={(e) => setRows(mine.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <button className="icon-btn" aria-label="Remove" onClick={() => setRows(mine.filter((_, j) => j !== i))}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
            ))}
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => setRows([...mine, { label: '', value: '' }])}>+ Add line</button>
              <button className="btn btn-primary" onClick={() => void saveMine()}>Save</button>
              <button className="btn btn-ghost" onClick={() => { setEditing(false); setRows(null) }}>Cancel</button>
            </div>
          </>
        ) : mine.length ? (
          <div>
            {mine.map((r, i) => (
              <div key={i} className="kv" style={{ fontSize: 18, padding: '6px 0', borderBottom: '1px solid var(--cream)' }}>
                <span>{r.label}</span>
                <strong>{r.value}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>Add the conversions you use most.</p>
        )}
        <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => setPhotoOpen(true)}>
          View the handwritten note
        </button>
      </section>

      {/* Quick reference */}
      <section className="card" aria-labelledby="ref">
        <h2 id="ref" className="section-title" style={{ marginBottom: 10 }}>Quick reference</h2>
        {[
          ['3 tsp', '1 tbsp'],
          ['16 tbsp', '1 cup'],
          ['1 cup', '8 fl oz · 237 ml'],
          ['1 stick butter', '½ cup · 113 g · 4 oz'],
          ['1 lb', '16 oz · 454 g'],
          ['½ lb', '8 oz · 227 g (0.227 kg)'],
          ['1 kg', '2.2 lb · 1,000 g'],
          ['1 oz', '28 g'],
          ['1 egg (large)', 'about 50 g without shell'],
        ].map(([a, b]) => (
          <div key={a} className="kv" style={{ padding: '6px 0', borderBottom: '1px solid var(--cream)' }}>
            <span>{a}</span>
            <strong>{b}</strong>
          </div>
        ))}
      </section>

      {/* Cups to grams */}
      <section className="card" aria-labelledby="cups">
        <h2 id="cups" className="section-title" style={{ marginBottom: 10 }}>Cups to grams</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 16 }}>
            <thead>
              <tr style={{ textAlign: 'right', color: 'var(--ink-2)' }}>
                <th style={{ textAlign: 'left', padding: '6px 4px' }}>Ingredient</th>
                <th style={{ padding: '6px 4px' }}>1 cup</th>
                <th style={{ padding: '6px 4px' }}>½ cup</th>
                <th style={{ padding: '6px 4px' }}>⅓ cup</th>
                <th style={{ padding: '6px 4px' }}>¼ cup</th>
              </tr>
            </thead>
            <tbody>
              {DENSITY.map((d) => (
                <tr key={d.name} style={{ borderTop: '1px solid var(--cream)', textAlign: 'right' }}>
                  <td style={{ textAlign: 'left', padding: '8px 4px' }}>{d.name}</td>
                  <td style={{ padding: '8px 4px', fontWeight: 600 }}>{d.gPerCup} g</td>
                  <td style={{ padding: '8px 4px' }}>{Math.round(d.gPerCup / 2)} g</td>
                  <td style={{ padding: '8px 4px' }}>{Math.round(d.gPerCup / 3)} g</td>
                  <td style={{ padding: '8px 4px' }}>{Math.round(d.gPerCup / 4)} g</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pan sizes */}
      <section className="card stack" aria-labelledby="pans">
        <h2 id="pans" className="section-title">Change cake size</h2>
        <p className="small muted" style={{ margin: 0 }}>Round pans, same depth. Multiply every ingredient by the number shown.</p>
        <div className="field">
          <span className="flabel">The recipe is for a</span>
          <div className="pills" style={{ gap: 8 }}>
            {SIZES.map((s) => (
              <button key={s} type="button" className="pill soft" style={{ minHeight: 46 }} aria-pressed={recipeSize === s} onClick={() => setRecipeSize(s)}>
                {s}"
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 10 }}>
          {SIZES.filter((s) => s !== recipeSize).map((s) => (
            <div key={s} className="total-box" style={{ padding: '12px 14px' }}>
              <div className="small muted">To make {s}"</div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>× {panFactor(recipeSize, s).toFixed(2)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Oven */}
      <section className="card" aria-labelledby="oven">
        <h2 id="oven" className="section-title" style={{ marginBottom: 10 }}>Oven temperatures</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 16 }}>
          <thead>
            <tr style={{ color: 'var(--ink-2)', textAlign: 'left' }}>
              <th style={{ padding: '6px 4px' }}>Heat</th>
              <th style={{ padding: '6px 4px' }}>°F</th>
              <th style={{ padding: '6px 4px' }}>°C</th>
              <th style={{ padding: '6px 4px' }}>Gas</th>
            </tr>
          </thead>
          <tbody>
            {OVEN.map((o) => (
              <tr key={o.label} style={{ borderTop: '1px solid var(--cream)' }}>
                <td style={{ padding: '8px 4px' }}>{o.label}</td>
                <td style={{ padding: '8px 4px', fontWeight: 600 }}>{o.f}</td>
                <td style={{ padding: '8px 4px' }}>{o.c}</td>
                <td style={{ padding: '8px 4px' }}>{o.gas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {photoOpen && (
        <div className="sheet-backdrop" onClick={() => setPhotoOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Handwritten conversions" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 900 }}>
            <h2 className="section-title">Handwritten note</h2>
            <img src={`${BASE}fruit-conversions.jpg`} alt="Handwritten note: ½ lb cherries 0.227 kg, 1½ lb raisins 0.680 or 0.340, ½ lb prunes 0.227 kg, ½ lb currants 0.227 kg" style={{ width: '100%', borderRadius: 12 }} />
            <button className="btn btn-block" onClick={() => setPhotoOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
