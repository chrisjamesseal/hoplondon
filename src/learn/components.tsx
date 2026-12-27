import { Check, CircleAlert, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { flagOf } from './lib/flag'
import { iconFor } from './lib/icons'
import type { Course } from './types'

export function ProgressBar({ value, color = 'green', height = 16, label }: { value: number; color?: 'green' | 'gold' | 'blue' | 'red' | 'amber'; height?: number; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <div className="pbar" style={{ height }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`pbar-fill ${color}`} style={{ width: `${pct}%` }}>
        {pct > 6 && <span className="pbar-shine" />}
      </div>
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>
}

/** A heading whose last word turns italic */
export function Title({ text }: { text: string }) {
  const at = text.trim().lastIndexOf(' ')
  return at < 0 ? text : <>{text.slice(0, at)} <em>{text.slice(at + 1)}</em></>
}

export function Confetti() {
  const colours = ['#eed8fe', '#ffffeb', '#f2c55c', '#cfe0d2']
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 60 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colours[i % colours.length],
            animationDelay: `${(i % 12) * 0.08}s`,
            animationDuration: `${2.2 + (i % 5) * 0.3}s`,
            transform: `rotate(${i * 29}deg)`,
          }}
        />
      ))}
    </div>
  )
}

/** A number that ticks up to its value, instantly when motion is reduced */
export function CountUp({ value, from = 0, ms = 700 }: { value: number; from?: number; ms?: number }) {
  const [shown, setShown] = useState(from)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || from === value) return setShown(value)
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      setShown(Math.round(from + (value - from) * (1 - Math.pow(1 - t, 3))))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, from, ms])
  return <b className="count-up">{shown}</b>
}

const TILE_ICON = { sm: 20, md: 24, lg: 34, xl: 46 }

/** Every standalone icon sits in one of these, so they all share a size, a line weight and a base */
export function IconTile({ icon: Icon, size = 'md', className = '' }: { icon: LucideIcon; size?: keyof typeof TILE_ICON; className?: string }) {
  return (
    <span className={`itile ${size} ${className}`} aria-hidden>
      <Icon size={TILE_ICON[size]} strokeWidth={2} />
    </span>
  )
}

/** A language's flag in the same tile as the icons. Flags are the one place Leap uses emoji */
export function FlagTile({ flag, size = 'md', className = '' }: { flag: string; size?: keyof typeof TILE_ICON; className?: string }) {
  return (
    <span className={`itile flag ${size} ${className}`} aria-hidden>
      <span>{flag}</span>
    </span>
  )
}

/** A course's picture: a line icon, or the flag for a language course */
export function CourseTile({ course, size = 'md' }: { course: Course; size?: keyof typeof TILE_ICON }) {
  const flag = flagOf(course)
  return flag ? <FlagTile flag={flag} size={size} /> : <IconTile icon={iconFor(course.title, course.emoji, 0, course.summary)} size={size} />
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div className="error" role="alert">
      <CircleAlert size={20} strokeWidth={2} aria-hidden />
      <span>{children}</span>
    </div>
  )
}

export function CopyLabel({ done }: { done: boolean }) {
  return done ? (
    <>
      <Check size={20} strokeWidth={2} aria-hidden /> Copied
    </>
  ) : (
    <>Copy prompt</>
  )
}

/** One row in a list of things you can do: icon, label, a short hint. Wrap it in a button or link */
export function ActionRow({ icon, label, hint }: { icon: LucideIcon; label: string; hint?: string }) {
  return (
    <>
      <IconTile icon={icon} size="sm" />
      <span className="action-text">
        <strong>{label}</strong>
        {hint && <span>{hint}</span>}
      </span>
    </>
  )
}
