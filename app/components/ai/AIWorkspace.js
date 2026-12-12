"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import useAccountSession from "../account/useAccountSession";
import { apiRequest, API_BASE_URL, API_ENDPOINTS } from "../../lib/api";
import "./ai.css";

const shoppingPrompts = [
  ["Explore fashion", "Show me sarees under ৳5,000"],
  ["Shop within budget", "Find home decor under ৳2,000"],
  ["Compare products", "Help me compare two products"],
  ["Order assistance", "Where can I find my latest order?"],
];

const businessPrompts = [
  ["Stock check", "Show products with stock below 5"],
  ["Sales snapshot", "Summarize my shop sales this month"],
  ["Orders to fulfill", "Show my pending orders"],
  ["Top performers", "Which products sell best in my shop?"],
];

function Icon({ name, size = 20 }) {
  const common = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
  };

  if (name === "sparkle") {
    return <svg {...common}><path d="M12 2.5c0 5.7-3.8 9.5-9.5 9.5 5.7 0 9.5 3.8 9.5 9.5 0-5.7 3.8-9.5 9.5-9.5-5.7 0-9.5-3.8-9.5-9.5Z" /><path d="M19.5 2.5v4M17.5 4.5h4" /></svg>;
  }
  if (name === "plus") return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
  if (name === "trash") return <svg {...common}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>;
  if (name === "close") return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  if (name === "arrow-up") return <svg {...common}><path d="M12 19V5M5 12l7-7 7 7" /></svg>;
  if (name === "arrow-right") return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  if (name === "shop") return <svg {...common}><path d="m4 9 1.5-5h13L20 9" /><path d="M3.5 9h17v11h-17zM8 20v-6h8v6" /><path d="M3.5 9c0 1.5 1 2.5 2.5 2.5S8.5 10.5 8.5 9c0 1.5 1 2.5 2.5 2.5s2.5-1 2.5-2.5c0 1.5 1 2.5 2.5 2.5S18.5 10.5 18.5 9c0 1.5 1 2.5 2 2.5" /></svg>;
  if (name === "briefcase") return <svg {...common}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>;
  return null;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function formatTaka(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  return `৳${number.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

/** Reveals the answer a few characters per frame, like a streamed reply. */
function RevealText({ text, animate, onProgress, onDone }) {
  const [shown, setShown] = useState(animate ? 0 : text.length);
  const callbacks = useRef({ onProgress, onDone });

  useEffect(() => {
    callbacks.current = { onProgress, onDone };
  });

  useEffect(() => {
    if (!animate) return undefined;
    // Whole answer in ~0.6–1.6s regardless of length.
    const duration = Math.min(1600, Math.max(600, text.length * 9));
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const count = Math.min(text.length, Math.ceil(((now - start) / duration) * text.length));
      setShown(count);
      callbacks.current.onProgress?.();
      if (count < text.length) frame = requestAnimationFrame(tick);
      else callbacks.current.onDone?.();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, animate]);

  const typing = shown < text.length;
  return (
    <div className="scai-text">
      {text.slice(0, shown)}
      {typing && <span className="scai-caret" aria-hidden="true" />}
    </div>
  );
}

function ProductCard({ product, index }) {
  const [imageState, setImageState] = useState(product.imageUrl ? "loading" : "none");
  const discount = product.originalPrice && Number(product.originalPrice) > Number(product.price)
    ? Math.round((1 - Number(product.price) / Number(product.originalPrice)) * 100)
    : 0;
  const imageSrc = typeof product.imageUrl === "string" && product.imageUrl.startsWith("/")
    ? `${API_BASE_URL}${product.imageUrl}`
    : null;
  const lowStock = product.availability && product.availability !== "In stock";

  return (
    <Link
      href={`/shop/product/${encodeURIComponent(product.id)}`}
      className="scai-card"
      style={{ "--i": index }}
    >
      <span className={`scai-card-media ${imageState === "loading" ? "is-loading" : ""}`}>
        {imageSrc && imageState !== "error" ? (
          // The API already serves a resized, cached thumbnail, so next/image adds nothing here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={imageState === "loaded" ? "is-loaded" : ""}
            onLoad={() => setImageState("loaded")}
            onError={() => setImageState("error")}
          />
        ) : (
          <span className="scai-card-placeholder"><Icon name="shop" size={26} /></span>
        )}
        {discount > 0 && <span className="scai-card-badge">-{discount}%</span>}
      </span>
      <span className="scai-card-body">
        <strong title={product.name}>{product.name}</strong>
        {product.shop && <small className="scai-card-shop">{product.shop}</small>}
        <span className="scai-card-price">
          <b>{formatTaka(product.price)}</b>
          {discount > 0 && <s>{formatTaka(product.originalPrice)}</s>}
        </span>
        <span className="scai-card-meta">
          {product.reviewCount > 0 && (
            <span className="scai-card-rating">★ {Number(product.averageRating || 0).toFixed(1)} <small>({product.reviewCount})</small></span>
          )}
          {product.availability && (
            <span className={`scai-card-stock ${lowStock ? "is-low" : ""}`}>{product.availability}</span>
          )}
        </span>
      </span>
    </Link>
  );
}

function AssistantMessage({ message, seller, onReveal, onRevealed }) {
  const animate = Boolean(message.fresh) && !prefersReducedMotion();
  const [revealed, setRevealed] = useState(!animate);

  return (
    <div className="scai-message scai-assistant">
      <span className="scai-message-mark"><Icon name="sparkle" size={15} /></span>
      <div className="scai-message-body">
        <small>SocialCart AI</small>
        <RevealText
          text={message.answer}
          animate={animate}
          onProgress={onReveal}
          onDone={() => { setRevealed(true); onRevealed?.(); }}
        />
        {revealed && (
          <div className="scai-reveal">
            {message.details?.length > 0 && (
              <ul className="scai-result-list">
                {message.details.map((detail, detailIndex) => <li key={detailIndex}>{typeof detail === "string" ? detail : detail.label ? <><strong>{detail.label}</strong>{detail.value != null ? `: ${detail.value}` : ""}</> : JSON.stringify(detail)}</li>)}
              </ul>
            )}
            {message.recommendations?.length > 0 && (
              <section className="scai-result-section"><h3>Recommended for you</h3><div className="scai-result-chips">{message.recommendations.map((item, itemIndex) => <span key={itemIndex}>{typeof item === "string" ? item : item.name ?? item.title ?? JSON.stringify(item)}</span>)}</div></section>
            )}
            {message.products?.length > 0 && (
              <div className="scai-cards" aria-label="Products">
                {message.products.map((product, productIndex) => (
                  <ProductCard key={product.id ?? productIndex} product={product} index={productIndex} />
                ))}
              </div>
            )}
            {message.stock?.length > 0 && seller && (
              <div className="scai-stock-wrap">
                <table className="scai-stock">
                  <thead><tr><th>Product</th><th>Stock</th></tr></thead>
                  <tbody>{message.stock.map((product, productIndex) => (
                    <tr key={product.id ?? productIndex} style={{ "--i": productIndex }}>
                      <td>{product.name}</td><td>{product.stockQuantity}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
            {message.actions?.length > 0 && <div className="scai-result-actions">{message.actions.map((action, actionIndex) => <span key={actionIndex}>{typeof action === "string" ? action : action.label ?? action.title ?? JSON.stringify(action)}</span>)}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

const HISTORY_GROUPS = ["Today", "Yesterday", "Previous 7 days", "Older"];

function historyGroup(timestamp) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const day = 24 * 60 * 60 * 1000;
  if (timestamp >= startOfToday.getTime()) return "Today";
  if (timestamp >= startOfToday.getTime() - day) return "Yesterday";
  if (timestamp >= startOfToday.getTime() - 7 * day) return "Previous 7 days";
  return "Older";
}

function turnsToMessages(turns) {
  if (!Array.isArray(turns)) return [];
  return turns.map((turn) => (turn.role === "user"
    ? { role: "user", text: turn.text ?? "" }
    : {
        role: "assistant",
        answer: turn.text ?? "",
        products: Array.isArray(turn.products) ? turn.products : [],
        stock: Array.isArray(turn.stock) ? turn.stock : [],
        details: [],
        recommendations: [],
        actions: [],
      }));
}

function newConversationId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function readAssistantResult(result) {
  const payload = typeof result === "string"
    ? (() => {
        const candidate = result.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
        try { return JSON.parse(candidate); } catch { return { answer: result }; }
      })()
    : result;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { answer: String(payload ?? "") };
  }
  const data = payload.data && typeof payload.data === "object" ? payload.data : payload;
  const answer = data.answer ?? data.message ?? data.summary ?? data.content ?? data.result;
  return {
    answer: typeof answer === "string" ? answer : "Here’s what I found.",
    details: Array.isArray(data.details) ? data.details : [],
    products: Array.isArray(data.products) ? data.products : [],
    stock: Array.isArray(data.stock) ? data.stock : [],
    recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
    actions: Array.isArray(data.actions) ? data.actions : [],
  };
}

function getAssistantErrorMessage(error) {
  const status = Number(error?.status);
  if (status === 401 || status === 403) {
    return "Your session or permissions need attention. Please sign in again.";
  }
  if (status === 429) {
    return "You're sending messages quickly. Please wait a minute and try again.";
  }
  if (status === 0 || error?.code === "API_UNAVAILABLE") {
    return "Cannot connect to the SocialCart API. Check the API server and your connection.";
  }
  if (status >= 500) {
    return `The SocialCart API returned HTTP ${status}. The production AI service needs attention; please try again later.`;
  }
  if (status > 0) {
    return `The AI request failed with HTTP ${status}. Please try again later.`;
  }
  return "The AI response could not be read. Please try again.";
}

export function AIWorkspace({ compact = false, sellerOnly = false, onClose }) {
  const session = useAccountSession();

  return (
    <Chat
      key={session.sessionKey || session.status}
      session={session}
      compact={compact}
      sellerOnly={sellerOnly}
      onClose={onClose}
    />
  );
}

function Chat({ session, compact, sellerOnly, onClose }) {
  const seller = session.identity?.role === "SHOP";
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastPrompt, setLastPrompt] = useState("");
  const abort = useRef(null);
  const end = useRef(null);
  // Groups messages into one conversation the backend remembers (Redis, kept 30 days).
  const [activeId, setActiveId] = useState(newConversationId);
  const conversationId = useRef(activeId);
  const [conversations, setConversations] = useState([]);
  const [historyState, setHistoryState] = useState("idle"); // idle | error
  const [opening, setOpening] = useState(false);
  const authenticated = session.status === "authenticated";
  const locked = useRef(false);
  const prompts = seller ? businessPrompts : shoppingPrompts;

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    if (compact || !authenticated) return undefined;
    let cancelled = false;
    apiRequest(API_ENDPOINTS.aiConversations)
      .then((list) => {
        if (!cancelled) {
          setConversations(Array.isArray(list) ? list : []);
          setHistoryState("idle");
        }
      })
      .catch(() => { if (!cancelled) setHistoryState("error"); });
    return () => { cancelled = true; };
  }, [compact, authenticated]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, busy, error]);

  function scrollToEnd() {
    end.current?.scrollIntoView({ block: "nearest" });
  }

  async function send(value, retry = false) {
    const text = value.trim();
    if (
      !text ||
      locked.current ||
      session.status !== "authenticated" ||
      (sellerOnly && !seller)
    ) return;

    locked.current = true;
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setError("");
    setLastPrompt(text);
    setDraft("");
    if (!retry) setMessages((current) => [...current, { role: "user", text }]);

    try {
      const result = await apiRequest(API_ENDPOINTS.aiChat, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain",
          Accept: "application/json, text/plain",
          "X-Conversation-Id": conversationId.current,
        },
        body: text,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      const structured = readAssistantResult(result);
      if (!structured.answer.trim()) throw new Error("Empty response");

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          fresh: true,
          ...structured,
        },
      ]);
      const id = conversationId.current;
      setConversations((current) => {
        const existing = current.find((item) => item.id === id);
        const title = existing?.title || (text.length > 60 ? `${text.slice(0, 59).trim()}…` : text);
        return [{ id, title, updatedAt: Date.now() }, ...current.filter((item) => item.id !== id)];
      });
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(getAssistantErrorMessage(cause));
      }
    } finally {
      if (!controller.signal.aborted) {
        locked.current = false;
        setBusy(false);
      }
    }
  }

  function startFresh(id) {
    abort.current?.abort();
    conversationId.current = id;
    setActiveId(id);
    locked.current = false;
    setBusy(false);
    setMessages([]);
    setError("");
    setDraft("");
    setLastPrompt("");
  }

  function reset() {
    startFresh(newConversationId());
  }

  async function openConversation(id) {
    if (id === conversationId.current && messages.length > 0) return;
    startFresh(id);
    setOpening(true);
    try {
      const turns = await apiRequest(API_ENDPOINTS.aiConversation(id));
      if (conversationId.current !== id) return; // user switched again meanwhile
      setMessages(turnsToMessages(turns));
    } catch {
      if (conversationId.current === id) setError("This chat could not be loaded. Please try again.");
    } finally {
      if (conversationId.current === id) setOpening(false);
    }
  }

  async function deleteConversation(id) {
    setConversations((current) => current.filter((item) => item.id !== id));
    if (id === conversationId.current) reset();
    try {
      await apiRequest(API_ENDPOINTS.aiConversation(id), { method: "DELETE" });
    } catch {
      setHistoryState("error");
    }
  }

  const groupedConversations = HISTORY_GROUPS
    .map((label) => [label, conversations.filter((item) => historyGroup(item.updatedAt) === label)])
    .filter(([, items]) => items.length > 0);

  const assistantHref = seller ? "/seller/ai" : "/ai";

  return (
    <section className={`scai ${compact ? "scai-compact" : "scai-full"}`} aria-label="SocialCart AI">
      {!compact && (
        <aside className="scai-sidebar">
          <Link href="/" className="scai-brand" aria-label="SocialCart home">
            <span className="scai-brand-mark"><Icon name="shop" size={19} /></span>
            <span>Social<span>Cart</span><small>AI WORKSPACE</small></span>
          </Link>

          <button className="scai-new" type="button" onClick={reset}>
            <Icon name="plus" size={17} /> New chat
          </button>

          <nav className="scai-history" aria-label="Chat history">
            {!conversations.some((item) => item.id === activeId) && (
              <div className="scai-session scai-session-active">
                <span className="scai-session-icon"><Icon name="sparkle" size={15} /></span>
                <span className="scai-session-title">{messages[0]?.text || "New conversation"}</span>
              </div>
            )}
            {groupedConversations.map(([label, items]) => (
              <div key={label} className="scai-history-group">
                <p className="scai-label">{label}</p>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`scai-session scai-session-row ${item.id === activeId ? "scai-session-active" : ""}`}
                  >
                    <button
                      type="button"
                      className="scai-session-open"
                      title={item.title}
                      aria-current={item.id === activeId ? "true" : undefined}
                      onClick={() => openConversation(item.id)}
                    >
                      <span className="scai-session-icon"><Icon name="sparkle" size={15} /></span>
                      <span className="scai-session-title">{item.title}</span>
                    </button>
                    <button
                      type="button"
                      className="scai-session-delete"
                      aria-label={`Delete chat: ${item.title}`}
                      title="Delete chat"
                      onClick={() => deleteConversation(item.id)}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ))}
            {historyState === "error" && (
              <p className="scai-history-note">Chat history is unavailable right now.</p>
            )}
          </nav>

          <div className="scai-sidebottom">
            <Link href={seller ? "/seller" : "/profile"} className="scai-account-link">
              <span className="scai-account-avatar">SC</span>
              <span className="scai-account-copy">
                <strong>{seller ? "Seller workspace" : "My account"}</strong>
                <small>SocialCart</small>
              </span>
              <Icon name="arrow-right" size={15} />
            </Link>
          </div>
        </aside>
      )}

      <div className="scai-main">
        {compact && <header className="scai-header">
          <span className="scai-mark"><Icon name="sparkle" size={18} /></span>
          <div className="scai-heading-copy">
            <strong>{seller ? "Business Copilot" : "SocialCart AI"}</strong>
            <small>{seller ? "Your shop, at a glance" : "Your personal shopping assistant"}</small>
          </div>
          <span className="scai-status"><i /> AI assistant</span>
          <div className="scai-header-actions">
            {compact && (
              <Link href={assistantHref} onClick={onClose} aria-label="Open full AI workspace" title="Open full workspace">
                <Icon name="arrow-right" size={17} />
              </Link>
            )}
            <button type="button" onClick={reset} aria-label="Start a new conversation" title="New conversation">
              <Icon name="plus" size={18} />
            </button>
            {compact && (
              <button type="button" onClick={onClose} aria-label="Close assistant" title="Close assistant">
                <Icon name="close" size={17} />
              </button>
            )}
          </div>
        </header>}

        <div className="scai-scroll" role="log" aria-live="polite" aria-relevant="additions text">
          {opening && (
            <div className="scai-thinking" role="status">
              <span /><span /><span />
              <em className="scai-shimmer-text">Loading chat</em>
            </div>
          )}

          {messages.length === 0 && !opening && (
            <div className="scai-welcome">
              <span className="scai-hero-mark"><Icon name="sparkle" size={29} /></span>
              <p className="scai-eyebrow">A LITTLE HELP GOES A LONG WAY</p>
              <h1>{seller ? <>What can I help you understand <em>about your shop?</em></> : <>What can I help you <em>find?</em></>}</h1>
              <p className="scai-welcome-copy">
                {seller
                  ? "Ask about your inventory, orders, or shop performance."
                  : "Tell me what you have in mind and I’ll help you explore your options."}
              </p>
              <div className="scai-prompts" aria-label="Suggested questions">
                {prompts.map(([title, prompt], index) => (
                  <button
                    key={title}
                    type="button"
                    disabled={session.status !== "authenticated" || (sellerOnly && !seller)}
                    onClick={() => send(prompt)}
                  >
                    <span className="scai-prompt-icon"><Icon name={seller ? "briefcase" : index === 3 ? "arrow-right" : "sparkle"} size={16} /></span>
                    <span className="scai-prompt-copy"><strong>{title}</strong><small>{prompt}</small></span>
                    <Icon name="arrow-right" size={15} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            message.role === "assistant" ? (
              <AssistantMessage
                key={`assistant-${index}`}
                message={message}
                seller={seller}
                onReveal={scrollToEnd}
                onRevealed={scrollToEnd}
              />
            ) : (
              <div key={`user-${index}`} className="scai-message scai-user">
                <div className="scai-message-body">
                  <small>You</small>
                  <div className="scai-text">{message.text}</div>
                </div>
              </div>
            )
          ))}

          {busy && (
            <div className="scai-thinking" role="status">
              <span /><span /><span />
              <em className="scai-shimmer-text">{seller ? "Checking your shop data" : "Searching the catalog"}</em>
            </div>
          )}
          {error && <div className="scai-error" role="alert"><p>{error}</p><button type="button" onClick={() => send(lastPrompt, true)}>Try again</button></div>}
          <div ref={end} />
        </div>

        <div className="scai-bottom">
          {session.status === "loading" ? (
            <p className="scai-session-message">Getting your assistant ready…</p>
          ) : session.status !== "authenticated" ? (
            <p className="scai-session-message"><Link href="/authentication/login" onClick={onClose}>Sign in</Link> to start a conversation.</p>
          ) : sellerOnly && !seller ? (
            <p className="scai-session-message">This workspace is for shop accounts. <Link href="/ai">Open the shopping assistant</Link>.</p>
          ) : (
            <form className="scai-composer" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
              <textarea
                aria-label="Message SocialCart AI"
                placeholder={seller ? "Ask about your shop…" : "Ask anything about what you’re shopping for…"}
                value={draft}
                maxLength={4000}
                rows={2}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    send(draft);
                  }
                }}
              />
              <button type="submit" disabled={busy || !draft.trim()} aria-label="Send message" title="Send message">
                <Icon name="arrow-up" size={19} />
              </button>
            </form>
          )}
          <p className="scai-note">AI can make mistakes. Check important details before you buy.</p>
        </div>
      </div>
    </section>
  );
}

export default function FloatingAI() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function closeOnEscape(event) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  useEffect(() => setOpen(false), [path]);

  if (
    path === "/ai" ||
    path === "/seller/ai" ||
    path.startsWith("/authentication") ||
    path.startsWith("/admin")
  ) return null;

  return (
    <>
      {open && (
        <>
          <button className="scai-overlay" type="button" onClick={() => setOpen(false)} aria-label="Close AI assistant" />
          <div className="scai-panel" role="dialog" aria-modal="true" aria-label="SocialCart AI assistant">
            <AIWorkspace compact onClose={() => setOpen(false)} />
          </div>
        </>
      )}
      <div className="scai-float">
        <button
          className="scai-launch"
          type="button"
          aria-label={open ? "Close AI assistant" : "Ask SocialCart AI"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="scai-launch-icon"><Icon name={open ? "close" : "sparkle"} size={18} /></span>
          <span>{open ? "Close" : "Ask AI"}</span>
        </button>
      </div>
    </>
  );
}
