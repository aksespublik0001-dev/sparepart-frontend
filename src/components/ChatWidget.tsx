'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Send, ImagePlus, Loader2, Check, CheckCheck, Download, FileText } from 'lucide-react';
import { apiFetch, API_BASE } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { useAuth } from '@/components/AuthContext';

type Message = {
  id: string;
  content: string | null;
  image_url: string | null;
  sender_id: string;
  sender_role: string;
  is_read: boolean;
  created_at: string;
};

type Conversation = {
  id: string;
  user_id: string;
  admin_id: string | null;
  status: string;
  _count: { messages: number };
  users_conversations_admin_idTousers?: { full_name: string };
  messages: Message[];
};

const tgl = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const dayKey = (iso: string) => new Date(iso).toDateString();
const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date(iso));

// ✅ NEW: Deteksi apakah URL adalah gambar (untuk render <img> vs tombol download)
function isImageUrl(url: string): boolean {
  if (!url) return false;
  // Cloudinary image URL biasanya ada /image/upload/
  if (url.includes('/image/upload/')) return true;
  // Fallback: cek ekstensi
  return /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)(\?|$)/i.test(url);
}

// ✅ NEW: Ambil nama file dari URL Cloudinary
function getFileNameFromUrl(url: string): string {
  if (!url) return 'file';
  try {
    // Format Cloudinary: .../upload/v123/folder/filename.ext?params
    const match = url.match(/\/upload\/(?:v\d+\/)?[^/]+\/([^?]+)/);
    if (match) return decodeURIComponent(match[1]);
    // Fallback: ambil bagian terakhir dari path
    return url.split('/').pop()?.split('?')[0] || 'file';
  } catch {
    return 'file';
  }
}

function playPing() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.type = 'sine';
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    o.start();
    o.stop(ctx.currentTime + 0.26);
  } catch {}
}

export function ChatWidget() {
  const { user } = useAuth();
  const token = typeof window !== 'undefined' ? getToken() : null;

  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const prevUnread = useRef<number>(0);
  const baseTitle = useRef<string>('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const H: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const loadConversations = async () => {
    if (!token) return;
    try {
      const r = await apiFetch<any>('/api/chat/conversations', { headers: H });
      setConversations(r.conversations ?? []);
    } catch {}
  };

  const loadUnread = async () => {
    if (!token) return;
    try {
      const r = await apiFetch<any>('/api/chat/unread-count', { headers: H });
      setUnreadCount(r.count ?? 0);
    } catch {}
  };

  const loadMessages = async (convId: string) => {
    if (!token) return;
    try {
      const r = await apiFetch<any>(`/api/chat/conversations/${convId}/messages`, { headers: H });
      setMessages(r.messages ?? []);
      await apiFetch(`/api/chat/conversations/${convId}/read`, { method: 'POST', headers: H });
      loadUnread();
    } catch {}
  };

  const createConversation = async () => {
    if (!token) return;
    try {
      const r = await apiFetch<any>('/api/chat/conversations', { method: 'POST', headers: H });
      if (r.conversation) {
        setActiveConv(r.conversation);
        setMessages([]);
        loadConversations();
        return r.conversation;
      }
    } catch (e: any) {
      setError(e.message || 'Gagal membuat percakapan');
    }
    return null;
  };

  const sendMessage = async (imageUrl?: string) => {
    if (!activeConv || (!input.trim() && !imageUrl) || sending) return;
    setSending(true);
    setError('');
    try {
      const r = await apiFetch<any>(`/api/chat/conversations/${activeConv.id}/messages`, {
        method: 'POST',
        headers: H,
        body: JSON.stringify({ content: input.trim() || null, image_url: imageUrl || null }),
      });
      if (r.message) {
        setMessages((prev) => [...prev, r.message]);
        setInput('');
        loadConversations();
      }
    } catch (e: any) {
      setError(e.message || 'Gagal mengirim pesan');
    } finally {
      setSending(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeConv) return;
    setUploading(true);
    setError('');
    const fd = new FormData();
    fd.append('file', file); // ✅ CHANGED: 'image' → 'file' (lebih netral)
    try {
      const r = await fetch(`${API_BASE}/api/chat/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Gagal upload');
      await sendMessage(data.image_url);
    } catch (e: any) {
      setError(e.message || 'Gagal upload file');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!token) return;
    if (typeof document !== 'undefined') baseTitle.current = document.title;
    loadConversations();
    loadUnread();
    const interval = setInterval(() => {
      loadUnread();
      if (activeConv) loadMessages(activeConv.id);
    }, 5000);
    return () => clearInterval(interval);
  }, [token, activeConv]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (unreadCount > prevUnread.current && !isOpen) {
      playPing();
      document.title = `(${unreadCount}) Chat baru • ${baseTitle.current || 'SparepartKu'}`;
    } else if (isOpen || unreadCount === 0) {
      document.title = baseTitle.current || document.title;
    }
    prevUnread.current = unreadCount;
  }, [unreadCount, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent).detail as { text?: string } | undefined;
      const prefill = detail?.text ?? '';

      const open = async () => {
        setIsOpen(true);
        let conv = activeConv;
        if (!conv) {
          if (conversations.length > 0) {
            conv = conversations[0];
            setActiveConv(conv);
            await loadMessages(conv.id);
          } else {
            conv = await createConversation();
          }
        }
        if (prefill) setInput(prefill);
        setTimeout(() => inputRef.current?.focus(), 120);
      };
      open();
    };
    window.addEventListener('open-chat', handler);
    return () => window.removeEventListener('open-chat', handler);
  }, [activeConv, conversations]);

  if (!mounted) return null;
  if (!user || user.role !== 'customer') return null;

  const openChat = () => {
    setIsOpen(true);
    if (conversations.length > 0 && !activeConv) {
      setActiveConv(conversations[0]);
      loadMessages(conversations[0].id);
    } else if (conversations.length === 0) {
      createConversation();
    }
    document.title = baseTitle.current || document.title;
    loadUnread();
  };

  const adminName = activeConv?.users_conversations_admin_idTousers?.full_name ?? 'Admin Toko';

  return (
    <>
      <button
        onClick={openChat}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition hover:bg-blue-700 hover:shadow-xl"
        aria-label="Chat"
      >
        <MessageCircle size={24} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[500px] w-96 flex-col rounded-xl border border-gray-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-200 bg-blue-600 px-4 py-3 text-white">
            <div>
              <p className="font-semibold">{adminName}</p>
              <p className="text-xs text-blue-100">Balas biasanya &lt; 1 jam</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white hover:text-blue-100" aria-label="Tutup">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {messages.length === 0 ? (
              <p className="text-center text-sm text-gray-400">Belum ada pesan. Mulai percakapan!</p>
            ) : (
              messages.map((msg, idx) => {
                const isMe = msg.sender_role === 'customer';
                const showDay = idx === 0 || dayKey(messages[idx - 1].created_at) !== dayKey(msg.created_at);
                const isImage = isImageUrl(msg.image_url || '');
                const fileName = getFileNameFromUrl(msg.image_url || '');

                return (
                  <Fragment key={msg.id}>
                    {showDay && (
                      <div className="my-2 flex justify-center">
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-medium capitalize text-gray-500">
                          {dayLabel(msg.created_at)}
                        </span>
                      </div>
                    )}
                    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-lg px-3 py-2 ${isMe ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
                        {msg.content && <p className="text-sm">{msg.content}</p>}
                        {msg.image_url && (
                          isImage ? (
                            // ✅ GAMBAR: tampilkan preview + bisa diklik untuk download
                            <a
                              href={msg.image_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block mt-1"
                              title="Klik untuk lihat penuh / klik kanan untuk simpan"
                            >
                              <img
                                src={msg.image_url}
                                alt="gambar"
                                loading="lazy"
                                className="max-w-full rounded hover:opacity-90 transition"
                              />
                            </a>
                          ) : (
                            // ✅ FILE LAIN (ZIP/RAR/PDF/DOC): tombol download
                            <a
                              href={msg.image_url}
                              download={fileName}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`mt-1 flex items-center gap-2 rounded px-2 py-1.5 text-xs transition ${
                                isMe
                                  ? 'bg-blue-500 hover:bg-blue-400 text-white'
                                  : 'bg-white hover:bg-gray-50 text-gray-900 border border-gray-200'
                              }`}
                              title={`Download ${fileName}`}
                            >
                              <FileText size={14} />
                              <span className="truncate max-w-[180px]">{fileName}</span>
                              <Download size={12} className="shrink-0" />
                            </a>
                          )
                        )}
                        <p className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${isMe ? 'text-blue-100' : 'text-gray-500'}`}>
                          {tgl(msg.created_at)}
                          {isMe && (msg.is_read ? <CheckCheck size={11} /> : <Check size={11} />)}
                        </p>
                      </div>
                    </div>
                  </Fragment>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">{error}</div>}

          <div className="border-t border-gray-200 p-3">
            <div className="flex items-center gap-2">
              {/* ✅ CHANGED: hapus accept="image/*" → terima semua file */}
              <input ref={fileRef} type="file" className="hidden" onChange={handleUpload} />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
                title="Lampirkan file (gambar, ZIP, PDF, dll)"
              >
                {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
              </button>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Ketik pesan..."
                rows={1}
                className="flex-1 resize-none rounded-full border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <button
                onClick={() => sendMessage()}
                disabled={sending || (!input.trim() && !uploading)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}