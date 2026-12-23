
import { useState } from 'react';
import { UserRound, Mail, Lock, Save } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';
import { RoleBadge } from '../components/common/Badges';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
    password_confirmation: '',
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const inputClass =
    'w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E9E3] text-sm text-[#17221D] placeholder-[#A0A9A2] focus:outline-none focus:ring-2 focus:ring-[#6D9B80]/20 focus:border-[#6D9B80] transition-colors';

  const labelClass =
    'block text-xs font-semibold text-[#59645D] mb-2';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});

    const payload = {
      name: form.name,
      email: form.email,
      ...(form.password
        ? {
            password: form.password,
            password_confirmation: form.password_confirmation,
          }
        : {}),
    };

    try {
      const { data } = await api.put('/auth/profile', payload);

      setUser(data.user);

      setForm((prev) => ({
        ...prev,
        password: '',
        password_confirmation: '',
      }));

      toast.success('Profile updated successfully.');
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to update profile.');
      setErrors(parsed.errors);
      toast.error(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">

      {/* Page Heading */}
      <div>
        <h2 className="text-2xl font-bold text-[#17221D]">
          My Profile
        </h2>
        <p className="text-sm text-[#78827B] mt-1">
          Manage your personal information and account settings.
        </p>
      </div>

      {/* Profile Overview */}
      <div className="bg-white border border-[#E5E9E3] rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#E7F0E9] text-[#385F4B] flex items-center justify-center">
              <UserRound className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#17221D]">
                {user?.name}
              </h3>
              <p className="text-sm text-[#78827B] mt-1">
                {user?.email}
              </p>
            </div>
          </div>

          <RoleBadge role={user?.role} />
        </div>
      </div>

      {/* Account Details */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E9E3] rounded-2xl p-6 shadow-sm space-y-6"
      >
        <div>
          <h3 className="text-base font-semibold text-[#17221D]">
            Account Details
          </h3>
          <p className="text-xs text-[#78827B] mt-1">
            Update your name and email address.
          </p>
        </div>

        <div className="space-y-5">

          {/* Full Name */}
          <div>
            <label className={labelClass}>
              Full Name
            </label>

            <div className="relative">
              <UserRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA49C]" />

              <input
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                className={`${inputClass} pl-10`}
                placeholder="Enter your full name"
              />
            </div>

            {errors.name && (
              <p className="text-xs text-[#D97757] mt-1.5">
                {errors.name[0]}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className={labelClass}>
              Email Address
            </label>

            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA49C]" />

              <input
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                className={`${inputClass} pl-10`}
                placeholder="Enter your email address"
              />
            </div>

            {errors.email && (
              <p className="text-xs text-[#D97757] mt-1.5">
                {errors.email[0]}
              </p>
            )}
          </div>
        </div>

        {/* Password Section */}
        <div className="pt-5 border-t border-[#E5E9E3] space-y-5">

          <div>
            <h3 className="text-base font-semibold text-[#17221D]">
              Change Password
            </h3>
            <p className="text-xs text-[#78827B] mt-1">
              Leave these fields blank if you don't want to change your password.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

            {/* New Password */}
            <div>
              <label className={labelClass}>
                New Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA49C]" />

                <input
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="Enter new password"
                  className={`${inputClass} pl-10`}
                />
              </div>

              {errors.password && (
                <p className="text-xs text-[#D97757] mt-1.5">
                  {errors.password[0]}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className={labelClass}>
                Confirm New Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA49C]" />

                <input
                  type="password"
                  value={form.password_confirmation}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      password_confirmation: e.target.value,
                    })
                  }
                  placeholder="Confirm new password"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4 border-t border-[#E5E9E3]">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
