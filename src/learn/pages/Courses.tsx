import { Archive, ChevronLeft, Library, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLearn } from '../store'
import { courseProgress, nextLesson } from '../lib/gamify'
import { Card, CourseTile, IconTile, ProgressBar } from '../components'
import type { Course } from '../types'
import { titleCase } from '../lib/titleCase'
import { categoryById, categoryOf } from '../lib/categorise'
import { ragOf } from '../lib/rag'

export default function Courses() {
  const { courses, progress, activeCourseId, setActiveCourse, archived, unarchiveCourse, deleteCourse } = useLearn()
  const navigate = useNavigate()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const archivedIds = archived ?? []
  const { cat } = useParams()
  const isArchive = cat === 'archive'
  const category = isArchive ? undefined : categoryById(cat)
  const inCategory = category ? courses.filter((c) => categoryOf(c).id === category.id) : courses
  const live = inCategory.filter((c) => !archivedIds.includes(c.id))
  const shelf = inCategory.filter((c) => archivedIds.includes(c.id))

  const row = (c: Course, inArchive: boolean) => {
    const cp = courseProgress(c, progress)
    const active = !inArchive && c.id === activeCourseId
    return (
      <Card key={c.id} className={`course-row ${active ? 'active' : ''} ${inArchive ? 'archived' : ''}`}>
        <button
          className="course-row-main"
          onClick={() => {
            if (inArchive) unarchiveCourse(c.id)
            else setActiveCourse(c.id)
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
            {active && <span className="pill">Learning</span>}
            <div className="row-between tiny">
              <ProgressBar value={cp.ratio} color={ragOf(cp.ratio)} height={10} label={`${c.title} progress`} />
              <span className={`pct rag-text ${ragOf(cp.ratio)}`}>{Math.round(cp.ratio * 100)}%</span>
            </div>
          </div>
        </button>
        {inArchive &&
          (confirmId === c.id ? (
            <div className="archive-confirm">
              <span className="small muted">Delete this course and all its progress? This can’t be undone.</span>
              <button className="btn red wide" onClick={() => (deleteCourse(c.id), setConfirmId(null))}>
                Delete course
              </button>
              <button className="btn ghost wide" onClick={() => setConfirmId(null)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn ghost wide danger-text archive-delete" onClick={() => setConfirmId(c.id)}>
              Delete course
            </button>
          ))}
      </Card>
    )
  }

  /** Inside a group there is room for the summary and what comes next */
  const bigCard = (c: Course) => {
    const cp = courseProgress(c, progress)
    const next = nextLesson(c, progress)
    return (
      <button
        key={c.id}
        className="course-big"
        onClick={() => {
          setActiveCourse(c.id)
          navigate('/')
        }}
      >
        <CourseTile course={c} size="lg" />
        <span className="course-big-text">
          <strong>{titleCase(c.title)}</strong>
          <span className="course-big-summary">{c.summary}</span>
          <span className="small muted">
            {c.units.length} units · {cp.total} lessons
          </span>
          {c.id === activeCourseId && <span className="pill">Learning</span>}
        </span>
        <span className="course-big-foot">
          <span className="small">{cp.ratio >= 1 ? 'All lessons done' : `Next: ${next?.title ?? 'Unit quiz'}`}</span>
          <span className="course-big-bar">
            <ProgressBar value={cp.ratio} color={ragOf(cp.ratio)} height={12} label={`${c.title} progress`} />
            <span className={`pct rag-text ${ragOf(cp.ratio)}`}>{Math.round(cp.ratio * 100)}%</span>
          </span>
        </span>
      </button>
    )
  }

  return (
    <div className="courses">
      <div className="row-between">
        <div className="cat-head">
          <Link to="/courses" className="icon-btn cat-back" aria-label="Back to categories">
            <ChevronLeft size={24} strokeWidth={2} aria-hidden />
          </Link>
          <h1>
            {isArchive ? 'Archive' : category ? category.label : 'My Courses'}
          </h1>
        </div>
        {courses.length > 0 && !isArchive && (
          <Link to="/create" className="btn green small-btn">
            <Plus size={20} strokeWidth={2} aria-hidden /> New
          </Link>
        )}
      </div>
      {isArchive && shelf.length === 0 && (
        <Card className="empty">
          <IconTile icon={Archive} size="lg" />
          <h2>Archive is <em>Empty</em></h2>
          <p className="muted">Courses you add to the archive show up here.</p>
        </Card>
      )}
      {!isArchive && live.length === 0 && (
        <Card className="empty">
          <IconTile icon={Library} size="lg" />
          <h2>{shelf.length ? 'Nothing in Progress' : 'No Courses Yet'}</h2>
          <p className="muted">Make one from a PDF, a topic or a link and it will show up here.</p>
          <Link to="/create" className="btn green">
            Create a course
          </Link>
        </Card>
      )}
      {!isArchive && live.length > 0 && <div className="course-bigs">{live.map(bigCard)}</div>}

      {shelf.length > 0 && (
        <>
          {!isArchive && <h2 className="section-title">Archive</h2>}
          <p className="tiny muted archive-note">Finished courses. Tap one to bring it back.</p>
          <div className="course-list">{shelf.map((c) => row(c, true))}</div>
        </>
      )}

    </div>
  )
}
