import { AlertCircle } from 'lucide-react';

const PRIORITY_STYLES = {
  low: 'bg-[#F5F6F2] text-[#78827B] border-[#E5E9E3]',
  medium: 'bg-[#E7F0E9] text-[#4A755C] border-[#6D9B80]/30',
  high: 'bg-[#FDF1EC] text-[#B85D40] border-[#E99578]/50',
};

const STATUS_STYLES = {
  todo: 'bg-[#F5F6F2] text-[#78827B] border-[#E5E9E3]',
  in_progress: 'bg-[#E7F0E9] text-[#4A755C] border-[#6D9B80]/30',
  completed: 'bg-[#6D9B80]/15 text-[#17221D] border-[#6D9B80]/40',
};

const STATUS_LABELS = {
  todo: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
        PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          priority === 'high'
            ? 'bg-[#E99578]'
            : priority === 'medium'
              ? 'bg-[#6D9B80]'
              : 'bg-[#78827B]'
        }`}
      />
      {priority}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        STATUS_STYLES[status] || STATUS_STYLES.todo
      }`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function OverdueBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FDF1EC] text-[#B85D40] border border-[#E99578]/50">
      <AlertCircle className="w-3 h-3 text-[#E99578]" />
      Overdue
    </span>
  );
}

export function RoleBadge({ role }) {
  const isElevated = role === 'admin' || role === 'lead';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
        isElevated
          ? 'bg-[#E7F0E9] text-[#17221D] border-[#6D9B80]/40'
          : 'bg-[#F5F6F2] text-[#78827B] border-[#E5E9E3]'
      }`}
    >
      {role}
    </span>
  );
}
