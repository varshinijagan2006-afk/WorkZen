
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User as UserIcon, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setErrors({});

    try {
      const user = await register(form);
      toast.success(`Account created! Welcome, ${user.name}.`);
      navigate('/dashboard');
    } catch (err) {
      const parsed = parseApiError(err, 'Registration failed.');
      setErrorMessage(parsed.message);
      setErrors(parsed.errors);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F8F9F7] border border-[#E5E9E3] text-sm text-[#17221D] placeholder-[#9AA39C] focus:outline-none focus:border-[#6D9B80] focus:ring-2 focus:ring-[#6D9B80]/10 transition-colors';

  return (
    <div className="min-h-screen bg-[#F5F6F2] text-[#17221D] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#E5E9E3] rounded-2xl p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-7">
          <div className="w-10 h-10 rounded-xl bg-[#E7F0E9] flex items-center justify-center">
            <Zap className="w-5 h-5 text-[#6D9B80]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#17221D]">
              Create WorkZen Account
            </h1>
            <p className="text-xs text-[#78827B] mt-0.5">
              Join your team workspace
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-[#FCEDE8] border border-[#F2D3C8] text-sm text-[#B9654D]">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46534A] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Jordan Lee"
                className={inputClass}
              />
            </div>
            {errors.name && (
              <p className="text-xs text-[#C66F55] mt-1">{errors.name[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46534A] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="jordan@workzen.dev"
                className={inputClass}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-[#C66F55] mt-1">{errors.email[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46534A] mb-1.5">
              Password (min 8 chars)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 8 characters"
                className={inputClass}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-[#C66F55] mt-1">{errors.password[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46534A] mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={form.password_confirmation}
                onChange={(e) =>
                  setForm({ ...form, password_confirmation: e.target.value })
                }
                placeholder="Repeat password"
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-[#78827B] mt-6">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-[#59846B] hover:text-[#385F4B] font-semibold"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

