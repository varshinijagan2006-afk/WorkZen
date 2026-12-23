
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  Edit3,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';

export default function TeamsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchTeams = useCallback(async () => {
    setLoading(true);

    try {
      const { data } = await api.get('/teams', {
        params: search ? { search } : {},
      });

      setTeams(data.data || []);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load teams.').message);
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  const openCreateModal = () => {
    setEditingTeam(null);
    setForm({ name: '', description: '' });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (team) => {
    setEditingTeam(team);
    setForm({
      name: team.name,
      description: team.description || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});

    try {
      if (editingTeam) {
        await api.put(`/teams/${editingTeam.id}`, form);
        toast.success('Team updated.');
      } else {
        await api.post('/teams', form);
        toast.success('Team created.');
      }

      setModalOpen(false);
      fetchTeams();
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to save team.');
      setErrors(parsed.errors);
      toast.error(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (team) => {
    if (!window.confirm(`Delete "${team.name}" and all of its tasks?`)) return;

    try {
      await api.delete(`/teams/${team.id}`);
      toast.success('Team deleted.');
      fetchTeams();
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to delete team.').message);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9F7] border border-[#E5E9E3] text-sm text-[#17221D] placeholder-[#9AA39C] focus:outline-none focus:border-[#6D9B80] focus:ring-2 focus:ring-[#6D9B80]/10 transition';

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17221D]">Teams</h2>
          <p className="text-sm text-[#78827B] mt-1">
            {isAdmin
              ? 'Manage all workspace teams and members'
              : 'Teams you belong to'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#9AA39C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teams..."
              className="w-full sm:w-64 pl-9 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E5E9E3] text-sm text-[#17221D] placeholder-[#9AA39C] focus:outline-none focus:border-[#6D9B80] focus:ring-2 focus:ring-[#6D9B80]/10 transition"
            />
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New Team
            </button>
          )}
        </div>
      </div>

      {/* Teams Content */}
      {loading ? (
        <div className="bg-white border border-[#E5E9E3] rounded-2xl p-12 flex justify-center">
          <div className="w-8 h-8 border-2 border-[#6D9B80] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : teams.length === 0 ? (
        <div className="bg-white border border-[#E5E9E3] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-[#E7F0E9] flex items-center justify-center">
            <Users className="w-6 h-6 text-[#6D9B80]" />
          </div>

          <p className="text-base font-semibold text-[#17221D]">
            No teams found
          </p>

          <p className="text-sm text-[#78827B] mt-1">
            {isAdmin
              ? 'Create your first team to start organizing tasks.'
              : 'You have not been added to any team yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map((team) => (
            <div
              key={team.id}
              className="bg-white border border-[#E5E9E3] hover:border-[#C9D8CC] rounded-2xl p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <Link
                    to={`/teams/${team.id}`}
                    className="text-lg font-semibold text-[#17221D] hover:text-[#6D9B80] transition-colors"
                  >
                    {team.name}
                  </Link>

                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(team)}
                        className="p-2 rounded-lg text-[#78827B] hover:text-[#385F4B] hover:bg-[#E7F0E9] transition-colors"
                        title="Edit team"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(team)}
                        className="p-2 rounded-lg text-[#78827B] hover:text-[#C66F58] hover:bg-[#FCEEE9] transition-colors"
                        title="Delete team"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-[#78827B] leading-relaxed line-clamp-2 mb-5">
                  {team.description || 'No description added.'}
                </p>
              </div>

              {/* Team Statistics */}
              <div className="pt-4 border-t border-[#E9ECE7] flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-4 text-[#78827B]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#6D9B80]" />
                    {team.members_count ?? team.members?.length ?? 0} members
                  </span>

                  <span className="inline-flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5 text-[#9AA39C]" />
                    {team.tasks_count ?? 0} tasks
                  </span>
                </div>

                <Link
                  to={`/teams/${team.id}`}
                  className="inline-flex items-center gap-1 text-[#59846B] font-semibold hover:text-[#385F4B] transition-colors"
                >
                  Open
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Team Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17221D]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white border border-[#E5E9E3] rounded-2xl shadow-2xl overflow-hidden">

            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E9ECE7]">
              <div>
                <h3 className="text-lg font-semibold text-[#17221D]">
                  {editingTeam ? 'Edit Team' : 'Create Team'}
                </h3>
                <p className="text-xs text-[#78827B] mt-0.5">
                  {editingTeam
                    ? 'Update your team details'
                    : 'Add a new team to your workspace'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-[#78827B] hover:text-[#17221D] hover:bg-[#F5F6F2] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#445149] mb-1.5">
                  Team Name *
                </label>

                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g., Mobile Engineering"
                  className={inputClass}
                />

                {errors.name && (
                  <p className="text-xs text-[#C66F58] mt-1.5">
                    {errors.name[0]}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#445149] mb-1.5">
                  Description
                </label>

                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="What does this team own?"
                  className={`${inputClass} resize-none`}
                />

                {errors.description && (
                  <p className="text-xs text-[#C66F58] mt-1.5">
                    {errors.description[0]}
                  </p>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E5E9E3] text-sm font-medium text-[#59645D] hover:bg-[#F5F6F2] transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
                >
                  {saving
                    ? 'Saving...'
                    : editingTeam
                      ? 'Save Changes'
                      : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
