
import React, { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { useNavigate } from 'react-router-dom'

const Dashboard = () => {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [isThinking, setIsThinking] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [remainingPrompts, setRemainingPrompts] = useState(10)
  const [totalPrompts, setTotalPrompts] = useState(10)
  const [showUpgradePopup, setShowUpgradePopup] = useState(false)

  const navigate = useNavigate()

  // Check authentication and fetch the user's saved prompt balance
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch(
          'https://chat-bot-ttan.onrender.com/api/auth/me',
          {
            method: 'GET',
            credentials: 'include'
          }
        )

        if (!response.ok) {
          navigate('/login', { replace: true })
          return
        }

        const data = await response.json()
        const user = data.user

        setCurrentUser(user)

        const remaining = user.remainingPrompts ?? 10
        const total = user.totalPrompts ?? 10

        setRemainingPrompts(remaining)
        setTotalPrompts(total)

        if (remaining <= 0) {
          setShowUpgradePopup(true)
        }
      } catch (error) {
        console.error('Authentication check failed:', error)
        navigate('/login', { replace: true })
      }
    }

    checkAuth()
  }, [navigate])

  // Logout
  const handleLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      const response = await fetch(
        'https://chat-bot-ttan.onrender.com/api/auth/logout',
        {
          method: 'POST',
          credentials: 'include'
        }
      )

      if (!response.ok) {
        throw new Error('Logout failed.')
      }

      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Logout error:', error)
      setLoggingOut(false)
    }
  }

  // Start a new chat
  const handleNewChat = () => {
    if (isThinking) return

    setMessages([])
    setInput('')
  }

  // Send message to AI
  const handleSend = async () => {
    const userMessage = input.trim()

    if (!userMessage || isThinking) return

    // Prevent sending when the known balance is zero
    if (remainingPrompts <= 0) {
      setShowUpgradePopup(true)
      return
    }

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: userMessage }
    ])

    setInput('')
    setIsThinking(true)

    try {
      const response = await fetch(
        'https://chat-bot-ttan.onrender.com/api/chat',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({ message: userMessage })
        }
      )

      const data = await response.json()

      // Update the prompt balance from the backend response
      if (typeof data.remainingPrompts === 'number') {
        setRemainingPrompts(data.remainingPrompts)
      }

      if (typeof data.totalPrompts === 'number') {
        setTotalPrompts(data.totalPrompts)
      }

      if (data.upgradeRequired) {
        setShowUpgradePopup(true)
      }

      if (!response.ok) {
        if (data.upgradeRequired) {
          return
        }

        throw new Error(
          data.reply || data.message || 'Something went wrong.'
        )
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply }
      ])

      // Show the popup when the last prompt has been consumed
      if (data.upgradeRequired || data.remainingPrompts === 0) {
        setShowUpgradePopup(true)
      }
    } catch (error) {
      console.error('Chat error:', error)

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'I couldn’t complete your request. Please try again in a moment.'
        }
      ])
    } finally {
      setIsThinking(false)
    }
  }

  // Fill input with a suggested prompt
  const handleSuggestion = (text) => {
    if (!isThinking && remainingPrompts > 0) {
      setInput(text)
    } else if (remainingPrompts <= 0) {
      setShowUpgradePopup(true)
    }
  }

  const suggestions = [
    {
      title: 'Explain React',
      description: 'Learn React concepts',
      prompt: 'Explain React'
    },
    {
      title: 'Help me code',
      description: 'Solve a coding problem',
      prompt: 'Help me code'
    },
    {
      title: 'Give me ideas',
      description: 'Find project ideas',
      prompt: 'Give me project ideas'
    }
  ]

  return (
    <div className="flex h-screen bg-white text-slate-800">

      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-950 text-white sm:flex">

        <div className="border-b border-slate-800 p-5">
          <h1 className="text-xl font-bold">AI Assistant</h1>
          <p className="mt-1 text-xs text-slate-400">
            Your personal AI chatbot
          </p>
        </div>

        {/* New Chat */}
        <div className="p-4">
          <button
            type="button"
            onClick={handleNewChat}
            disabled={isThinking}
            className="w-full rounded-xl border border-slate-700 px-4 py-3 text-left text-sm transition hover:border-indigo-500/50 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="mr-2 text-lg text-indigo-400">+</span>
            New Chat
          </button>
        </div>

        {/* Quick prompts */}
        <div className="flex-1 px-4">
          <p className="mb-3 text-xs uppercase tracking-wider text-slate-500">
            Quick prompts
          </p>

          <div className="space-y-2">
            {suggestions.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => handleSuggestion(item.prompt)}
                disabled={isThinking}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              >
                {item.title}
              </button>
            ))}
          </div>
        </div>

        {/* User information and prompt balance */}
        <div className="border-t border-slate-800 p-4">
          <div className="mb-4 rounded-xl bg-slate-900 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs capitalize text-slate-400">
                {currentUser?.plan || 'free'} plan
              </span>

              <span className="text-xs font-medium text-indigo-300">
                {remainingPrompts}/{totalPrompts}
              </span>
            </div>

            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{
                  width: `${
                    totalPrompts > 0
                      ? Math.min(
                          100,
                          Math.max(0, (remainingPrompts / totalPrompts) * 100)
                        )
                      : 0
                  }%`
                }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-400">
              {remainingPrompts} prompts remaining
            </p>

            
              <button
            type="button"
          onClick={() => navigate('/subscription')}
        className="mt-3 w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
       >
   ✦ Upgrade Plan
</button>
            
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 font-semibold uppercase text-white">
              {currentUser?.name
                ? currentUser.name.trim().charAt(0)
                : '?'}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {currentUser?.name || 'Loading user...'}
              </p>
              <p className="truncate text-xs text-slate-400">
                {currentUser?.email || ''}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat */}
      <main className="flex min-w-0 flex-1 flex-col">

        {/* Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="font-semibold">
              {messages.length ? 'Conversation' : 'New Chat'}
            </h2>
            <p className="text-xs text-slate-400">
              AI Assistant
            </p>
          </div>

          {/* Prompt balance */}
          <div className="hidden text-right sm:block">
            <p className="text-xs capitalize text-slate-400">
              {currentUser?.plan || 'free'} plan
            </p>
            <p className="text-sm font-semibold text-indigo-600">
              {remainingPrompts} / {totalPrompts} prompts left
            </p>
          </div>

          {/* Logout */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="group flex shrink-0 items-center gap-2 rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 to-pink-50 px-4 py-2.5 text-sm font-semibold text-rose-600 shadow-sm transition-all duration-200 hover:border-rose-300 hover:from-rose-100 hover:to-pink-100 hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-rose-300 border-t-rose-600" />
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            )}
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          {messages.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center py-10">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-700 text-2xl font-bold text-white shadow-lg shadow-indigo-200">
                AI
              </div>

              <h1 className="text-center text-3xl font-bold tracking-tight text-slate-900">
                How can I help you?
              </h1>

              <p className="mt-3 max-w-md text-center leading-6 text-slate-500">
                Ask questions, learn something new, or get help with your projects.
              </p>

              {/* Suggestion cards */}
              <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-3 md:grid-cols-3">
                {suggestions.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handleSuggestion(item.prompt)}
                    disabled={isThinking}
                    className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50/40 hover:shadow-md disabled:opacity-50"
                  >
                    <p className="font-semibold text-slate-700">
                      {item.title}
                    </p>
                    <p className="mt-2 text-sm leading-5 text-slate-500">
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-7">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex animate-message-in gap-3 ${
                    message.role === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 text-xs font-bold text-white shadow-sm">
                      AI
                    </div>
                  )}

                  <div
                    className={
                      message.role === 'user'
                        ? 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-indigo-600 px-4 py-3 leading-7 text-white shadow-sm'
                        : 'min-w-0 max-w-[90%] rounded-2xl rounded-bl-md border border-slate-100 bg-slate-50 px-4 py-4 text-slate-800 sm:px-5'
                    }
                  >
                    {message.role === 'assistant' ? (
                      <div className="markdown-content">
                        <ReactMarkdown>
                          {message.text}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      message.text
                    )}
                  </div>
                </div>
              ))}

              {/* Thinking indicator */}
              {isThinking && (
                <div className="flex animate-message-in items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 text-xs font-bold text-white shadow-sm">
                    AI
                  </div>

                  <div className="rounded-2xl rounded-bl-md border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/70 px-5 py-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <span className="thinking-dot h-2 w-2 rounded-full bg-indigo-500" />
                        <span className="thinking-dot h-2 w-2 rounded-full bg-indigo-500" />
                        <span className="thinking-dot h-2 w-2 rounded-full bg-indigo-500" />
                      </div>
                      <span className="text-sm font-medium text-slate-600">
                        Thinking...
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-400">
                      Preparing your response
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Message input */}
        <div className="shrink-0 border-t border-slate-100 bg-white/95 p-4 sm:p-5">
          <div className="mx-auto max-w-3xl">
            <form
              onSubmit={(event) => {
                event.preventDefault()
                handleSend()
              }}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm transition focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-50"
            >
              <input
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                disabled={isThinking || remainingPrompts <= 0}
                placeholder={
                  remainingPrompts <= 0
                    ? 'Upgrade your plan to continue chatting'
                    : isThinking
                      ? 'AI is preparing your answer...'
                      : 'Message AI Assistant...'
                }
                className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!input.trim() || isThinking || remainingPrompts <= 0}
                aria-label={isThinking ? 'Waiting for response' : 'Send message'}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xl text-white shadow-sm transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isThinking ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  '↑'
                )}
              </button>
            </form>

            <p className="mt-3 text-center text-xs text-slate-400">
              AI can make mistakes. Check important information.
            </p>
          </div>
        </div>
      </main>

      {/* Upgrade popup */}
      {showUpgradePopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-2xl text-indigo-600">
              ✦
            </div>

            <h2
              id="upgrade-title"
              className="text-2xl font-bold text-slate-900"
            >
              You've used all your prompts!
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              You've reached your current plan's prompt limit.
              Upgrade your plan to continue chatting with your AI Assistant.
            </p>

            <button
              type="button"
              onClick={() => navigate('/subscription')}
              className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              Upgrade Now
            </button>

            <button
              type="button"
              onClick={() => setShowUpgradePopup(false)}
              className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
