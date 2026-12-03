import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  Bot,
  CalendarDays,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { sendRosterChatMessage } from '../services/aiChatService';
import ChatbotIcon from './ui/ChatbotIcon';

const QUICK_PROMPTS = [
  'Summarize current roster conflicts',
  'Who is on leave or comp-off?',
  'Check weekly-off warnings',
  'Suggest coverage fixes',
];

const welcomeMessage = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi! I can help you understand the current roster, employee schedules, leave, and coverage conflicts.',
};

export default function RosterChatbot() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endOfMessagesRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [messages, sending, open, prefersReducedMotion]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!user) return null;

  async function sendMessage(prompt = input) {
    const content = prompt.trim();
    if (!content || sending) return;

    const history = messages
      .filter((message) => message.id !== 'welcome')
      .map(({ role, content: historyContent }) => ({ role, content: historyContent }));
    setMessages((current) => [...current, {
      id: `${Date.now()}-user`,
      role: 'user',
      content,
    }]);
    setInput('');
    setError('');
    setSending(true);

    try {
      const result = await sendRosterChatMessage({ message: content, history });
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        content: result.reply,
        mode: result.mode,
      }]);
    } catch (requestError) {
      const reason = requestError instanceof Error
        ? requestError.message
        : 'Unable to load current roster data.';
      setError(reason);
      setMessages((current) => [...current, {
        id: `${Date.now()}-error`,
        role: 'assistant',
        content: `I couldn't load live workspace data. ${reason}`,
      }]);
    } finally {
      setSending(false);
    }
  }

  function clearChat() {
    setMessages([welcomeMessage]);
    setError('');
  }

  return createPortal((
    <>
      <AnimatePresence initial={false}>
        {open && (
          <motion.section
            id="roster-chat-panel"
            aria-label="Coordinator AI Assistant"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            style={{ transformOrigin: 'bottom right' }}
            className="fixed bottom-20 right-5 z-50 flex h-[520px] max-h-[calc(100vh-7rem)] w-96 max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card text-text shadow-2xl"
          >
          <header className="flex items-center justify-between border-b border-border bg-background px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-white">
                <ChatbotIcon size={20} />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold">Coordinator AI Assistant</h2>
                <p className="flex items-center gap-1 text-[11px] text-text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-working-text" />
                  Roster-aware assistance
                </p>
              </div>
            </div>
            <div className="ml-2 flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                aria-label="Clear chat"
                title="Clear chat"
                className="grid h-8 w-8 place-items-center rounded-lg text-text-muted hover:bg-hover hover:text-text"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                title="Close chat"
                className="grid h-8 w-8 place-items-center rounded-lg text-text-muted hover:bg-hover hover:text-text"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          <div
            className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
          >
            {messages.map((message) => (
              <motion.div
                key={message.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  message.role === 'user'
                    ? 'rounded-br-md bg-primary text-white'
                    : 'rounded-bl-md border border-border bg-background text-text'
                }`}>
                  {message.role === 'assistant' && (
                    <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-text-muted">
                      <Bot size={12} />
                      {message.mode === 'local' ? 'Local roster assistant' : 'Coordinator AI'}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                </div>
              </motion.div>
            ))}
            {sending && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex justify-start"
              >
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-background px-3.5 py-3 text-xs text-text-muted">
                  <span className="flex gap-1" role="status" aria-label="Assistant is typing">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="h-1.5 w-1.5 rounded-full bg-primary"
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.12 }}
                      />
                    ))}
                  </span>
                  Checking the roster…
                </div>
              </motion.div>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          {error && <p role="alert" className="px-4 pb-2 text-xs text-danger-text">{error}</p>}

          <div className="border-t border-border bg-card p-3">
            <div className="mb-3 grid grid-cols-2 gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <motion.button
                  type="button"
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  disabled={sending}
                  whileHover={{ y: -1, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex min-h-8 items-center gap-1.5 rounded-lg border border-border px-2 py-1.5 text-left text-[10px] font-medium leading-tight text-text-muted transition-colors hover:bg-hover hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CalendarDays size={12} className="shrink-0 text-primary" />
                  {prompt}
                </motion.button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 rounded-xl border border-border bg-background p-1.5 focus-within:border-primary"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={2000}
                aria-label="Ask about your roster"
                placeholder="Ask about your roster..."
                className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2 text-sm outline-none focus:ring-0"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowUp size={18} />
              </button>
            </form>
          </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={open ? 'Close roster assistant' : 'Open roster assistant'}
        aria-expanded={open}
        aria-controls="roster-chat-panel"
        onClick={() => setOpen((current) => !current)}
        whileHover={{ scale: 1.06, transition: { type: 'spring', stiffness: 420, damping: 16 } }}
        whileTap={{ scale: 0.94, transition: { type: 'spring', stiffness: 500, damping: 18 } }}
        className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white shadow-[0_8px_24px_rgba(79,70,229,0.28)] transition-shadow hover:shadow-[0_8px_30px_rgba(79,70,229,0.4)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {!open && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-indigo-300/70"
            animate={{ opacity: [0.55, 0], scale: [1, 1.35] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? 'close' : 'open'}
            initial={{ opacity: 0, rotate: -70, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 70, scale: 0.7 }}
            transition={{ duration: 0.16 }}
            className="relative grid place-items-center"
          >
            {open ? <X size={22} /> : <ChatbotIcon />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </>
  ), document.body);
}
