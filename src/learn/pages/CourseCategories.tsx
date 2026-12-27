import { useState } from 'react'
import { Archive, LayoutGrid, Library, List, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useActiveCourse, useLearn } from '../store'
import { courseProgress } from '../lib/gamify'
import { categoryIcon } from '../lib/icons'
import { groupByCategory } from '../lib/categorise'
import { flagOf } from '../lib/flag'
import { Card, CourseTile, FlagTile, IconTile, ProgressBar } from '../components'
import { ragOf } from '../lib/rag'
import { titleCase } from '../lib/titleCase'

export default function CourseCategories() {
  const { courses, progress, archived, setActiveCourse } = useLearn()
  const navigate = useNavigate()
  const active = useActiveCourse()
  const archivedIds = archived ?? []
  // Archived courses live on their own shelf, so they never count in the groups or the list
  const live = courses.filter((c) => !archivedIds.includes(c.id))
  const groups = groupByCategory(live)
  const [view, setView] = useState<'groups' | 'list'>(() => {
    try {
      return localStorage.getItem('leap-courses-view') === 'groups' ? 'groups' : 'list'
    } catch {
      return 'list'
    }
  })
  const pick = (v: 'groups' | 'list') => {
    setView(v)
    try {
      localStorage.setItem('leap-courses-view', v)
    } catch {
      // Not remembered, still works
    }
  }
  // The course being learned first, then the rest as they were added
  const ordered = [...live].sort((a, b) => Number(b.id === active?.id) - Number(a.id === active?.id))

  return (
    <div className="courses">
      <div className="row-between">
        <h1>My <em>Courses</em></h1>
        {courses.length > 0 && (
          <Link to="/create" className="btn green small-btn">
            <Plus size={20} strokeWidth={2} aria-hidden /> New
          </Link>
        )}
      </div>

      {courses.length > 0 && (
        <div className="view-toggle" role="group" aria-label="How to show courses">
          <button type="button" className={view === 'groups' ? 'on' : ''} aria-pressed={view === 'groups'} onClick={() => pick('groups')}>
            <LayoutGrid size={18} strokeWidth={2.25} aria-hidden /> Grouped
          </button>
          <button type="button" className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => pick('list')}>
            <List size={18} strokeWidth={2.25} aria-hidden /> List
          </button>
        </div>
      )}

      {courses.length === 0 ? (
        <Card className="empty">
          <IconTile icon={Library} size="lg" />
          <h2>No Courses <em>Yet</em></h2>
          <p className="muted">Make one from a PDF, a topic or a link and it will show up here.</p>
          <Link to="/create" className="btn green">
            Create a course
          </Link>
        </Card>
      ) : (
        <>
        {view === 'list' && (
          <div className="course-list">
            {ordered.length === 0 && courses.length > 0 && <p className="muted small">Everything is in the archive. Bring a course back to see it here.</p>}
            {ordered.map((c) => {
              const cp = courseProgress(c, progress)
              const isActive = c.id === active?.id
              return (
                <Card key={c.id} className={`course-row ${isActive ? 'active' : ''}`}>
                  <button
                    className="course-row-main"
                    onClick={() => {
                      setActiveCourse(c.id)
                      navigate('/')
                    }}
                  >
                    <CourseTile course={c} />
                    <div className="grow">
                      <div className="row-between">
                        <strong>{titleCase(c.title)}</strong>
                      </div>
                      <div className="tiny muted">
                        {c.units.length} units · {cp.total} lessons
                      </div>
                      {isActive && <span className="pill">Learning</span>}
                      <div className="row-between tiny">
                        <ProgressBar value={cp.ratio} color={ragOf(cp.ratio)} height={10} label={`${c.title} progress`} />
                        <span className={`pct rag-text ${ragOf(cp.ratio)}`}>{Math.round(cp.ratio * 100)}%</span>
                      </div>
                    </div>
                  </button>
                </Card>
              )
            })}
          </div>
        )}
        {view === 'groups' && (
        <div className="cat-grid">
          {groups.length === 0 && courses.length > 0 && <p className="muted small">Everything is in the archive. Bring a course back to see it here.</p>}
          {groups.map(({ category, courses: list }) => {
            const totals = list.reduce(
              (t, c) => {
                const cp = courseProgress(c, progress)
                return { done: t.done + cp.done, total: t.total + cp.total }
              },
              { done: 0, total: 0 },
            )
            // One language on its own shows its flag
            const flags = [...new Set(list.map(flagOf))]
            const ratio = totals.total ? totals.done / totals.total : 0
            return (
              <button key={category.id} className={`cat-tile rag-${ragOf(ratio)}`} onClick={() => navigate(`/courses/${category.id}`)}>
                {flags.length === 1 && flags[0] ? <FlagTile flag={flags[0]} /> : <IconTile icon={categoryIcon(category)} />}
                <strong className="cat-name">{category.label}</strong>
                <span className="tiny muted cat-count">
                  {list.length} {list.length === 1 ? 'course' : 'courses'}
                </span>
                <ProgressBar value={ratio} color={ragOf(ratio)} height={8} label={`${category.label} progress`} />
              </button>
            )
          })}
        </div>
        )}
        <button className="btn ghost wide archive-link" onClick={() => navigate('/courses/archive')}>
          <Archive size={20} strokeWidth={2} aria-hidden /> Archive{archivedIds.length ? ` (${archivedIds.length})` : ''}
        </button>
        </>
      )}
    </div>
  )
}
