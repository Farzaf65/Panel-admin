import React, { useState } from 'react';
import {
  HeartHandshake,
  Image as ImageIcon,
  FileText,
  CheckCircle,
  XCircle,
  Trash2,
  Filter,
  Eye,
  MessageCircle,
  Globe,
  Archive,
  RotateCcw,
  AlertTriangle,
  ToggleLeft,
  ToggleRight,
  X
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CustomerFeedback, FeedbackStatus, FeedbackType } from '../types';
import { resolveMediaUrl } from '../utils/media';

export const SatisfactionManagement: React.FC = () => {
  const {
    feedbacks,
    updateFeedbackStatus,
    deleteFeedback,
    satisfactionSettings,
    updateSatisfactionSettings
  } = useStore();

  const [statusFilter, setStatusFilter] = useState<'ALL' | FeedbackStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | FeedbackType>('ALL');
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [savingSwitch, setSavingSwitch] = useState(false);

  // Rejection modal state
  const [rejectingItem, setRejectingItem] = useState<CustomerFeedback | null>(null);
  const [rejectionReasonText, setRejectionReasonText] = useState('');

  const filteredFeedbacks = feedbacks.filter((fb) => {
    if (statusFilter !== 'ALL' && fb.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && fb.type !== typeFilter) return false;
    return true;
  });

  const pendingCount = feedbacks.filter((f) => f.status === 'PENDING').length;
  const approvedCount = feedbacks.filter((f) => f.status === 'APPROVED').length;
  const publishedCount = feedbacks.filter((f) => f.status === 'PUBLISHED').length;
  const rejectedCount = feedbacks.filter((f) => f.status === 'REJECTED').length;
  const archivedCount = feedbacks.filter((f) => f.status === 'ARCHIVED').length;

  const handleToggleAllowTextWithPhoto = async () => {
    if (savingSwitch) return;
    setSavingSwitch(true);
    await updateSatisfactionSettings({
      allowTextWithPhoto: !satisfactionSettings.allowTextWithPhoto
    });
    setSavingSwitch(false);
  };

  const handleOpenRejectModal = (fb: CustomerFeedback) => {
    setRejectingItem(fb);
    setRejectionReasonText('');
  };

  const handleConfirmReject = async () => {
    if (!rejectingItem) return;
    await updateFeedbackStatus(
      rejectingItem.id,
      'REJECTED',
      rejectionReasonText || 'عدم رعایت معیارهای انتشار',
      'مدیریت پنل'
    );
    setRejectingItem(null);
    setRejectionReasonText('');
  };

  const getStatusText = (status: FeedbackStatus) => {
    switch (status) {
      case 'PUBLISHED':
        return { label: 'منتشر شده در ربات', cls: 'text-emerald-400' };
      case 'APPROVED':
        return { label: 'تأیید شده', cls: 'text-blue-400' };
      case 'REJECTED':
        return { label: 'رد شده', cls: 'text-rose-400' };
      case 'ARCHIVED':
        return { label: 'بایگانی شده', cls: 'text-slate-400' };
      default:
        return { label: 'در انتظار بررسی', cls: 'text-amber-400' };
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-rose-400 shrink-0" />
            <span>مدیریت رضایت مشتریان (عکس و متن)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            رضایت‌های ثبت‌شده کاربران مستقیماً برای پشتیبانی نیز ارسال می‌شوند. تنها موارد «منتشر شده» در بخش عمومی ربات نمایش داده می‌شوند.
          </p>
        </div>

        {/* Clean Unboxed Status Metrics */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
          <span className="text-amber-400">در انتظار: {pendingCount}</span>
          <span aria-hidden="true">/</span>
          <span className="text-blue-400">تأیید شده: {approvedCount}</span>
          <span aria-hidden="true">/</span>
          <span className="text-emerald-400">منتشر شده: {publishedCount}</span>
          <span aria-hidden="true">/</span>
          <span className="text-rose-400">رد شده: {rejectedCount}</span>
          <span aria-hidden="true">/</span>
          <span className="text-slate-400">بایگانی: {archivedCount}</span>
        </div>
      </div>

      {/* Independent Switch: Allow Text With Photo */}
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <span>ارسال متن همراه با عکس در ثبت رضایت مشتری</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className={satisfactionSettings.allowTextWithPhoto ? 'text-emerald-400' : 'text-amber-400'}>
              {satisfactionSettings.allowTextWithPhoto ? 'فعال (کپشن همراه عکس مجاز است)' : 'غیرفعال (فقط تصویر بدون متن)'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            با روشن بودن این سوئیچ، کاربران هنگام ارسال عکس رضایت می‌توانند متن/کپشن دلخواه را نیز همراه عکس ثبت کنند. در حالت خاموش، کپشن عکس در پیام‌ها و انتشار نادیده گرفته می‌شود.
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleAllowTextWithPhoto}
          disabled={savingSwitch}
          aria-pressed={satisfactionSettings.allowTextWithPhoto}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white shrink-0 cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {satisfactionSettings.allowTextWithPhoto ? (
            <>
              <ToggleRight className="w-5 h-5 text-emerald-400" />
              <span>روشن</span>
            </>
          ) : (
            <>
              <ToggleLeft className="w-5 h-5 text-slate-400" />
              <span>خاموش</span>
            </>
          )}
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 flex items-center gap-1 ml-1">
            <Filter className="w-3.5 h-3.5" /> وضعیت:
          </span>
          {(
            [
              { key: 'ALL', label: 'همه', count: feedbacks.length, activeCls: 'bg-blue-600 text-white' },
              { key: 'PENDING', label: 'در انتظار', count: pendingCount, activeCls: 'bg-amber-600 text-white' },
              { key: 'APPROVED', label: 'تأیید شده', count: approvedCount, activeCls: 'bg-blue-600 text-white' },
              { key: 'PUBLISHED', label: 'منتشر شده', count: publishedCount, activeCls: 'bg-emerald-600 text-white' },
              { key: 'REJECTED', label: 'رد شده', count: rejectedCount, activeCls: 'bg-rose-600 text-white' },
              { key: 'ARCHIVED', label: 'بایگانی', count: archivedCount, activeCls: 'bg-slate-600 text-white' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-medium tabular-nums whitespace-nowrap ${
                statusFilter === tab.key
                  ? tab.activeCls
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-400 ml-1">نوع بازخورد:</span>
          <button
            type="button"
            onClick={() => setTypeFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
              typeFilter === 'ALL'
                ? 'bg-slate-700 text-white font-medium'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            همه
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('PHOTO')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              typeFilter === 'PHOTO'
                ? 'bg-blue-600 text-white font-medium'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> عکس
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('TEXT')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              typeFilter === 'TEXT'
                ? 'bg-teal-600 text-white font-medium'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> نظر متنی
          </button>
        </div>
      </div>

      {/* Feedbacks Grid (Single-Elevation Cards) */}
      {filteredFeedbacks.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12 text-center text-slate-500 text-xs">
          نظری با فیلتر انتخابی یافت نشد.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFeedbacks.map((fb) => {
            const st = getStatusText(fb.status);
            return (
              <div
                key={fb.id}
                className={`bg-slate-900 rounded-2xl border border-slate-800 p-5 flex flex-col justify-between space-y-4 ${
                  fb.status === 'ARCHIVED' ? 'opacity-65' : ''
                }`}
              >
                <div className="space-y-3">
                  {/* Unboxed Header Info */}
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{fb.userFullName}</div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5 flex items-center gap-1.5">
                        {fb.username && <span>@{fb.username}</span>}
                        {fb.username && <span aria-hidden="true">·</span>}
                        <span>{fb.type === 'PHOTO' ? 'تصویر' : 'متن'}</span>
                      </div>
                    </div>
                    <span className={`text-[11px] font-semibold shrink-0 ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>

                  {/* Photo Preview (only when type === PHOTO and mediaUrl exists) */}
                  {fb.type === 'PHOTO' && fb.mediaUrl && (
                    <div
                      onClick={() => setPreviewPhotoUrl(fb.mediaUrl!)}
                      className="relative rounded-xl overflow-hidden aspect-video bg-slate-950 cursor-pointer group"
                    >
                      <img
                        src={resolveMediaUrl(fb.mediaUrl)}
                        alt="رضایت مشتری"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="px-3 py-1 rounded-lg bg-black/75 text-white text-xs flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5" /> مشاهده بزرگ
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Review Text separated with clean divider */}
                  {fb.reviewText && (
                    <div className="pt-3 border-t border-slate-800 text-xs text-slate-200 leading-relaxed space-y-1">
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <MessageCircle className="w-3 h-3" />
                        <span>متن نظر مشتری:</span>
                      </div>
                      <p>«{fb.reviewText}»</p>
                    </div>
                  )}

                  {fb.status === 'REJECTED' && fb.rejectionReason && (
                    <div className="pt-2.5 border-t border-slate-800 text-[11px] text-rose-300 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>دلیل رد:</strong> {fb.rejectionReason}
                      </span>
                    </div>
                  )}

                  {/* Tabular Metadata */}
                  <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-mono tabular-nums">
                    <span>ثبت: {new Date(fb.createdAt).toLocaleDateString('fa-IR')}</span>
                    {fb.reviewedByAdmin && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>بررسی: {fb.reviewedByAdmin}</span>
                      </>
                    )}
                    {fb.publishedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400">
                          انتشار: {new Date(fb.publishedAt).toLocaleDateString('fa-IR')}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Action Controls */}
                <div className="border-t border-slate-800 pt-3 flex flex-wrap items-center gap-1.5">
                  {fb.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'APPROVED', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <CheckCircle className="w-3 h-3" /> تأیید
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'PUBLISHED', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Globe className="w-3 h-3" /> انتشار در ربات
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRejectModal(fb)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-rose-300 font-medium text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <XCircle className="w-3 h-3" /> رد
                      </button>
                    </>
                  )}

                  {fb.status === 'APPROVED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'PUBLISHED', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Globe className="w-3 h-3" /> انتشار فوری در ربات
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'ARCHIVED', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Archive className="w-3 h-3" /> بایگانی
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRejectModal(fb)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-rose-300 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <XCircle className="w-3 h-3" /> رد
                      </button>
                    </>
                  )}

                  {fb.status === 'PUBLISHED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'APPROVED', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-amber-600/80 hover:bg-amber-600 text-white font-medium text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" /> خروج از انتشار
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'ARCHIVED', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Archive className="w-3 h-3" /> بایگانی
                      </button>
                    </>
                  )}

                  {fb.status === 'REJECTED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'PENDING', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" /> بازگردانی به بررسی
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFeedbackStatus(fb.id, 'ARCHIVED', undefined, 'مدیریت پنل')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Archive className="w-3 h-3" /> بایگانی
                      </button>
                    </>
                  )}

                  {fb.status === 'ARCHIVED' && (
                    <button
                      type="button"
                      onClick={() => updateFeedbackStatus(fb.id, 'PENDING', undefined, 'مدیریت پنل')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-300 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" /> بازگردانی از بایگانی
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteFeedback(fb.id)}
                    title="حذف دائمی بازخورد"
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 cursor-pointer transition-colors mr-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectingItem && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-400" />
                ثبت دلیل رد نظر مشتری
              </h3>
              <button
                type="button"
                onClick={() => setRejectingItem(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              شما در حال رد نظر ارسالی توسط <strong>{rejectingItem.userFullName}</strong> هستید. لطفاً دلیل رد را برای بایگانی داخلی وارد نمایید:
            </p>

            <textarea
              value={rejectionReasonText}
              onChange={(e) => setRejectionReasonText(e.target.value)}
              placeholder="مثال: تصویر ارسالی واضح نیست یا متن شامل کلمات نامناسب است..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-hidden focus:border-rose-500 h-24 resize-none"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectingItem(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs hover:bg-slate-700 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> تأیید رد نظر
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Fullscreen Preview Modal */}
      {previewPhotoUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setPreviewPhotoUrl(null)}
        >
          <div
            className="max-w-3xl w-full max-h-[90vh] relative flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={resolveMediaUrl(previewPhotoUrl)}
              alt="عکس بزرگنمایی شده"
              referrerPolicy="no-referrer"
              className="max-h-[80vh] rounded-2xl object-contain border border-slate-700"
            />

            <button
              type="button"
              onClick={() => setPreviewPhotoUrl(null)}
              className="absolute -top-4 -right-4 w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-sm font-bold border border-slate-600 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

