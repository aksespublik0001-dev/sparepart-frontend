'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Send, ImagePlus, Loader2 } from 'lucide-react';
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
  users_messages_sender_idTousers?: { full_name: string };
};

type Conversation = {
  id: string;
  user_id: string;
  admin_id: string | null;
  status: string;
  _count: { messages: number };
  users_conversations_user_idTousers?: { full_name: string; phone: string };
  users_conversations_admin_idTousers?: { full_name: string };
  messages: Message[];
};

const tgl = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }).format(new Date(iso));

export function ChatWidget() {
  const { user } = useAuth();
  const token = typeof window !== 'undefined' ? getToken() : null;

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

  const H = token ? { Authorization: `Bearer ${token}` } : {};

  // Fetch conversations
  const loadConversations = async () => {
    if (!token) return;
    try {
      const r = await apiFetch<any>('/api/chat/conversations', { headers: H });
      setConversations(r.conversations ?? []);
    } catch {}
  };

  // Fetch unread count
  const loadUnread = async () => {
    if (!token) return;
    try {
      const r = await apiFetch<any>('/api/chat/unread-count', { headers: H });
      setUnreadCount(r.count ?? 0);
    } catch {}
  };

  // Fetch messages
  const loadMessages = async (convId: string) => {
    if (!token) return;
    try {
      const r = await apiFetch<any>(`/api/chat/conversations/${convId}/messages`, { headers: H });
      setMessages(r.messages ?? []);
      // Mark as read
      await apiFetch(`/api/chat/conversations/${convId}/read`, { method: 'POST', headers: H });
      loadUnread();
    } catch {}
  };

  // Create new conversation
  const createConversation = async () => {
    if (!token) return;
    try {
      const r = await apiFetch<any>('/api/chat/conversations', { method: 'POST', headers: H });
      if (r.conversation) {
        setActiveConv(r.conversation);
        setMessages([]);
        loadConversations();
      }
    } catch (e: any) {
      setError(e.message || 'Gagal membuat percakapan');
    }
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
    if (!token) return;
    loadConversations();
    loadUnread();
    const interval = setInterval(() => {
      loadUnread();
      if (activeConv) loadMessages(activeConv.id);
    }, 5000);
    return () => clearInterval(interval);
  }, [token, activeConv]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Guard: hanya customer yang login
  if (!user || user.role !== 'customer') return null;

  const openChat = () => {
    setIsOpen(true);
    if (conversations.length > 0 && !activeConv) {
      setActiveConv(conversations[0]);
      loadMessages(conversations[0].id);
    } else if (conversations.length === 0) {
      createConversation();
    }
    loadUnread();
  };

  const selectConversation = (conv: Conversation) => {
    setActiveConv(conv);
    loadMessages(conv.id);
  };

  const adminName = activeConv?.users_conversations_admin_idTousers?.full_name ?? 'Admin Toko';

  return (
    <>
      {/* Floating Button */}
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

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[500px] w-96 flex-col rounded-xl border border-gray-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 bg-blue-600 px-4 py-3 text-white">
            <div>
              <p className="font-semibold">{adminName}</p>
              <p className="text-xs text-blue-100">Online</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white hover:text-blue-100">
              <X size={20} />
            </button>
          </div>

          {/* Conversation List (jika ada banyak) */}
          {conversations.length > 1 && (
            <div className="max-h-32 overflow-y-auto border-b border-gray-200 bg-gray-50 p-2">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => selectConversation(conv)}
                  className={`w-full rounded px-3 py-2 text-left text-sm transition ${
                    activeConv?.id === conv.id ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
                  }`}
                >
                  <p className="font-medium">{conv.users_conversations_user_idTousers?.full_name ?? 'Chat'}</p>
                  {conv._count.messages > 0 && (
                    <span className="text-xs text-gray-500">{conv._count.messages} pesan belum dibaca</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <p className="text-center text-sm text-gray-400">Belum ada pesan. Mulai percakapan!</p>
            ) : (
              messages.map((msg) => {
                const isMe = msg.sender_id === user.id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[75%] rounded-lg px-3 py-2 ${isMe ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
                      {msg.content && <p className="text-sm">{msg.content}</p>}
                      {msg.image_url && (
                        <img src={msg.image_url} alt="gambar" className="mt-1 max-w-full rounded" />
                      )}
                      <p className={`mt-1 text-[10px] ${isMe ? 'text-blue-100' : 'text-gray-500'}`}>{tgl(msg.created_at)}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Error */}
          {error && (
            <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">{error}</div>
          )}

          {/* Input */}
          <div className="border-t border-gray-200 p-3">
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUpload}
              />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
                title="Upload gambar"
              >
                {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Ketik pesan..."
                className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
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