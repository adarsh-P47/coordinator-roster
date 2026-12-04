import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  Bot,
  CalendarDays,
  Check,
  Copy,
  Mic,
  MicOff,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { sendRosterChatMessage } from '../services/aiChatService';
import ChatbotIcon from './ui/ChatbotIcon';

const QUICK_PROMPTS = [
  'Roster summary',
  'Who is off today?',
  'Pod breakdown',
  'Low coverage brands',
];

const welcomeMessage = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi! I can help you understand the current roster, employee schedules, leave, and coverage conflicts.',
  mode: 'ai',
};

export default function RosterChatbot() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const endOfMessagesRef = useRef(null);
  const inputRef = useRef(null);
  const speechRecognitionRef = useRef(null);
  const copyTimeoutRef = useRef(null);
  const SpeechRecognitionApi = typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [messages, sending, open, prefersReducedMotion]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => () => {
    speechRecognitionRef.current?.stop();
    if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
  }, []);

  if (!user) return null;

  async function sendMessage(prompt = input, retryOptions = {}) {
    const content = prompt.trim();
    if (!content || sending) return;

    const userMessageId = retryOptions.retryUserMessageId || `${Date.now()}-user`;
    const history = messages
      .filter((message) =>
        message.id !== 'welcome' &&
        !message.isError &&
        message.id !== retryOptions.retryUserMessageId
      )
      .map(({ role, content: historyContent }) => ({ role, content: historyContent }));
    if (!retryOptions.isRetry) {
      setMessages((current) => [...current, {
        id: userMessageId,
        role: 'user',
        content,
      }]);
    }
    setInput('');
    setError('');
    setSending(true);

    try {
      const result = await sendRosterChatMessage({ message: content, history });
      if (result.error) {
        setMessages((current) => [...current, {
          id: `${Date.now()}-error`,
          role: 'assistant',
          content: result.error,
          isError: true,
          retryPrompt: content,
          retryUserMessageId: userMessageId,
          mode: 'ai',
        }]);
        return;
      }
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        content: result.answer,
        highlights: result.highlights,
        followUps: result.followUps,
        mode: 'ai',
      }]);
    } catch (requestError) {
      console.error('Coordinator chatbot request failed:', requestError);
      setMessages((current) => [...current, {
        id: `${Date.now()}-error`,
        role: 'assistant',
        content: "Gemini AI couldn't reach the server right now. Click Retry or try again in a moment.",
        isError: true,
        retryPrompt: content,
        retryUserMessageId: userMessageId,
        mode: 'ai',
      }]);
    } finally {
      setSending(false);
    }
  }

  function clearChat() {
    setMessages([welcomeMessage]);
    setError('');
  }

  function toggleVoiceInput() {
    if (!SpeechRecognitionApi) return;
    if (listening) {
      speechRecognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognitionApi();
    speechRecognitionRef.current = recognition;
    recognition.lang = navigator.language || 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput((current) => [current.trim(), transcript].filter(Boolean).join(' '));
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(event.error === 'not-allowed'
          ? 'Microphone access was denied. Allow microphone access to use voice input.'
          : 'Voice input could not be started. Please try again.');
      }
    };
    recognition.onend = () => setListening(false);
    setError('');
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Voice input could not be started. Please try again.');
    }
  }

  async function copyReply(message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = window.setTimeout(() => setCopiedMessageId(null), 2000);
    } catch {
      setError('Could not copy the reply. Check clipboard permissions and try again.');
    }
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
                      Coordinator Assistant
                    </div>
                  )}
                  <p className="whitespace-pre-wrap break-words">
                    {message.content.split(/(\*\*[^*]+\*\*)/g).map((part, index) => (
                      part.startsWith('**') && part.endsWith('**')
                        ? <strong key={index}>{part.slice(2, -2)}</strong>
                        : part
                    ))}
                  </p>
                  {message.role === 'assistant' && message.highlights?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.highlights.map((highlight, index) => (
                        <span
                          key={`${highlight.label}-${index}`}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-1 text-[10px]"
                        >
                          <span className="font-semibold text-text">{highlight.value}</span>
                          <span className="text-text-muted">{highlight.label}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {message.role === 'assistant' && message.followUps?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.followUps.map((followUp) => (
                        <button
                          type="button"
                          key={followUp}
                          onClick={() => sendMessage(followUp)}
                          disabled={sending}
                          className="rounded-full border border-primary/30 px-2.5 py-1 text-left text-[10px] font-medium text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {followUp}
                        </button>
                      ))}
                    </div>
                  )}
                  {message.role === 'assistant' && message.isError && (
                    <button
                      type="button"
                      onClick={() => sendMessage(message.retryPrompt, {
                        isRetry: true,
                        retryUserMessageId: message.retryUserMessageId,
                      })}
                      disabled={sending}
                      className="mt-2 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-text transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Retry
                    </button>
                  )}
                  {message.role === 'assistant' && message.mode && (
                    <div className="mt-2 flex items-center justify-between border-t border-border pt-1.5">
                      <span className="text-[10px] text-text-muted">Gemini AI</span>
                      <button
                        type="button"
                        onClick={() => copyReply(message)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium text-text-muted transition hover:bg-hover hover:text-text"
                        aria-label={copiedMessageId === message.id ? 'Copied reply' : 'Copy reply'}
                      >
                        {copiedMessageId === message.id ? <Check size={12} /> : <Copy size={12} />}
                        {copiedMessageId === message.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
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
                placeholder={listening ? 'Listening...' : 'Ask about your roster...'}
                className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2 text-sm outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={!SpeechRecognitionApi || sending}
                aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                title={SpeechRecognitionApi ? (listening ? 'Stop listening' : 'Use voice input') : 'Voice input is not supported by this browser'}
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  listening ? 'animate-pulse bg-danger-bg text-danger-text' : 'text-text-muted hover:bg-hover hover:text-text'
                }`}
              >
                {listening ? <MicOff size={17} /> : <Mic size={17} />}
              </button>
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
