import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Send,
  Users,
  CheckCircle2,
  MessageSquare,
  AlertCircle,
  Image as ImageIcon,
  FileText,
  X,
  RefreshCw,
  ShoppingBag,
  Gift,
  UserMinus,
  ShieldCheck,
  Loader2,
  StopCircle,
  History,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Ban,
  Search
} from 'lucide-react';
import {
  BroadcastAudienceStatsResponse,
  BroadcastJobState,
  BroadcastMediaType,
  BroadcastTargetGroup,
  StagedTelegramBroadcastMedia,
  BroadcastExclusionEntry
} from '../types';

const MAX_TEXT_LENGTH = 4096;
const MAX_MEDIA_CAPTION_LENGTH = 1024;
const MAX_PHOTO_BYTES = 70 * 1024 * 1024; // 70 MB panel media limit

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function optimizePhotoForTelegram(
  file: File
): Promise<{ file: File; mimeType: string; name: string; optimized: boolean }> {
  const lowerType = String(file.type || '').toLowerCase();
  const lowerName = String(file.name || '').toLowerCase();
  const isGif = lowerType === 'image/gif' || lowerName.endsWith('.gif');
  if (isGif) {
    return {
      file,
      mimeType: 'image/gif',
      name: file.name || 'photo.gif',
      optimized: false
    };
  }

  // Re-encode non-standard/large images (>1.8MB, PNG/WEBP/BMP, or high-res >2048px) to clean Telegram-friendly JPEG
  const shouldInspect =
    file.size > 1.8 * 1024 * 1024 ||
    lowerType !== 'image/jpeg' ||
    !/\.(jpe?g)$/i.test(lowerName);

  if (!shouldInspect) {
    return {
      file,
      mimeType: 'image/jpeg',
      name: file.name || 'photo.jpg',
      optimized: false
    };
  }

  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: CanvasImageSource | null = null;
    let closeBitmap: (() => void) | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file);
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
        drawSource = bitmap;
        closeBitmap = () => bitmap.close();
      } catch {
        drawSource = null;
      }
    }

    if (!drawSource) {
      const objUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image decode failed'));
          el.src = objUrl;
        });
        sourceWidth = img.naturalWidth || img.width;
        sourceHeight = img.naturalHeight || img.height;
        drawSource = img;
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    }

    if (!drawSource || !sourceWidth || !sourceHeight) {
      return {
        file,
        mimeType: lowerType || 'image/jpeg',
        name: file.name || 'photo.jpg',
        optimized: false
      };
    }

    const maxDim = 2048;
    const needsResize = sourceWidth > maxDim || sourceHeight > maxDim;
    const needsReencode = needsResize || file.size > 2.5 * 1024 * 1024 || lowerType !== 'image/jpeg';

    if (!needsReencode) {
      closeBitmap?.();
      return {
        file,
        mimeType: 'image/jpeg',
        name: file.name || 'photo.jpg',
        optimized: false
      };
    }

    const scale = needsResize ? Math.min(maxDim / sourceWidth, maxDim / sourceHeight) : 1;
    const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      closeBitmap?.();
      return {
        file,
        mimeType: lowerType || 'image/jpeg',
        name: file.name || 'photo.jpg',
        optimized: false
      };
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);
    closeBitmap?.();

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86)
    );

    if (jpegBlob && jpegBlob.size > 0 && (jpegBlob.size < file.size || needsResize || lowerType !== 'image/jpeg')) {
      const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '') || 'photo';
      const normalizedFile = new File([jpegBlob], `${baseName}.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now()
      });
      return {
        file: normalizedFile,
        mimeType: 'image/jpeg',
        name: normalizedFile.name,
        optimized: true
      };
    }
  } catch {
    // Fallback cleanly to original image file if browser cannot decode exotic container (e.g. HEIC)
  }

  return {
    file,
    mimeType: lowerType || 'image/jpeg',
    name: file.name || 'photo.jpg',
    optimized: false
  };
}

export const BroadcastManagement: React.FC = () => {
  const [audienceStats, setAudienceStats] = useState<BroadcastAudienceStatsResponse | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  const [targetGroup, setTargetGroup] = useState<'all' | 'buyers' | 'free_test_only'>('all');
  const [broadcastText, setBroadcastText] = useState('');
  const [parseMode, setParseMode] = useState<'AUTO' | 'NONE'>('AUTO');

  const [mediaType, setMediaType] = useState<BroadcastMediaType>('none');
  const [mediaFileMeta, setMediaFileMeta] = useState<{
    file: File;
    name: string;
    size: number;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [uploadedServerMedia, setUploadedServerMedia] = useState<{
    uploadId: string;
    url: string;
    fileRef: File;
  } | null>(null);
  const [telegramMediaMeta, setTelegramMediaMeta] = useState<StagedTelegramBroadcastMedia | null>(null);
  const [isCheckingTelegramMedia, setIsCheckingTelegramMedia] = useState(false);

  const [testTargetInput, setTestTargetInput] = useState('');
  const [showErrorsDetail, setShowErrorsDetail] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [blockedModalOpen, setBlockedModalOpen] = useState(false);
  const [blockedSearch, setBlockedSearch] = useState('');
  const [historyErrorsModalJob, setHistoryErrorsModalJob] = useState<BroadcastJobState | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgressPct, setUploadProgressPct] = useState<number | null>(null);
  const [uploadStageText, setUploadStageText] = useState<string>('');
  const [activeJob, setActiveJob] = useState<BroadcastJobState | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [infoBanner, setInfoBanner] = useState<string | null>(null);

  // Exclusion list ("فهرست عدم ارسال")
  const [exclusions, setExclusions] = useState<BroadcastExclusionEntry[]>([]);
  const [exclusionInput, setExclusionInput] = useState('');
  const [exclusionNote, setExclusionNote] = useState('');
  const [exclusionBusy, setExclusionBusy] = useState(false);
  const [exclusionFeedback, setExclusionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const abortActiveUpload = () => {
    if (uploadAbortRef.current) {
      uploadAbortRef.current.abort();
      uploadAbortRef.current = null;
    }
    setUploadProgressPct(null);
    setUploadStageText('');
    setIsSubmitting(false);
  };

  const scrollFeedbackIntoView = () => {
    window.setTimeout(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const fetchAudienceStats = async () => {
    try {
      const res = await fetch('/api/broadcast/audience-stats');
      const data: BroadcastAudienceStatsResponse = await res.json();
      if (data && data.success) {
        setAudienceStats(data);
        if (data.activeJob && data.activeJob.status === 'running') {
          setActiveJob(data.activeJob);
        } else if (activeJob?.status === 'running') {
          const matchedHistory = (data.history || []).find((h) => h.id === activeJob.id);
          if (matchedHistory) {
            setActiveJob(matchedHistory);
          } else {
            setActiveJob(null);
          }
        }
        if (Array.isArray((data as any).exclusions)) {
          setExclusions((data as any).exclusions);
        }
        if (data.adminCandidate && !testTargetInput) {
          setTestTargetInput(String(data.adminCandidate.telegramId));
        }
      }
    } catch {
      // Keep previous stats on transient network error
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchAudienceStats();
    return () => {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const currentPreview = mediaFileMeta?.previewUrl;
    return () => {
      if (currentPreview && currentPreview.startsWith('blob:')) {
        URL.revokeObjectURL(currentPreview);
      }
    };
  }, [mediaFileMeta?.previewUrl]);

  // Poll running broadcast job status
  useEffect(() => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    if (!activeJob || activeJob.status !== 'running') return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/broadcast/status/${activeJob.id}`);
        const data = await res.json();
        if (data && data.success && data.job) {
          setActiveJob(data.job);
          if (data.job.status !== 'running') {
            fetchAudienceStats();
          }
        }
      } catch {
        // Ignore transient poll error
      }
    };

    pollTimerRef.current = window.setInterval(poll, 700);
    return () => {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [activeJob?.id, activeJob?.status]);

  const hasMediaAttached = mediaType !== 'none' && (mediaFileMeta !== null || telegramMediaMeta !== null);
  const maxAllowedChars = mediaType !== 'none' ? MAX_MEDIA_CAPTION_LENGTH : MAX_TEXT_LENGTH;
  const trimmedTextLength = broadcastText.trim().length;
  const isTextTooLong = trimmedTextLength > maxAllowedChars;

  const selectedTargetCount = useMemo(() => {
    if (!audienceStats) return 0;
    if (targetGroup === 'all') return audienceStats.totalUsers;
    if (targetGroup === 'buyers') return audienceStats.buyersCount;
    return audienceStats.freeTestOnlyCount;
  }, [audienceStats, targetGroup]);

  const selectedGroupLabel = useMemo(() => {
    if (targetGroup === 'all') return 'همه کاربران ربات';
    if (targetGroup === 'buyers') return 'خریداران سرویس (سفارش تأییدشده)';
    return 'دریافت‌کنندگان تست رایگان (بدون خرید)';
  }, [targetGroup]);

  const handleMediaModeChange = (nextType: BroadcastMediaType) => {
    setErrorBanner(null);
    setInfoBanner(null);
    if (nextType === 'none') {
      abortActiveUpload();
      setMediaFileMeta(null);
      setUploadedServerMedia(null);
      setTelegramMediaMeta(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
    setMediaType(nextType);
    if (nextType === 'photo') {
      if (mediaFileMeta) {
        const isImg = mediaFileMeta.mimeType.startsWith('image/') || /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i.test(mediaFileMeta.name);
        if (!isImg) {
          setMediaFileMeta(null);
          setUploadedServerMedia(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      }
      if (telegramMediaMeta && telegramMediaMeta.mediaType !== 'photo') {
        setTelegramMediaMeta(null);
      }
    }
  };

  const handleFileSelected = async (file: File | null | undefined) => {
    setErrorBanner(null);
    setInfoBanner(null);
    if (!file) return;

    const lowerType = String(file.type || '').toLowerCase();
    const lowerName = String(file.name || '').toLowerCase();
    const hasImageExt = /\.(jpe?g|png|gif|webp|bmp|heic|heif|jfif|avif)$/i.test(lowerName);
    const isImage = lowerType.startsWith('image/') || hasImageExt;

    if (!isImage) {
      setErrorBanner('فقط فایل عکس (JPG/PNG/WEBP/GIF) مجاز است. ارسال ویدیو غیرفعال شده است.');
      return;
    }

    setMediaType('photo');
    setTelegramMediaMeta(null);
    setUploadedServerMedia(null);

    if (file.size > MAX_PHOTO_BYTES) {
      setErrorBanner(`حجم عکس (${formatBytes(file.size)}) از سقف مجاز ۷۰ مگابایت بیشتر است.`);
      return;
    }

    if (file.size <= 0) {
      setErrorBanner('فایل انتخاب‌شده خالی است (۰ بایت). لطفاً فایل معتبری انتخاب کنید.');
      return;
    }

    const optimizedResult = await optimizePhotoForTelegram(file);
    const finalFile = optimizedResult.file;
    const finalMime = optimizedResult.mimeType;
    const finalName = optimizedResult.name;
    if (optimizedResult.optimized) {
      setInfoBanner(
        `عکس برای ارسال سریع و بدون خطا در تلگرام بهینه‌سازی شد (${formatBytes(file.size)} ← ${formatBytes(finalFile.size)}).`
      );
    }

    const previewUrl = URL.createObjectURL(finalFile);
    setMediaFileMeta({
      file: finalFile,
      name: finalName,
      size: finalFile.size,
      mimeType: finalMime,
      previewUrl
    });
  };

  const handleFetchFromTelegramBot = async () => {
    setErrorBanner(null);
    setInfoBanner(null);
    setIsCheckingTelegramMedia(true);
    try {
      const res = await fetch('/api/broadcast/telegram-staged-media');
      const data = await res.json().catch(() => ({}));
      if (data?.success && data.stagedTelegramMedia && data.stagedTelegramMedia.mediaType === 'photo') {
        const tm: StagedTelegramBroadcastMedia = data.stagedTelegramMedia;
        setMediaFileMeta(null);
        setUploadedServerMedia(null);
        setTelegramMediaMeta(tm);
        setMediaType('photo');
        if (!broadcastText.trim() && tm.caption) {
          setBroadcastText(tm.caption);
        }
        setInfoBanner('فایل عکس از تلگرام شما با موفقیت دریافت و به پیام همگانی متصل شد.');
      } else {
        setErrorBanner('هنوز عکسی از حساب مدیر به ربات در تلگرام ارسال نشده است. ابتدا عکس را به ربات خودتان در تلگرام ارسال کنید و سپس دوباره این دکمه را بزنید.');
      }
      fetchAudienceStats();
    } catch {
      setErrorBanner('خطا در ارتباط با سرور برای بررسی فایل تلگرام.');
    } finally {
      setIsCheckingTelegramMedia(false);
    }
  };

  const clearComposerMedia = () => {
    abortActiveUpload();
    setMediaFileMeta(null);
    setUploadedServerMedia(null);
    setTelegramMediaMeta(null);
    setMediaType('none');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateBeforeSend = (isTestSend: boolean): boolean => {
    setErrorBanner(null);
    setInfoBanner(null);

    if (!audienceStats?.botConfigured) {
      setErrorBanner('توکن ربات تلگرام تنظیم نشده است. ابتدا از بالای پنل، توکن ربات را ثبت کنید.');
      scrollFeedbackIntoView();
      return false;
    }
    if (activeJob?.status === 'running') {
      setErrorBanner('یک عملیات ارسال همگانی در حال اجراست. از نوار بالا می‌توانید پیشرفت آن را ببینید یا متوقفش کنید.');
      scrollFeedbackIntoView();
      return false;
    }
    if (mediaType !== 'none' && !mediaFileMeta && !telegramMediaMeta) {
      setErrorBanner('فایل عکس هنوز انتخاب نشده است. لطفاً فایل عکس را انتخاب کنید یا به ربات در تلگرام بفرستید و «دریافت عکس از تلگرام» را بزنید.');
      scrollFeedbackIntoView();
      return false;
    }
    if (!broadcastText.trim() && !hasMediaAttached) {
      setErrorBanner('لطفاً متن پیام را بنویسید یا یک عکس برای ارسال انتخاب کنید.');
      scrollFeedbackIntoView();
      return false;
    }
    if (isTextTooLong) {
      setErrorBanner(
        mediaType !== 'none'
          ? `حداکثر طول متن متصل به عکس در تلگرام ۱۰۲۴ کاراکتر است (فعلی: ${trimmedTextLength}).`
          : `حداکثر طول پیام متنی ۴۰۹۶ کاراکتر است (فعلی: ${trimmedTextLength}).`
      );
      scrollFeedbackIntoView();
      return false;
    }
    if (isTestSend && !testTargetInput.trim()) {
      setErrorBanner('برای ارسال آزمایشی، آیدی عددی تلگرام یا نام کاربری (@username) خود را وارد کنید.');
      scrollFeedbackIntoView();
      return false;
    }
    if (!isTestSend && selectedTargetCount === 0) {
      setErrorBanner(`در گروه «${selectedGroupLabel}» هیچ مخاطبی وجود ندارد.`);
      scrollFeedbackIntoView();
      return false;
    }
    return true;
  };

  const uploadSingleChunkXHR = (
    fd: FormData,
    signal: AbortSignal,
    onByteProgress: (loaded: number, total: number) => void
  ): Promise<{ ok: boolean; status: number; data: any }> => {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        const abortErr = new Error('آپلود لغو شد.');
        abortErr.name = 'AbortError';
        reject(abortErr);
        return;
      }

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/uploads/chunk', true);
      xhr.timeout = 120000;

      const onAbort = () => {
        xhr.abort();
        const abortErr = new Error('آپلود لغو شد.');
        abortErr.name = 'AbortError';
        reject(abortErr);
      };
      signal.addEventListener('abort', onAbort, { once: true });

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onByteProgress(ev.loaded, ev.total);
        }
      };

      xhr.onload = () => {
        signal.removeEventListener('abort', onAbort);
        let parsed: any = {};
        try {
          parsed = JSON.parse(xhr.responseText || '{}');
        } catch {
          parsed = {};
        }
        resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data: parsed });
      };

      xhr.ontimeout = () => {
        signal.removeEventListener('abort', onAbort);
        const timeoutErr = new Error('زمان ارسال این قطعه به پایان رسید');
        timeoutErr.name = 'TimeoutError';
        reject(timeoutErr);
      };

      xhr.onerror = () => {
        signal.removeEventListener('abort', onAbort);
        reject(new Error('خطای شبکه حین ارتباط با سرور'));
      };

      xhr.send(fd);
    });
  };

  const uploadMediaToDisk = async (
    file: File,
    chosenMediaType: 'photo',
    mimeType: string,
    filename: string,
    signal: AbortSignal
  ): Promise<{ uploadId: string; url: string }> => {
    const CHUNK_SIZE = 1024 * 1024; // 1 MB chunks: fast & safely under proxy 32MB ceiling
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const uploadId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    setUploadProgressPct(1);
    setUploadStageText(`در حال انتقال فایل به سرور... (۰ از ${totalChunks})`);

    for (let idx = 0; idx < totalChunks; idx++) {
      if (signal.aborted) {
        const abortErr = new Error('آپلود لغو شد.');
        abortErr.name = 'AbortError';
        throw abortErr;
      }

      const start = idx * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const slice = file.slice(start, end);

      let uploaded = false;
      let lastErr = 'خطا در آپلود قطعه فایل';

      for (let attempt = 1; attempt <= 4; attempt++) {
        if (signal.aborted) {
          const abortErr = new Error('آپلود لغو شد.');
          abortErr.name = 'AbortError';
          throw abortErr;
        }
        try {
          const fd = new FormData();
          fd.append('uploadId', uploadId);
          fd.append('chunkIndex', String(idx));
          fd.append('totalChunks', String(totalChunks));
          fd.append('filename', filename);
          fd.append('mimeType', mimeType);
          fd.append('mediaType', chosenMediaType);
          fd.append('purpose', 'broadcast');
          fd.append('chunk', slice, filename);

          const res = await uploadSingleChunkXHR(fd, signal, (loaded, total) => {
            const rawRatio = (idx + loaded / Math.max(1, total)) / totalChunks;
            const pct = Math.min(94, Math.max(1, Math.round(rawRatio * 94)));
            setUploadProgressPct(pct);
            setUploadStageText(`در حال آپلود به سرور... (قطعه ${idx + 1} از ${totalChunks})`);
          });
          if (res.ok && res.data?.success) {
            uploaded = true;
            break;
          }
          if (res.status === 413) {
            lastErr = 'درخواست توسط درگاه شبکه محدود شد (HTTP 413).';
            break;
          }
          lastErr = res.data?.error || `خطای درگاه/سرور (HTTP ${res.status})`;
        } catch (err: any) {
          if (err?.name === 'AbortError') throw err;
          lastErr = err?.name === 'TimeoutError'
            ? 'زمان ارسال قطعه تمام شد (تلاش مجدد خودکار...)'
            : (err?.message || 'قطع موقت ارتباط حین آپلود');
        }
        if (attempt < 4) {
          await new Promise((r) => setTimeout(r, 800 * attempt));
        }
      }

      if (!uploaded) {
        throw new Error(lastErr);
      }

      const confirmedPct = Math.min(95, Math.max(1, Math.round(((idx + 1) / totalChunks) * 95)));
      setUploadProgressPct(confirmedPct);
    }

    // Finalize & persist chunks onto server disk cleanly before dispatching to Telegram
    setUploadProgressPct(97);
    setUploadStageText('در حال ثبت و ذخیره‌سازی نهایی فایل روی سرور...');

    const finRes = await fetch('/api/uploads/finalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uploadId, purpose: 'broadcast' }),
      signal
    });
    const finData = await finRes.json().catch(() => ({}));
    if (!finRes.ok || !finData?.success) {
      throw new Error(finData?.error || `خطا در نهایی‌سازی فایل روی سرور (HTTP ${finRes.status})`);
    }

    setUploadProgressPct(100);
    setUploadStageText('فایل با موفقیت در سرور ذخیره شد؛ در حال ارسال به ربات تلگرام...');

    return {
      uploadId: finData.uploadId || uploadId,
      url: finData.url || ''
    };
  };

  const executeBroadcastSend = async (chosenTarget: BroadcastTargetGroup) => {
    setConfirmModalOpen(false);
    setErrorBanner(null);
    setInfoBanner(null);
    setShowErrorsDetail(false);
    setIsSubmitting(true);
    setUploadProgressPct(null);
    setUploadStageText('');

    const abortController = new AbortController();
    uploadAbortRef.current = abortController;

    try {
      let mediaUploadId: string | undefined;
      if (hasMediaAttached && mediaFileMeta?.file && mediaType === 'photo') {
        if (uploadedServerMedia && uploadedServerMedia.fileRef === mediaFileMeta.file) {
          mediaUploadId = uploadedServerMedia.uploadId;
        } else {
          const uploadedResult = await uploadMediaToDisk(
            mediaFileMeta.file,
            mediaType,
            mediaFileMeta.mimeType,
            mediaFileMeta.name,
            abortController.signal
          );
          mediaUploadId = uploadedResult.uploadId;
          setUploadedServerMedia({
            uploadId: uploadedResult.uploadId,
            url: uploadedResult.url,
            fileRef: mediaFileMeta.file
          });
        }
      }

      if (abortController.signal.aborted) return;

      setUploadProgressPct(null);
      setUploadStageText('');

      const response = await fetch('/api/broadcast/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetGroup: chosenTarget,
          testTelegramId: chosenTarget === 'test_user' ? testTargetInput.trim() : undefined,
          text: broadcastText,
          mediaType,
          mediaUploadId,
          telegramFileId: telegramMediaMeta?.fileId,
          mediaMimeType: hasMediaAttached ? (mediaFileMeta?.mimeType || telegramMediaMeta?.mimeType) : undefined,
          mediaFilename: hasMediaAttached ? (mediaFileMeta?.name || telegramMediaMeta?.fileName) : undefined,
          parseMode,
          adminName: 'ادمین پنل'
        }),
        signal: AbortSignal.timeout(60000)
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        setErrorBanner(data?.error || `خطا در شروع ارسال پیام همگانی (HTTP ${response.status}).`);
        scrollFeedbackIntoView();
        if (data?.activeJob) setActiveJob(data.activeJob);
        return;
      }

      setActiveJob(data.job);
      if (data.job.status === 'completed') {
        fetchAudienceStats();
        if (chosenTarget !== 'test_user') {
          setInfoBanner(
            `ارسال به «${data.job.targetGroupLabel}» پایان یافت: ${data.job.successCount.toLocaleString('fa-IR')} موفق، ${data.job.failedCount.toLocaleString('fa-IR')} ناموفق.`
          );
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setInfoBanner('آپلود فایل لغو شد. می‌توانید متن را بدون فایل ارسال کنید یا فایل را مستقیم به ربات در تلگرام بفرستید.');
        return;
      }
      setErrorBanner(
        err?.name === 'TimeoutError'
          ? 'زمان ارتباط با سرور به پایان رسید. لطفاً مجدداً تلاش کنید.'
          : (err?.message || 'خطای ارتباط با سرور هنگام آپلود یا ارسال پیام.')
      );
      scrollFeedbackIntoView();
    } finally {
      if (uploadAbortRef.current === abortController) {
        uploadAbortRef.current = null;
      }
      setIsSubmitting(false);
      setUploadProgressPct(null);
      setUploadStageText('');
    }
  };

  const handleRequestMassBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBeforeSend(false)) return;
    setConfirmModalOpen(true);
  };

  const handleTestSendToSelf = () => {
    if (!validateBeforeSend(true)) return;
    executeBroadcastSend('test_user');
  };

  const handleCancelActiveJob = async () => {
    if (!activeJob || activeJob.status !== 'running') return;
    try {
      await fetch(`/api/broadcast/cancel/${activeJob.id}`, { method: 'POST' });
    } catch {
      // Poll will catch updated status
    }
  };

  const totalCount = audienceStats?.totalUsers || 0;
  const buyersPct = totalCount > 0 ? Math.round(((audienceStats?.buyersCount || 0) / totalCount) * 100) : 0;
  const freeTestPct = totalCount > 0 ? Math.round(((audienceStats?.freeTestOnlyCount || 0) / totalCount) * 100) : 0;
  const neitherPct = Math.max(0, 100 - buyersPct - freeTestPct);

  const progressPct =
    activeJob && activeJob.totalCount > 0
      ? Math.min(100, Math.round((activeJob.processedCount / activeJob.totalCount) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-400" />
            ارسال پیام همگانی واقعی به کاربران ربات تلگرام
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            ارسال مستقیم به ربات تلگرام با تفکیک دقیق مخاطبان (همه کاربران، خریداران تأییدشده، دریافت‌کنندگان تست رایگان) و پشتیبانی از ارسال یکپارچه متن همراه با عکس
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {audienceStats?.botConfigured ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>متصل به ربات {audienceStats.botUsername || ''}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-medium">
              <AlertCircle className="w-4 h-4" />
              <span>توکن ربات تنظیم نشده</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => fetchAudienceStats()}
            disabled={isLoadingStats}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStats ? 'animate-spin' : ''}`} />
            <span>بروزرسانی آمار</span>
          </button>
        </div>
      </div>

      {/* Authoritative 4-Segment Audience Statistical Breakdown */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" />
            تفکیک دقیق آمار کاربران ثبت‌شده در ربات
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {(audienceStats?.blockedBotUsersCount || 0) > 0 && (
              <button
                type="button"
                onClick={() => setBlockedModalOpen(true)}
                className="text-[11px] text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 px-3 py-1 rounded-lg flex items-center gap-1.5 font-bold cursor-pointer transition-colors"
              >
                <Ban className="w-3.5 h-3.5 text-rose-400" />
                <span>
                  بلاک‌کنندگان ربات: {audienceStats!.blockedBotUsersCount.toLocaleString('fa-IR')} نفر (مشاهده لیست)
                </span>
              </button>
            )}
            {(audienceStats?.bothFreeTestAndBuyerCount || 0) > 0 && (
              <span className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                {audienceStats!.bothFreeTestAndBuyerCount.toLocaleString('fa-IR')} کاربر دارای تست رایگان قبلی + خرید تأییدشده ← فقط در گروه خریداران شمارش شده‌اند
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400">کل کاربران ثبت‌شده (گروه ۱)</div>
              <div className="text-xl font-extrabold text-white mt-1">
                {(audienceStats?.totalUsers ?? 0).toLocaleString('fa-IR')}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">بدون محدودیت خرید یا تست</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-emerald-500/20 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-emerald-300">خریداران سرویس (گروه ۲)</div>
              <div className="text-xl font-extrabold text-emerald-400 mt-1">
                {(audienceStats?.buyersCount ?? 0).toLocaleString('fa-IR')}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">فقط سفارش واقعی و تأییدشده</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-amber-500/20 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-amber-300">تست رایگان بدون خرید (گروه ۳)</div>
              <div className="text-xl font-extrabold text-amber-400 mt-1">
                {(audienceStats?.freeTestOnlyCount ?? 0).toLocaleString('fa-IR')}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">دریافت تست گیمینگ بدون خرید</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-700/80 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-300">بدون خرید و بدون تست رایگان</div>
              <div className="text-xl font-extrabold text-slate-200 mt-1">
                {(audienceStats?.neitherCount ?? 0).toLocaleString('fa-IR')}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">تفکیک‌شدگان فقط استارت ربات</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 flex items-center justify-center">
              <UserMinus className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Visual Composition Bar */}
        {totalCount > 0 && (
          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-800 flex">
              <div
                style={{ width: `${Math.max(buyersPct, (audienceStats?.buyersCount || 0) > 0 ? 1.5 : 0)}%` }}
                className="bg-emerald-500 transition-all"
                title={`خریداران: ${audienceStats?.buyersCount}`}
              />
              <div
                style={{ width: `${freeTestPct}%` }}
                className="bg-amber-500 transition-all"
                title={`فقط تست رایگان: ${audienceStats?.freeTestOnlyCount}`}
              />
              <div
                style={{ width: `${neitherPct}%` }}
                className="bg-slate-600 transition-all"
                title={`بدون خرید و تست: ${audienceStats?.neitherCount}`}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                خریداران ({buyersPct}٪)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                فقط تست رایگان ({freeTestPct}٪)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-600 inline-block" />
                بدون خرید و بدون تست ({neitherPct}٪)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Live Running Job Sticky Status Bar (visible on mobile right above composer) */}
      {activeJob?.status === 'running' && (
        <div className="bg-blue-950/50 border border-blue-500/40 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-blue-200">
            <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />
            <div>
              <span className="font-bold text-white">
                {activeJob.stageLabel || `در حال ارسال به «${activeJob.targetGroupLabel}»...`}
              </span>{' '}
              <span className="font-mono text-blue-300">
                ({activeJob.processedCount.toLocaleString('fa-IR')} / {activeJob.totalCount.toLocaleString('fa-IR')})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancelActiveJob}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <StopCircle className="w-3.5 h-3.5" />
            <span>توقف ارسال</span>
          </button>
        </div>
      )}

      {/* Main Grid: Composer + Telegram Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) handleFileSelected(dropped);
          }}
          className="lg:col-span-2 bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-5"
        >
          <form onSubmit={handleRequestMassBroadcast} className="space-y-5 text-xs">
            {/* 3 Independent Target Groups */}
            <div>
              <label className="block text-slate-300 font-bold mb-2">
                انتخاب گروه مخاطب (۳ گروه مستقل و اختیاری):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setTargetGroup('all')}
                  className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
                    targetGroup === 'all'
                      ? 'bg-blue-600/20 text-blue-300 border-blue-500/60 shadow-lg shadow-blue-900/20'
                      : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">۱. همه کاربران</span>
                    <Users className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="text-sm font-extrabold text-blue-300 mt-1">
                    {(audienceStats?.totalUsers ?? 0).toLocaleString('fa-IR')} کاربر
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    تمامی اعضای ثبت‌شده بدون محدودیت خرید یا تست
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetGroup('buyers')}
                  className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
                    targetGroup === 'buyers'
                      ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/60 shadow-lg shadow-emerald-900/20'
                      : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">۲. خریداران سرویس</span>
                    <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-sm font-extrabold text-emerald-300 mt-1">
                    {(audienceStats?.buyersCount ?? 0).toLocaleString('fa-IR')} خریدار
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    فقط سفارش‌های واقعی و تأییدشده (تست رایگان شامل نمی‌شود)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetGroup('free_test_only')}
                  className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
                    targetGroup === 'free_test_only'
                      ? 'bg-amber-600/20 text-amber-300 border-amber-500/60 shadow-lg shadow-amber-900/20'
                      : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">۳. تست رایگان</span>
                    <Gift className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-sm font-extrabold text-amber-300 mt-1">
                    {(audienceStats?.freeTestOnlyCount ?? 0).toLocaleString('fa-IR')} کاربر
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    دریافت‌کنندگان تست رایگان گیمینگ که خرید تأییدشده ندارند
                  </div>
                </button>
              </div>
            </div>

            {/* Media Type & File Upload */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-slate-300 font-bold">
                  نوع پیام و فایل رسانه‌ای (ارسال یکپارچه متن + رسانه):
                </label>
                <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700">
                  <button
                    type="button"
                    onClick={() => handleMediaModeChange('none')}
                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                      mediaType === 'none'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>فقط متن</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMediaModeChange('photo')}
                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                      mediaType === 'photo'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>عکس + متن</span>
                  </button>
                </div>
              </div>

              {/* Native Mobile/Desktop Photo Picker + Direct Telegram Import */}
              <div className="p-4 rounded-xl border border-dashed border-slate-600 bg-slate-950/60 space-y-3">
                {!mediaFileMeta && !telegramMediaMeta ? (
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 text-slate-300">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-white">
                          انتخاب عکس (حداکثر ۷۰ مگابایت — بهینه‌سازی خودکار)
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                          از دکمه زیر عکس را مستقیم از گوشی/کامپیوتر انتخاب کنید؛ متن نوشته‌شده زیر عکس در یک پیام واحد ارسال می‌شود.
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-2.5 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                        <span>انتخاب فایل عکس:</span>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.bmp"
                        onChange={(e) => {
                          void handleFileSelected(e.target.files?.[0]);
                        }}
                        className="block w-full text-[11px] text-slate-300 file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-emerald-500/40 file:text-[11px] file:font-bold file:bg-emerald-500/15 file:text-emerald-300 hover:file:bg-emerald-500/25 cursor-pointer"
                      />
                    </div>

                    {/* Direct Telegram Bot Media Fallback */}
                    <div className="pt-2.5 border-t border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="text-[11px] text-slate-400 leading-relaxed">
                        <span className="text-cyan-300 font-bold">روش جایگزین سریع موبایل:</span>{' '}
                        {audienceStats?.stagedTelegramMedia && audienceStats.stagedTelegramMedia.mediaType === 'photo'
                          ? `یک عکس آماده در ربات تلگرام دارید (${audienceStats.stagedTelegramMedia.fileName || 'عکس تلگرام'})!`
                          : 'اگر مرورگر گوشی فایل را انتخاب نکرد، عکس را مستقیماً برای ربات خودتان در تلگرام بفرستید و این دکمه را بزنید:'}
                      </div>
                      <button
                        type="button"
                        onClick={handleFetchFromTelegramBot}
                        disabled={isCheckingTelegramMedia}
                        className="px-3.5 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {isCheckingTelegramMedia ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {audienceStats?.stagedTelegramMedia && audienceStats.stagedTelegramMedia.mediaType === 'photo'
                            ? 'اتصال عکس ارسال‌شده در تلگرام'
                            : 'دریافت عکس از تلگرام'}
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 bg-slate-900 p-3 rounded-xl border border-emerald-500/30">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            {mediaFileMeta ? mediaFileMeta.name : (telegramMediaMeta?.fileName || 'عکس دریافت‌شده از تلگرام')}
                          </div>
                          <div className="text-[11px] text-emerald-400 mt-0.5">
                            {telegramMediaMeta
                              ? 'آماده ارسال مستقیم از سرور تلگرام (عکس)'
                              : `عکس با موفقیت بارگذاری شد • ${formatBytes(mediaFileMeta?.size || 0)}`}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearComposerMedia}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                        title="حذف فایل"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>حذف فایل</span>
                      </button>
                    </div>

                    {mediaFileMeta && mediaFileMeta.size > 10 * 1024 * 1024 && !telegramMediaMeta && (
                      <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-cyan-200">
                        <span>
                          فایل شما سنگین است ({formatBytes(mediaFileMeta.size)}). اگر روی اینترنت موبایل/فیلترشکن آپلود کند بود، فایل را مستقیم در تلگرام به ربات بفرستید و دکمه روبرو را بزنید:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            abortActiveUpload();
                            handleFetchFromTelegramBot();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/40 border border-cyan-400/40 text-white font-bold shrink-0 cursor-pointer"
                        >
                          دریافت از تلگرام (فوری)
                        </button>
                      </div>
                    )}

                    {uploadProgressPct !== null && (
                      <div className="space-y-1.5 bg-slate-900/90 p-2.5 rounded-xl border border-blue-500/30">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-blue-300 font-bold">
                          <span>{uploadStageText || 'در حال آپلود فایل به سرور...'} ({uploadProgressPct}%)</span>
                          <button
                            type="button"
                            onClick={abortActiveUpload}
                            className="px-2.5 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold cursor-pointer"
                          >
                            لغو آپلود
                          </button>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            style={{ width: `${uploadProgressPct}%` }}
                            className="h-full bg-blue-500 transition-all"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Message Textarea (STRICTLY EMPTY BY DEFAULT - NO PRESET TEXT) */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-slate-300 font-bold">
                  {mediaType !== 'none'
                    ? 'متن کپشن متصل به رسانه (دلخواه - در یک پیام یکپارچه ارسال می‌شود):'
                    : 'متن پیام ارسالی (بدون متن پیش‌فرض - هر بار توسط مدیر نوشته شود):'}
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={parseMode}
                    onChange={(e) => setParseMode(e.target.value as 'AUTO' | 'NONE')}
                    className="bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-2 py-1 text-[11px] focus:outline-none"
                  >
                    <option value="AUTO">فرمت‌بندی خودکار (HTML / **بولد**)</option>
                    <option value="NONE">متن ساده بدون تگ</option>
                  </select>
                  <span
                    className={`font-mono text-[11px] px-2 py-0.5 rounded-md ${
                      isTextTooLong
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {trimmedTextLength.toLocaleString('fa-IR')} / {maxAllowedChars.toLocaleString('fa-IR')}
                  </span>
                </div>
              </div>

              <textarea
                rows={6}
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                placeholder={
                  mediaType !== 'none'
                    ? 'متن دلخواه خود را بنویسید... این متن مستقیماً زیر عکس به‌صورت یک پیام یکپارچه ارسال می‌شود.'
                    : 'متن دلخواه پیام همگانی خود را بنویسید...'
                }
                className="w-full bg-slate-800 border border-slate-700 text-white p-3.5 rounded-xl text-xs focus:outline-none focus:border-blue-500 leading-relaxed"
              />
            </div>

            {/* Optional Self-Test Box */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1">
                <FlaskConical className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="flex-1">
                  <div className="text-[11px] font-bold text-slate-200">
                    ارسال آزمایشی فقط به حساب خودتان (پیش‌از ارسال همگانی)
                  </div>
                  <input
                    type="text"
                    value={testTargetInput}
                    onChange={(e) => setTestTargetInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleTestSendToSelf();
                      }
                    }}
                    placeholder="آیدی عددی تلگرام یا @username (مثلاً 6773035101)"
                    className="mt-1.5 w-full bg-slate-900 border border-slate-700 text-white px-3 py-1.5 rounded-lg text-[11px] font-mono focus:outline-none focus:border-cyan-500"
                    dir="ltr"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleTestSendToSelf}
                disabled={isSubmitting || activeJob?.status === 'running'}
                className="px-4 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>ارسال تست واقعی به این حساب</span>
              </button>
            </div>

            {/* Error / Info Alerts */}
            <div ref={feedbackRef} className="space-y-2">
              {errorBanner && (
                <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{errorBanner}</span>
                </div>
              )}

              {infoBanner && (
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                  <span>{infoBanner}</span>
                </div>
              )}
            </div>

            {/* Submit Broadcast Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={isSubmitting || activeJob?.status === 'running' || isTextTooLong}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
              >
                {isSubmitting || activeJob?.status === 'running' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال ارسال پیام‌ها...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>
                      ارسال پیام به گروه «{selectedGroupLabel}» ({selectedTargetCount.toLocaleString('fa-IR')} نفر)
                    </span>
                  </>
                )}
              </button>

              {(broadcastText || mediaFileMeta || telegramMediaMeta) && (
                <button
                  type="button"
                  onClick={() => {
                    setBroadcastText('');
                    clearComposerMedia();
                    setErrorBanner(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                >
                  پاک کردن متن و فایل
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Live Unified Telegram Preview */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-slate-400" />
              پیش‌نمایش یکپارچه در تلگرام
            </h3>
            {hasMediaAttached && (
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/30">
                ۱ پیام یکپارچه
              </span>
            )}
          </div>

          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-3">
            <div className="bg-slate-900/90 rounded-2xl overflow-hidden border border-slate-800/80 shadow-inner">
              {mediaType === 'photo' && mediaFileMeta?.previewUrl && (
                <img
                  src={mediaFileMeta.previewUrl}
                  alt="پیش‌نمایش عکس"
                  className="w-full max-h-64 object-cover bg-slate-950"
                />
              )}
              {!mediaFileMeta && telegramMediaMeta && (
                <div className="p-4 bg-cyan-950/30 border-b border-cyan-500/20 flex items-center gap-2.5 text-xs text-cyan-200">
                  <ImageIcon className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold truncate">{telegramMediaMeta.fileName || 'عکس دریافت‌شده از تلگرام'}</div>
                    <div className="text-[10px] text-cyan-300/80">متصل‌شده مستقیم از تلگرام • ارسال یکپارچه با متن زیر</div>
                  </div>
                </div>
              )}
              <div className="p-3.5 text-xs text-slate-200 min-h-[110px] flex flex-col justify-between">
                <div className="whitespace-pre-wrap leading-relaxed break-words">
                  {broadcastText.trim() ? (
                    broadcastText
                  ) : (
                    <span className="text-slate-500">
                      {hasMediaAttached
                        ? 'رسانه آماده است. در صورت تمایل متن کپشن را بنویسید...'
                        : 'متن پیام شما اینجا نمایش داده می‌شود...'}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 text-left mt-3 font-mono">
                  {new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })} ✓✓
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/70">
              هدف فعلی: <b className="text-white">{selectedGroupLabel}</b> (
              {selectedTargetCount.toLocaleString('fa-IR')} مخاطب)
            </div>
          </div>
        </div>
      </div>

      {/* Broadcast Exclusion List ("فهرست عدم ارسال") */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <UserMinus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">فهرست عدم ارسال (استثناهای ارسال همگانی)</h3>
              <p className="text-[11px] text-slate-400">
                شماره تماس، آیدی عددی تلگرام یا @username را وارد کنید تا کاربر به‌صورت خودکار شناسایی و از همه ارسال‌های همگانی مستثنی شود
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-rose-300 text-[11px] font-bold font-mono shrink-0">
            {exclusions.length.toLocaleString('fa-IR')} استثنای فعال
          </span>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!exclusionInput.trim()) return;
            setExclusionBusy(true);
            setExclusionFeedback(null);
            try {
              const res = await fetch('/api/broadcast/exclusions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  identifier: exclusionInput.trim(),
                  note: exclusionNote.trim() || undefined,
                  adminName: 'مدیر سیستم'
                })
              });
              const data = await res.json();
              if (!res.ok || !data?.success) {
                setExclusionFeedback({ type: 'error', text: data?.error || 'خطا در ثبت استثنا' });
              } else {
                setExclusionInput('');
                setExclusionNote('');
                setExclusionFeedback({
                  type: 'success',
                  text: data.matched
                    ? `✅ کاربر «${data.entry?.displayName || data.entry?.telegramId}» به‌صورت خودکار شناسایی و به فهرست عدم ارسال اضافه شد.`
                    : `✅ مورد «${data.entry?.identifierInput}» در فهرست عدم ارسال ثبت شد.`
                });
                fetchAudienceStats();
              }
            } catch (err: any) {
              setExclusionFeedback({ type: 'error', text: err?.message || 'خطا در ارتباط با سرور' });
            } finally {
              setExclusionBusy(false);
            }
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs"
        >
          <input
            type="text"
            value={exclusionInput}
            onChange={(e) => setExclusionInput(e.target.value)}
            placeholder="شماره تماس (09...) یا آیدی عددی تلگرام یا @username"
            className="md:col-span-5 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-rose-500"
            dir="ltr"
          />
          <input
            type="text"
            value={exclusionNote}
            onChange={(e) => setExclusionNote(e.target.value)}
            placeholder="توضیح کوتاه (اختیاری)"
            className="md:col-span-5 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-rose-500"
          />
          <button
            type="submit"
            disabled={exclusionBusy || !exclusionInput.trim()}
            className="md:col-span-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold cursor-pointer flex items-center justify-center gap-1.5"
          >
            <UserMinus className="w-3.5 h-3.5" />
            <span>{exclusionBusy ? '...' : 'افزودن'}</span>
          </button>
        </form>

        {exclusionFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs ${
              exclusionFeedback.type === 'error'
                ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {exclusionFeedback.text}
          </div>
        )}

        {exclusions.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-[11px] text-slate-400">
            هیچ کاربر یا شماره‌ای در فهرست عدم ارسال ثبت نشده است.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto">
            {exclusions.map((ex) => (
              <div
                key={ex.id}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-white truncate">
                    {ex.displayName || ex.identifierInput}
                  </div>
                  <div className="text-slate-400 font-mono text-[10px] truncate" dir="ltr">
                    {ex.telegramId ? `ID: ${ex.telegramId}` : ''}
                    {ex.telegramId && ex.phone ? ' • ' : ''}
                    {ex.phone || ''}
                    {ex.username ? ` • @${ex.username.replace(/^@/, '')}` : ''}
                  </div>
                  {ex.note && <div className="text-[10px] text-amber-300/90 truncate">{ex.note}</div>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch(`/api/broadcast/exclusions/${encodeURIComponent(ex.id)}`, {
                      method: 'DELETE'
                    });
                    if (res.ok) {
                      setExclusions((prev) => prev.filter((item) => item.id !== ex.id));
                      fetchAudienceStats();
                    }
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/25 text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
                  title="حذف از فهرست عدم ارسال"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live / Latest Broadcast Execution Report */}
      {activeJob && (
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {activeJob.status === 'running' ? (
                <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
              ) : activeJob.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-400" />
              )}
              <div>
                <h3 className="text-sm font-bold text-white">
                  گزارش ارسال: {activeJob.targetGroupLabel}
                </h3>
                <p className="text-[11px] text-slate-400">
                  نوع پیام:{' '}
                  {activeJob.mediaType === 'photo'
                    ? 'عکس + کپشن یکپارچه'
                    : 'پیام متنی'}{' '}
                  • وضعیت:{' '}
                  {activeJob.status === 'running'
                    ? (activeJob.stageLabel || 'در حال ارسال...')
                    : activeJob.status === 'completed'
                      ? 'تکمیل شده'
                      : activeJob.status === 'cancelled'
                        ? 'متوقف شده'
                        : 'خطا'}
                </p>
              </div>
            </div>

            {activeJob.status === 'running' && (
              <button
                type="button"
                onClick={handleCancelActiveJob}
                className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <StopCircle className="w-4 h-4" />
                <span>توقف ارسال</span>
              </button>
            )}
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>
                پیشرفت: {activeJob.processedCount.toLocaleString('fa-IR')} از{' '}
                {activeJob.totalCount.toLocaleString('fa-IR')}
              </span>
              <span className="font-mono">{progressPct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className={`h-full transition-all ${
                  activeJob.status === 'running'
                    ? 'bg-blue-500'
                    : activeJob.failedCount > 0 && activeJob.successCount === 0
                      ? 'bg-rose-500'
                      : 'bg-emerald-500'
                }`}
              />
            </div>
          </div>

          {/* Audience / Success / Failure Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <div className="text-[11px] text-slate-400">تعداد کل مخاطبان</div>
              <div className="text-lg font-extrabold text-white mt-0.5">
                {activeJob.totalCount.toLocaleString('fa-IR')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="text-[11px] text-emerald-300">ارسال موفق واقعی</div>
              <div className="text-lg font-extrabold text-emerald-400 mt-0.5">
                {activeJob.successCount.toLocaleString('fa-IR')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
              <div className="text-[11px] text-rose-300">ارسال ناموفق</div>
              <div className="text-lg font-extrabold text-rose-400 mt-0.5">
                {activeJob.failedCount.toLocaleString('fa-IR')}
              </div>
            </div>
          </div>

          {/* Failure Breakdown & Details */}
          {activeJob.failedCount > 0 && (
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                  <span>بلاک/استاپ ربات توسط کاربر در تلگرام (403): <b>{activeJob.errorBreakdown.blockedByUser}</b></span>
                  <span>چت یافت نشد (400): <b>{activeJob.errorBreakdown.chatNotFound}</b></span>
                  <span>محدودیت نرخ (429): <b>{activeJob.errorBreakdown.rateLimited}</b></span>
                  <span>سایر خطاها: <b>{activeJob.errorBreakdown.other}</b></span>
                </div>
                {activeJob.sampleErrors.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowErrorsDetail((v) => !v)}
                    className="text-blue-400 hover:text-blue-300 text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <span>{showErrorsDetail ? 'بستن جزئیات خطاها' : 'مشاهده جزئیات خطاها'}</span>
                    {showErrorsDetail ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {activeJob.errorBreakdown.blockedByUser > 0 && (
                <div className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/20 px-3 py-2 rounded-lg leading-relaxed">
                  کاربران محدودشده یا دارای اخطار در پنل مدیریت به هیچ وجه فیلتر نمی‌شوند و پیام برایشان ارسال شده است؛ خطای ۴۰۳ منحصراً به معنی آن است که خود کاربر در اپلیکیشن تلگرام ربات را Block/Stop کرده و طبق قوانین تلگرام تا زمان رفع بلاک توسط خود کاربر، هیچ رباتی اجازه ارسال پیام به او را ندارد.
                </div>
              )}

              {showErrorsDetail && activeJob.sampleErrors.length > 0 && (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pt-2 border-t border-slate-800">
                  {activeJob.sampleErrors.map((err, idx) => (
                    <div key={`${err.telegramId}_${idx}`} className="flex items-center justify-between gap-2 text-[11px] text-slate-400 bg-slate-900 px-3 py-1.5 rounded-lg">
                      <span className="truncate">
                        {err.displayName || 'کاربر'} (<span className="font-mono">{err.telegramId}</span>)
                      </span>
                      <span className="text-rose-300 font-mono shrink-0" dir="ltr">
                        [{err.errorCode || 'ERR'}] {err.description}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Broadcast History */}
      {audienceStats && audienceStats.history && audienceStats.history.length > 0 && (
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-slate-400" />
            تاریخچه ارسال‌های همگانی اخیر
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800">
                  <th className="py-2.5 px-3">گروه مخاطب</th>
                  <th className="py-2.5 px-3">نوع محتوا</th>
                  <th className="py-2.5 px-3">خلاصه پیام</th>
                  <th className="py-2.5 px-3">کل</th>
                  <th className="py-2.5 px-3">موفق</th>
                  <th className="py-2.5 px-3">ناموفق</th>
                  <th className="py-2.5 px-3">زمان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {audienceStats.history.slice(0, 10).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 font-medium text-white whitespace-nowrap">
                      {item.targetGroupLabel}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-300">
                      {item.mediaType === 'photo' ? 'عکس + متن' : 'متن'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 max-w-xs truncate">
                      {item.textPreview}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-200">
                      {item.totalCount.toLocaleString('fa-IR')}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-emerald-400 font-bold">
                      {item.successCount.toLocaleString('fa-IR')}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-rose-400 font-bold">
                      {item.failedCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => setHistoryErrorsModalJob(item)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 cursor-pointer"
                          title="مشاهده لیست ناموفق‌ها و بلاک‌کنندگان"
                        >
                          <span>{item.failedCount.toLocaleString('fa-IR')}</span>
                          <span className="text-[10px] font-sans">(مشاهده)</span>
                        </button>
                      ) : (
                        item.failedCount.toLocaleString('fa-IR')
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                      {new Date(item.startedAt).toLocaleString('fa-IR', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-400" />
                تأیید نهایی ارسال پیام همگانی
              </h3>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-300 bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
              <div>
                گروه مخاطب: <b className="text-white">{selectedGroupLabel}</b>
              </div>
              <div>
                تعداد مخاطبان هدف:{' '}
                <b className="text-blue-400">{selectedTargetCount.toLocaleString('fa-IR')} کاربر</b>
              </div>
              <div>
                نوع ارسال:{' '}
                <b className="text-emerald-400">
                  {mediaType === 'photo'
                    ? 'عکس + متن متصل (یک پیام یکپارچه)'
                    : 'پیام متنی'}
                </b>
              </div>
              {broadcastText.trim() && (
                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 line-clamp-3">
                  {broadcastText.trim()}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => executeBroadcastSend(targetGroup)}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>تایید و شروع ارسال واقعی</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Blocked Bot Users Modal */}
      {blockedModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Ban className="w-4 h-4 text-rose-400" />
                  کاربرانی که ربات را در تلگرام بلاک/استاپ کرده‌اند ({(audienceStats?.blockedBotUsersCount || 0).toLocaleString('fa-IR')} نفر ثبت‌شده)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  هر کاربری که ربات را در تلگرام بلاک کند (چه در ارسال همگانی با خطای ۴۰۳ و چه لحظه‌ای هنگام زدن Stop/Block در تلگرام) در این لیست ثبت می‌شود و با استارت مجدد خودکار حذف می‌گردد.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBlockedModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={blockedSearch}
                onChange={(e) => setBlockedSearch(e.target.value)}
                placeholder="جستجو بر اساس نام، یوزرنیم یا آیدی تلگرام..."
                className="w-full pr-8 pl-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {(audienceStats?.blockedBotUsers || [])
                .filter((u) => {
                  const q = blockedSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (u.displayName || '').toLowerCase().includes(q) ||
                    (u.username || '').toLowerCase().includes(q) ||
                    String(u.telegramId).includes(q)
                  );
                })
                .map((u) => (
                  <div
                    key={u.telegramId}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-white flex items-center gap-2">
                        <span>{u.displayName}</span>
                        {u.username && (
                          <span className="text-blue-400 font-mono text-[11px]" dir="ltr">
                            @{u.username}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-3 font-mono">
                        <span>ID: {u.telegramId}</span>
                      </div>
                    </div>
                    <div className="text-left">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                        بلاک در تلگرام (۴۰۳)
                      </span>
                      {u.botBlockedAt && (
                        <div className="text-[10px] text-slate-500 mt-1 font-mono">
                          {new Date(u.botBlockedAt).toLocaleString('fa-IR', {
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* History Item Failed Users Modal */}
      <FreeTestGamingFollowupCard />

      {historyErrorsModalJob && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  جزئیات ناموفق‌های ارسال: {historyErrorsModalJob.targetGroupLabel}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  کل: {historyErrorsModalJob.totalCount.toLocaleString('fa-IR')} | موفق: {historyErrorsModalJob.successCount.toLocaleString('fa-IR')} | ناموفق: {historyErrorsModalJob.failedCount.toLocaleString('fa-IR')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryErrorsModalJob(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] text-slate-300 bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span>بلاک ربات توسط کاربر (۴۰۳): <b className="text-rose-400">{historyErrorsModalJob.errorBreakdown.blockedByUser}</b></span>
              <span>چت یافت نشد (۴۰۰): <b>{historyErrorsModalJob.errorBreakdown.chatNotFound}</b></span>
              <span>محدودیت نرخ (۴۲۹): <b>{historyErrorsModalJob.errorBreakdown.rateLimited}</b></span>
              <span>سایر: <b>{historyErrorsModalJob.errorBreakdown.other}</b></span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {(historyErrorsModalJob.sampleErrors || []).length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-8">
                  جزئیات فردی برای این ارسال ذخیره نشده است.
                </div>
              ) : (
                historyErrorsModalJob.sampleErrors.map((err, idx) => (
                  <div
                    key={`${err.telegramId}_${idx}`}
                    className="flex items-center justify-between gap-2 text-[11px] text-slate-300 bg-slate-950/70 px-3 py-2 rounded-lg border border-slate-800/80"
                  >
                    <span className="truncate">
                      <b>{err.displayName || 'کاربر'}</b>{' '}
                      <span className="text-slate-400 font-mono">({err.telegramId})</span>
                    </span>
                    <span className="text-rose-300 font-mono shrink-0" dir="ltr">
                      [{err.errorCode || 'ERR'}] {err.description}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const FreeTestGamingFollowupCard: React.FC = () => {
  const [message, setMessage] = useState(
    '🎮 سلام دوست عزیز!\nاز تست رایگان سرویس ما لذت بردی؟ همین الان می‌تونی اشتراک گیمینگ اختصاصی خودت رو با پینگ پایین و اتصال پایدار فعال کنی.\n\nروی دکمه زیر بزن تا فقط سرویس‌های فعال همین لحظه برات نمایش داده بشن و خریدت رو کامل کنی 👇'
  );
  const [excludeBuyers, setExcludeBuyers] = useState(true);
  const [testId, setTestId] = useState('');
  const [stats, setStats] = useState<{
    freeTestOnlyCount: number;
    allFreeTestCount: number;
    activeServicesCount: number;
    activeServices: Array<{ id: string; name: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadStats = async () => {
    try {
      const res = await fetch('/api/broadcast/free-test-followup/stats');
      const data = await res.json();
      if (data?.success) setStats(data);
    } catch {}
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleDispatch = async (isTest: boolean) => {
    if (!message.trim()) {
      setFeedback({ type: 'error', text: 'متن پیام پیگیری نمی‌تواند خالی باشد.' });
      return;
    }
    if (isTest && !testId.trim()) {
      setFeedback({ type: 'error', text: 'برای ارسال تست، شناسه عددی یا یوزرنیم تلگرام خودتان را وارد کنید.' });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/broadcast/free-test-followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: message.trim(),
          excludeBuyers,
          testTelegramId: isTest ? testId.trim() : undefined,
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setFeedback({ type: 'error', text: data?.error || 'خطا در ارسال پیام پیگیری' });
      } else {
        setFeedback({
          type: 'success',
          text: isTest
            ? `پیام تست با دکمه مستقیم سرویس‌های فعال گیمینگ ارسال شد (${data.sentCount} موفق / ${data.failedCount} ناموفق).`
            : `پیام پیگیری با موفقیت ارسال شد: ${data.sentCount} موفق از ${data.totalCount} کاربر (${data.failedCount} ناموفق).`
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'خطا در ارتباط با سرور' });
    }
    setLoading(false);
  };

  return (
    <div className="bg-slate-900/95 border border-indigo-500/30 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Gift className="w-4 h-4 text-indigo-400" />
            پیگیری کاربران تست رایگان برای خرید اشتراک گیمینگ
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            زیر این پیام به‌صورت خودکار دکمه «🎮 مشاهده و خرید اشتراک گیمینگ» قرار می‌گیرد و کاربر فقط سرویس‌هایی که در همان لحظه فعال/روشن هستند را می‌بیند.
          </p>
        </div>
        <button
          type="button"
          onClick={loadStats}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>بروزرسانی آمار</span>
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-slate-400 text-[11px]">کاربران تست رایگان (بدون خرید)</div>
            <div className="text-base font-black text-indigo-300 font-mono mt-0.5">
              {stats.freeTestOnlyCount.toLocaleString('fa-IR')} نفر
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-slate-400 text-[11px]">کل کاربران دریافت‌کننده تست</div>
            <div className="text-base font-black text-cyan-300 font-mono mt-0.5">
              {stats.allFreeTestCount.toLocaleString('fa-IR')} نفر
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-slate-400 text-[11px]">سرویس‌های گیمینگ فعال در این لحظه</div>
            <div className="text-base font-black text-emerald-400 font-mono mt-0.5">
              {stats.activeServicesCount.toLocaleString('fa-IR')} سرویس
            </div>
          </div>
        </div>
      )}

      {stats && stats.activeServices.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-400">نمایش در دکمه زیر پیام:</span>
          {stats.activeServices.map((s) => (
            <span
              key={s.id}
              className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-semibold"
            >
              🟢 {s.name}
            </span>
          ))}
        </div>
      )}

      <textarea
        rows={4}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="w-full rounded-xl bg-slate-950 border border-slate-700 text-white px-3.5 py-2.5 text-xs focus:outline-none focus:border-indigo-500"
        placeholder="متن پیام پیگیری برای کاربران تست رایگان..."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={excludeBuyers}
            onChange={(e) => setExcludeBuyers(e.target.checked)}
            className="w-4 h-4 rounded text-indigo-600 bg-slate-800 border-slate-700"
          />
          <span>فقط برای کاربرانی ارسال شود که هنوز خرید پولی نداشته‌اند</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={testId}
            onChange={(e) => setTestId(e.target.value)}
            placeholder="آیدی عددی یا @username تست"
            className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs w-44"
            dir="ltr"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDispatch(true)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold cursor-pointer disabled:opacity-50"
          >
            ارسال تست
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDispatch(false)}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'در حال ارسال...' : 'ارسال پیام پیگیری گیمینگ'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-3 py-2 rounded-xl text-xs border ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
};

