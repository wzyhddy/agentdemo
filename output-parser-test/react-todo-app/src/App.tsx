import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import './App.css'

type Todo = {
  id: string
  text: string
  completed: boolean
  createdAt: number
}

type Filter = 'all' | 'active' | 'completed'

const STORAGE_KEY = 'react-todo-app.todos'
const REMOVE_DURATION = 280

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '进行中' },
  { value: 'completed', label: '已完成' },
]

const createId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `todo-${Date.now()}-${Math.random().toString(16).slice(2)}`

const loadTodos = (): Todo[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === 'object' && item !== null,
      )
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : createId(),
        text: typeof item.text === 'string' ? item.text : '',
        completed: Boolean(item.completed),
        createdAt:
          typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      }))
      .filter((todo) => todo.text.trim().length > 0)
  } catch {
    return []
  }
}

function App() {
  const [todos, setTodos] = useState<Todo[]>(loadTodos)
  const [filter, setFilter] = useState<Filter>('all')
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [removingIds, setRemovingIds] = useState<string[]>([])

  const inputRef = useRef<HTMLInputElement>(null)
  const timersRef = useRef<number[]>([])

  // 数据持久化
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
    } catch {
      // 忽略存储异常（如无痕模式 / 配额不足）
    }
  }, [todos])

  // 卸载时清理未完成的定时器
  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
      timersRef.current = []
    },
    [],
  )

  const counts = useMemo(() => {
    const completed = todos.filter((todo) => todo.completed).length
    return {
      all: todos.length,
      active: todos.length - completed,
      completed,
    }
  }, [todos])

  const progress = counts.all === 0 ? 0 : Math.round((counts.completed / counts.all) * 100)

  const visibleTodos = useMemo(() => {
    if (filter === 'active') return todos.filter((todo) => !todo.completed)
    if (filter === 'completed') return todos.filter((todo) => todo.completed)
    return todos
  }, [filter, todos])

  const addTodo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) {
      inputRef.current?.focus()
      return
    }

    const todo: Todo = {
      id: createId(),
      text,
      completed: false,
      createdAt: Date.now(),
    }

    setTodos((prev) => [todo, ...prev])
    setDraft('')
    inputRef.current?.focus()
  }

  const toggleTodo = (id: string) => {
    if (removingIds.includes(id)) return
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    )
  }

  const removeTodo = (id: string) => {
    if (removingIds.includes(id)) return

    setRemovingIds((prev) => [...prev, id])
    if (editingId === id) closeEdit()

    const timer = window.setTimeout(() => {
      setTodos((prev) => prev.filter((todo) => todo.id !== id))
      setRemovingIds((prev) => prev.filter((item) => item !== id))
      timersRef.current = timersRef.current.filter((t) => t !== timer)
    }, REMOVE_DURATION)

    timersRef.current.push(timer)
  }

  const startEdit = (todo: Todo) => {
    if (removingIds.includes(todo.id)) return
    setEditingId(todo.id)
    setEditingText(todo.text)
  }

  const closeEdit = () => {
    setEditingId(null)
    setEditingText('')
  }

  const saveEdit = (id: string) => {
    const text = editingText.trim()
    if (!text) {
      closeEdit()
      return
    }
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, text } : todo)),
    )
    closeEdit()
  }

  const handleEditKeyDown = (event: KeyboardEvent<HTMLInputElement>, id: string) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      saveEdit(id)
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeEdit()
    }
  }

  const clearCompleted = () => {
    const completedIds = todos.filter((todo) => todo.completed).map((todo) => todo.id)
    completedIds.forEach((id) => removeTodo(id))
  }

  const toggleAll = () => {
    const shouldComplete = counts.active > 0
    setTodos((prev) =>
      prev.map((todo) => ({ ...todo, completed: shouldComplete })),
    )
  }

  const emptyHint =
    filter === 'active'
      ? '没有进行中的任务，太棒了 🎉'
      : filter === 'completed'
        ? '还没有完成的任务，加油 💪'
        : '列表空空如也，添加第一个待办吧 ✍️'

  return (
    <div className="app">
      <span className="app__glow app__glow--one" aria-hidden="true" />
      <span className="app__glow app__glow--two" aria-hidden="true" />

      <main className="card">
        <header className="card__header">
          <div>
            <h1 className="card__title">我的待办清单</h1>
            <p className="card__subtitle">专注当下，逐项击破每一项任务</p>
          </div>
          <div className="progress">
            <span className="progress__value">{progress}%</span>
            <span className="progress__label">已完成</span>
          </div>
        </header>

        <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <span className="progress-bar__fill" style={{ width: `${progress}%` }} />
        </div>

        <form className="composer" onSubmit={addTodo}>
          <input
            ref={inputRef}
            className="composer__input"
            type="text"
            value={draft}
            maxLength={120}
            placeholder="今天要完成什么？"
            aria-label="新增待办"
            onChange={(event) => setDraft(event.target.value)}
          />
          <button className="composer__submit" type="submit" disabled={!draft.trim()}>
            + 添加
          </button>
        </form>

        <div className="filters" role="tablist" aria-label="筛选待办">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              className={`filters__item${filter === item.value ? ' filters__item--active' : ''}`}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span className="filters__count">{counts[item.value]}</span>
            </button>
          ))}
        </div>

        <ul className="todo-list">
          {visibleTodos.map((todo) => {
            const isEditing = editingId === todo.id
            const isRemoving = removingIds.includes(todo.id)

            return (
              <li
                key={todo.id}
                className={[
                  'todo',
                  todo.completed ? 'todo--done' : '',
                  isRemoving ? 'todo--removing' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <button
                  type="button"
                  className="todo__check"
                  aria-label={todo.completed ? '标记为未完成' : '标记为已完成'}
                  aria-pressed={todo.completed}
                  onClick={() => toggleTodo(todo.id)}
                >
                  <span className="todo__check-icon">✓</span>
                </button>

                {isEditing ? (
                  <input
                    className="todo__edit-input"
                    value={editingText}
                    autoFocus
                    aria-label="编辑待办"
                    onChange={(event) => setEditingText(event.target.value)}
                    onBlur={() => saveEdit(todo.id)}
                    onKeyDown={(event) => handleEditKeyDown(event, todo.id)}
                  />
                ) : (
                  <span
                    className="todo__text"
                    title="双击编辑"
                    onDoubleClick={() => startEdit(todo)}
                  >
                    {todo.text}
                  </span>
                )}

                {!isEditing && (
                  <div className="todo__actions">
                    <button
                      type="button"
                      className="icon-btn icon-btn--edit"
                      aria-label="编辑待办"
                      onClick={() => startEdit(todo)}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--delete"
                      aria-label="删除待办"
                      onClick={() => removeTodo(todo.id)}
                    >
                      ✕
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {visibleTodos.length === 0 && <p className="empty">{emptyHint}</p>}

        <footer className="card__footer">
          <div className="stats">
            <span className="stats__item">
              总计 <strong>{counts.all}</strong>
            </span>
            <span className="stats__divider" aria-hidden="true" />
            <span className="stats__item">
              进行中 <strong>{counts.active}</strong>
            </span>
            <span className="stats__divider" aria-hidden="true" />
            <span className="stats__item">
              已完成 <strong>{counts.completed}</strong>
            </span>
          </div>

          <div className="footer-actions">
            <button
              type="button"
              className="ghost-btn"
              onClick={toggleAll}
              disabled={counts.all === 0}
            >
              {counts.active > 0 ? '全部完成' : '全部重置'}
            </button>
            <button
              type="button"
              className="ghost-btn ghost-btn--danger"
              onClick={clearCompleted}
              disabled={counts.completed === 0}
            >
              清除已完成
            </button>
          </div>
        </footer>
      </main>
    </div>
  )
}

export default App
