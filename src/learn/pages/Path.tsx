import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useActiveCourse, useLearn } from '../store'
import { flatLessons, nextStep, quizKey, stepDone, stepUnlocked } from '../lib/gamify'
import { BookOpen, Check, Crown, Lock, Sprout, Trophy } from 'lucide-react'
import { iconFor } from '../lib/icons'
import { plainText } from './RichText'
import { Card, CourseTile, IconTile, ProgressBar, Title } from '../components'
import { titleCase } from '../lib/titleCase'
import { clearJustDone, peekJustDone } from '../lib/justDone'

const COLOURS = ['green', 'blue', 'purple', 'orange', 'pink', 'teal'] as const

/** Curved lines joining each circle to the next, drawn from where the circles actually sit on screen */
function Connectors() {
  const ref = useRef<SVGSVGElement>(null)
  const [lines, setLines] = useState<{ d: string; done: boolean }[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })

  useLayoutEffect(() => {
    const host = ref.current?.parentElement
    if (!host) return
    const measure = () => {
      const h = host.getBoundingClientRect()
      const nodes = [...host.querySelectorAll<HTMLElement>('.node')]
      const pts = nodes.map((n) => {
        const r = n.getBoundingClientRect()
        return { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2, done: n.classList.contains('done') }
      })
      setSize({ w: h.width, h: h.height })
      setLines(
        pts.slice(1).map((b, i) => {
          const a = pts[i]
          const mid = (a.y + b.y) / 2
          return { d: `M${a.x} ${a.y} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`, done: a.done && b.done }
        }),
      )
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(host)
    window.addEventListener('resize', measure)
    // Circles pop and fonts load after the first paint, so measure again once things settle
    const later = setTimeout(measure, 1400)
    document.fonts?.ready.then(measure).catch(() => {})
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      clearTimeout(later)
    }
  }, [])

  return (
    <svg ref={ref} className="path-lines" width={size.w} height={size.h} aria-hidden>
      {lines.map((l, i) => (
        <path key={i} d={l.d} className={l.done ? 'done' : ''} />
      ))}
    </svg>
  )
}

// Horizontal offsets that make the lesson nodes snake down the page
const SNAKE = [0, 44, 70, 44, 0, -44, -70, -44]

export default function Path() {
  const course = useActiveCourse()
  const { progress } = useLearn()
  const navigate = useNavigate()
  // The step finished a moment ago gets a little celebration, and the one it opened pops in
  const [justDone] = useState(() => peekJustDone())
  useEffect(() => {
    const t = setTimeout(clearJustDone, 1500)
    return () => clearTimeout(t)
  }, [])
  // Pictures on the path are single colour line icons, so no picture can clash with the colour it sits on

  // Open the path at the next thing to do, sitting lower on screen so the steps just finished stay in view above it
  useEffect(() => {
    const t = setTimeout(() => {
      const el = document.querySelector('.node.current')
      if (!el) return
      const top = 0
      const nav = document.querySelector('.side')?.getBoundingClientRect()
      const bottom = nav && nav.top > window.innerHeight / 2 ? nav.top : window.innerHeight
      const r = el.getBoundingClientRect()
      const target = r.top + window.scrollY + r.height / 2 - (top + (bottom - top) * 0.68)
      window.scrollTo({ top: Math.max(0, target) })
    }, 60)
    return () => clearTimeout(t)
  }, [course?.id])

  if (!course) {
    return (
      <Card className="empty">
        <IconTile icon={Sprout} size="lg" />
        <h2>Nothing to Learn <em>Yet</em></h2>
        <p>Upload a PDF, type a topic or paste a link and Leap turns it into bite-sized lessons.</p>
        <Link to="/create" className="btn green">
          Create a course
        </Link>
      </Card>
    )
  }

  const next = nextStep(course, progress)
  const lessonIndex = new Map(flatLessons(course).map((l, i) => [l.id, i]))

  return (
    <div className="path-page">
      <h1 className="path-title">
        <CourseTile course={course} size="lg" />
        <span><Title text={titleCase(course.title)} /></span>
      </h1>
      {course.lang && (
        <Link to="/phrasebook" state={{ from: '/path' }} className="btn ghost path-phrases">
          <BookOpen size={20} strokeWidth={2} aria-hidden /> All phrases
        </Link>
      )}

      {course.units.map((unit, ui) => {
        const colour = COLOURS[ui % COLOURS.length]
        const UnitIcon = iconFor(unit.title.replace(/^unit \d+:?\s*/i, ''), unit.emoji, ui, unit.description)
        const done = unit.lessons.filter((l) => progress[l.id]?.completions).length
        const quizId = quizKey(unit.id)
        const quizStep = { kind: 'quiz' as const, id: quizId, unitIndex: ui }
        const quizDone = stepDone(course, quizStep, progress)
        const quizOpen = stepUnlocked(course, quizId, progress)
        const unitLocked = !!unit.lessons[0] && !stepUnlocked(course, unit.lessons[0].id, progress)
        const steps = unit.lessons.length + 1
        const stepsDone = done + (quizDone ? 1 : 0)
        return (
          <section key={unit.id} className="unit">
            <div className={`unit-banner ${colour}`}>
              <div className="unit-banner-top">
                <span className="unit-icon" aria-hidden>
                  <UnitIcon size={34} strokeWidth={2.25} />
                </span>
                <div className="unit-banner-text">
                  <h2><Title text={titleCase(unit.title)} /></h2>
                  <p>{plainText(unit.description)}</p>
                </div>
              </div>
              {done > 0 && (
                <div className="unit-progress">
                  <ProgressBar value={stepsDone / steps} color="gold" height={10} label={`${unit.title} progress`} />
                  <span>
                    {done}/{unit.lessons.length}
                  </span>
                </div>
              )}
              {unitLocked && (
                <button className="jump-btn" onClick={() => navigate(`/jump/${unit.id}`)}>
                  Jump here
                </button>
              )}
            </div>
            <div className="nodes">
              <Connectors />
              {unit.lessons.map((lesson) => {
                const i = lessonIndex.get(lesson.id) ?? 0
                const p = progress[lesson.id]
                const unlocked = stepUnlocked(course, lesson.id, progress)
                const current = next?.id === lesson.id
                const state = p?.completions ? 'done' : current ? 'current' : unlocked ? 'open' : 'locked'
                return (
                  <div key={lesson.id} className="node-wrap" style={{ transform: `translateX(${SNAKE[i % SNAKE.length]}px)` }}>
                    {current && <div className="start-bubble">Start</div>}
                    <button
                      className={`node ${state} ${colour} ${justDone === lesson.id ? 'just-done' : ''} ${current && justDone ? 'just-unlocked' : ''}`}
                      disabled={!unlocked}
                      onClick={() => navigate(`/lesson/${lesson.id}`)}
                      aria-label={`${lesson.title}${state === 'locked' ? ' (locked)' : ''}`}
                    >
                      {state === 'done' ? (
                        p!.bestAccuracy >= 1 && !p!.skipped ? <Crown size={38} strokeWidth={2.25} aria-hidden /> : <Check size={42} strokeWidth={3} aria-hidden />
                      ) : state === 'locked' ? (
                        <Lock size={30} strokeWidth={2.25} aria-hidden />
                      ) : (
                        (() => {
                          const LessonIcon = iconFor(lesson.title, lesson.emoji, i)
                          return <LessonIcon size={40} strokeWidth={2.25} aria-hidden />
                        })()
                      )}
                    </button>
                    <div className="node-label">{titleCase(lesson.title)}</div>
                  </div>
                )
              })}
              <div className="node-wrap quiz-wrap">
                {next?.id === quizId && <div className="start-bubble">Quiz</div>}
                <button
                  className={`node quiz ${quizDone ? 'done' : next?.id === quizId ? 'current' : quizOpen ? 'open' : 'locked'} ${colour} ${justDone === quizId ? 'just-done' : ''} ${next?.id === quizId && justDone ? 'just-unlocked' : ''}`}
                  disabled={!quizOpen}
                  onClick={() => navigate(`/quiz/${unit.id}`)}
                  aria-label={`${unit.title} quiz${quizOpen ? '' : ' (locked)'}`}
                >
                  {quizOpen || quizDone ? <Trophy size={36} strokeWidth={2.25} aria-hidden /> : <Lock size={30} strokeWidth={2.25} aria-hidden />}
                </button>
                <div className="node-label">Unit Quiz</div>
              </div>
            </div>
          </section>
        )
      })}
      {!next && (
        <div className="path-end">
          <strong>Course Complete</strong>
          <button className="btn green wide" onClick={() => navigate(`/extend/${course.id}`)}>
            Add more lessons
          </button>
        </div>
      )}
    </div>
  )
}
