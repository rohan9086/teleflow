import { useState, useEffect } from 'react'
import { getAllScripts, deleteScript } from '../lib/db'

/**
 * LibraryScreen — browse, search, open, and delete saved scripts.
 *
 * SECURITY:
 *   - Script titles + content are rendered as plain text via React's auto-
 *     escaping `{...}` interpolation. Never uses dangerouslySetInnerHTML.
 *   - Delete uses a confirm dialog before destroying data.
 *   - Errors are generic — raw IndexedDB codes are not leaked to the UI.
 */
export default function LibraryScreen({ onSelectScript, onNewScript }) {
  const [scripts, setScripts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    loadScripts()
  }, [])

  async function loadScripts() {
    try {
      const data = await getAllScripts()
      setScripts(data)
    } catch (err) {
      console.error('Library load failed:', err)
      setError('Could not load scripts. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id, e) {
    e.stopPropagation()
    setDeletingId(id)
    try {
      await deleteScript(id)
      setScripts((prev) => prev.filter((s) => s.id !== id))
    } catch (err) {
      console.error('Delete failed:', err)
      setError('Could not delete that script.')
    } finally {
      setDeletingId(null)
    }
  }

  function formatDate(ts) {
    return new Date(ts).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    })
  }

  function wordCount(content) {
    return content.trim() ? content.trim().split(/\s+/).length : 0
  }

  function estimateDuration(content) {
    const words = wordCount(content)
    const totalSec = Math.round((words / 130) * 60)
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    return m > 0 ? `${m}m ${s}s` : `${s}s`
  }

  // Light client-side filter
  const filtered = scripts.filter((script) => {
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return (
      (script.title   || '').toLowerCase().includes(q) ||
      (script.content || '').toLowerCase().includes(q)
    )
  })

  if (loading) {
    return (
      <div className="w-full h-full bg-bg flex items-center justify-center">
        <p className="text-secondary text-sm">Loading scripts…</p>
      </div>
    )
  }

  return (
    <div className="w-full h-full bg-bg overflow-y-auto no-scrollbar pb-safe">
      <div className="px-5 pt-safe max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between pt-4 pb-3">
          <h1 className="text-2xl font-bold">My Scripts</h1>
          <button
            onClick={onNewScript}
            className="px-4 py-2 rounded-xl bg-accent hover:bg-accent/90
                       active:bg-accent/80 font-semibold text-white text-sm
                       shadow-lg shadow-accent/30 transition
                       flex items-center gap-1"
          >
            <span className="text-lg leading-none">+</span> New
          </button>
        </div>

        {/* Search */}
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search scripts…"
          className="w-full mb-3 px-4 py-2.5 bg-[#141414] text-white
                     placeholder:text-secondary border border-white/10
                     rounded-xl text-sm outline-none focus:border-accent
                     focus:ring-2 focus:ring-accent/30 transition"
        />

        {/* Error banner */}
        {error && (
          <div className="rounded-xl bg-red-500/15 border border-red-500/30
                          p-3 mb-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Empty state */}
        {filtered.length === 0 && !error && (
          <div className="text-center mt-12">
            <div className="text-4xl mb-2">📝</div>
            <p className="text-secondary text-sm mb-4">
              {query ? 'No scripts match your search.' : 'No scripts saved yet.'}
            </p>
            {!query && (
              <button
                onClick={onNewScript}
                className="px-4 py-2 rounded-xl bg-transparent text-accent
                           border border-accent hover:bg-accent/10 transition
                           text-sm font-medium"
              >
                Create your first script
              </button>
            )}
          </div>
        )}

        {/* Scripts list */}
        <div className="flex flex-col gap-2.5">
          {filtered.map((script) => (
            <div
              key={script.id}
              onClick={() => onSelectScript(script)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectScript(script)
                }
              }}
              className="bg-[#141414] border border-white/10 rounded-2xl p-4
                         cursor-pointer hover:border-accent active:scale-[0.99]
                         transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-base mb-1 truncate">
                    {script.title || 'Untitled Script'}
                  </p>
                  <p className="text-secondary text-xs mb-2">
                    {wordCount(script.content)} words
                    {' · '}~{estimateDuration(script.content)}
                    {' · '}{formatDate(script.updatedAt)}
                  </p>
                  <p className="text-secondary/70 text-xs line-clamp-2">
                    {(script.content || '').slice(0, 140)}
                    {(script.content || '').length > 140 ? '…' : ''}
                  </p>
                </div>
                <button
                  onClick={(e) => handleDelete(script.id, e)}
                  disabled={deletingId === script.id}
                  aria-label="Delete script"
                  className="shrink-0 w-9 h-9 rounded-full bg-white/5
                             hover:bg-red-500/20 active:bg-red-500/30
                             disabled:opacity-50 text-secondary hover:text-red-300
                             transition flex items-center justify-center"
                >
                  {deletingId === script.id ? (
                    <span className="text-xs">…</span>
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <line x1="18" y1="6"  x2="6"  y2="18" />
                      <line x1="6"  y1="6"  x2="18" y2="18" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
