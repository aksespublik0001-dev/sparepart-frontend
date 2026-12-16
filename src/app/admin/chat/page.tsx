'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MessageCircle, Send, ImagePlus, Loader2, X, User, Clock, Check, CheckCheck,
  ArrowLeft, Search,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch, API_BASE } from '@/lib/api';
import AdminLogin from '@/components/AdminLogin';

type Message = {
  id: string;
  content: string | null;
  image_url: string | null;
  sender_id: string;
  sender_role: string;
  is_read: boolean;
  created_at: string;
  users_messages_sender_idTousers?: { full_name: string };
};

type Conversation = {
  id: string;
  user_id: string;
  admin_id: string | null;
  status: string;
  updated_at: string;
  _count: { messages: number };
  users_conversations_user_idTousers?: { id: string; full_name: string; phone: string };
  users_conversations_admin_idTousers?: { id: string; full_name: string };
  messages: Message[];
};

const tgl = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(d);
  }
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(d);
};

const tglFull = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

// P2: pemisah tanggal
const dayKey = (iso: string) => new Date(iso).toDateString();
const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date(iso));

// P4: bunyi "ting" tanpa file audio (Web Audio API)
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

const css = `
.mp{--bg:#2b2b2b;--p1:#313131;--p2:#3a3a3a;--p3:#434343;--ln:#6b6b6b;--tx:#ececec;--mu:#b5b5b5;--blue:#58a6ff;--green:#3fb950;--red:#f85149;--amber:#d29922;min-height:100vh;background:var(--bg);color:var(--tx);font-size:14px}
.mp *{box-sizing:border-box}
.mp ::selection{background:rgba(88,166,255,.35)}
.mp ::-webkit-scrollbar{width:8px;height:8px}
.mp ::-webkit-scrollbar-track{background:var(--p1)}
.mp ::-webkit-scrollbar-thumb{background:#5a5a5a;border-radius:6px;border:2px solid var(--p1)}
.mp :focus-visible{outline:2px solid var(--blue);outline-offset:1px}
.mp-top{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;background:#262626;border-bottom:1px solid var(--ln);position:sticky;top:0;z-index:40}
.mp-brand{font-size:16px;font-weight:800;letter-spacing:.06em}
.mp-ib{width:34px;height:32px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:var(--p2);cursor:pointer;border:1px solid var(--ln);color:var(--mu)}
.mp-ib:hover{filter:brightness(1.25)}
.mp-body{display:flex;height:calc(100vh - 53px)}
.mp-side{width:340px;flex-shrink:0;border-right:1px solid var(--ln);background:var(--p1);display:flex;flex-direction:column}
.mp-side-head{padding:12px;border-bottom:1px solid var(--ln)}
.mp-side-title{font-size:15px;font-weight:700;margin-bottom:8px;display:flex;align-items:center;gap:8px}
.mp-badge{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:var(--red);color:#fff}
.mp-search{position:relative}
.mp-search input{width:100%;background:var(--p2);border:1px solid var(--ln);color:var(--tx);border-radius:6px;padding:7px 10px 7px 30px;font-size:13px}
.mp-search input:focus{border-color:var(--blue);outline:none}
.mp-search svg{position:absolute;left:9px;top:50%;transform:translateY(-50%);color:#9ca3af;pointer-events:none}
.mp-conv-list{flex:1;overflow-y:auto}
.mp-conv{display:flex;gap:10px;padding:12px;border-bottom:1px solid var(--ln);cursor:pointer;transition:background .12s}
.mp-conv:hover{background:var(--p2)}
.mp-conv.on{background:var(--p3);border-left:3px solid var(--blue)}
.mp-conv-ava{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--blue),var(--amber));display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;flex-shrink:0;font-size:14px}
.mp-conv-info{flex:1;min-width:0}
.mp-conv-name{font-weight:600;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mp-conv-preview{font-size:12px;color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px}
.mp-conv-meta{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0}
.mp-conv-time{font-size:11px;color:var(--mu)}
.mp-conv-unread{font-size:10px;font-weight:700;background:var(--blue);color:#fff;border-radius:999px;padding:1px 6px}
.mp-main{flex:1;display:flex;flex-direction:column;min-width:0}
.mp-empty{flex:1;display:flex;align-items:center;justify-content:center;color:var(--mu);flex-direction:column;gap:12px}
.mp-empty svg{opacity:.4}
.mp-chat-head{padding:12px 16px;border-bottom:1px solid var(--ln);background:var(--p1);display:flex;align-items:center;justify-content:space-between}
.mp-chat-head-info{display:flex;align-items:center;gap:10px}
.mp-chat-head-name{font-weight:700;font-size:14px}
.mp-chat-head-status{font-size:11px;color:var(--mu);display:flex;align-items:center;gap:4px}
.mp-chat-head-status .dot{width:7px;height:7px;border-radius:50%;background:var(--green)}
.mp-chat-msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:var(--bg)}
.mp-msg{max-width:70%;display:flex;flex-direction:column;gap:3px}
.mp-msg.me{align-self:flex-end;align-items:flex-end}
.mp-msg.other{align-self:flex-start;align-items:flex-start}
.mp-msg-bubble{padding:9px 13px;border-radius:14px;font-size:13.5px;line-height:1.45;word-wrap:break-word}
.mp-msg.me .mp-msg-bubble{background:var(--blue);color:#fff;border-bottom-right-radius:4px}
.mp-msg.other .mp-msg-bubble{background:var(--p2);color:var(--tx);border-bottom-left-radius:4px}
.mp-msg-bubble img{max-width:240px;border-radius:8px;margin-top:4px;cursor:pointer;display:block}
.mp-msg-time{font-size:10px;color:var(--mu);display:flex;align-items:center;gap:4px}
.mp-msg.me .mp-msg-time{color:rgba(255,255,255,.7)}
.mp-chat-input{padding:12px 16px;border-top:1px solid var(--ln);background:var(--p1);display:flex;gap:8px;align-items:flex-end}
.mp-chat-input textarea{flex:1;background:var(--p2);border:1px solid var(--ln);color:var(--tx);border-radius:10px;padding:9px 12px;font-size:13.5px;resize:none;min-height:42px;max-height:120px;font-family:inherit}
.mp-chat-input textarea:focus{border-color:var(--blue);outline:none}
.mp-chat-input textarea::placeholder{color:var(--mu)}
.mp-chat-btn{width:40px;height:40px;border-radius:10px;border:1px solid var(--ln);background:var(--p2);color:var(--mu);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.mp-chat-btn:hover:not(:disabled){filter:brightness(1.25)}
.mp-chat-btn:disabled{opacity:.4;cursor:not-allowed}
.mp-chat-btn.send{background:var(--blue);border-color:var(--blue);color:#fff}
.mp-chat-btn.send:hover:not(:disabled){filter:brightness(1.12)}
.mp-error{background:rgba(248,81,73,.1);border:1px solid var(--red);color:var(--red);padding:8px 12px;border-radius:6px;font-size:12px;margin:0 16px 8px}
.mp-claim{background:rgba(210,153,34,.1);border:1px solid var(--amber);color:var(--amber);padding:8px 12px;border-radius:6px;font-size:12px;margin:0 16px 8px;display:flex;align-items:center;gap:6px}
`;

export default function AdminChatPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const token = typeof window !== 'undefined' ? getToken() : null;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const prevUnread = useRef(-1);
  const baseTitle = useRef('');

  const H = token ? { Authorization: `Bearer ${token}` } : {};

  // Guard: hanya admin
  useEffect(() => {
    if (!loading && user && user.role !== 'admin') {
      router.push('/');
    }
  }, [user, loading, router]);

  // Fetch conversations
  const loadConversations = async () => {
    if (!token) return;
    try {
      const r = await apiFetch<any>('/api/chat/conversations', { headers: H });
      setConversations(r.conversations ?? []);
    } catch {}
  };

  // Fetch messages
  const loadMessages = async (convId: string) => {
    if (!token) return;
    try {
      const r = await apiFetch<any>(`/api/chat/conversations/${convId}/messages`, { headers: H });
      setMessages(r.messages ?? []);
      await apiFetch(`/api/chat/conversations/${convId}/read`, { method: 'POST', headers: H });
      loadConversations();
    } catch {}
  };

  // Send message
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
        const updated = conversations.find((c) => c.id === activeConv.id);
        if (updated) {
          setActiveConv({ ...updated, admin_id: user?.id ?? updated.admin_id });
        }
      }
    } catch (e: any) {
      setError(e.message || 'Gagal mengirim pesan');
    } finally {
      setSending(false);
    }
  };

  // Upload image
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeConv) return;
    setUploading(true);
    setError('');
    const fd = new FormData();
    fd.append('image', file);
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
      setError(e.message || 'Gagal upload gambar');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  // Polling
  useEffect(() => {
    if (!token || user?.role !== 'admin') return;
    loadConversations();
    const interval = setInterval(() => {
      loadConversations();
      if (activeConv) loadMessages(activeConv.id);
    }, 5000);
    return () => clearInterval(interval);
  }, [token, user, activeConv]);

  // P4: notifikasi suara + judul tab saat ada pesan baru
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!baseTitle.current) baseTitle.current = document.title;
    const total = conversations.reduce((sum, c) => sum + c._count.messages, 0);
    if (prevUnread.current === -1) { prevUnread.current = total; return; }
    if (total > prevUnread.current) {
      playPing();
      document.title = `(${total}) Chat baru • ${baseTitle.current || 'Admin'}`;
    } else if (total === 0) {
      document.title = baseTitle.current || document.title;
    }
    prevUnread.current = total;
  }, [conversations]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectConversation = (conv: Conversation) => {
    setActiveConv(conv);
    loadMessages(conv.id);
  };

  const filteredConversations = conversations.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return c.users_conversations_user_idTousers?.full_name?.toLowerCase().includes(q) ||
           c.users_conversations_user_idTousers?.phone?.includes(q);
  });

  const totalUnread = conversations.reduce((sum, c) => sum + c._count.messages, 0);

  const isUnclaimed = activeConv && !activeConv.admin_id;

  if (loading) {
    return <div className="mp" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><style>{css}</style><p style={{ color: 'var(--mu)' }}>Memuat…</p></div>;
  }
  if (!user) return <><style>{css}</style><AdminLogin /></>;
  if (user.role !== 'admin') return null;

  return (
    <div className="mp">
      <style>{css}</style>

      <div className="mp-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/admin" className="mp-ib" title="Dashboard" aria-label="Dashboard">
            <ArrowLeft size={15} />
          </Link>
          <span className="mp-brand">SPAREPARTKU · CHAT CUSTOMER</span>
          {totalUnread > 0 && <span className="mp-badge">{totalUnread} belum dibaca</span>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/admin" className="mp-ib" title="Dashboard" aria-label="Dashboard">
            <MessageCircle size={15} />
          </Link>
          <button className="mp-ib" title="Logout" onClick={logout} aria-label="Logout">
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="mp-body">
        {/* Sidebar: List Conversation */}
        <div className="mp-side">
          <div className="mp-side-head">
            <div className="mp-side-title">
              <MessageCircle size={16} />
              Percakapan
              {totalUnread > 0 && <span className="mp-badge">{totalUnread}</span>}
            </div>
            <div className="mp-search">
              <Search size={14} />
              <input
                placeholder="Cari nama / HP customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="mp-conv-list">
            {filteredConversations.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--mu)', fontSize: 13 }}>
                {conversations.length === 0 ? 'Belum ada percakapan.' : 'Tidak ada hasil pencarian.'}
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const lastMsg = conv.messages?.[0];
                const preview = lastMsg
                  ? (lastMsg.image_url ? '📷 Foto' : lastMsg.content || '')
                  : 'Belum ada pesan';
                const customerName = conv.users_conversations_user_idTousers?.full_name ?? 'Customer';
                return (
                  <div
                    key={conv.id}
                    className={`mp-conv ${activeConv?.id === conv.id ? 'on' : ''}`}
                    onClick={() => selectConversation(conv)}
                  >
                    <div className="mp-conv-ava">
                      {customerName.charAt(0).toUpperCase()}
                    </div>
                    <div className="mp-conv-info">
                      <div className="mp-conv-name">{customerName}</div>
                      <div className="mp-conv-preview">{preview}</div>
                    </div>
                    <div className="mp-conv-meta">
                      <div className="mp-conv-time">
                        {conv.updated_at ? tgl(conv.updated_at) : ''}
                      </div>
                      {conv._count.messages > 0 && (
                        <div className="mp-conv-unread">{conv._count.messages}</div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Main: Panel Chat */}
        <div className="mp-main">
          {!activeConv ? (
            <div className="mp-empty">
              <MessageCircle size={48} />
              <p>Pilih percakapan dari daftar di kiri</p>
            </div>
          ) : (
            <>
              <div className="mp-chat-head">
                <div className="mp-chat-head-info">
                  <div className="mp-conv-ava" style={{ width: 36, height: 36, fontSize: 13 }}>
                    {activeConv.users_conversations_user_idTousers?.full_name?.charAt(0).toUpperCase() ?? 'C'}
                  </div>
                  <div>
                    <div className="mp-chat-head-name">
                      {activeConv.users_conversations_user_idTousers?.full_name ?? 'Customer'}
                    </div>
                    <div className="mp-chat-head-status">
                      <span className="dot" />
                      {activeConv.users_conversations_user_idTousers?.phone ?? 'No HP tidak tersedia'}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--mu)' }}>
                  {activeConv.updated_at ? `Terakhir aktif: ${tglFull(activeConv.updated_at)}` : ''}
                </div>
              </div>

              {isUnclaimed && (
                <div className="mp-claim">
                  <Clock size={13} />
                  <span>Percakapan ini belum ditangani. Balas pesan untuk mengklaim sebagai penanggung jawab.</span>
                </div>
              )}

              {error && <div className="mp-error">{error}</div>}

              <div className="mp-chat-msgs">
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--mu)', padding: 24, fontSize: 13 }}>
                    Belum ada pesan. Mulai percakapan!
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMe = msg.sender_role === 'admin';
                    const showDay = idx === 0 || dayKey(messages[idx - 1].created_at) !== dayKey(msg.created_at);
                    return (
                      <Fragment key={msg.id}>
                        {showDay && (
                          <div style={{ textAlign: 'center', margin: '8px 0' }}>
                            <span style={{ fontSize: 11, color: 'var(--mu)', background: 'var(--p2)', padding: '3px 10px', borderRadius: 999, textTransform: 'capitalize' }}>
                              {dayLabel(msg.created_at)}
                            </span>
                          </div>
                        )}
                        <div key={msg.id} className={`mp-msg ${isMe ? 'me' : 'other'}`}>
                          <div className="mp-msg-bubble">
                            {msg.content && <div>{msg.content}</div>}
                            {msg.image_url && (
                              <img
                                src={msg.image_url}
                                alt="gambar"
                                onClick={() => setLightboxUrl(msg.image_url)}
                              />
                            )}
                          </div>
                          <div className="mp-msg-time">
                            {tgl(msg.created_at)}
                            {isMe && (msg.is_read ? <CheckCheck size={11} style={{ color: 'var(--blue)' }} /> : <Check size={11} />)}
                          </div>
                        </div>
                      </Fragment>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="mp-chat-input">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUpload}
                />
                <button
                  className="mp-chat-btn"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  title="Upload gambar"
                  aria-label="Upload gambar"
                >
                  {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                </button>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ketik balasan... (Enter untuk kirim, Shift+Enter untuk baris baru)"
                  rows={1}
                />
                <button
                  className="mp-chat-btn send"
                  onClick={() => sendMessage()}
                  disabled={sending || (!input.trim() && !uploading)}
                  title="Kirim pesan"
                  aria-label="Kirim pesan"
                >
                  {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {lightboxUrl && (
        <div
          className="mp"
          style={{
            position: 'fixed', inset: 0, zIndex: 99,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,.85)', padding: 16,
          }}
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="mp-ib"
            style={{ position: 'absolute', top: 16, right: 16, width: 40, height: 40 }}
            onClick={() => setLightboxUrl(null)}
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
          <img
            src={lightboxUrl}
            alt="gambar besar"
            style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain', borderRadius: 8 }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}