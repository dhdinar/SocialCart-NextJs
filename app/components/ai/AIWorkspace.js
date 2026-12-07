"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import useAccountSession from "../account/useAccountSession";
import { apiRequest, API_ENDPOINTS } from "../../lib/api";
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
  if (name === "close") return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  if (name === "arrow-up") return <svg {...common}><path d="M12 19V5M5 12l7-7 7 7" /></svg>;
  if (name === "arrow-right") return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  if (name === "shop") return <svg {...common}><path d="m4 9 1.5-5h13L20 9" /><path d="M3.5 9h17v11h-17zM8 20v-6h8v6" /><path d="M3.5 9c0 1.5 1 2.5 2.5 2.5S8.5 10.5 8.5 9c0 1.5 1 2.5 2.5 2.5s2.5-1 2.5-2.5c0 1.5 1 2.5 2.5 2.5S18.5 10.5 18.5 9c0 1.5 1 2.5 2 2.5" /></svg>;
  if (name === "briefcase") return <svg {...common}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>;
  return null;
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
  const locked = useRef(false);
  const prompts = seller ? businessPrompts : shoppingPrompts;

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, busy, error]);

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
        headers: { "Content-Type": "text/plain", Accept: "text/plain, application/json" },
        body: text,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      const reply = typeof result === "string"
        ? result
        : result?.message ?? result?.answer ?? result?.content;
      if (typeof reply !== "string" || !reply.trim()) throw new Error("Empty response");

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: reply,
          products: Array.isArray(result?.products) ? result.products : [],
          stock: Array.isArray(result?.stock) ? result.stock : [],
        },
      ]);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(
          cause.status === 401 || cause.status === 403
            ? "Your session or permissions need attention. Please sign in again."
            : cause.status === 429
              ? "The assistant is busy. Please try again shortly."
              : "The assistant could not respond. Check your connection and try again.",
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        locked.current = false;
        setBusy(false);
      }
    }
  }

  function reset() {
    abort.current?.abort();
    locked.current = false;
    setBusy(false);
    setMessages([]);
    setError("");
    setDraft("");
    setLastPrompt("");
  }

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

          <div className="scai-history">
            <p className="scai-label">Chats</p>
            <div className="scai-session scai-session-active" title={messages[0]?.text || "New chat"}>
              <span className="scai-session-icon"><Icon name="sparkle" size={15} /></span>
              <span>{messages[0]?.text || "New conversation"}</span>
            </div>
          </div>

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
          {messages.length === 0 && (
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
            <div key={`${message.role}-${index}`} className={`scai-message scai-${message.role}`}>
              {message.role === "assistant" && (
                <span className="scai-message-mark"><Icon name="sparkle" size={15} /></span>
              )}
              <div className="scai-message-body">
                <small>{message.role === "user" ? "You" : "SocialCart AI"}</small>
                <div className="scai-text">{message.text}</div>
                {message.products?.length > 0 && (
                  <div className="scai-products">
                    {message.products.map((product, productIndex) => (
                      <Link
                        key={product.id ?? productIndex}
                        href={`/shop/product/${encodeURIComponent(product.id)}`}
                        className="scai-product"
                      >
                        <span className="scai-product-icon"><Icon name="shop" size={18} /></span>
                        <span><strong>{product.name}</strong><small>View product</small></span>
                        <b>{product.price != null ? `৳${product.price}` : ""}</b>
                      </Link>
                    ))}
                  </div>
                )}
                {message.stock?.length > 0 && seller && (
                  <div className="scai-stock-wrap">
                    <table className="scai-stock">
                      <thead><tr><th>Product</th><th>Stock</th></tr></thead>
                      <tbody>{message.stock.map((product, productIndex) => (
                        <tr key={product.id ?? productIndex}>
                          <td>{product.name}</td><td>{product.stockQuantity}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ))}

          {busy && <div className="scai-thinking" role="status"><span /><span /><span /> Thinking through it</div>}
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
