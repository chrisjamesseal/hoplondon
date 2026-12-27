import { useState } from 'react'
import { Archive, ArrowLeftRight, BookOpen, Check, ChevronRight, Flame, Lightbulb, ListChecks, Map as MapIcon, Minus, PenLine, Plus, Snowflake, Sprout, Target, TrendingUp } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useActiveCourse, useLearn } from '../store'
import { courseProgress, dayKey, stepsBeforeUnit, stepsThroughLesson, flatLessons, lessonsOn, liveStreak, nextStep } from '../lib/gamify'
import { iconFor } from '../lib/icons'
import { plainText } from './RichText'
import { ActionRow, Card, CourseTile, IconTile, ProgressBar, Title } from '../components'
import { costText } from '../lib/cost'
import { questProgress, questsFor, questKey, QUEST_BONUS_XP } from '../lib/quests'
import { splitUnitTitle, titleCase } from '../lib/titleCase'

export default function Home() {
  const course = useActiveCourse()
  const { courses, progress, lessonsByDay, xpByDay, dailyLessons, archived, archiveCourse, weak, freezes, reviewDay, daily, claimed, claimQuest } = useLearn()
  const navigate = useNavigate()
  const markStepsDone = useLearn((s) => s.markStepsDone)
  const [catchUp, setCatchUp] = useState<number | null>(null)
  const [byUnit, setByUnit] = useState(true)
  const streak = liveStreak(useLearn((s) => s.streak), useLearn((s) => s.lastActiveDay), dayKey())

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

  const cp = courseProgress(course, progress)
  const step = nextStep(course, progress)
  const isArchived = (archived ?? []).includes(course.id)
  const today = lessonsOn(dayKey(), lessonsByDay, progress)
  const day = dayKey()
  const quests = questsFor(day)
  const qIn = { day, lessons: today, xp: xpByDay[day] ?? 0, reviewDay, daily }
  const reviewReady = courses.some((c) => flatLessons(c).some((l) => progress[l.id]?.completions))
  // Once a lesson is done today, the daily review waits in a bar above the menu until it is done
  const showReview = reviewReady && today >= 1 && reviewDay !== day
  const allClaimed = (claimed ?? []).includes(questKey(day, 'all'))
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const k = dayKey(d)
    return { k, label: d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 1), on: lessonsOn(k, lessonsByDay, progress) > 0 || (xpByDay[k] ?? 0) > 0, today: i === 6 }
  })

  return (
    <div className={`home-page ${showReview ? 'has-review-bar' : ''}`}>
      <Card className="course-card">
        <div className="course-card-top">
          {course.lang && (
            <Link to="/phrasebook" className="corner-btn" aria-label="Phrasebook">
              <BookOpen size={22} strokeWidth={2.25} aria-hidden />
            </Link>
          )}
          {!course.lang && course.cost ? (
            <span className="card-cost" aria-label={`Writing this course cost about ${costText(course.cost)}`}>
              {costText(course.cost)}
            </span>
          ) : null}
          <CourseTile course={course} />
          <div>
            <h1><Title text={titleCase(course.title)} /></h1>
            {course.summary && <p className="muted">{course.summary}</p>}
          </div>
        </div>
        <div className="row-between small">
          <span>Course Progress</span>
          <strong>
            {cp.done}/{cp.total} lessons · {Math.round(cp.ratio * 100)}%
          </strong>
        </div>
        <ProgressBar value={cp.ratio} label="Course progress" />
        {step && (
          <div className="continue-row">
            <button className="btn green today-go" onClick={() => navigate(step.kind === 'lesson' ? `/lesson/${step.id}` : `/quiz/${course.units[step.unitIndex].id}`)}>
              Continue course
            </button>
            <Link to="/courses" className="btn ghost switch-course" aria-label="Switch course" title="Switch course">
              <ArrowLeftRight size={22} strokeWidth={2.5} aria-hidden />
            </Link>
          </div>
        )}
        {step ? null : (
          <div className="complete-box">
            <strong>Course Complete!</strong>
            <span className="muted small">You finished every lesson and quiz.</span>
            <button className="btn green wide" onClick={() => navigate(`/extend/${course.id}`)}>
              <Plus size={20} strokeWidth={2} aria-hidden /> Add more lessons
            </button>
            <Link to="/create/topic" className="btn ghost wide">
              <Lightbulb size={20} strokeWidth={2} aria-hidden /> Find a new topic
            </Link>
            <button className="btn ghost wide" onClick={() => navigate('/practice')}>
              <Target size={20} strokeWidth={2} aria-hidden /> Practise
            </button>
          </div>
        )}
      </Card>

      <Card className="streak-week">
        <div className="row-between small">
          <span className="with-icon">
            <Flame size={20} strokeWidth={2} aria-hidden /> {streak} day streak
            <span className="freeze-chip with-icon" title="Each freeze covers one missed day">
              <Snowflake size={16} strokeWidth={2} aria-hidden />
              <span className="sr-only">Streak freezes </span>
              {freezes ?? 0}
            </span>
          </span>
          <span className="muted">Last 7 days</span>
        </div>
        <ol className="sw-days" aria-label="Days you learned this week">
          {days.map((d) => (
            <li key={d.k} className={`sw-day ${d.on ? 'on' : ''} ${d.today ? 'today' : ''}`}>
              <span className="sw-dot" aria-hidden>
                {d.on && <Flame size={18} strokeWidth={2} />}
              </span>
              <span className="sw-label">{d.label}</span>
              <span className="sr-only">{d.on ? 'Learned' : 'No lesson'}</span>
            </li>
          ))}
        </ol>
        {weak?.length > 0 && cp.done > 0 && (
          <Link to="/practice" className="btn ghost wide weak-btn">
            <Target size={20} strokeWidth={2} aria-hidden /> Practise {weak.length} weak {weak.length === 1 ? 'spot' : 'spots'}
          </Link>
        )}
      </Card>

      <Card className="quests-card">
        <h2>Daily <em>Quests</em></h2>
        <div className="row-between small">
          <span>Daily Goal</span>
          <strong>
            {Math.min(today, dailyLessons)}/{dailyLessons} {dailyLessons === 1 ? 'lesson' : 'lessons'}
          </strong>
        </div>
        <ProgressBar value={today / dailyLessons} color="gold" height={12} label="Daily goal" />
        <ul className="quests" aria-label="Daily quests">
          {quests.map((q) => {
            const have = questProgress(q, qIn)
            const done = have >= q.target
            const taken = (claimed ?? []).includes(questKey(day, q.id))
            return (
              <li key={q.id} className={`quest ${done ? 'done' : ''}`}>
                <IconTile icon={q.icon} size="sm" />
                <div className="quest-main">
                  <span>{q.label}</span>
                  <ProgressBar value={have / q.target} color={done ? 'green' : 'gold'} height={8} label={q.label} />
                </div>
                {done && !taken ? (
                  <button className="btn gold quest-claim" onClick={() => claimQuest(q.id)}>
                    +{QUEST_BONUS_XP} XP
                  </button>
                ) : (
                  <span className="quest-count">{taken ? <Check size={20} strokeWidth={2.5} aria-label="Done" /> : `${have}/${q.target}`}</span>
                )}
              </li>
            )
          })}
        </ul>
        {allClaimed && <p className="tiny good with-icon"><Snowflake size={16} strokeWidth={2} aria-hidden /> All quests done. Streak freeze earned</p>}
      </Card>

      <h2 className="section-title">Your <em>Units</em></h2>
      {course.units.map((unit, ui) => {
        const done = unit.lessons.filter((l) => progress[l.id]?.completions).length
        const { label, name } = splitUnitTitle(unit.title)
        return (
          <Link key={unit.id} to="/path" className={`card unit-row ${done === unit.lessons.length ? 'complete' : ''}`}>
            <IconTile icon={iconFor(name, unit.emoji, ui, unit.description)} />
            <div className="unit-row-main">
              <div className="unit-row-head">
                {label ? <span className="unit-pill">{label}</span> : <span />}
                <span className="unit-row-count">
                  {done}/{unit.lessons.length}
                </span>
              </div>
              <strong>{name}</strong>
              <span className="muted small">{plainText(unit.description)}</span>
              <ProgressBar value={done / unit.lessons.length} color="gold" height={10} label={`${unit.title} progress`} />
            </div>
          </Link>
        )
      })}
      <Link to="/path" className="btn blue wide open-path">
        <MapIcon size={20} strokeWidth={2} aria-hidden /> Open lesson path
      </Link>
      <h2 className="section-title">Manage <em>Course</em></h2>
      <div className="action-list">
        <button
          className="action-row"
          onClick={() => (setByUnit(true), setCatchUp(Math.min(course.units.length, Math.max(1, (nextStep(course, progress)?.unitIndex ?? 0) + 1))))}
        >
          <ActionRow icon={ListChecks} label="Set my progress" hint="Skip what you already know" />
          <ChevronRight size={20} strokeWidth={2} aria-hidden />
        </button>
        {step && (
          <Link to={`/extend/${course.id}`} className="action-row">
            <ActionRow icon={TrendingUp} label="Add a harder level" hint="For when it feels too easy" />
            <ChevronRight size={20} strokeWidth={2} aria-hidden />
          </Link>
        )}
        <Link to="/courses" className="action-row">
          <ActionRow icon={ArrowLeftRight} label="Change course" hint="Pick another one to learn" />
          <ChevronRight size={20} strokeWidth={2} aria-hidden />
        </Link>
      </div>
      <div className="quiet-actions">
        <Link to={`/rewrite/${course.id}`} className="quiet-btn">
          <PenLine size={18} strokeWidth={2} aria-hidden /> Rewrite course
        </Link>
        {!isArchived && (
          <button
            className="quiet-btn"
            onClick={() => {
              archiveCourse(course.id)
              navigate('/courses')
            }}
          >
            <Archive size={18} strokeWidth={2} aria-hidden /> Add to archive
          </button>
        )}
      </div>
      {catchUp !== null && (
        <div className="modal-bg" onClick={() => setCatchUp(null)}>
          <div className="modal" role="dialog" aria-label="Set my progress" onClick={(e) => e.stopPropagation()}>
            <IconTile icon={ListChecks} size="lg" />
            <h2>How Far Were <em>You?</em></h2>
            <p className="muted">
              {byUnit ? 'Pick the unit you are on. Everything before it is marked as done.' : 'Mark the first lessons as done.'} Anything already finished stays finished.
            </p>
            <div className="seg" role="group" aria-label="Set progress by">
              <button className={`btn ${byUnit ? 'blue' : 'ghost'}`} aria-pressed={byUnit} onClick={() => (setByUnit(true), setCatchUp(Math.min(catchUp || 1, course.units.length)))}>
                By unit
              </button>
              <button className={`btn ${byUnit ? 'ghost' : 'blue'}`} aria-pressed={!byUnit} onClick={() => setByUnit(false)}>
                By lesson
              </button>
            </div>
            <div className="stepper">
              <button className="btn ghost" aria-label="One fewer" onClick={() => setCatchUp(Math.max(byUnit ? 1 : 0, catchUp - 1))}>
                <Minus size={22} strokeWidth={2} aria-hidden />
              </button>
              <strong className="stepper-n">
                {byUnit ? `Unit ${catchUp} of ${course.units.length}` : `${catchUp} of ${cp.total}`}
              </strong>
              <button className="btn ghost" aria-label="One more" onClick={() => setCatchUp(Math.min(byUnit ? course.units.length : cp.total, catchUp + 1))}>
                <Plus size={22} strokeWidth={2} aria-hidden />
              </button>
            </div>
            <button
              className="btn green wide"
              onClick={() => {
                markStepsDone(byUnit ? stepsBeforeUnit(course, catchUp - 1) : stepsThroughLesson(course, catchUp))
                setCatchUp(null)
              }}
            >
              Mark as done
            </button>
            <button className="btn ghost wide" onClick={() => setCatchUp(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {showReview && (
        <Link to="/review" className="review-bar">
          Daily Review
        </Link>
      )}
    </div>
  )
}
