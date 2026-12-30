import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Search,
  Send,
  Trash2,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
  ShoppingBag,
  User as UserIcon,
  RefreshCw,
  X
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FraudBlacklistEntry, User } from '../types';
import { formatNumber } from '../utils/currency';

export const FraudBlacklistManagement: React.FC = () => {
  const { users, orders } = useStore();

  const [entries, setEntries] = useState<FraudBlacklistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add / Ban form state
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [sendTelegramNotice, setSendTelegramNotice] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filter active vs unbanned
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'BANNED' | 'UNBANNED'>('BANNED');
  const [listSearch, setListSearch] = useState('');

  // Unban modal
  const [unbanTarget, setUnbanTarget] = useState<FraudBlacklistEntry | null>(null);
  const [unbanNote, setUnbanNote] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Detail modal (history & sent messages)
  const [detailEntry, setDetailEntry] = useState<FraudBlacklistEntry | null>(null);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 6000);
  };

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/fraud-blacklist');
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
    } catch {
      // keep previous list on transient error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const matchedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users.slice(0, 25);
    return users
      .filter((u) => {
        const full = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
        return (
          full.includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          (u.phoneNumber || '').includes(q) ||
          String(u.id).includes(q)
        );
      })
      .slice(0, 30);
  }, [users, userSearch]);

  const selectedUserObj: User | null = useMemo(() => {
    const numeric = Number(String(selectedUserId).trim().replace(/[^\d]/g, ''));
    if (!Number.isFinite(numeric) || numeric <= 0) return null;
    return users.find((u) => Number(u.id) === numeric) || null;
  }, [users, selectedUserId]);

  const selectedUserOrdersCount = useMemo(() => {
    if (!selectedUserObj) return 0;
    return orders.filter((o) => Number(o.userId) === Number(selectedUserObj.id)).length;
  }, [orders, selectedUserObj]);

  const filteredEntries = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return entries.filter((e) => {
      if (statusFilter === 'BANNED' && e.status !== 'banned') return false;
      if (statusFilter === 'UNBANNED' && e.status !== 'unbanned') return false;
      if (q) {
        return (
          (e.displayName || '').toLowerCase().includes(q) ||
          (e.username || '').toLowerCase().includes(q) ||
          (e.phone || '').includes(q) ||
          (e.reason || '').toLowerCase().includes(q) ||
          String(e.telegramId).includes(q)
        );
      }
      return true;
    });
  }, [entries, statusFilter, listSearch]);

  const bannedCount = entries.filter((e) => e.status === 'banned').length;
  const unbannedCount = entries.filter((e) => e.status === 'unbanned').length;

  const handleBanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tgIdClean = selectedUserId.trim().replace(/[^\d]/g, '');
    if (!tgIdClean) {
      showNotice('error', 'لطفاً یک کاربر را انتخاب کنید یا آیدی عددی تلگرام را وارد نمایید.');
      return;
    }
    if (!reasonInput.trim()) {
      showNotice('error', 'لطفاً علت محرومیت دائم را بنویسید.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/fraud-blacklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: Number(tgIdClean),
          displayName: displayNameInput.trim() || undefined,
          reason: reasonInput.trim(),
          sendTelegramNotice,
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        showNotice('error', data?.error || 'خطا در ثبت محرومیت دائم');
      } else {
        setSelectedUserId('');
        setDisplayNameInput('');
        setReasonInput('');
        setUserSearch('');
        await fetchEntries();
        showNotice(
          'success',
          data.telegramNoticeSent
            ? `✅ کاربر «${data.entry?.displayName || tgIdClean}» به‌صورت دائم محروم شد و پیام محرومیت فوراً در تلگرام ارسال گردید.`
            : data.telegramNoticeError
              ? `✅ کاربر در فهرست لاشی‌های دزد محروم دائم شد (وضعیت ارسال تلگرام: ${data.telegramNoticeError}).`
              : `✅ کاربر «${data.entry?.displayName || tgIdClean}» به‌صورت دائم محروم و ثبت شد.`
        );
      }
    } catch (err: any) {
      showNotice('error', err?.message || 'خطا در ارتباط با سرور');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmUnban = async () => {
    if (!unbanTarget) return;
    setActionBusyId(unbanTarget.id);
    try {
      const res = await fetch(`/api/fraud-blacklist/${encodeURIComponent(unbanTarget.id)}/unban`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          note: unbanNote.trim() || 'رفع محرومیت توسط مدیر',
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        showNotice('error', data?.error || 'خطا در رفع محرومیت');
      } else {
        showNotice('success', `✅ محرومیت کاربر «${unbanTarget.displayName || unbanTarget.telegramId}» با موفقیت رفع شد.`);
        setUnbanTarget(null);
        setUnbanNote('');
        await fetchEntries();
      }
    } catch (err: any) {
      showNotice('error', err?.message || 'خطا در ارتباط با سرور');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteEntry = async (entry: FraudBlacklistEntry) => {
    setActionBusyId(entry.id);
    try {
      const res = await fetch(`/api/fraud-blacklist/${encodeURIComponent(entry.id)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        showNotice('error', data?.error || 'خطا در حذف پرونده');
      } else {
        setEntries((prev) => prev.filter((item) => item.id !== entry.id));
        showNotice('success', `✅ پرونده «${entry.displayName || entry.telegramId}» به‌طور کامل از فهرست حذف شد.`);
      }
    } catch (err: any) {
      showNotice('error', err?.message || 'خطا در ارتباط با سرور');
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <Ban className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">🖕 لاشی‌های دزد (محرومیت دائم متقلبان)</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              جست‌وجو و محروم‌سازی دائم کاربران متقلب، ثبت علت و سوابق پیام‌ها، ارسال فوری اخطار محرومیت به تلگرام، رفع محرومیت و حذف پرونده
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchEntries}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>بروزرسانی فهرست</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            notice.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">کل پرونده‌ها</div>
          <div className="text-lg font-bold text-white font-mono tabular-nums mt-1">{formatNumber(entries.length)}</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-rose-500/30">
          <div className="text-rose-300 text-[11px]">محروم دائم فعال</div>
          <div className="text-lg font-bold text-rose-400 font-mono tabular-nums mt-1">{formatNumber(bannedCount)}</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-emerald-500/30">
          <div className="text-emerald-300 text-[11px]">رفع محرومیت شده</div>
          <div className="text-lg font-bold text-emerald-400 font-mono tabular-nums mt-1">{formatNumber(unbannedCount)}</div>
        </div>
      </div>

      {/* Add Fraud Ban Form */}
      <form
        onSubmit={handleBanSubmit}
        className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4 text-xs"
      >
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Ban className="w-4 h-4 text-rose-400" />
          <span>ثبت و محروم‌سازی دائم کاربر متقلب جدید</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-slate-300 font-semibold">جست‌وجو و انتخاب کاربر (نام، یوزرنیم، شماره یا آیدی):</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="جست‌وجوی کاربر..."
                className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div className="max-h-36 overflow-y-auto rounded-xl bg-slate-950/70 border border-slate-800 divide-y divide-slate-800/70">
              {matchedUsers.length === 0 ? (
                <div className="p-3 text-slate-500 text-center text-[11px]">کاربری یافت نشد (می‌توانید آیدی عددی را دستی وارد کنید).</div>
              ) : (
                matchedUsers.map((u) => {
                  const active = String(selectedUserId) === String(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setSelectedUserId(String(u.id));
                        if (!displayNameInput.trim()) {
                          setDisplayNameInput(`${u.firstName || ''} ${u.lastName || ''}`.trim());
                        }
                      }}
                      className={`w-full px-3 py-2 flex items-center justify-between text-right cursor-pointer transition-colors ${
                        active ? 'bg-rose-600/20 text-rose-200' : 'hover:bg-slate-800/70 text-slate-300'
                      }`}
                    >
                      <span className="truncate font-semibold">
                        {u.firstName} {u.lastName || ''} {u.username ? `(@${u.username.replace(/^@/, '')})` : ''}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0 mr-2" dir="ltr">
                        {u.id}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">آیدی عددی تلگرام کاربر (الزامی):</label>
              <input
                type="text"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                placeholder="مثلاً: 123456789"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-rose-500"
                dir="ltr"
              />
              {selectedUserObj && (
                <div className="mt-1.5 text-[11px] text-amber-300 flex items-center gap-2">
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>
                    کاربر شناسایی شد: <b>{selectedUserObj.firstName}</b> • {selectedUserOrdersCount} سفارش ثبت‌شده
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">نام نمایشی دلخواه (اختیاری):</label>
              <input
                type="text"
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="مثلاً: فیش‌ساز / کلاهبردار تستی"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">علت محرومیت دائم (الزامی):</label>
              <textarea
                rows={2}
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="مثلاً: ارسال فیش جعلی، سوءاستفاده از تست رایگان یا کلاهبرداری..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <label className="flex items-center gap-2 text-rose-200 cursor-pointer">
            <input
              type="checkbox"
              checked={sendTelegramNotice}
              onChange={(e) => setSendTelegramNotice(e.target.checked)}
              className="w-4 h-4 rounded text-rose-500 bg-slate-800 border-slate-700 cursor-pointer"
            />
            <span>ارسال فوری پیام محرومیت دائم به تلگرام کاربر پس از ثبت</span>
          </label>

          <button
            type="submit"
            disabled={submitting || !selectedUserId.trim() || !reasonInput.trim()}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'در حال ثبت و ارسال...' : 'محروم‌سازی دائم و ثبت در فهرست'}</span>
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5">
          {([
            { id: 'BANNED', label: `محروم فعال (${bannedCount})` },
            { id: 'UNBANNED', label: `رفع محرومیت (${unbannedCount})` },
            { id: 'ALL', label: `همه (${entries.length})` }
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                statusFilter === tab.id ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={listSearch}
          onChange={(e) => setListSearch(e.target.value)}
          placeholder="جست‌وجو در پرونده‌ها..."
          className="w-full sm:w-64 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-rose-500"
        />
      </div>

      {/* Blacklist Entries */}
      {filteredEntries.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
          {loading ? 'در حال بارگذاری پرونده‌ها...' : 'پرونده‌ای مطابق فیلتر انتخاب‌شده ثبت نشده است.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => {
            const isBanned = entry.status === 'banned';
            return (
              <div
                key={entry.id}
                className={`bg-slate-900 p-5 rounded-2xl border flex flex-col justify-between space-y-3 ${
                  isBanned ? 'border-rose-500/35' : 'border-emerald-500/25 opacity-90'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {entry.displayName || `کاربر ${entry.telegramId}`}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5" dir="ltr">
                        ID: {entry.telegramId}
                        {entry.username ? ` • @${entry.username.replace(/^@/, '')}` : ''}
                        {entry.phone ? ` • ${entry.phone}` : ''}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border shrink-0 ${
                        isBanned
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      {isBanned ? 'محروم دائم' : 'رفع محرومیت'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                    <span className="text-rose-300 font-semibold">علت: </span>
                    {entry.reason}
                  </div>

                  {entry.unbanNote && (
                    <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/25 text-[11px] text-emerald-200">
                      <b>توضیح رفع محرومیت:</b> {entry.unbanNote}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                    <span>تاریخ ثبت: {new Date(entry.bannedAt).toLocaleString('fa-IR')}</span>
                    <span>•</span>
                    <span>
                      پیام تلگرام:{' '}
                      {entry.telegramNoticeSent ? (
                        <span className="text-emerald-300 font-semibold">ارسال شد</span>
                      ) : (
                        <span className="text-amber-300">{entry.telegramNoticeError ? 'خطا در ارسال' : 'ارسال نشد'}</span>
                      )}
                    </span>
                    <span>•</span>
                    <span>{entry.ordersSummary?.length || 0} سفارش</span>
                    <span>•</span>
                    <span>{entry.sentMessagesSnapshot?.length || 0} پیام</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setDetailEntry(entry)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                    <span>مشاهده سوابق و پیام‌ها</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {isBanned && (
                      <button
                        type="button"
                        disabled={actionBusyId === entry.id}
                        onClick={() => {
                          setUnbanTarget(entry);
                          setUnbanNote('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>رفع محرومیت</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={actionBusyId === entry.id}
                      onClick={() => handleDeleteEntry(entry)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 border border-rose-500/25 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      title="حذف کامل پرونده از فهرست فعال"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unban Modal */}
      {unbanTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 space-y-4 shadow-2xl text-xs">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Unlock className="w-4 h-4 text-emerald-400" />
              رفع محرومیت کاربر {unbanTarget.displayName || unbanTarget.telegramId}
            </h3>
            <textarea
              rows={3}
              value={unbanNote}
              onChange={(e) => setUnbanNote(e.target.value)}
              placeholder="توضیح یا علت رفع محرومیت را وارد کنید..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setUnbanTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={actionBusyId === unbanTarget.id}
                onClick={handleConfirmUnban}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold cursor-pointer"
              >
                تأیید رفع محرومیت
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal (History & Sent Messages) */}
      {detailEntry && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full max-h-[88vh] bg-slate-900 border border-slate-700 rounded-2xl p-5 flex flex-col gap-4 shadow-2xl text-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  سوابق و متن‌های ارسالی: {detailEntry.displayName || detailEntry.telegramId}
                </h3>
                <div className="text-[11px] font-mono text-slate-400" dir="ltr">ID: {detailEntry.telegramId}</div>
              </div>
              <button
                type="button"
                onClick={() => setDetailEntry(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto pr-1">
              <div className="space-y-2">
                <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" />
                  <span>پیام‌ها و متن‌های ارسالی ثبت‌شده ({detailEntry.sentMessagesSnapshot?.length || 0})</span>
                </div>
                {(!detailEntry.sentMessagesSnapshot || detailEntry.sentMessagesSnapshot.length === 0) ? (
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-500">
                    متن ارسالی از این کاربر ثبت نشده است.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {detailEntry.sentMessagesSnapshot.map((m, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                        <div className="text-[10px] text-slate-500 flex justify-between">
                          <span>{m.source}</span>
                          {m.timestamp && <span dir="ltr">{new Date(m.timestamp).toLocaleString('fa-IR')}</span>}
                        </div>
                        <div className="text-slate-200 whitespace-pre-wrap leading-relaxed">{m.text}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4" />
                  <span>سوابق سفارش‌ها ({detailEntry.ordersSummary?.length || 0})</span>
                </div>
                {(!detailEntry.ordersSummary || detailEntry.ordersSummary.length === 0) ? (
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-500">
                    سفارشی برای این کاربر ثبت نشده است.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {detailEntry.ordersSummary.map((o, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-200 truncate">
                          #{o.orderNumber} · {o.serviceName}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 shrink-0">
                          {formatNumber(o.amountToman)} ت · {o.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
