
import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';
import { RoleBadge } from '../components/common/Badges';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'member',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', {
        params: { all: 1, ...(search ? { search } : {}) },
      });
      setUsers(data.data || []);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load users.').message);
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreate = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', password: '', role: 'member' });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (target) => {
    setEditingUser(target);
    setForm({
      name: target.name,
      email: target.email,
      password: '',
      role: target.role,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});

    const payload = {
      name: form.name,
      email: form.email,
      role: form.role,
      ...(form.password ? { password: form.password } : {}),
    };

    try {
      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        toast.success('User updated.');
      } else {
        await api.post('/users', payload);
        toast.success('User created.');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      const parsed = parseApiError(err, 'Could not save user.');
      setErrors(parsed.errors);
      toast.error(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (target) => {
    if (!window.confirm(`Delete user "${target.name}"?`)) return;
    try {
      await api.delete(`/users/${target.id}`);
      toast.success('User deleted.');
      fetchUsers();
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9F7] border border-[#E5E9E3] text-sm text-[#17221D] placeholder-[#9AA39C] focus:outline-none focus:border-[#6D9B80] focus:ring-2 focus:ring-[#6D9B80]/10 transition-colors';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17221D]">
            User Management
          </h2>
          <p className="text-sm text-[#78827B] mt-1">
            Manage workspace members, access and roles
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              className="w-full sm:w-64 pl-9 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E5E9E3] text-sm text-[#17221D] placeholder-[#9AA39C] focus:outline-none focus:border-[#6D9B80] focus:ring-2 focus:ring-[#6D9B80]/10"
            />
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E5E9E3] rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 flex justify-center">
            <div className="w-8 h-8 border-2 border-[#6D9B80] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#E7F0E9] flex items-center justify-center">
              <Search className="w-5 h-5 text-[#6D9B80]" />
            </div>
            <p className="text-sm font-semibold text-[#17221D]">
              No users found
            </p>
            <p className="text-sm text-[#78827B] mt-1">
              Try another search or add a new workspace member.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E9E3] text-xs font-semibold uppercase tracking-wider text-[#78827B] bg-[#F8F9F7]">
                  <th className="py-3.5 px-5">Name</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Teams</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9E3] text-sm">
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-[#F8F9F7] transition-colors"
                  >
                    <td className="py-3.5 px-5 font-medium text-[#17221D]">
                      {u.name}
                      {u.id === currentUser?.id && (
                        <span className="ml-2 text-xs font-normal text-[#78827B]">
                          (You)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#78827B]">
                      {u.email}
                    </td>
                    <td className="py-3.5 px-4">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="py-3.5 px-4 text-[#78827B]">
                      {u.teams_count ?? 0}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="p-2 rounded-lg text-[#78827B] hover:text-[#385F4B] hover:bg-[#E7F0E9] transition-colors"
                          title="Edit user"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            className="p-2 rounded-lg text-[#78827B] hover:text-[#C66F55] hover:bg-[#FCEDE8] transition-colors"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17221D]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white border border-[#E5E9E3] rounded-2xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E9E3]">
              <div>
                <h3 className="text-lg font-semibold text-[#17221D]">
                  {editingUser ? 'Edit User' : 'Add User'}
                </h3>
                <p className="text-xs text-[#78827B] mt-0.5">
                  {editingUser
                    ? 'Update workspace member details'
                    : 'Add a new member to your workspace'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-[#78827B] hover:text-[#17221D] hover:bg-[#F8F9F7] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#46534A] mb-1.5">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                />
                {errors.name && (
                  <p className="text-xs text-[#C66F55] mt-1">
                    {errors.name[0]}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#46534A] mb-1.5">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={inputClass}
                />
                {errors.email && (
                  <p className="text-xs text-[#C66F55] mt-1">
                    {errors.email[0]}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#46534A] mb-1.5">
                  {editingUser ? 'New Password (optional)' : 'Password *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className={inputClass}
                />
                {errors.password && (
                  <p className="text-xs text-[#C66F55] mt-1">
                    {errors.password[0]}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#46534A] mb-1.5">
                  Role
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className={inputClass}
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E5E9E3] text-sm font-medium text-[#46534A] hover:bg-[#F8F9F7] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

