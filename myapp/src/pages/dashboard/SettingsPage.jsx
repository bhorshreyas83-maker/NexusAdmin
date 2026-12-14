import { Bell, Monitor, Moon, Save, Shield, Sun } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, userAPI } from '../../services/api';

export default function SettingsPage() {
  const { user, syncUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [form, setForm] = useState({
    theme: user?.settings?.theme || theme || 'dark',
    emailNotifications: user?.settings?.emailNotifications ?? true,
    securityAlerts: user?.settings?.securityAlerts ?? true,
    weeklyDigest: user?.settings?.weeklyDigest ?? false,
  });
  const [saving, setSaving] = useState(false);

  const handleThemeSelect = (nextTheme) => {
    setForm((prev) => ({ ...prev, theme: nextTheme }));
    setTheme(nextTheme);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userAPI.updateSettings(form);
      syncUser(res.data.data.user);
      toast.success('Workspace preferences saved to your account.', 'Settings Saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setSaving(false);
    }
  };

  const themeOptions = [
    { id: 'light', label: 'Light Mode', icon: Sun, desc: 'Clean bright workspace' },
    { id: 'dark', label: 'Dark Mode', icon: Moon, desc: 'High-contrast slate night mode' },
    { id: 'system', label: 'System Default', icon: Monitor, desc: 'Follow OS appearance' },
  ];

  const toggles = [
    {
      key: 'emailNotifications',
      title: 'Email Notifications',
      desc: 'Receive updates when team members join or account changes occur.',
      icon: Bell,
    },
    {
      key: 'securityAlerts',
      title: 'Security & Login Alerts',
      desc: 'Get notified on password resets, failed logins, or new device sessions.',
      icon: Shield,
    },
    {
      key: 'weeklyDigest',
      title: 'Weekly Analytics Digest',
      desc: 'Summary of user growth and revenue trends delivered every Monday.',
      icon: Bell,
    },
  ];

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Workspace Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize your visual theme and security notification preferences.
        </p>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose how NexusAdmin looks across your devices.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = form.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleThemeSelect(opt.id)}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/5 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                  }`}
                />
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  {opt.label}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Notifications &amp; Alerts
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Control which automated notifications are stored for your account.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {toggles.map((item) => {
            const Icon = item.icon;
            const enabled = Boolean(form[item.key]);
            return (
              <div key={item.key} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => setForm((prev) => ({ ...prev, [item.key]: !enabled }))}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving Preferences...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
