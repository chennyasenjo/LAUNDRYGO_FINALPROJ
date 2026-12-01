import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bot, LoaderCircle, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { createPortal } from "react-dom";
import { apiRequest } from "../services/api.js";
import "../styles/customer-assistant.css";

const ASSISTANT_MOUNT_SELECTOR = "[data-customer-assistant-mount]";

function subscribeToAssistantMount(onStoreChange) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
}

function getAssistantMount() {
  return document.querySelector(ASSISTANT_MOUNT_SELECTOR);
}

const QUICK_PROMPTS = [
  "What services do you offer?",
  "How does pickup QR work?",
  "How do I book a laundry order?",
];

export default function CustomerAssistant() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const mountNode = useSyncExternalStore(
    subscribeToAssistantMount,
    getAssistantMount,
    () => null
  );
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      inputRef.current?.focus();
    }
  }, [open, messages, sending]);

  async function sendMessage(value = draft) {
    const content = value.trim();
    if (!content || sending) return;

    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setDraft("");
    setError("");
    setSending(true);

    try {
      const response = await apiRequest("/customer-assistant/chat", {
        method: "POST",
        body: { messages: nextMessages.slice(-8) },
      });
      setMessages((current) => [...current, { role: "assistant", content: response.reply }]);
    } catch (requestError) {
      setError(requestError.status === 401 || requestError.status === 403
        ? "Please sign in again with your customer account to use the assistant."
        : requestError.message || "The assistant could not respond. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (!mountNode) return null;

  return createPortal(
    <div className="lg-customer-assistant">
      {open && (
        <section className="lg-assistant-panel" aria-label="WashMate customer assistant">
          <header className="lg-assistant-header">
            <div className="lg-assistant-heading-icon"><Bot size={20} aria-hidden="true" /></div>
            <div className="lg-assistant-heading-copy">
              <strong>WashMate</strong>
              <span><i aria-hidden="true" /> Here to help</span>
            </div>
            <button className="lg-assistant-icon-button" type="button" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X size={19} aria-hidden="true" />
            </button>
          </header>

          <div className="lg-assistant-messages" aria-live="polite" aria-relevant="additions text">
            <div className="lg-assistant-welcome">
              <span className="lg-assistant-sparkle"><Sparkles size={16} aria-hidden="true" /></span>
              <strong>Hi! How can I help with your laundry?</strong>
              <p>Ask about services, booking, or pickup.</p>
            </div>

            {messages.length === 0 && (
              <div className="lg-assistant-prompts">
                {QUICK_PROMPTS.map((prompt) => (
                  <button key={prompt} type="button" onClick={() => sendMessage(prompt)} disabled={sending}>{prompt}</button>
                ))}
              </div>
            )}

            {messages.map((message, index) => (
              <div className={`lg-assistant-message lg-assistant-message--${message.role}`} key={`${index}-${message.role}`}>
                {message.content}
              </div>
            ))}

            {sending && (
              <div className="lg-assistant-message lg-assistant-message--assistant lg-assistant-loading">
                <LoaderCircle size={16} aria-hidden="true" /> Thinking…
              </div>
            )}
            {error && <div className="lg-assistant-error" role="status">{error}</div>}
            <div ref={endRef} />
          </div>

          <form className="lg-assistant-compose" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <label className="lg-assistant-sr-only" htmlFor="lg-assistant-input">Message WashMate</label>
            <input
              id="lg-assistant-input"
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Type your question…"
              maxLength={1200}
              disabled={sending}
            />
            <button type="submit" disabled={sending || !draft.trim()} aria-label="Send message">
              <Send size={17} aria-hidden="true" />
            </button>
          </form>
          <p className="lg-assistant-privacy">Messages are sent to Google Gemini to generate replies. Don’t share passwords, payment details, or private order information.</p>
        </section>
      )}

      <button
        className={`lg-assistant-launcher${open ? " is-open" : ""}`}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close WashMate" : "Open WashMate"}
        aria-expanded={open}
      >
        {open ? <X size={22} aria-hidden="true" /> : <MessageCircle size={22} aria-hidden="true" />}
        {!open && <span>Ask us</span>}
      </button>
    </div>,
    mountNode
  );
}
