import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { RotateCcw, Send, Sparkles, X } from "lucide-react";
import { apiRequest } from "../services/api.js";
import "../styles/customer-assistant.css";

const QUICK_PROMPTS = [
  "What services do you offer?",
  "How does pickup QR work?",
  "How do I book a laundry order?",
];

function getAssistantFollowUps(question) {
  const text = question.toLowerCase();
  if (/\bpick[\s-]?up\b|\bqr\b|\btoken\b/.test(text)) {
    return {
      prompts: ["Where can I find my pickup QR?", "Can someone else pick it up?"],
      navigation: { label: "View My Orders", to: "/orders" },
    };
  }
  if (/track|order status|status of (my|the) order|my order|where is my/.test(text)) {
    return {
      prompts: ["What does “Ready for Pickup” mean?", "How does pickup work?"],
      navigation: { label: "Track My Order", to: "/orders" },
    };
  }
  if (/gcash|payment|pay|cash/.test(text)) {
    return {
      prompts: ["Can I pay with cash?", "Where do I submit my GCash reference?"],
      navigation: { label: "View My Orders", to: "/orders" },
    };
  }
  if (/book|booking|drop[\s-]?off/.test(text)) {
    return {
      prompts: ["When is the final price confirmed?", "How do I choose a service?"],
      navigation: { label: "Start a Booking", to: "/booking" },
    };
  }
  if (/service|price|cost|rate|turnaround/.test(text)) {
    return {
      prompts: ["How do I book this service?", "How long does it take?"],
      navigation: { label: "View Services", to: "/services" },
    };
  }
  return {
    prompts: ["What services do you offer?", "How do I track an order?"],
    navigation: { label: "View Services", to: "/services" },
  };
}

function getLocalHelpReply(question) {
  const text = question.toLowerCase();
  if (text.includes("pickup") || text.includes("pick up") || text.includes("qr") || text.includes("token")) {
    return "When your order is marked Ready for Pickup, open it from Orders and show the pickup QR code or token to staff. Staff verifies it before releasing your laundry.";
  }
  if (
    text.includes("track")
    || text.includes("my order")
    || text.includes("order status")
    || text.includes("where is")
    || (text.includes("laundry") && text.includes("status"))
  ) {
    return "Open the Orders tab to see your order status and latest updates. I can’t access private order details in this chat.";
  }
  if (text.includes("gcash") || text.includes("payment") || text.includes("pay")) {
    return "The shop must configure its GCash number and account name before GCash can be selected. After staff weighs your order, submit the transfer reference from its order details. Cash on pickup is also available.";
  }
  if (text.includes("book") || text.includes("booking") || text.includes("drop off") || text.includes("drop-off")) {
    return "Tap Book Now, choose a service, drop-off time, estimated weight, and payment preference, then review and submit. Staff confirms the final price after weighing.";
  }
  if (text.includes("service") || text.includes("price") || text.includes("how much") || text.includes("cost") || text.includes("rate")) {
    return "Open the Services tab to see the shop’s current services and prices.";
  }
  if (text.includes("hello") || text.includes("hi ") || text === "hi" || text.includes("help")) {
    return "I can help with services, booking, payment, order tracking, and pickup QR steps. What would you like to know?";
  }
  return "I can help with services, booking, payment, order tracking, and pickup QR steps. For account-specific help, contact the shop directly.";
}

function RobotMascot({ staticMascot = false }) {
  return (
    <svg className={`lg-assistant-mascot${staticMascot ? " lg-assistant-mascot--static" : ""}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lg-mascot-badge" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#0f766e" />
          <stop offset="1" stopColor="#115e59" />
        </linearGradient>
        <clipPath id="lg-mascot-drum-clip">
          <circle cx="50" cy="68" r="10.5" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#lg-mascot-badge)" />
      <g className="lg-mascot-node lg-mascot-node--left" fill="none" stroke="#0b4944" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4">
        <path d="M29 51h-7l-6-6m6 6-6 6m6-6h-8" />
        <circle cx="14" cy="45" r="2.2" fill="#0b4944" />
        <circle cx="14" cy="57" r="2.2" fill="#0b4944" />
        <circle cx="12" cy="51" r="2.2" fill="#0b4944" />
      </g>
      <g className="lg-mascot-node lg-mascot-node--right" fill="none" stroke="#0b4944" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4">
        <path d="M71 51h7l6-6m-6 6 6 6m-6-6h8" />
        <circle cx="86" cy="45" r="2.2" fill="#0b4944" />
        <circle cx="86" cy="57" r="2.2" fill="#0b4944" />
        <circle cx="88" cy="51" r="2.2" fill="#0b4944" />
      </g>
      <path d="M34 57c-6-4-10 2-8 7l5 8 7-5m28-10c6-4 10 2 8 7l-5 8-7-5" fill="#f8ffff" stroke="#0b4944" strokeWidth="2.5" />
      <ellipse cx="50" cy="14" rx="4" ry="3" fill="#f4ffff" stroke="#0b4944" strokeWidth="2" />
      <path d="M50 17v4" stroke="#0b4944" strokeLinecap="round" strokeWidth="2.5" />
      <circle cx="50" cy="13" r="1" fill="#0f766e" />
      <ellipse cx="28" cy="37" rx="5" ry="9" fill="#cce8df" stroke="#0b4944" strokeWidth="2" />
      <ellipse cx="72" cy="37" rx="5" ry="9" fill="#cce8df" stroke="#0b4944" strokeWidth="2" />
      <rect x="28" y="19" width="44" height="37" rx="17" fill="#f7ffff" stroke="#0b4944" strokeWidth="2.6" />
      <rect x="34" y="25" width="32" height="23" rx="9" fill="#133434" />
      <circle cx="44" cy="35" r="2.2" fill="#fff" />
      <circle cx="56" cy="35" r="2.2" fill="#fff" />
      <path d="M45 41q5 4 10 0" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="1.8" />
      <path d="M36 53c0-3 3-5 7-5h14c4 0 7 2 7 5v31c0 6-6 10-14 10s-14-4-14-10z" fill="#f7ffff" stroke="#0b4944" strokeWidth="2.6" />
      <g className="lg-mascot-drum">
        <circle cx="50" cy="68" r="13.5" fill="#e6f2ef" stroke="#0b4944" strokeWidth="2.5" />
        <g clipPath="url(#lg-mascot-drum-clip)">
          <path className="lg-mascot-water" d="M37 69q6-5 13 0t13 0v12H37z" fill="#14b8a6" />
          <path d="M38 69q6-5 12 0t12 0" fill="none" stroke="#e9ffff" strokeLinecap="round" strokeWidth="1.7" />
        </g>
        <circle cx="50" cy="68" r="7" fill="none" stroke="#80d9c8" strokeWidth="1.2" />
      </g>
      <circle cx="63" cy="53" r="2.1" fill="#14b8a6" />
      <path d="M31 78l-4 4m42-4 4 4" stroke="#f7ffff" strokeLinecap="round" strokeWidth="3" />
    </svg>
  );
}

export default function CustomerAssistant({ visible = true }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const conversationVersionRef = useRef(0);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const assistantRef = useRef(null);
  const launcherDragRef = useRef(null);
  const suppressLauncherClickRef = useRef(false);
  const [launcherPosition, setLauncherPosition] = useState(null);
  const [launcherDragging, setLauncherDragging] = useState(false);

  useEffect(() => {
    if (visible) return undefined;
    const frame = window.requestAnimationFrame(() => setOpen(false));
    return () => window.cancelAnimationFrame(frame);
  }, [visible]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      inputRef.current?.focus();
    }
  }, [open, messages, sending]);

  useEffect(() => {
    if (!launcherPosition) return undefined;
    const clampLauncher = () => {
      const bounds = assistantRef.current?.getBoundingClientRect();
      const launcher = launcherRef.current?.getBoundingClientRect();
      if (!bounds || !launcher) return;
      const maxX = Math.max(8, bounds.width - launcher.width - 8);
      const maxY = Math.max(8, bounds.height - launcher.height - 8);
      setLauncherPosition((position) => position && ({
        x: Math.max(8, Math.min(maxX, position.x)),
        y: Math.max(8, Math.min(maxY, position.y)),
      }));
    };
    window.addEventListener("resize", clampLauncher);
    return () => window.removeEventListener("resize", clampLauncher);
  }, [launcherPosition]);

  async function sendMessage(value = draft) {
    const content = value.trim();
    if (!content || sending) return;

    const conversationVersion = conversationVersionRef.current;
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
      if (conversationVersion !== conversationVersionRef.current) return;
      setMessages((current) => [...current, { role: "assistant", content: response.reply }]);
    } catch (requestError) {
      if (conversationVersion !== conversationVersionRef.current) return;
      if ([0, 429, 502, 503, 504].includes(requestError.status)) {
        setMessages((current) => [...current, { role: "assistant", content: getLocalHelpReply(content) }]);
      } else {
        setError(requestError.status === 401 || requestError.status === 403
          ? "Please sign in again with your customer account to use the assistant."
          : requestError.message || "The assistant could not respond. Please try again.");
      }
    } finally {
      if (conversationVersion === conversationVersionRef.current) setSending(false);
    }
  }

  function resetConversation() {
    conversationVersionRef.current += 1;
    setMessages([]);
    setDraft("");
    setError("");
    setSending(false);
    inputRef.current?.focus();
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
      x: Math.max(8, Math.min(drag.boundsWidth - drag.width - 8, drag.left + deltaX)),
      y: Math.max(8, Math.min(drag.boundsHeight - drag.height - 8, drag.top + deltaY)),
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

  return (
    <div
      ref={assistantRef}
      className={`lg-customer-assistant${visible ? " is-visible" : " is-hidden"}${open ? " is-open" : ""}`}
      aria-hidden={!visible}
      inert={!visible}
    >
      {visible && open && (
        <>
        <button className="lg-assistant-backdrop" type="button" onClick={() => setOpen(false)} aria-label="Close WashMate" />
        <section className="lg-assistant-panel" role="dialog" aria-modal="true" aria-label="WashMate customer assistant">
          <header className="lg-assistant-header">
            <div className="lg-assistant-heading-avatar"><RobotMascot staticMascot /></div>
            <div className="lg-assistant-heading-copy">
              <strong>WashMate</strong>
              <span><i aria-hidden="true" /> AI assistant</span>
            </div>
            <div className="lg-assistant-header-actions">
              <button className="lg-assistant-icon-button" type="button" onClick={resetConversation} aria-label="Start a new chat" title="New chat">
                <RotateCcw size={17} aria-hidden="true" />
              </button>
              <button className="lg-assistant-icon-button" type="button" onClick={() => setOpen(false)} aria-label="Close assistant" title="Close">
                <X size={19} aria-hidden="true" />
              </button>
            </div>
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

            {messages.map((message, index) => {
              const previousUserMessage = messages
                .slice(0, index)
                .reverse()
                .find((item) => item.role === "user")?.content || "";
              const isLatestAssistantReply = message.role === "assistant" && index === messages.length - 1;
              const followUps = isLatestAssistantReply
                ? getAssistantFollowUps(previousUserMessage)
                : null;

              return (
                <div className="lg-assistant-message-group" key={`${index}-${message.role}`}>
                  <div className={`lg-assistant-message lg-assistant-message--${message.role}`}>
                    {message.content}
                  </div>
                  {followUps && (
                    <div className="lg-assistant-followups">
                      <div className="lg-assistant-prompts">
                        {followUps.prompts.map((prompt) => (
                          <button key={prompt} type="button" onClick={() => sendMessage(prompt)} disabled={sending}>
                            {prompt}
                          </button>
                        ))}
                      </div>
                      <Link className="lg-assistant-nav-action" to={followUps.navigation.to} onClick={() => setOpen(false)}>
                        {followUps.navigation.label}
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="lg-assistant-message lg-assistant-message--assistant lg-assistant-loading" role="status">
                <span className="lg-assistant-sr-only">WashMate is typing</span>
                <span className="lg-assistant-typing-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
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
          <p
            className="lg-assistant-privacy"
            title="Replies may be generated by Google Gemini when configured; local help may be used if the AI service is unavailable. Never share passwords, payment details, or private order information."
          >
            Google Gemini when available · Avoid sharing sensitive info.
          </p>
        </section>
        </>
      )}

      {visible && !open && (
        <button
          ref={launcherRef}
          className={`lg-assistant-launcher${launcherDragging ? " is-dragging" : ""}`}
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
            setOpen(true);
          }}
          style={launcherPosition ? { left: `${launcherPosition.x}px`, top: `${launcherPosition.y}px`, right: "auto", bottom: "auto" } : undefined}
          aria-label="Ask WashMate"
          title="Ask WashMate"
        >
          <RobotMascot />
          <span className="lg-assistant-tooltip" aria-hidden="true">Ask WashMate</span>
        </button>
      )}
    </div>
  );
}
