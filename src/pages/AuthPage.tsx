import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, Scissors, ShoppingBasket, Sparkles, Wrench } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useApp } from '../context/AppContext';
import type { BusinessCategory } from '../types';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, signup, resetPassword, loginDemo, isFirebaseLive } = useApp();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    if (mode === 'login') {
      const res = await login(email, password);
      setLoading(false);
      if (!res.ok) {
        setError(res.error || 'Login failed');
        return;
      }
      navigate('/dashboard');
      return;
    }

    if (mode === 'signup') {
      const res = await signup(name, email, phone, password);
      setLoading(false);
      if (!res.ok) {
        setError(res.error || 'Sign up failed');
        return;
      }
      navigate('/select-business');
      return;
    }

    const res = await resetPassword(email);
    setLoading(false);
    if (res.ok) setInfo(res.message);
    else setError(res.message);
  };

  const handleDemoLogin = (category: BusinessCategory) => {
    loginDemo(category);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <Link to="/">
          <Logo />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={16} /> Back to Home
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-4xl w-full grid md:grid-cols-12 gap-6 items-stretch">
          {/* Form Card */}
          <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <div className="flex gap-2 p-1 bg-slate-100 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Create Account
              </button>
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              {mode === 'login' && 'Welcome Back to DukaanPlus'}
              {mode === 'signup' && 'Create Your Business Account'}
              {mode === 'forgot' && 'Reset Your Password'}
            </h1>
            <p className="text-sm text-slate-500 mt-1 mb-6">
              {mode === 'login' && 'Sign in to manage your shop, orders, bookings, or repairs.'}
              {mode === 'signup' && 'Register in 1 minute and choose your business category.'}
              {mode === 'forgot' && 'Enter your email address to receive password reset steps.'}
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}
            {info && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                {info}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Owner Full Name
                    </label>
                    <input
                      required
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rajesh Sharma"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourshop.in"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => setMode('forgot')}
                        className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <button
                disabled={loading}
                type="submit"
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In to Dashboard'
                  : mode === 'signup'
                  ? 'Continue to Business Selection'
                  : 'Send Reset Instructions'}
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <KeyRound size={14} /> Back to Login
                </button>
              )}
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
              Auth Mode:{' '}
              <span className="font-semibold text-slate-700">
                {isFirebaseLive
                  ? 'Firebase Authentication Connected'
                  : 'Local Demo Mode (Instant browser storage — add Firebase keys in .env for cloud sync)'}
              </span>
            </div>
          </div>

          {/* 1-Click Instant Demo Accounts */}
          <div className="md:col-span-5 bg-gradient-to-br from-blue-50 to-emerald-50/70 rounded-2xl border border-blue-200/70 p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-blue-700 text-xs font-semibold border border-blue-100 mb-3">
                <Sparkles size={13} /> Instant Demo Access
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Test Any Supported Business in 1 Click
              </h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Explore pre-populated sample businesses with real products, appointments, repair
                jobs, invoices, and storefronts.
              </p>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('grocery')}
                  className="w-full text-left p-3.5 rounded-xl bg-white hover:border-emerald-400 border border-slate-200 shadow-sm transition-all flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <ShoppingBasket size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900">Sharma Kirana &amp; Supermart</p>
                    <p className="text-xs text-slate-500">Grocery Store Dashboard</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoLogin('salon')}
                  className="w-full text-left p-3.5 rounded-xl bg-white hover:border-blue-400 border border-slate-200 shadow-sm transition-all flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Scissors size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900">Glow &amp; Grace Unisex Salon</p>
                    <p className="text-xs text-slate-500">Salon &amp; Appointments Dashboard</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoLogin('repair')}
                  className="w-full text-left p-3.5 rounded-xl bg-white hover:border-indigo-400 border border-slate-200 shadow-sm transition-all flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <Wrench size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900">QuickFix Mobile &amp; Laptop Care</p>
                    <p className="text-xs text-slate-500">Repair Shop Dashboard</p>
                  </div>
                </button>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-6">
              Want to register a brand new business instead? Use Create Account or go directly to{' '}
              <Link to="/select-business" className="text-blue-600 font-semibold hover:underline">
                Business Selection
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
