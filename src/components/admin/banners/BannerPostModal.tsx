import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { BannerStyles } from './BannerSlot';
import { BannerEditEntry, BannerRecord } from './BannerListItem';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string;
const UPLOAD_PRESET =
  (import.meta.env.VITE_CLOUDINARY_BANNER_PRESET as string) || 'banners_preset';

const INITIAL_STYLES: BannerStyles = {
  backgroundColor: '#18181b',
  titleColor: '#fafafa',
  textColor: '#a1a1aa',
  titleFontSize: '1.5rem',
  textFontSize: '0.95rem',
  buttonBg: '#fafafa',
  buttonColor: '#09090b',
  padding: '24px',
};

const underlineFieldStyle: React.CSSProperties = {
  width: '100%',
  minWidth: 0,
  padding: '8px 2px',
  border: 'none',
  borderBottom: '1px solid #26262c',
  borderRadius: 0,
  backgroundColor: 'transparent',
  color: '#f4f4f5',
  fontSize: '13px',
  boxSizing: 'border-box',
  outline: 'none',
  transition: 'border-color 0.2s ease',
};

const toLocalInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 16);
};

const getEmbedUrl = (url: string): string | null => {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch?.[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  if (
    trimmed.includes('facebook.com') ||
    trimmed.includes('fb.watch') ||
    trimmed.includes('fb.gg')
  ) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(trimmed)}&show_text=false&width=560`;
  }

  return null;
};

interface BannerPostModalProps {
  isOpen: boolean;
  editingItem?: BannerRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

export const BannerPostModal: React.FC<BannerPostModalProps> = ({
  isOpen,
  editingItem = null,
  onClose,
  onSaved,
}) => {
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [mediaFileUrl, setMediaFileUrl] = useState<string>('');
  const [mediaKind, setMediaKind] = useState<'image' | 'video' | ''>('');
  const [externalVideoUrl, setExternalVideoUrl] = useState<string>('');
  const [showVideoLink, setShowVideoLink] = useState<boolean>(false);
  const [showSchedule, setShowSchedule] = useState<boolean>(false);
  const [showStyle, setShowStyle] = useState<boolean>(false);
  const [showLink, setShowLink] = useState<boolean>(false);
  const [showButton, setShowButton] = useState<boolean>(false);
  const [publicId, setPublicId] = useState<string>('');
  const [linkUrl, setLinkUrl] = useState<string>('');
  const [ctaText, setCtaText] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [stylesForm, setStylesForm] = useState<BannerStyles>(INITIAL_STYLES);
  const [uploading, setUploading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;

    if (editingItem) {
      const existingBody = editingItem.article_body || editingItem.subtitle || '';
      const isEmbed = Boolean(getEmbedUrl(editingItem.video_url || ''));

      setTitle(editingItem.title || '');
      setContent(existingBody);

      if (editingItem.video_url && !isEmbed) {
        setMediaKind('video');
        setMediaFileUrl(editingItem.video_url);
        setExternalVideoUrl('');
      } else if (editingItem.video_url && isEmbed) {
        setMediaKind('');
        setMediaFileUrl('');
        setExternalVideoUrl(editingItem.video_url);
      } else if (editingItem.image_url) {
        setMediaKind('image');
        setMediaFileUrl(editingItem.image_url);
        setExternalVideoUrl('');
      } else {
        setMediaKind('');
        setMediaFileUrl('');
        setExternalVideoUrl('');
      }

      setPublicId(editingItem.public_id || '');
      setLinkUrl(editingItem.link_url || '');
      setCtaText(editingItem.cta_text || '');
      setStartDate(toLocalInput(editingItem.start_date));
      setEndDate(toLocalInput(editingItem.end_date));
      setStylesForm({ ...INITIAL_STYLES, ...(editingItem.styles || {}) });
      setShowVideoLink(Boolean(editingItem.video_url && isEmbed));
      setShowSchedule(Boolean(editingItem.start_date || editingItem.end_date));
      setShowLink(Boolean(editingItem.link_url));
      setShowButton(Boolean(editingItem.cta_text));
      setShowStyle(false);
      setErrorMsg('');
    } else {
      setTitle('');
      setContent('');
      setMediaFileUrl('');
      setMediaKind('');
      setExternalVideoUrl('');
      setShowVideoLink(false);
      setShowSchedule(false);
      setShowStyle(false);
      setShowLink(false);
      setShowButton(false);
      setPublicId('');
      setLinkUrl('');
      setCtaText('');
      setStartDate('');
      setEndDate('');
      setStylesForm(INITIAL_STYLES);
      setErrorMsg('');
    }
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const embedSrc = getEmbedUrl(externalVideoUrl);

  const handleFileUpload = async (file: File) => {
    if (!CLOUD_NAME) {
      setErrorMsg('VITE_CLOUDINARY_CLOUD_NAME সেট করা নেই।');
      return;
    }

    const isVideo = file.type.startsWith('video/');
    const kind: 'image' | 'video' = isVideo ? 'video' : 'image';

    setUploading(true);
    setErrorMsg('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', UPLOAD_PRESET);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${kind}/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      const result = await res.json();
      if (!res.ok || !result.secure_url) {
        throw new Error(result?.error?.message || 'আপলোড ব্যর্থ হয়েছে।');
      }

      setMediaKind(kind);
      setMediaFileUrl(result.secure_url);
      setPublicId(result.public_id || '');
      setExternalVideoUrl('');
      setShowVideoLink(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'আপলোড সমস্যা হয়েছে।');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);

    const trimmedVideoLink = externalVideoUrl.trim();
    const resolvedVideoUrl =
      mediaKind === 'video' ? mediaFileUrl || null : trimmedVideoLink || null;
    const resolvedImageUrl = mediaKind === 'image' ? mediaFileUrl || null : null;
    const resolvedType = resolvedImageUrl ? 'image' : 'article';
    const resolvedMediaType = resolvedImageUrl
      ? 'image'
      : resolvedVideoUrl
      ? 'video'
      : 'text';
    const finalTitle = title.trim() || content.trim().slice(0, 50) || 'Update';
    const finalBody = content.trim() || null;

    if (editingItem) {
      const prevHistory = Array.isArray(editingItem.edit_history)
        ? editingItem.edit_history
        : [];
      const historyEntry: BannerEditEntry = {
        edited_at: new Date().toISOString(),
        title: editingItem.title,
        body: editingItem.article_body ?? editingItem.subtitle ?? null,
        link_url: editingItem.link_url ?? null,
        cta_text: editingItem.cta_text ?? null,
      };

      const updatePayload: Record<string, any> = {
        type: resolvedType,
        media_type: resolvedMediaType,
        title: finalTitle,
        subtitle: null,
        article_body: finalBody,
        image_url: resolvedImageUrl,
        video_url: resolvedVideoUrl,
        public_id: publicId.trim() || null,
        link_url: linkUrl.trim() || null,
        cta_text: ctaText.trim() || null,
        start_date: startDate ? new Date(startDate).toISOString() : null,
        end_date: endDate ? new Date(endDate).toISOString() : null,
        styles: stylesForm,
        edit_history: [...prevHistory, historyEntry],
      };

      const { error } = await supabase
        .from('banners')
        .update(updatePayload)
        .eq('id', editingItem.id);

      setSaving(false);

      if (error) {
        setErrorMsg(error.message);
        return;
      }
    } else {
      const insertPayload: Record<string, any> = {
        type: resolvedType,
        media_type: resolvedMediaType,
        title: finalTitle,
        subtitle: null,
        article_body: finalBody,
        image_url: resolvedImageUrl,
        video_url: resolvedVideoUrl,
        public_id: publicId.trim() || null,
        link_url: linkUrl.trim() || null,
        cta_text: ctaText.trim() || null,
        slot_key: 'top_below_header',
        sort_order: null,
        start_date: startDate ? new Date(startDate).toISOString() : null,
        end_date: endDate ? new Date(endDate).toISOString() : null,
        is_active: true,
        styles: stylesForm,
        edit_history: [],
      };

      const { error } = await supabase.from('banners').insert([insertPayload]);
      setSaving(false);

      if (error) {
        setErrorMsg(error.message);
        return;
      }
    }

    onSaved();
    onClose();
  };

  const chipBtnStyle = (active: boolean): React.CSSProperties => ({
    flexShrink: 0,
    padding: '6px 11px',
    borderRadius: '8px',
    border: active ? '1px solid #3f3f46' : '1px solid #222228',
    backgroundColor: active ? '#1c1c22' : '#101014',
    color: active ? '#fafafa' : '#a1a1aa',
    fontSize: '11.5px',
    fontWeight: active ? 600 : 400,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.18s ease',
  });

  const drawerStyle = (open: boolean, maxH: number): React.CSSProperties => ({
    maxHeight: open ? `${maxH}px` : '0px',
    opacity: open ? 1 : 0,
    transform: open ? 'translateY(0)' : 'translateY(-4px)',
    overflow: 'hidden',
    transition: 'max-height 0.28s ease, opacity 0.22s ease, transform 0.22s ease',
  });

  return (
    <div
      style={{
        position: 'fixed',
        top: '56px',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 90,
        backgroundColor: '#09090b',
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: '12px',
        boxSizing: 'border-box',
        animation: 'composerFadeIn 0.2s ease',
      }}
    >
      <style>{`
        @keyframes composerFadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .underline-input:focus {
          border-bottom-color: #71717a !important;
        }
        .action-strip::-webkit-scrollbar {
          display: none;
        }
        .composer-color {
          -webkit-appearance: none;
          appearance: none;
          width: 20px;
          height: 20px;
          padding: 0;
          border: 1px solid #2c2c34;
          border-radius: 6px;
          background: transparent;
          cursor: pointer;
        }
        .composer-color::-webkit-color-swatch-wrapper {
          padding: 1px;
        }
        .composer-color::-webkit-color-swatch {
          border: none;
          border-radius: 4px;
        }
      `}</style>

      <div style={{ width: '100%', maxWidth: '540px', margin: '0 auto', minWidth: 0 }}>
        {errorMsg && (
          <div
            style={{
              padding: '8px 11px',
              borderRadius: '9px',
              backgroundColor: '#1a0e0e',
              border: '1px solid #3f1d1d',
              color: '#f87171',
              fontSize: '11.5px',
              marginBottom: '10px',
            }}
          >
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: '#0c0c0f',
            border: '1px solid #1e1e24',
            borderRadius: '14px',
            padding: '14px 12px',
            display: 'grid',
            gap: '10px',
            width: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
          }}
        >
          <input
            type="text"
            placeholder="Headline"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="underline-input"
            style={{
              ...underlineFieldStyle,
              fontSize: '14px',
              fontWeight: 500,
            }}
          />

          <textarea
            rows={3}
            placeholder="Share a brand update"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="underline-input"
            style={{
              ...underlineFieldStyle,
              resize: 'none',
              minHeight: '76px',
              lineHeight: 1.5,
            }}
          />

          <div
            className="action-strip"
            style={{
              display: 'flex',
              gap: '6px',
              alignItems: 'center',
              overflowX: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              padding: '2px 0',
              width: '100%',
            }}
          >
            <label style={chipBtnStyle(Boolean(mediaFileUrl))}>
              {mediaFileUrl ? 'Media ✓' : 'Media'}
              <input
                type="file"
                accept="image/*,video/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
                style={{ display: 'none' }}
              />
            </label>

            <button
              type="button"
              onClick={() => setShowVideoLink((v) => !v)}
              style={chipBtnStyle(showVideoLink || Boolean(externalVideoUrl))}
            >
              Video URL
            </button>

            <button
              type="button"
              onClick={() => setShowSchedule((v) => !v)}
              style={chipBtnStyle(showSchedule || Boolean(startDate || endDate))}
            >
              Time
            </button>

            <button
              type="button"
              onClick={() => setShowStyle((v) => !v)}
              style={chipBtnStyle(showStyle)}
            >
              Style
            </button>

            <button
              type="button"
              onClick={() => setShowLink((v) => !v)}
              style={chipBtnStyle(showLink || Boolean(linkUrl))}
            >
              Link
            </button>

            <button
              type="button"
              onClick={() => setShowButton((v) => !v)}
              style={chipBtnStyle(showButton || Boolean(ctaText))}
            >
              Button
            </button>
          </div>

          <div style={drawerStyle(showVideoLink, 64)}>
            <div style={{ paddingTop: '2px' }}>
              <input
                type="url"
                placeholder="YouTube, Facebook, Vimeo URL"
                value={externalVideoUrl}
                onChange={(e) => {
                  setExternalVideoUrl(e.target.value);
                  setMediaFileUrl('');
                  setMediaKind('');
                }}
                className="underline-input"
                style={underlineFieldStyle}
              />
            </div>
          </div>

          <div style={drawerStyle(showSchedule, 72)}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
                gap: '10px',
                width: '100%',
                paddingTop: '2px',
              }}
            >
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="underline-input"
                style={{ ...underlineFieldStyle, fontSize: '11.5px' }}
              />
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="underline-input"
                style={{ ...underlineFieldStyle, fontSize: '11.5px' }}
              />
            </div>
          </div>

          <div style={drawerStyle(showStyle, 68)}>
            <div
              style={{
                display: 'flex',
                gap: '14px',
                flexWrap: 'wrap',
                alignItems: 'center',
                fontSize: '11.5px',
                color: '#a1a1aa',
                padding: '6px 2px',
                marginTop: '2px',
                borderBottom: '1px solid #26262c',
              }}
            >
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                BG
                <input
                  type="color"
                  value={stylesForm.backgroundColor || '#18181b'}
                  onChange={(e) =>
                    setStylesForm({ ...stylesForm, backgroundColor: e.target.value })
                  }
                  className="composer-color"
                />
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                Title
                <input
                  type="color"
                  value={stylesForm.titleColor || '#fafafa'}
                  onChange={(e) =>
                    setStylesForm({ ...stylesForm, titleColor: e.target.value })
                  }
                  className="composer-color"
                />
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                Text
                <input
                  type="color"
                  value={stylesForm.textColor || '#a1a1aa'}
                  onChange={(e) =>
                    setStylesForm({ ...stylesForm, textColor: e.target.value })
                  }
                  className="composer-color"
                />
              </label>
            </div>
          </div>

          <div style={drawerStyle(showLink, 64)}>
            <div style={{ paddingTop: '2px' }}>
              <input
                type="text"
                placeholder="Link"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="underline-input"
                style={underlineFieldStyle}
              />
            </div>
          </div>

          <div style={drawerStyle(showButton, 64)}>
            <div style={{ paddingTop: '2px' }}>
              <input
                type="text"
                placeholder="Button"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="underline-input"
                style={underlineFieldStyle}
              />
            </div>
          </div>

          {uploading && (
            <div style={{ fontSize: '11px', color: '#a1a1aa' }}>Uploading media...</div>
          )}

          {mediaKind === 'image' && mediaFileUrl && (
            <div style={{ position: 'relative' }}>
              <img
                src={mediaFileUrl}
                alt="Preview"
                style={{
                  width: '100%',
                  maxHeight: '185px',
                  objectFit: 'cover',
                  borderRadius: '10px',
                  display: 'block',
                  border: '1px solid #222228',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setMediaFileUrl('');
                  setMediaKind('');
                }}
                style={{
                  position: 'absolute',
                  top: '7px',
                  right: '7px',
                  background: 'rgba(9, 9, 11, 0.78)',
                  color: '#f4f4f5',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '7px',
                  padding: '2px 7px',
                  fontSize: '11px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>
          )}

          {mediaKind === 'video' && mediaFileUrl && (
            <video
              src={mediaFileUrl}
              controls
              playsInline
              style={{
                width: '100%',
                maxHeight: '210px',
                borderRadius: '10px',
                display: 'block',
                border: '1px solid #222228',
                backgroundColor: '#000',
              }}
            />
          )}

          {!mediaFileUrl && embedSrc && (
            <div
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                border: '1px solid #222228',
                borderRadius: '10px',
                overflow: 'hidden',
                backgroundColor: '#000',
              }}
            >
              <iframe
                src={embedSrc}
                title="Video preview"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  display: 'block',
                }}
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', paddingTop: '4px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid #24242a',
                backgroundColor: '#101014',
                color: '#a1a1aa',
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || saving}
              style={{
                flex: 1,
                padding: '9px 16px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#fafafa',
                color: '#09090b',
                fontWeight: 600,
                fontSize: '12.5px',
                cursor: uploading || saving ? 'not-allowed' : 'pointer',
                opacity: uploading || saving ? 0.6 : 1,
              }}
            >
              {saving
                ? editingItem
                  ? 'Updating...'
                  : 'Posting...'
                : editingItem
                ? 'Save Changes'
                : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
