import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { ArrowLeft, Bot, MessageCircle, MessagesSquare, ShieldCheck, UserRound } from 'lucide-react';
import AssistantChat from '@/components/assistant/AssistantChat';
import AssistantIntro from '@/components/assistant/AssistantIntro';
import ConversationList from '@/components/assistant/ConversationList';

const AGENT = 'cricktrack_assistant';

const normaliseList = (res) => {
  if (Array.isArray(res)) return res;
  return res?.conversations || res?.items || [];
};

export default function Assistant() {
  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [loadingConv, setLoadingConv] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showList, setShowList] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const activeRef = useRef(null);

  const loadList = useCallback(async () => {
    try {
      const res = await base44.agents.listConversations({ agent_name: AGENT });
      const list = normaliseList(res);
      list.sort((a, b) => new Date(b.updated_date || b.created_date || 0) - new Date(a.updated_date || a.created_date || 0));
      setConversations(list);
    } catch {
      setConversations([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadList();
    try {
      const url = base44.agents.getWhatsAppConnectURL(AGENT);
      if (url && typeof url.then === 'function') {
        url.then((u) => setWhatsappUrl(typeof u === 'string' ? u : '')).catch(() => {});
      } else if (typeof url === 'string') {
        setWhatsappUrl(url);
      }
    } catch {
      // WhatsApp connect link not available in this environment.
    }
  }, [loadList]);

  // Live updates for the open conversation.
  useEffect(() => {
    if (!activeId) return undefined;
    const unsubscribe = base44.agents.subscribeToConversation(activeId, (data) => {
      if (!data?.messages) return;
      setConversation((prev) => ({ ...(prev || {}), ...data, messages: data.messages }));
      const last = data.messages[data.messages.length - 1];
      if (last?.role === 'assistant') setSending(false);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [activeId]);

  const openConversation = async (id) => {
    setActiveId(id);
    activeRef.current = id;
    setConversation(null);
    setLoadingConv(true);
    setError('');
    setShowList(false);
    try {
      const conv = await base44.agents.getConversation(id);
      if (activeRef.current === id) setConversation(conv);
    } catch {
      if (activeRef.current === id) setError('Could not load this conversation. Try again.');
    } finally {
      if (activeRef.current === id) setLoadingConv(false);
    }
  };

  const startNew = () => {
    activeRef.current = null;
    setActiveId(null);
    setConversation(null);
    setSending(false);
    setError('');
    setShowList(false);
  };

  const handleSend = async (content) => {
    if (sending) return;
    setSending(true);
    setError('');
    try {
      let conv = conversation;
      if (!conv) {
        conv = await base44.agents.createConversation({
          agent_name: AGENT,
          metadata: { name: content.slice(0, 60), description: content.slice(0, 120) },
        });
        activeRef.current = conv.id;
        setActiveId(conv.id);
        setConversation(conv);
      }
      setConversation((prev) => ({
        ...(prev || conv),
        messages: [...(prev?.messages || conv?.messages || []), { role: 'user', content }],
      }));
      await base44.agents.addMessage(conv, { role: 'user', content });
      loadList();
    } catch {
      setSending(false);
      setError('Message could not be sent. Check your connection and try again.');
    }
  };

  const messages = conversation?.messages || [];
  const inChat = !!activeId || sending || !!conversation;

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-900/60 overflow-hidden flex flex-col h-[calc(100dvh-13rem)] md:h-[calc(100vh-11rem)] min-h-[480px]">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b border-slate-700/50 bg-slate-900/80">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setShowList((v) => !v)}
            className="md:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
            aria-label={showList ? 'Back to chat' : 'Show conversations'}
          >
            {showList ? <ArrowLeft className="w-4 h-4" /> : <MessagesSquare className="w-4 h-4" />}
          </button>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-white truncate">CrickTrack Assistant</h1>
            <p className="flex items-center gap-1 text-[11px] text-slate-400 truncate">
              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              Read-only · app help and cricket coaching
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-semibold px-2.5 py-2 hover:bg-emerald-500/25"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          )}
          <Link
            to="/Contact"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold px-2.5 py-2 hover:text-white hover:bg-slate-700"
            title="Talk to a person"
          >
            <UserRound className="w-4 h-4" />
            <span className="hidden sm:inline">Talk to a person</span>
          </Link>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 flex">
        {/* Conversation list */}
        <aside
          className={`${
            showList ? 'flex' : 'hidden'
          } md:flex flex-col w-full md:w-64 shrink-0 border-r border-slate-700/50 bg-slate-900/40`}
        >
          <ConversationList
            conversations={conversations}
            activeId={activeId}
            loading={loadingList}
            onSelect={openConversation}
            onNew={startNew}
          />
        </aside>

        {/* Chat pane */}
        <section className={`${showList && !inChat ? 'hidden md:flex' : 'flex'} flex-1 min-w-0 flex-col`}>
          {!inChat ? (
            <div className="flex-1 overflow-y-auto">
              <AssistantIntro onAsk={handleSend} whatsappUrl={whatsappUrl} />
            </div>
          ) : loadingConv ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">Loading conversation...</div>
          ) : (
            <AssistantChat messages={messages} sending={sending} onSend={handleSend} error={error} />
          )}
        </section>
      </div>
    </div>
  );
}