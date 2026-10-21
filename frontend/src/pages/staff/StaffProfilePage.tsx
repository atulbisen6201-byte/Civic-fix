import React, { useState } from 'react';
import { 
  HardHat, 
  Mail, 
  Phone, 
  Building2, 
  Calendar, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Save, 
  AlertCircle 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { formatDate } from '../../lib/utils';

export const StaffProfilePage: React.FC = () => {
  const { user } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '+91 99887 76655');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isAvailableForDispatch, setIsAvailableForDispatch] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
          Staff Officer Profile & Credentials
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Authorized municipal field workforce record and dispatch status
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Contact details and field availability preferences updated successfully.</span>
        </div>
      )}

      {/* Main Profile Card */}
      <Card className="glass-panel rounded-3xl border-white/80 shadow-subtle overflow-hidden">
        <div className="bg-forest-900 px-6 py-8 text-white flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            <img
              src={user?.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80'}
              alt={user?.name || 'Staff Officer'}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-forest-500 shadow-md"
            />
            <span className="absolute -bottom-1 -right-1 p-1 bg-emerald-500 rounded-full border-2 border-forest-900" title="Active On Duty" />
          </div>

          <div className="text-center sm:text-left space-y-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-black tracking-tight">{user?.name || 'Vikram Patel'}</h2>
              <span className="text-[11px] font-bold uppercase tracking-wider bg-forest-800 text-forest-200 px-2.5 py-0.5 rounded-full border border-forest-700">
                Staff Officer
              </span>
            </div>
            <p className="text-xs text-forest-200 font-medium flex items-center justify-center sm:justify-start gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>{user?.department || 'Public Works Department (PWD)'}</span>
            </p>
            <p className="text-[11px] text-forest-300">
              Municipal Employee ID: <strong className="text-white font-mono">CF-EMP-8842</strong>
            </p>
          </div>
        </div>

        <CardContent className="p-6 space-y-6">
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2">
              Officer Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Email Address</label>
                <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-mono">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span>{user?.email}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Assigned Department</label>
                <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium">
                  <HardHat className="w-4 h-4 text-slate-400" />
                  <span>{user?.department || 'Public Works Department (PWD)'}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Official Mobile Phone</label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  leftIcon={<Phone className="w-4 h-4" />}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Assigned Primary Zone</label>
                <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>Ward 24 - Central Municipal District</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="dispatchToggle"
                  checked={isAvailableForDispatch}
                  onChange={(e) => setIsAvailableForDispatch(e.target.checked)}
                  className="rounded text-forest-700 focus:ring-forest-600"
                />
                <label htmlFor="dispatchToggle" className="text-xs text-slate-700 font-medium">
                  Available for immediate emergency dispatch
                </label>
              </div>

              <Button type="submit" variant="primary" size="sm" leftIcon={<Save className="w-4 h-4" />}>
                Save Details
              </Button>
            </div>
          </form>

          {/* Performance & Clearance Badges */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-navy-900 mb-3">
              Municipal Authorization & Clearances
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-forest-700 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-navy-900">Level 2 Field Clearance</p>
                  <p className="text-[10px] text-slate-500">Inspection & Resolution Sign-off</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-sky-700 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-navy-900">96.4% Resolution SLA</p>
                  <p className="text-[10px] text-slate-500">Avg. 18.2h turnaround</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                <Clock className="w-5 h-5 text-amber-700 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-navy-900">Shift Schedule</p>
                  <p className="text-[10px] text-slate-500">Day Shift: 08:00 – 17:00</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StaffProfilePage;
