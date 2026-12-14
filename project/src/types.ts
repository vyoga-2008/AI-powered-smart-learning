export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface StudentTask {
  id: string
  title: string
  category: string
  due_date: string | null
  status: TaskStatus
  priority: TaskPriority
  created_at: string
}
