import { ChevronLeft, Flame, Heart, House, Library, Map as MapIcon, Music, UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Frog } from './Frog'
import { useLearn } from './store'
import { setPlayInSilent } from './lib/sound'
import { dayKey, liveStreak } from './lib/gamify'
import Home from './pages/Home'
import Path from './pages/Path'
import Phrasebook from './pages/Phrasebook'
import Create from './pages/Create'
import LessonPage from './pages/LessonPage'
import Courses from './pages/Courses'
import CourseCategories from './pages/CourseCategories'
import Profile from './pages/Profile'
import RewriteCourse from './pages/RewriteCourse'
import Gate from './pages/Gate'
import Achievements from './pages/Achievements'
import ExtendCourse from './pages/ExtendCourse'
import Songs from './music/Songs'
import AddSong from './music/AddSong'
import Practice from './music/Practice'
import SongPage from './music/SongPage'
import Pianos from './music/Pianos'
import Sync from './music/Sync'
import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/eb-garamond/latin-400-italic.css'
import './music/music.css'

const NAV = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/path', label: 'Path', Icon: MapIcon },
  { to: '/courses', label: 'Courses', Icon: Library },
  { to: '/music', label: 'Music', Icon: Music },
  { to: '/profile', label: 'Profile', Icon: UserRound },
]

/** Hearts sit at the top right of the page. Courses and Profile don't show them. */
/** Where Back goes from a course: the last page that led to it */
let courseFrom = '/courses'

function HeartsRow({ back }: { back?: boolean }) {
  const hearts = useLearn((s) => s.hearts)
  const streak = useLearn((s) => liveStreak(s.streak, s.lastActiveDay, dayKey()))
  return (
    <div className="hearts-row">
      {back && (
        <Link to={courseFrom} className="icon-btn row-back" aria-label="Back">
          <ChevronLeft size={24} strokeWidth={2} aria-hidden />
        </Link>
      )}
      <span title="Streak" className="streak-chip"><Flame size={20} strokeWidth={2} aria-hidden /> <span className="sr-only">Streak </span>{streak}</span>
      <span title="Hearts" className="hearts-chip"><Heart size={20} strokeWidth={2} aria-hidden /> <span className="sr-only">Hearts </span>{hearts}</span>
    </div>
  )
}

export default function LearnApp() {
  const syncHearts = useLearn((s) => s.syncHearts)
  const useFreezeIfNeeded = useLearn((s) => s.useFreezeIfNeeded)
  const playInSilent = useLearn((s) => s.sound && s.soundInSilent)
  const location = useLocation()
  const { pathname } = location
  const inLesson = /^\/(lesson|practice|review|quiz|jump)/.test(pathname)

  useEffect(() => {
    if (pathname === '/' || pathname.startsWith('/courses')) courseFrom = pathname
  }, [pathname])

  useEffect(() => {
    syncHearts()
    useFreezeIfNeeded()
    const t = setInterval(syncHearts, 30_000)
    return () => {
      clearInterval(t)
    }
  }, [syncHearts, useFreezeIfNeeded])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // Sounds stay audible on a silent iPhone. Starting audio needs a tap, so it is also tried on the first one.
  useEffect(() => {
    // The silent clip shows up as a playing audio on the phone, so it only runs where there is sound: lessons and the phrasebook
    const on = playInSilent && /^\/(lesson|practice|review|quiz|jump|phrasebook)/.test(pathname)
    setPlayInSilent(on)
    if (!on) return
    const again = () => setPlayInSilent(true)
    document.addEventListener('pointerdown', again, { once: true })
    return () => document.removeEventListener('pointerdown', again)
  }, [playInSilent, pathname])

  if (inLesson) {
    // Keyed per visit so moving between sessions, or retrying a quiz, starts fresh
    return (
      <Routes key={location.key}>
        <Route path="/lesson/:lessonId" element={<LessonPage />} />
        <Route path="/practice" element={<LessonPage mode="practice" />} />
        <Route path="/review" element={<LessonPage mode="practice" review />} />
        <Route path="/quiz/:unitId" element={<LessonPage mode="quiz" />} />
        <Route path="/jump/:unitId" element={<LessonPage mode="jump" />} />
      </Routes>
    )
  }

  if (pathname.startsWith('/music/play/')) {
    return (
      <Routes>
        <Route path="/music/play/:id" element={<Practice />} />
      </Routes>
    )
  }

  const inMusic = pathname.startsWith('/music')
  return (
    <div className={`shell${inMusic ? ' music' : ''}`}>
      <div className="top-strip" aria-hidden />
      <nav className="side">
        <div className="logo">
          <Frog />
          leap<span>.</span>
        </div>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}>
            <span className="side-icon" aria-hidden>
              <n.Icon size={26} strokeWidth={2.1} />
            </span>
            <span className="side-label">{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="content">
        <main className="page">
          {!/^\/(courses|profile|create|music|$)/.test(pathname) && <HeartsRow back={pathname === '/path'} />}
          <div key={pathname} className="route-fade">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/path" element={<Path />} />
            <Route path="/phrasebook" element={<Phrasebook />} />
            <Route path="/create" element={<Create />} />
            <Route path="/create/:method" element={<Create />} />
            <Route path="/courses" element={<CourseCategories />} />
            <Route path="/courses/:cat" element={<Courses />} />
            <Route path="/music" element={<Songs />} />
            <Route path="/music/song/:id" element={<SongPage />} />
            <Route path="/music/pianos" element={<Pianos />} />
            <Route path="/music/sync" element={<Sync />} />
            <Route path="/music/add" element={<AddSong />} />
            <Route path="/music/edit/:id" element={<AddSong />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/gate/:app" element={<Gate />} />
            <Route path="/profile/achievements" element={<Achievements />} />
            <Route path="/extend/:courseId" element={<ExtendCourse />} />
            <Route path="/rewrite/:courseId" element={<RewriteCourse />} />
          </Routes>
          </div>
        </main>
      </div>
    </div>
  )
}
