import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F5F6F2] wz-grid-bg text-[#17221D] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#E5E9E3] rounded-2xl p-8 text-center shadow-soft">
        <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-[#E7F0E9] border border-[#6D9B80]/30 flex items-center justify-center text-[#6D9B80]">
          <Compass className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#6D9B80] mb-2">
          404 — Page Not Found
        </p>
        <h1 className="text-2xl font-bold text-[#17221D] mb-2">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm text-[#78827B] mb-6">
          The route you requested does not exist or has been moved in WorkZen.
        </p>
        <Link to="/dashboard" className="wz-btn-primary">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
