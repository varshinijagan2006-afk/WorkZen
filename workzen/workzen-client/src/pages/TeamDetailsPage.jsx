
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2, UserPlus } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiErrors';
import {
  OverdueBadge,
  PriorityBadge,
  RoleBadge,
  StatusBadge,
} from '../components/common/Badges';

export default function TeamDetailsPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [team, setTeam] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newUserId, setNewUserId] = useState('');
  const [newUserRole, setNewUserRole] = useState('member');
  const [adding, setAdding] = useState(false);

  const inputClass =
    'px-3 py-2 rounded-xl bg-[#F8F9F7] border border-[#E5E9E3] text-sm text-[#17221D] focus:outline-none focus:border-[#6D9B80] focus:ring-2 focus:ring-[#6D9B80]/10 transition';

  const fetchDetails = useCallback(async () => {
    setLoading(true);

    try {
      const requests = [
        api.get(`/teams/${id}`),
        api.get('/tasks', { params: { team: id, per_page: 10 } }),
      ];

      if (isAdmin) {
        requests.push(api.get('/users', { params: { all: 1 } }));
      }

      const [teamRes, tasksRes, usersRes] = await Promise.all(requests);

      setTeam(teamRes.data.team);
      setTasks(tasksRes.data.data || []);

      if (usersRes) {
        setAllUsers(usersRes.data.data || []);
      }
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load team details.').message);
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, toast]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  if (loading) {
    return (
      <div className="bg-white border border-[#E5E9E3] rounded-2xl p-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-[#6D9B80] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!team) {
    return (
      <div className="bg-white border border-[#E5E9E3] rounded-2xl p-8 text-center">
        <p className="text-[#17221D] font-medium mb-4">
          Team not found or inaccessible.
        </p>
        <Link
          to="/teams"
          className="text-sm text-[#59846B] hover:text-[#385F4B] hover:underline"
        >
          Back to Teams
        </Link>
      </div>
    );
  }

  const memberIds = new Set((team.members || []).map((member) => String(member.id)));
  const availableUsers = allUsers.filter((user) => !memberIds.has(String(user.id)));

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newUserId) return;

    setAdding(true);

    try {
      const { data } = await api.post(`/teams/${team.id}/members`, {
        user_id: Number(newUserId),
        role: newUserRole,
      });

      setTeam(data.team);
      setNewUserId('');
      setNewUserRole('member');
      toast.success('Member added to team.');
    } catch (err) {
      toast.error(parseApiError(err, 'Could not add member.').message);
    } finally {
      setAdding(false);
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    try {
      const { data } = await api.patch(`/teams/${team.id}/members/${userId}`, {
        role: nextRole,
      });

      setTeam(data.team);
      toast.success('Member role updated.');
    } catch (err) {
      toast.error(parseApiError(err, 'Could not update role.').message);
    }
  };

  const handleRemoveMember = async (member) => {
    if (!window.confirm(`Remove ${member.name} from ${team.name}?`)) return;

    try {
      const { data } = await api.delete(
        `/teams/${team.id}/members/${member.id}`
      );

      setTeam(data.team);
      toast.success('Member removed.');
      fetchDetails();
    } catch (err) {
      toast.error(parseApiError(err, 'Could not remove member.').message);
    }
  };

  return (
    <div className="space-y-6">

      {/* Back Navigation */}
      <Link
        to="/teams"
        className="inline-flex items-center gap-2 text-sm text-[#78827B] hover:text-[#385F4B] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Teams
      </Link>

      {/* Team Overview */}
      <div className="bg-white border border-[#E5E9E3] rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#17221D]">
              {team.name}
            </h2>
            <p className="text-sm text-[#78827B] mt-1">
              {team.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-[#E7F0E9] text-[#385F4B] font-medium">
              {team.members?.length ?? 0} Members
            </span>

            <span className="px-3 py-1.5 rounded-xl bg-[#F5F6F2] border border-[#E5E9E3] text-[#59645D] font-medium">
              {team.tasks_count ?? tasks.length} Tasks
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Members Panel */}
        <div className="bg-white border border-[#E5E9E3] rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#17221D]">
              Team Members
            </h3>

            <span className="text-xs text-[#78827B]">
              {team.members?.length ?? 0} members
            </span>
          </div>

          {/* Add Member */}
       
{/* Add Member */}
{isAdmin && (
  <form
    onSubmit={handleAddMember}
    className="flex flex-col gap-3 p-4 rounded-xl bg-[#F8F9F7] border border-[#E5E9E3]"
  >
    <select
      value={newUserId}
      onChange={(e) => setNewUserId(e.target.value)}
      required
      className={`w-full min-w-0 ${inputClass}`}
    >
      <option value="">Select user to add...</option>

      {availableUsers.map((u) => (
        <option key={u.id} value={u.id}>
          {u.name} ({u.email})
        </option>
      ))}
    </select>

    <div className="flex flex-col sm:flex-row gap-3">
      <select
        value={newUserRole}
        onChange={(e) => setNewUserRole(e.target.value)}
        className={`w-full sm:flex-1 min-w-0 ${inputClass}`}
      >
        <option value="member">Member</option>
        <option value="lead">Lead</option>
      </select>

      <button
        type="submit"
        disabled={adding || !newUserId}
        className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#6D9B80] hover:bg-[#59846B] disabled:opacity-50 text-sm font-semibold text-white transition-colors"
      >
        <UserPlus className="w-4 h-4" />
        {adding ? 'Adding...' : 'Add Member'}
      </button>
    </div>
  </form>
)}


          {/* Member List */}
          <div className="space-y-2.5">
            {team.members?.length ? (
              team.members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8F9F7] border border-[#E9ECE7]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#17221D] truncate">
                      {member.name}
                    </p>

                    <p className="text-xs text-[#78827B] truncate">
                      {member.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isAdmin ? (
                      <>
                        <select
                          value={member.team_role || 'member'}
                          onChange={(e) =>
                            handleRoleChange(member.id, e.target.value)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E9E3] text-xs text-[#445149] focus:outline-none focus:border-[#6D9B80]"
                        >
                          <option value="member">Member</option>
                          <option value="lead">Lead</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member)}
                          className="p-1.5 rounded-lg text-[#9AA39C] hover:text-[#C66F58] hover:bg-[#FCEEE9] transition-colors"
                          title="Remove from team"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <RoleBadge role={member.team_role || 'member'} />
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-[#78827B] py-3">
                No members in this team yet.
              </p>
            )}
          </div>
        </div>

        {/* Team Tasks */}
        <div className="bg-white border border-[#E5E9E3] rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#17221D]">
              Team Tasks
            </h3>

            <Link
              to="/tasks"
              className="text-xs font-semibold text-[#59846B] hover:text-[#385F4B] hover:underline"
            >
              Manage in Tasks
            </Link>
          </div>

          {tasks.length === 0 ? (
            <p className="text-sm text-[#78827B] py-4">
              No tasks assigned to this team yet.
            </p>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="p-3.5 rounded-xl bg-[#F8F9F7] border border-[#E9ECE7] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#17221D] truncate">
                      {task.title}
                    </p>

                    <p className="text-xs text-[#78827B] mt-0.5">
                      {task.assignee?.name || 'Unassigned'}
                      {task.due_date ? ` • Due ${task.due_date}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    {task.is_overdue && <OverdueBadge />}
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
