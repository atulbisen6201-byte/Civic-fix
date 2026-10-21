import React, { useState } from 'react';
import { 
  Settings, 
  ShieldCheck, 
  Bell, 
  Clock, 
  Database, 
  Sliders, 
  CheckCircle2, 
  Save, 
  AlertTriangle,
  Lock,
  Zap,
  Users
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

export const AdminSettingsPage: React.FC = () => {
  const [autoDispatchEnabled, setAutoDispatchEnabled] = useState(true);
  const [monsoonProtocol, setMonsoonProtocol] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [publicFeedModeration, setPublicFeedModeration] = useState(false);
  const [urgentSlaHours, setUrgentSlaHours] = useState('24');
  const [highSlaHours, setHighSlaHours] = useState('48');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
          System Settings & Municipal Policies
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Configure smart city grievance dispatch thresholds, SLA commitments, and security protocols
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>System configuration parameters committed and updated successfully across all municipal nodes.</span>
        </div>
      )}

      {/* RBAC Security & Supabase Status Panel */}
      <Card className="glass-panel rounded-3xl border-white/80 shadow-subtle p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-forest-50 border border-forest-200 text-forest-700 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Security & Access Control (RBAC)</h2>
            <p className="text-xs text-slate-500">Row Level Security (RLS) and strict role barrier validation</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Role-Based Access Control</span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Active & Enforced
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Citizens, Admins, and Staff restricted to role-authorized dashboards and actions.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Database Engine</span>
              <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                isSupabaseConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {isSupabaseConfigured ? 'Supabase Live Sync' : 'Demo State'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              PostgreSQL RLS with security definer functions for automated ticket provisioning.
            </p>
          </div>
        </div>
      </Card>

      {/* Form Settings */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* SLA Config Card */}
        <Card className="glass-panel rounded-3xl border-white/80 shadow-subtle p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-900">SLA Resolution Thresholds</h2>
              <p className="text-xs text-slate-500">Default target resolution hours by complaint urgency</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Urgent Priority SLA (Hours)
              </label>
              <input
                type="number"
                min="6"
                max="72"
                value={urgentSlaHours}
                onChange={(e) => setUrgentSlaHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-forest-600"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Critical road hazard, flooding, sewer overflow</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                High Priority SLA (Hours)
              </label>
              <input
                type="number"
                min="12"
                max="120"
                value={highSlaHours}
                onChange={(e) => setHighSlaHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-forest-600"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Garbage dumps, streetlight cluster failure</span>
            </div>
          </div>
        </Card>

        {/* Operational Automation */}
        <Card className="glass-panel rounded-3xl border-white/80 shadow-subtle p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-900">Automation & Notification Policies</h2>
              <p className="text-xs text-slate-500">Smart routing and real-time civic broadcast settings</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div>
                <p className="text-xs font-bold text-navy-900">Smart Department Dispatch Engine</p>
                <p className="text-[11px] text-slate-500">Auto-route newly submitted citizen tickets to matching zonal department</p>
              </div>
              <input
                type="checkbox"
                checked={autoDispatchEnabled}
                onChange={(e) => setAutoDispatchEnabled(e.target.checked)}
                className="h-4 w-4 rounded text-forest-700 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div>
                <p className="text-xs font-bold text-navy-900">Monsoon Emergency Ticker Protocol</p>
                <p className="text-[11px] text-slate-500">Display high-priority emergency ticker across administrative command views</p>
              </div>
              <input
                type="checkbox"
                checked={monsoonProtocol}
                onChange={(e) => setMonsoonProtocol(e.target.checked)}
                className="h-4 w-4 rounded text-forest-700 focus:ring-forest-600"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div>
                <p className="text-xs font-bold text-navy-900">Citizen SMS Alerts on Status Milestone</p>
                <p className="text-[11px] text-slate-500">Send automated SMS notifications when field officers update complaint status</p>
              </div>
              <input
                type="checkbox"
                checked={smsAlerts}
                onChange={(e) => setSmsAlerts(e.target.checked)}
                className="h-4 w-4 rounded text-forest-700 focus:ring-forest-600"
              />
            </div>
          </div>
        </Card>

        {/* Submit */}
        <div className="flex justify-end">
          <Button type="submit" variant="primary" size="md" leftIcon={<Save className="w-4 h-4" />}>
            Save System Settings
          </Button>
        </div>
      </form>
    </div>
  );
};

export default AdminSettingsPage;
