'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'

type Note = {
  id: string
  title: string
  content: string
  updated_at: string
  user_id: string
}

export default function NotesApp({ user, initialNotes }: { user: User; initialNotes: Note[] }) {
  const [notes, setNotes] = useState<Note[]>(initialNotes)
  const [activeId, setActiveId] = useState<string | null>(notes[0]?.id ?? null)
  const [title, setTitle] = useState(notes[0]?.title ?? '')
  const [content, setContent] = useState(notes[0]?.content ?? '')
  const [saving, setSaving] = useState(false)
  const [polishing, setPolishing] = useState(false)
  const [polishDone, setPolishDone] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const saveTimer = useRef<NodeJS.Timeout | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const activeNote = notes.find(n => n.id === activeId)

  // Auto-save with debounce
  const saveNote = useCallback(async (id: string, t: string, c: string) => {
    setSaving(true)
    const { data } = await supabase
      .from('notes')
      .update({ title: t, content: c, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (data) {
      setNotes(prev => prev.map(n => n.id === id ? data : n).sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      ))
    }
    setSaving(false)
  }, [supabase])

  useEffect(() => {
    if (!activeId) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveNote(activeId, title, content)
    }, 800)
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
  }, [title, content, activeId, saveNote])

  function selectNote(note: Note) {
    setActiveId(note.id)
    setTitle(note.title)
    setContent(note.content)
    setPolishDone(false)
  }

  async function createNote() {
    const { data } = await supabase
      .from('notes')
      .insert({ title: 'Untitled note', content: '', user_id: user.id })
      .select()
      .single()
    if (data) {
      setNotes(prev => [data, ...prev])
      selectNote(data)
    }
  }

  async function deleteNote(id: string) {
    await supabase.from('notes').delete().eq('id', id)
    const remaining = notes.filter(n => n.id !== id)
    setNotes(remaining)
    if (remaining.length > 0) {
      selectNote(remaining[0])
    } else {
      setActiveId(null)
      setTitle('')
      setContent('')
    }
  }

  async function polishNote() {
    if (!content.trim()) return
    setPolishing(true)
    setPolishDone(false)
    try {
      const res = await fetch('/api/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      const data = await res.json()
      if (data.polished) {
        setContent(data.polished)
        setPolishDone(true)
        setTimeout(() => setPolishDone(false), 3000)
      }
    } finally {
      setPolishing(false)
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/auth')
  }

  function formatDate(iso: string) {
    const d = new Date(iso)
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="h-screen flex bg-paper overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 flex-shrink-0 overflow-hidden`}>
        <div className="w-72 h-full flex flex-col border-r border-gray-200 bg-white">
          {/* Sidebar header */}
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center">
                <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <span className="font-semibold text-ink text-sm">Notepad</span>
            </div>
            <button
              onClick={createNote}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-accent-light text-accent transition-colors"
              title="New note"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>

          {/* Notes list */}
          <div className="flex-1 overflow-y-auto py-2">
            {notes.length === 0 ? (
              <div className="text-center text-muted text-sm py-12 px-4">
                <p>No notes yet.</p>
                <button onClick={createNote} className="text-accent mt-1 hover:underline">Create your first note</button>
              </div>
            ) : (
              notes.map(note => (
                <button
                  key={note.id}
                  onClick={() => selectNote(note)}
                  className={`w-full text-left px-4 py-3 hover:bg-paper transition-colors border-l-2 ${
                    activeId === note.id ? 'border-accent bg-accent-light' : 'border-transparent'
                  }`}
                >
                  <p className="text-sm font-medium text-ink truncate">
                    {note.title || 'Untitled note'}
                  </p>
                  <p className="text-xs text-muted mt-0.5 truncate">{note.content || 'No content'}</p>
                  <p className="text-xs text-muted mt-1">{formatDate(note.updated_at)}</p>
                </button>
              ))
            )}
          </div>

          {/* User footer */}
          <div className="p-4 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted truncate max-w-[160px]">{user.email}</p>
              <button
                onClick={signOut}
                className="text-xs text-muted hover:text-danger transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main editor */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="h-14 border-b border-gray-200 flex items-center px-4 gap-3 bg-white">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-paper text-muted transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex-1" />

          {activeId && (
            <>
              {/* Save status */}
              <span className={`text-xs transition-opacity ${saving ? 'opacity-100 text-muted' : 'opacity-0'}`}>
                Saving…
              </span>

              {/* Polish button */}
              <button
                onClick={polishNote}
                disabled={polishing || !content.trim()}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  polishDone
                    ? 'bg-green-100 text-green-700'
                    : 'bg-accent-light text-accent hover:bg-accent hover:text-white disabled:opacity-50 disabled:cursor-not-allowed'
                }`}
              >
                {polishing ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Polishing…
                  </>
                ) : polishDone ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Polished!
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                    </svg>
                    Polish with AI
                  </>
                )}
              </button>

              {/* Delete button */}
              <button
                onClick={() => activeId && deleteNote(activeId)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-muted hover:text-danger transition-colors"
                title="Delete note"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* Editor area */}
        {activeId ? (
          <div className="flex-1 overflow-y-auto p-8 max-w-3xl mx-auto w-full animate-fade-in">
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Note title"
              className="w-full text-2xl font-semibold text-ink bg-transparent border-none focus:outline-none placeholder-gray-300 mb-2 font-sans"
            />
            <p className="text-xs text-muted mb-6 font-mono">
              {activeNote ? `Last edited ${formatDate(activeNote.updated_at)}` : ''}
            </p>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Start writing…"
              className="w-full min-h-[calc(100vh-240px)] text-base text-ink bg-transparent border-none resize-none placeholder-gray-300 leading-relaxed font-sans"
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 bg-accent-light rounded-2xl flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-ink mb-1">No note selected</h2>
            <p className="text-muted text-sm mb-4">Select a note from the sidebar or create a new one</p>
            <button
              onClick={createNote}
              className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-600 transition-colors"
            >
              Create a note
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
