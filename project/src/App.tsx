import { FormEvent, useEffect, useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  FileText,
  GraduationCap,
  Headphones,
  Lightbulb,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  Plus,
  Radar,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react'
import { supabase } from './lib/supabase'
import type { StudentTask, TaskPriority, TaskStatus } from './types'

type ViewKey = 'overview' | 'learning' | 'career' | 'interview' | 'resume'

type NavigationItem = {
  key: ViewKey
  label: string
  icon: LucideIcon
}

const navigation: NavigationItem[] = [
  { key: 'overview', label: 'Overview', icon: Compass },
  { key: 'learning', label: 'Learning path', icon: BookOpen },
  { key: 'career', label: 'Career map', icon: BriefcaseBusiness },
  { key: 'interview', label: 'Interview coach', icon: Headphones },
  { key: 'resume', label: 'Resume studio', icon: FileText },
]

const defaultTasks: Array<Omit<StudentTask, 'id' | 'created_at'>> = [
  {
    title: 'Complete SQL foundations checkpoint',
    category: 'Learning',
    due_date: '2026-12-15',
    status: 'in_progress',
    priority: 'high',
  },
  {
    title: 'Add two project stories to your resume',
    category: 'Career',
    due_date: '2026-12-16',
    status: 'todo',
    priority: 'medium',
  },
  {
    title: 'Practice product sense interview set',
    category: 'Interview',
    due_date: '2026-12-17',
    status: 'todo',
    priority: 'medium',
  },
  {
    title: 'Review your weekly momentum report',
    category: 'Planning',
    due_date: '2026-12-14',
    status: 'done',
    priority: 'low',
  },
]

const moduleContent: Record<Exclude<ViewKey, 'overview'>, {
  eyebrow: string
  title: string
  description: string
  metric: string
  metricLabel: string
  accent: string
  cards: Array<{ icon: LucideIcon; title: string; text: string; action: string }>
}> = {
  learning: {
    eyebrow: 'Personalized learning path',
    title: 'Build the skills your next role actually needs.',
    description: 'Northstar turns your goals into a clear sequence of focused learning sprints, so every hour has a reason.',
    metric: '72%',
    metricLabel: 'path complete',
    accent: 'teal',
    cards: [
      { icon: Radar, title: 'Your skill signal', text: 'Data storytelling is your strongest growth lever this week.', action: 'See skill map' },
      { icon: Target, title: 'Next best lesson', text: 'Finish SQL foundations to unlock the analytics case study sprint.', action: 'Open lesson' },
      { icon: TrendingUp, title: 'Momentum trend', text: 'You are learning 18% more consistently than last month.', action: 'View insights' },
    ],
  },
  career: {
    eyebrow: 'Career recommendation engine',
    title: 'See the opportunities that fit your edge.',
    description: 'Connect your strengths, interests, and progress to roles where you can make an immediate impact.',
    metric: '8',
    metricLabel: 'strong role matches',
    accent: 'orange',
    cards: [
      { icon: BriefcaseBusiness, title: 'Top role match', text: 'Product analyst is a 91% match based on your current strengths.', action: 'Explore role' },
      { icon: BarChart3, title: 'Market signal', text: 'SQL and product storytelling are rising skills in your target market.', action: 'View market' },
      { icon: Lightbulb, title: 'One small move', text: 'A metrics-led project story could lift your profile this week.', action: 'Add to plan' },
    ],
  },
  interview: {
    eyebrow: 'AI interview preparation',
    title: 'Walk into your next conversation with a point of view.',
    description: 'Practice realistic prompts, get instant coaching, and turn your experiences into memorable stories.',
    metric: '14',
    metricLabel: 'practice sessions',
    accent: 'blue',
    cards: [
      { icon: MessageSquareText, title: 'Recommended practice', text: 'Product sense: improve your trade-off framing in three questions.', action: 'Start practice' },
      { icon: Headphones, title: 'Your coaching note', text: 'Lead with the decision before explaining your process.', action: 'Review coaching' },
      { icon: TrendingUp, title: 'Confidence signal', text: 'Your answers are becoming more structured across sessions.', action: 'View progress' },
    ],
  },
  resume: {
    eyebrow: 'AI resume analyzer',
    title: 'Make your experience impossible to skim past.',
    description: 'Get practical edits that connect your work to the outcomes hiring teams are looking for.',
    metric: '84',
    metricLabel: 'resume signal score',
    accent: 'green',
    cards: [
      { icon: FileText, title: 'Highest-impact edit', text: 'Bring the measurable result to the first line of your project story.', action: 'Review edit' },
      { icon: Sparkles, title: 'Strength detected', text: 'Your cross-functional collaboration examples feel credible and specific.', action: 'See strengths' },
      { icon: Target, title: 'Role alignment', text: 'Add one analytics outcome to strengthen your product analyst match.', action: 'Improve match' },
    ],
  },
}

const formatDueDate = (date: string | null): string => {
  if (!date) return 'No due date'
  const due = new Date(`${date}T12:00:00`)
  const today = new Date('2026-12-14T12:00:00')
  const difference = Math.round((due.getTime() - today.getTime()) / 86400000)
  if (difference === 0) return 'Today'
  if (difference === 1) return 'Tomorrow'
  return due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const localFallbackTasks = (): StudentTask[] => defaultTasks.map((task, index) => ({
  ...task,
  id: `demo-${index}`,
  created_at: new Date().toISOString(),
}))

function App() {
  const [activeView, setActiveView] = useState<ViewKey>('overview')
  const [tasks, setTasks] = useState<StudentTask[]>([])
  const [isLoadingTasks, setIsLoadingTasks] = useState(true)
  const [taskError, setTaskError] = useState('')
  const [showTaskComposer, setShowTaskComposer] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskCategory, setNewTaskCategory] = useState('Learning')
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium')
  const [isAssistantOpen, setIsAssistantOpen] = useState(false)
  const [assistantPrompt, setAssistantPrompt] = useState('')
  const [assistantAnswer, setAssistantAnswer] = useState('')

  useEffect(() => {
    const loadTasks = async (): Promise<void> => {
      const { data, error } = await supabase
        .from('student_tasks')
        .select('id, title, category, due_date, status, priority, created_at')
        .order('created_at', { ascending: false })

      if (error) {
        setTasks(localFallbackTasks())
        setTaskError('Your workspace is in preview mode. Planning changes will sync when the connection returns.')
        setIsLoadingTasks(false)
        return
      }

      if (!data || data.length === 0) {
        const { data: seededTasks, error: seedError } = await supabase
          .from('student_tasks')
          .insert(defaultTasks)
          .select('id, title, category, due_date, status, priority, created_at')

        if (seedError) {
          setTasks(localFallbackTasks())
          setTaskError('Your workspace is in preview mode. Planning changes will sync when the connection returns.')
        } else {
          setTasks((seededTasks ?? []) as StudentTask[])
        }
      } else {
        setTasks(data as StudentTask[])
      }
      setIsLoadingTasks(false)
    }

    void loadTasks()
  }, [])

  const completedCount = useMemo(() => tasks.filter((task) => task.status === 'done').length, [tasks])
  const activeModule = activeView === 'overview' ? null : moduleContent[activeView]

  const handleToggleTask = async (task: StudentTask): Promise<void> => {
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done'
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status: nextStatus } : item))

    if (task.id.startsWith('demo-')) return
    const { error } = await supabase.from('student_tasks').update({ status: nextStatus }).eq('id', task.id)
    if (error) {
      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status: task.status } : item))
      setTaskError('We could not save that update. Please try again.')
    }
  }

  const handleAddTask = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    const title = newTaskTitle.trim()
    if (!title) return

    const { data, error } = await supabase
      .from('student_tasks')
      .insert({ title, category: newTaskCategory, priority: newTaskPriority, status: 'todo', due_date: null })
      .select('id, title, category, due_date, status, priority, created_at')
      .maybeSingle()

    if (error || !data) {
      setTaskError('We could not add that task. Please try again.')
      return
    }

    setTasks((current) => [data as StudentTask, ...current])
    setNewTaskTitle('')
    setShowTaskComposer(false)
    setTaskError('')
  }

  const askNorthstar = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const prompt = assistantPrompt.toLowerCase()
    if (prompt.includes('resume')) {
      setAssistantAnswer('Start with one project story. Add the result first, then the action you took. That will make your experience easier to scan.')
    } else if (prompt.includes('interview')) {
      setAssistantAnswer('Try a 15-minute product sense sprint today. Practice naming the user, the goal, and one trade-off before you discuss ideas.')
    } else if (prompt.includes('learn') || prompt.includes('study')) {
      setAssistantAnswer('Your best next step is the SQL foundations checkpoint. It unlocks the analytics case study in your learning path.')
    } else {
      setAssistantAnswer('Based on your momentum, focus on one small, visible win today: finish the SQL checkpoint or sharpen one project story.')
    }
  }

  const renderTaskList = (): JSX.Element => (
    <section className="tasks-panel panel">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">Your plan</p>
          <h2>Today&apos;s focus</h2>
        </div>
        <button className="icon-button" aria-label="Add a task" onClick={() => setShowTaskComposer((current) => !current)}>
          {showTaskComposer ? <X size={18} /> : <Plus size={18} />}
        </button>
      </div>
      {showTaskComposer && (
        <form className="task-composer" onSubmit={(event) => void handleAddTask(event)}>
          <input
            autoFocus
            value={newTaskTitle}
            onChange={(event) => setNewTaskTitle(event.target.value)}
            placeholder="What do you want to move forward?"
            aria-label="Task title"
          />
          <div className="composer-options">
            <select value={newTaskCategory} onChange={(event) => setNewTaskCategory(event.target.value)} aria-label="Task category">
              <option>Learning</option>
              <option>Career</option>
              <option>Interview</option>
              <option>Planning</option>
            </select>
            <select value={newTaskPriority} onChange={(event) => setNewTaskPriority(event.target.value as TaskPriority)} aria-label="Task priority">
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
          </div>
          <button className="primary-button composer-submit" type="submit">Add to plan <ArrowUpRight size={15} /></button>
        </form>
      )}
      {taskError && <p className="sync-note"><CircleHelp size={14} /> {taskError}</p>}
      <div className="task-list">
        {isLoadingTasks ? <div className="loading-row">Loading your plan...</div> : tasks.map((task) => (
          <button className={`task-row ${task.status === 'done' ? 'is-done' : ''}`} key={task.id} onClick={() => void handleToggleTask(task)}>
            <span className={`task-check ${task.status === 'done' ? 'checked' : ''}`}>{task.status === 'done' && <Check size={13} strokeWidth={3} />}</span>
            <span className="task-copy">
              <strong>{task.title}</strong>
              <span>{task.category} <i /> {formatDueDate(task.due_date)}</span>
            </span>
            <span className={`priority-dot ${task.priority}`} aria-label={`${task.priority} priority`} />
          </button>
        ))}
      </div>
      <div className="tasks-footer">
        <span><Check size={14} /> {completedCount} of {tasks.length} complete</span>
        <button className="text-button" onClick={() => setShowTaskComposer(true)}>Add task <ChevronRight size={14} /></button>
      </div>
    </section>
  )

  const renderOverview = (): JSX.Element => (
    <>
      <section className="welcome-row">
        <div>
          <p className="section-kicker">Monday, December 14, 2026</p>
          <h1>Good morning, Alex <span>•</span></h1>
          <p className="welcome-copy">You have a clear runway today. Let&apos;s turn your momentum into progress.</p>
        </div>
        <button className="primary-button ask-button" onClick={() => setIsAssistantOpen(true)}><Sparkles size={17} /> Ask Northstar</button>
      </section>

      <section className="metric-grid" aria-label="Progress summary">
        <article className="metric-card">
          <span className="metric-icon blue-icon"><TrendingUp size={18} /></span>
          <div><p>Academic momentum</p><strong>87<span>%</span></strong></div>
          <span className="metric-change positive">+12% <ArrowUpRight size={13} /></span>
        </article>
        <article className="metric-card">
          <span className="metric-icon orange-icon"><Target size={18} /></span>
          <div><p>Career readiness</p><strong>64<span>%</span></strong></div>
          <span className="metric-change positive">+8% <ArrowUpRight size={13} /></span>
        </article>
        <article className="metric-card">
          <span className="metric-icon green-icon"><Clock3 size={18} /></span>
          <div><p>Focused this week</p><strong>12.5<span>h</span></strong></div>
          <span className="metric-change neutral">3.5h left</span>
        </article>
        <article className="metric-card milestone-card">
          <span className="metric-icon teal-icon"><GraduationCap size={18} /></span>
          <div><p>Next milestone</p><strong>09<span>d</span></strong></div>
          <span className="metric-change neutral">Dec 23</span>
        </article>
      </section>

      <section className="insight-grid">
        <article className="insight-card">
          <div className="insight-topline"><span className="ai-mark"><Sparkles size={15} /></span><span>Northstar insight</span><span className="insight-time">Updated just now</span></div>
          <div className="insight-body">
            <div>
              <h2>Your next level is closer than it feels.</h2>
              <p>You&apos;re building a rare combination of analytical and communication skills. One focused project story will connect those signals for employers.</p>
              <button className="light-button" onClick={() => setIsAssistantOpen(true)}>See my recommendation <ArrowUpRight size={15} /></button>
            </div>
            <div className="insight-orbit"><span className="orbit-ring ring-one" /><span className="orbit-ring ring-two" /><span className="orbit-core"><Sparkles size={22} /></span></div>
          </div>
        </article>
        <article className="path-card panel">
          <div className="panel-heading"><div><p className="section-kicker">Personalized path</p><h2>Product analyst track</h2></div><button className="more-button" aria-label="More path options"><MoreHorizontal size={18} /></button></div>
          <div className="path-progress"><span><strong>72%</strong> complete</span><span>8 of 11 steps</span></div>
          <div className="progress-track"><span style={{ width: '72%' }} /></div>
          <div className="path-steps">
            <div className="path-step completed"><span><Check size={13} /></span><div><strong>Understand your baseline</strong><small>Completed Dec 08</small></div></div>
            <div className="path-step active"><span>2</span><div><strong>Build analytics fluency</strong><small>In progress · 3 lessons</small></div><ChevronRight size={16} /></div>
            <div className="path-step"><span>3</span><div><strong>Tell the story</strong><small>Up next · 2 projects</small></div><ChevronRight size={16} /></div>
          </div>
          <button className="full-width-button" onClick={() => setActiveView('learning')}>Open learning path <ArrowUpRight size={15} /></button>
        </article>
      </section>

      <section className="lower-grid">
        {renderTaskList()}
        <article className="recommendations-panel panel">
          <div className="panel-heading"><div><p className="section-kicker">Made for you</p><h2>Recommended next</h2></div><button className="text-button">View all <ChevronRight size={14} /></button></div>
          <div className="recommendation-list">
            <button className="recommendation-row" onClick={() => setActiveView('interview')}><span className="recommendation-icon coral-icon"><MessageSquareText size={17} /></span><span><strong>Practice product sense</strong><small>12 min · Interview coach</small></span><ChevronRight size={17} /></button>
            <button className="recommendation-row" onClick={() => setActiveView('resume')}><span className="recommendation-icon blue-icon"><FileText size={17} /></span><span><strong>Sharpen a project story</strong><small>8 min · Resume studio</small></span><ChevronRight size={17} /></button>
            <button className="recommendation-row" onClick={() => setActiveView('career')}><span className="recommendation-icon gold-icon"><BriefcaseBusiness size={17} /></span><span><strong>Explore your role matches</strong><small>5 min · Career map</small></span><ChevronRight size={17} /></button>
          </div>
          <div className="weekly-score"><div className="score-ring"><strong>7.8</strong><span>/10</span></div><div><strong>Strong week so far</strong><p>You&apos;re 22% more consistent than last week.</p></div><TrendingUp size={19} /></div>
        </article>
      </section>
    </>
  )

  const renderModule = (): JSX.Element => {
    if (!activeModule) return renderOverview()
    return (
      <>
        <section className="module-hero">
          <div><p className="section-kicker">{activeModule.eyebrow}</p><h1>{activeModule.title}</h1><p>{activeModule.description}</p></div>
          <div className={`module-metric ${activeModule.accent}`}><strong>{activeModule.metric}</strong><span>{activeModule.metricLabel}</span></div>
        </section>
        <section className="module-card-grid">
          {activeModule.cards.map((card) => <article className="module-card panel" key={card.title}><span className="module-card-icon"><card.icon size={19} /></span><p className="section-kicker">Northstar signal</p><h2>{card.title}</h2><p>{card.text}</p><button className="text-button">{card.action} <ArrowUpRight size={14} /></button></article>)}
        </section>
        <section className="module-bottom-grid"><article className="progress-panel panel"><div className="panel-heading"><div><p className="section-kicker">Your momentum</p><h2>A little progress compounds.</h2></div><BarChart3 size={20} /></div><div className="bar-chart"><span style={{ height: '42%' }} /><span style={{ height: '58%' }} /><span style={{ height: '48%' }} /><span style={{ height: '72%' }} /><span style={{ height: '64%' }} /><span style={{ height: '88%' }} /><span className="today-bar" style={{ height: '78%' }} /></div><div className="chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Today</span></div></article>{renderTaskList()}</section>
      </>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><span /></span><span>northstar</span></div>
        <div className="workspace-switcher"><span className="workspace-avatar">A</span><span><small>Workspace</small><strong>Alex&apos;s journey</strong></span><ChevronRight size={14} /></div>
        <nav className="main-nav" aria-label="Main navigation">
          <p className="nav-label">Workspace</p>
          {navigation.map((item) => { const Icon = item.icon; return <button className={`nav-item ${activeView === item.key ? 'active' : ''}`} key={item.key} onClick={() => setActiveView(item.key)}><Icon size={18} /><span>{item.label}</span>{item.key === 'overview' && <span className="nav-pulse" />}</button> })}
        </nav>
        <div className="sidebar-bottom"><div className="support-card"><span><Sparkles size={15} /></span><strong>Need a fresh perspective?</strong><p>Ask Northstar anything about your path.</p><button onClick={() => setIsAssistantOpen(true)}>Open AI assistant <ArrowUpRight size={14} /></button></div><button className="profile-row"><span className="profile-avatar">AR</span><span><strong>Alex Rivera</strong><small>Personal workspace</small></span><MoreHorizontal size={17} /></button></div>
      </aside>
      <main className="main-content">
        <header className="topbar"><div className="breadcrumbs"><span className="mobile-menu"><Menu size={19} /></span><span>Workspace</span><ChevronRight size={14} /><strong>{navigation.find((item) => item.key === activeView)?.label}</strong></div><div className="topbar-actions"><button className="help-button"><CircleHelp size={17} /><span>Help center</span></button><button className="notification-button" aria-label="Notifications"><span /><BellIcon /></button><span className="top-avatar">AR</span></div></header>
        <div className="page-content">{activeView === 'overview' ? renderOverview() : renderModule()}</div>
      </main>
      {isAssistantOpen && <div className="modal-backdrop" role="presentation" onClick={() => setIsAssistantOpen(false)}><section className="assistant-modal" role="dialog" aria-modal="true" aria-labelledby="assistant-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setIsAssistantOpen(false)} aria-label="Close assistant"><X size={18} /></button><div className="assistant-heading"><span className="assistant-icon"><Sparkles size={20} /></span><div><p className="section-kicker">Northstar AI</p><h2 id="assistant-title">A clearer next step starts here.</h2></div></div><div className="assistant-answer">{assistantAnswer ? <><span className="answer-label">Here&apos;s what I see</span><p>{assistantAnswer}</p></> : <><span className="answer-label">Try asking</span><div className="suggestion-list"><button onClick={() => setAssistantPrompt('What should I learn next?')}>What should I learn next?</button><button onClick={() => setAssistantPrompt('How can I improve my resume?')}>How can I improve my resume?</button><button onClick={() => setAssistantPrompt('How should I prepare for an interview?')}>How should I prepare for an interview?</button></div></>}</div><form className="assistant-form" onSubmit={askNorthstar}><input value={assistantPrompt} onChange={(event) => setAssistantPrompt(event.target.value)} placeholder="Ask about your goals, skills, or next move..." aria-label="Ask Northstar" /><button aria-label="Send question" type="submit"><Send size={17} /></button></form></section></div>}
    </div>
  )
}

function BellIcon(): JSX.Element {
  return <span className="bell-icon"><span /></span>
}

export default App
