
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const SignUp = () => {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSignup = async (event) => {
    event.preventDefault()
    setError('')

    if (loading) return

    setLoading(true)

    try {
      const response = await fetch(
        'https://chat-bot-ttan.onrender.com/api/auth/signup',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name,
            email,
            phone,
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Signup failed.')
      }

      // Redirect only after successful registration
      navigate('/login', {
        state: {
          registered: true,
          email: email.trim().toLowerCase(),
        },
      })
    } catch (error) {
      setError(
        error.message === 'Failed to fetch'
          ? 'Cannot connect to the server. Please try again.'
          : error.message || 'Unable to create your account.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[#080b19] px-4 py-5 sm:px-6">

      {/* Background glow */}
      <div className="pointer-events-none absolute -left-32 top-0 h-72 w-72 rounded-full bg-indigo-600/20 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-violet-600/20 blur-[100px]" />

      {/* Main card */}
      <section className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl lg:h-[min(650px,calc(100vh-40px))] lg:min-h-[580px] lg:grid-cols-[0.9fr_1.1fr]">

        {/* Left branding panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-800 to-[#11152d] p-9 text-white lg:flex">

          <div className="absolute -right-24 -top-20 h-72 w-72 rounded-full bg-violet-400/30 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="pointer-events-none absolute right-[-65px] top-[150px] flex h-72 w-72 items-center justify-center rounded-full border border-white/10">
            <div className="flex h-56 w-56 items-center justify-center rounded-full border border-white/15">
              <div className="flex h-36 w-36 items-center justify-center rounded-full border border-white/20 bg-white/[0.06]">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-3xl font-bold">
                  AI
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 font-bold">
                AI
              </div>
              <span className="text-lg font-semibold">
                AI Assistant
              </span>
            </div>
          </div>

          <div className="relative z-10 mb-4">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              YOUR IDEAS, AMPLIFIED
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Think bigger.
              <br />
              Create smarter.
            </h1>

            <p className="mt-4 max-w-xs text-sm leading-6 text-indigo-100/90">
              Your personal AI workspace to explore ideas, solve problems,
              and bring your projects to life.
            </p>
          </div>

          <p className="relative z-10 text-xs text-indigo-200/70">
            A little curiosity can take you a long way.
          </p>
        </div>

        {/* Signup form */}
        <div className="flex items-center justify-center px-6 py-7 sm:px-10 lg:px-12 lg:py-8">
          <div className="w-full max-w-sm">

            <div className="mb-6 flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">
                AI
              </div>
              <span className="font-semibold text-slate-800">
                AI Assistant
              </span>
            </div>

            <div className="mb-6">
              <p className="mb-2 text-sm font-semibold text-indigo-600">
                GET STARTED
              </p>

              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Create account
              </h2>

              <p className="mt-2 text-sm leading-5 text-slate-500">
                Join us and start exploring what's possible.
              </p>
            </div>

            <form onSubmit={handleSignup} className="space-y-4">

              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Full name
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
               <div>
        <label
    htmlFor="phone"
    className="mb-1.5 block text-sm font-medium text-slate-700"
     >
    Mobile number
    </label>

    <input
    id="phone"
    name="phone"
    type="tel"
    autoComplete="tel"
    placeholder="Enter your mobile number"
    value={phone}
    onChange={(event) => setPhone(event.target.value)}
    pattern="[0-9]{10}"
    maxLength={10}
    required
    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
  />
    </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 pr-16 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Creating account...' : 'Create account →'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Log in
              </Link>
            </p>

            <p className="mt-5 text-center text-xs text-slate-400">
              Your journey starts with a single question.
            </p>

          </div>
        </div>
      </section>
    </main>
  )
}

export default SignUp
