
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setErrors({});

    try {
      const user = await login({ email, password });
      toast.success(`Welcome back, ${user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      const parsed = parseApiError(err, 'Invalid email or password.');
      setErrorMessage(parsed.message);
      setErrors(parsed.errors);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password');
    setErrorMessage('');
    setErrors({});
  };

  const inputClass =
    'w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F8F9F7] border border-[#E5E9E3] text-sm text-[#17221D] placeholder-[#9AA39C] focus:outline-none focus:border-[#6D9B80] focus:ring-2 focus:ring-[#6D9B80]/10 transition';

  return (
    <div className="min-h-screen bg-[#F5F6F2] text-[#17221D] flex items-center justify-center p-4">

      <div className="w-full max-w-md bg-white border border-[#E5E9E3] rounded-2xl p-8 shadow-sm">

        {/* Brand */}
        <div className="flex items-center gap-3 mb-7">
          <div className="w-11 h-11 rounded-xl bg-[#E7F0E9] flex items-center justify-center">
            <Zap className="w-5 h-5 text-[#59846B]" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-[#17221D]">
              Sign in to WorkZen
            </h1>
            <p className="text-xs text-[#78827B] mt-0.5">
              Team Task Management System
            </p>
          </div>
        </div>

        {/* Error Message */}
        {errorMessage && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-[#FCEEE9] border border-[#F3D4C8] text-sm text-[#A95743]">
            {errorMessage}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="block text-xs font-semibold text-[#445149] mb-1.5">
              Email Address
            </label>

            <div className="relative">
              <Mail className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@workzen.dev"
                className={inputClass}
              />
            </div>

            {errors.email && (
              <p className="text-xs text-[#C66F58] mt-1">
                {errors.email[0]}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#445149] mb-1.5">
              Password
            </label>

            <div className="relative">
              <Lock className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />

              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={inputClass}
              />
            </div>

            {errors.password && (
              <p className="text-xs text-[#C66F58] mt-1">
                {errors.password[0]}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] disabled:opacity-60 text-sm font-semibold text-white transition-colors shadow-sm"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        

        {/* Register Link */}
        <p className="text-center text-sm text-[#78827B] mt-6">
          New to WorkZen?{' '}
          <Link
            to="/register"
            className="text-[#59846B] hover:text-[#385F4B] hover:underline font-semibold"
          >
            Create an account
          </Link>
        </p>

      </div>
    </div>
  );
}

