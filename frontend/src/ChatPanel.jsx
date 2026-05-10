import { useState, useRef, useEffect } from 'react'
import { sendChat } from './api'

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isUser
            ? 'bg-indigo-600 text-white rounded-br-sm'
            : 'bg-[#1e1e2e] text-slate-200 rounded-bl-sm'
        }`}
      >
        {msg.content}
        {msg.highlighted_ids?.length > 0 && (
          <div className="mt-1.5 text-xs opacity-60">
            {msg.highlighted_ids.length} node{msg.highlighted_ids.length > 1 ? 's' : ''} highlighted
          </div>
        )}
      </div>
    </div>
  )
}

export default function ChatPanel({ onHighlight }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi! I can query your filesystem graph. Try "find all Python files" or "show me the 10 largest files".',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend() {
    const text = input.trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text }
    const nextMessages = [...messages, userMsg]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)

    try {
      // Build history in OpenAI format (exclude highlighted_ids)
      const history = messages.map(m => ({ role: m.role, content: m.content }))
      const result = await sendChat(text, history)

      const assistantMsg = {
        role: 'assistant',
        content: result.answer,
        highlighted_ids: result.highlighted_ids,
      }
      setMessages([...nextMessages, assistantMsg])

      if (result.highlighted_ids?.length > 0) {
        onHighlight(result.highlighted_ids)
      }
    } catch (err) {
      setMessages([
        ...nextMessages,
        { role: 'assistant', content: `Error: ${err.message}` },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full bg-[#111118] border-l border-[#1e1e2e]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#1e1e2e]">
        <h2 className="text-sm font-semibold text-slate-200">AI Query</h2>
        <p className="text-xs text-slate-500 mt-0.5">Ask anything about your files</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map((m, i) => (
          <Message key={i} msg={m} />
        ))}
        {loading && (
          <div className="flex justify-start mb-3">
            <div className="bg-[#1e1e2e] px-4 py-2.5 rounded-2xl rounded-bl-sm">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-[#1e1e2e]">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about your files..."
            rows={1}
            className="flex-1 bg-[#1e1e2e] text-slate-200 placeholder-slate-600 text-sm px-3 py-2 rounded-xl resize-none outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm rounded-xl transition-colors"
          >
            ↑
          </button>
        </div>
        <p className="text-xs text-slate-600 mt-1.5">Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  )
}
