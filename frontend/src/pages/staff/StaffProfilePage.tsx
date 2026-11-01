import React, { useState, useEffect } from 'react';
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
  Radio,
  UserCheck,
  AlertCircle 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IssueService } from '../../services/issues.service';
import { DutyStatus } from '../../types';
import { Card, CardContent } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

export const StaffProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || 'Vikram Patel');
  const [phone, setPhone] = useState(user?.phone || '+91 99887 76655');
  const [dutyStatus, setDutyStatus] = useState<DutyStatus>(user?.duty_status || 'on_duty');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [stats, setStats] = useState({ total: 0, inProgress: 0, resolved: 0, overdue: 0 });

  useEffect(() => {
    if (user?.name) setName(user.name);
    if (user?.phone) setPhone(user.phone);
    if (user?.duty_status) setDutyStatus(user.duty_status);

    // Load stats
    IssueService.getComplaints().then((complaints) => {
      const staffName = user?.name || 'Vikram Patel';
      const myTasks = complaints.filter(
        (c) => c.assigned_staff_name === staffName || c.assigned_staff_id === user?.id
      );
      setStats({
        total: myTasks.length,
        inProgress: myTasks.filter((c) => c.status === 'in_progress').length,
        resolved: myTasks.filter((c) => c.status === 'resolved').length,
        overdue: myTasks.filter((c) => IssueService.isComplaintOverdue(c)).length,
      });
    });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        duty_status: dutyStatus,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err) {
      console.warn('Failed to save staff profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const getDutyDetails = (status: DutyStatus) => {
    switch (status) {
      case 'available':
        return {
          title: 'Available',
          badge: 'bg-emerald-500 text-white',
          desc: 'Ready for emergency and standard field dispatches.',
          border: 'border-emerald-300 bg-emerald-50/50',
          dot: 'bg-emerald-500',
        };
      case 'on_duty':
        return {
          title: 'On Duty',
          badge: 'bg-blue-600 text-white',
          desc: 'Currently assigned on-site executing field inspections and repairs.',
          border: 'border-blue-300 bg-blue-50/50',
          dot: 'bg-blue-600',
        };
      case 'off_duty':
      default:
        return {
          title: 'Off Duty',
          badge: 'bg-slate-500 text-white',
          desc: 'Shift concluded. Unavailable for automated work order routing.',
          border: 'border-slate-300 bg-slate-50/50',
          dot: 'bg-slate-400',
        };
    }
  };

  const dutyInfo = getDutyDetails(dutyStatus);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
          Staff Officer Profile & Credentials
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Authorized municipal field workforce record, duty availability, and operational metrics.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-in fade-in shadow-subtle">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Profile changes and duty status updated successfully!</span>
        </div>
      )}

      {/* Main Profile Card */}
      <Card className="rounded-3xl border-slate-200 bg-white shadow-subtle overflow-hidden">
        <div className="bg-forest-900 px-6 py-8 text-white flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            <img
              src={user?.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80'}
              alt={name}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-forest-500 shadow-md"
            />
            <span
              className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-forest-900 ${dutyInfo.dot} flex items-center justify-center`}
              title={`Duty Status: ${dutyInfo.title}`}
            />
          </div>

          <div className="text-center sm:text-left space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-black tracking-tight">{name}</h2>
              <span className="text-[11px] font-bold uppercase tracking-wider bg-forest-800 text-forest-200 px-2.5 py-0.5 rounded-full border border-forest-700">
                Staff Officer
              </span>
              <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${dutyInfo.badge}`}>
                {dutyInfo.title}
              </span>
            </div>
            <p className="text-xs text-forest-200 font-medium flex items-center justify-center sm:justify-start gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>{user?.department || 'Public Works Department (PWD)'}</span>
            </p>
            <p className="text-[11px] text-forest-300">
              Municipal Employee ID: <strong className="text-white font-mono">CF-EMP-8842</strong> • Primary Sector: <strong>Ward 24 (Central)</strong>
            </p>
          </div>
        </div>

        <CardContent className="p-6 sm:p-8 space-y-6">
          <form onSubmit={handleSave} className="space-y-5 text-xs">
            
            {/* Duty Status Selector Section */}
            <div className="space-y-2">
              <label className="block font-bold uppercase tracking-wider text-navy-800 text-xs">
                Workforce Duty Status Selection
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['available', 'on_duty', 'off_duty'] as const).map((opt) => {
                  const details = getDutyDetails(opt);
                  const isSelected = dutyStatus === opt;

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDutyStatus(opt)}
                      className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? `${details.border} ring-2 ring-forest-700 shadow-sm`
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${details.dot}`} />
                          <span className="font-extrabold text-navy-900 text-xs">{details.title}</span>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-forest-700" />}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug mt-1">{details.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Personal Details */}
            <h3 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2 pt-2">
              Officer Credentials & Contact
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Legal Name</label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  leftIcon={<UserCheck className="w-4 h-4 text-slate-400" />}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">Registered Municipal Email</label>
                <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-mono">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span>{user?.email}</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Mobile Phone</label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  leftIcon={<Phone className="w-4 h-4 text-slate-400" />}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">Assigned Department</label>
                <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium">
                  <HardHat className="w-4 h-4 text-slate-400" />
                  <span>{user?.department || 'Public Works Department (PWD)'}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSaving}
                leftIcon={<Save className="w-4 h-4" />}
                className="font-bold text-xs"
              >
                Save Officer Details & Duty Status
              </Button>
            </div>
          </form>

          {/* Real-time Performance Metrics */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-navy-900 mb-3">
              Field Performance & Redressal Record
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-surface-soft border border-slate-200 flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-500">Assigned Tasks</span>
                <span className="text-xl font-black text-navy-900 mt-1">{stats.total}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200 flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase text-blue-800">In Progress</span>
                <span className="text-xl font-black text-blue-900 mt-1">{stats.inProgress}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase text-emerald-800">Resolved Proofs</span>
                <span className="text-xl font-black text-emerald-900 mt-1">{stats.resolved}</span>
              </div>

              <div className={`p-3.5 rounded-2xl border flex flex-col justify-between ${
                stats.overdue > 0 ? 'bg-rose-50 border-rose-200' : 'bg-surface-soft border-slate-200'
              }`}>
                <span className={`text-[11px] font-bold uppercase ${stats.overdue > 0 ? 'text-rose-800' : 'text-slate-500'}`}>
                  Overdue SLA
                </span>
                <span className={`text-xl font-black mt-1 ${stats.overdue > 0 ? 'text-rose-900' : 'text-slate-900'}`}>
                  {stats.overdue}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StaffProfilePage;
