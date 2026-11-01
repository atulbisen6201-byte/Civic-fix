import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, MapPin, Shield, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { Card, CardContent } from '../../components/common/Card';
import { Input } from '../../components/common/Input';

export const CitizenProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState(user?.name || 'Aarav Sharma');
  const [email, setEmail] = useState(user?.email || 'aarav.sharma@example.com');
  const [phone, setPhone] = useState(user?.phone || '+91 98765 43210');
  const [ward, setWard] = useState('Ward 24 - Central Zone');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      if (user.phone) {
        setPhone(user.phone);
      }
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Full name cannot be empty.');
      return;
    }
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
          Citizen Profile
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your personal contact details and municipal communication preferences.
        </p>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
            <img
              src={user?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80'}
              alt="Avatar"
              className="w-16 h-16 rounded-full object-cover border-2 border-forest-200"
            />
            <div>
              <h3 className="font-bold text-lg text-navy-900">{name}</h3>
              <p className="text-xs text-slate-500">{email}</p>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-forest-100 text-forest-800">
                Verified Citizen
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              leftIcon={<User className="w-4 h-4" />}
            />

            <Input
              label="Registered Email"
              value={email}
              disabled
              leftIcon={<Mail className="w-4 h-4" />}
              helperText="Email is bound to your civic authentication identity."
            />

            <Input
              label="Mobile Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              leftIcon={<Phone className="w-4 h-4" />}
              helperText="Used for automated dispatch SMS notifications."
            />

            <Input
              label="Primary Municipal Ward"
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              leftIcon={<MapPin className="w-4 h-4" />}
            />

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <div className="pt-4 flex items-center justify-end">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                leftIcon={saved ? <Check className="w-4 h-4" /> : undefined}
              >
                {saved ? 'Changes Saved!' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default CitizenProfilePage;
