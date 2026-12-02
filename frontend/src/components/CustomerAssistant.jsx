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

function getLocalHelpReply(question) {
  const text = question.toLowerCase();
  if (text.includes("pickup") || text.includes("pick up") || text.includes("qr") || text.includes("token")) {
    return "When your order is marked Ready for Pickup, open it from Orders and show the pickup QR code or token to staff. Staff verifies it before releasing your laundry.";
  }
  if (text.includes("track") || text.includes("my order") || text.includes("order status") || text.includes("where is")) {
    return "Open the Orders tab to see your order status and latest updates. I can’t access private order details in this chat.";
  }
  if (text.includes("gcash") || text.includes("payment") || text.includes("pay")) {
    return "The shop must configure its GCash number and account name before GCash can be selected. After staff weighs your order, submit the transfer reference from its order details. Cash on pickup is also available.";
  }
  if (text.includes("book") || text.includes("booking") || text.includes("drop off") || text.includes("drop-off")) {
    return "Tap Book Now, choose a service, drop-off time, estimated weight, and payment preference, then review and submit. Staff confirms the final price after weighing.";
  }
  if (text.includes("service") || text.includes("price") || text.includes("how much") || text.includes("cost") || text.includes("rate")) {
    return "Open the Services tab to see the shop’s current services, prices, and estimated turnaround times.";
  }
  if (text.includes("hello") || text.includes("hi ") || text === "hi" || text.includes("help")) {
    return "I can help with services, booking, payment, order tracking, and pickup QR steps. What would you like to know?";
  }
  return "I can help with services, booking, payment, order tracking, and pickup QR steps. For account-specific help, contact the shop directly.";
}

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
  const launcherDragRef = useRef(null);
  const suppressLauncherClickRef = useRef(false);
  const [launcherPosition, setLauncherPosition] = useState(null);
  const [launcherDragging, setLauncherDragging] = useState(false);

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
      if (requestError.status === 503 || requestError.status === 0) {
        setMessages((current) => [...current, { role: "assistant", content: getLocalHelpReply(content) }]);
      } else {
        setError(requestError.status === 401 || requestError.status === 403
          ? "Please sign in again with your customer account to use the assistant."
          : requestError.message || "The assistant could not respond. Please try again.");
      }
    } finally {
      setSending(false);
    }
  }

  function handleLauncherPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect();
    const launcher = event.currentTarget.getBoundingClientRect();
    if (!bounds) return;

    launcherDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: launcher.left - bounds.left,
      top: launcher.top - bounds.top,
      width: launcher.width,
      height: launcher.height,
      boundsWidth: bounds.width,
      boundsHeight: bounds.height,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function handleLauncherPointerMove(event) {
    const drag = launcherDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(deltaX, deltaY) < 5) return;

    drag.moved = true;
    setLauncherDragging(true);
    event.preventDefault();
    setLauncherPosition({
      x: Math.max(0, Math.min(drag.boundsWidth - drag.width, drag.left + deltaX)),
      y: Math.max(0, Math.min(drag.boundsHeight - drag.height, drag.top + deltaY)),
    });
  }

  function handleLauncherPointerUp(event) {
    const drag = launcherDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    launcherDragRef.current = null;
    setLauncherDragging(false);
    if (drag.moved) {
      suppressLauncherClickRef.current = true;
      window.setTimeout(() => { suppressLauncherClickRef.current = false; }, 200);
    }
  }

  if (!mountNode) return null;

  return createPortal(
    <div className="lg-customer-assistant">
      {open && (
        <>
        <button className="lg-assistant-backdrop" type="button" onClick={() => setOpen(false)} aria-label="Close WashMate" />
        <section className="lg-assistant-panel" role="dialog" aria-modal="true" aria-label="WashMate customer assistant">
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
        </>
      )}

      <button
        className={`lg-assistant-launcher${open ? " is-open" : ""}${launcherDragging ? " is-dragging" : ""}`}
        type="button"
        onPointerDown={handleLauncherPointerDown}
        onPointerMove={handleLauncherPointerMove}
        onPointerUp={handleLauncherPointerUp}
        onPointerCancel={handleLauncherPointerUp}
        onClick={() => {
          if (suppressLauncherClickRef.current) {
            suppressLauncherClickRef.current = false;
            return;
          }
          setOpen((value) => !value);
        }}
        style={launcherPosition ? { left: `${launcherPosition.x}px`, top: `${launcherPosition.y}px`, right: "auto", bottom: "auto" } : undefined}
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
