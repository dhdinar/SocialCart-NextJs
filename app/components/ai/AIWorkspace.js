"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import useAccountSession from "../account/useAccountSession";
import { apiRequest, API_ENDPOINTS } from "../../lib/api";
import "./ai.css";

export function Sparkle() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/><path d="M20 2v6M17 5h6"/></svg>; }
const shopping = [ ["Find your next favorite", "Show me sarees under 5000 BDT"], ["Shop by budget", "Find products under 2000 BDT"], ["Compare your options", "How can I compare products?"], ["Order assistance", "How can I track my order?"] ];
const business = [["Inventory", "Show my products with stock below 5"], ["Sales overview", "Summarize my shop sales this month"], ["Fulfillment", "Show my pending orders"], ["Performance", "Which products sell best in my shop?"]];

export function AIWorkspace({ compact = false, sellerOnly = false, onClose }) {
  const session = useAccountSession();
  return <Chat key={session.sessionKey || session.status} session={session} compact={compact} sellerOnly={sellerOnly} onClose={onClose}/>;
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
  const input = useRef(null);
  const locked = useRef(false);
  const prompts = seller ? business : shopping;
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { end.current?.scrollIntoView({block:"nearest"}); }, [messages, busy, error]);
  async function send(value, retry = false) {
    const text = value.trim();
    if (!text || locked.current || session.status !== "authenticated" || (sellerOnly && !seller)) return;
    locked.current = true;
    const controller = new AbortController(); abort.current = controller;
    setBusy(true); setError(""); setLastPrompt(text); setDraft("");
    if (!retry) setMessages(prev => [...prev, {role:"user", text}]);
    try {
      const result = await apiRequest(API_ENDPOINTS.aiChat, {method:"POST", headers:{"Content-Type":"text/plain", Accept:"text/plain, application/json"}, body:text, signal:controller.signal});
      if (controller.signal.aborted) return;
      const reply = typeof result === "string" ? result : result?.message ?? result?.answer ?? result?.content;
      if (typeof reply !== "string" || !reply.trim()) throw new Error("Empty response");
      setMessages(prev => [...prev, {role:"assistant", text:reply, products:Array.isArray(result?.products) ? result.products : [], stock:Array.isArray(result?.stock) ? result.stock : []}]);
    } catch (e) {
      if (!controller.signal.aborted) setError(e.status === 401 || e.status === 403 ? "Your session or permissions need attention. Please sign in again." : e.status === 429 ? "The assistant is busy. Please try again shortly." : "The assistant could not respond. Check your connection and try again.");
    } finally { if (!controller.signal.aborted) {locked.current = false; setBusy(false);} }
  }
  function reset() { abort.current?.abort(); locked.current=false; setBusy(false); setMessages([]); setError(""); setDraft(""); setLastPrompt(""); }
  return <section className={`scai ${compact ? "scai-compact" : "scai-full"}`} aria-label="SocialCart AI">
    {!compact && <aside className="scai-sidebar"><div className="scai-brand"><span className="scai-mark"><Sparkle/></span><div>SocialCart AI<small>COMMERCE INTELLIGENCE</small></div></div><button className="scai-new" onClick={reset}>＋ New conversation</button><p className="scai-label">CURRENT SESSION</p><div className="scai-session">{messages[0]?.text || "New conversation"}</div><div className="scai-sidebottom"><Link href={seller ? "/seller" : "/eHome"}>← {seller ? "Seller dashboard" : "Back to shop"}</Link><small>Private to this browser session view. Messages are sent to the AI backend.</small></div></aside>}
    <div className="scai-main"><header className="scai-header"><span className="scai-mark"><Sparkle/></span><div><strong>{seller ? "Business Copilot" : "SocialCart AI"}</strong><small>{seller ? "Seller workspace" : "Your personal shopping companion"}</small></div><div className="scai-header-actions">{compact ? <><Link href={seller ? "/seller/ai" : "/ai"} onClick={onClose} aria-label="Open full AI page">↗</Link><button onClick={reset} aria-label="New conversation">＋</button><button onClick={onClose} aria-label="Close assistant">×</button></> : <button onClick={reset} aria-label="New conversation">＋</button>}</div></header>
    <div className="scai-scroll" role="log" aria-live="polite">
      {messages.length === 0 && <div className="scai-welcome"><span className="scai-hero-mark"><Sparkle/></span><p className="scai-label">THE SMARTER SIDE OF COMMERCE</p><h1>{seller ? "Know your business." : "Discover something extraordinary."}</h1><p>{seller ? "Ask about your inventory, orders and shop performance." : "Find your next favorite product, explore your options and shop with confidence."}</p><div className="scai-prompts">{prompts.map(([title, prompt], i) => <button key={title} disabled={session.status !== "authenticated" || (sellerOnly && !seller)} onClick={()=>send(prompt)}><span className="scai-prompt-num">0{i+1}</span><strong>{title}</strong><small>{prompt}</small><span className="scai-prompt-arrow">↗</span></button>)}</div></div>}
      {messages.map((m,i)=><div key={i} className={`scai-message scai-${m.role}`}>{m.role === "assistant" && <span className="scai-mark"><Sparkle/></span>}<div className="scai-message-body"><small>{m.role === "user" ? "You" : "SocialCart AI"}</small><div className="scai-text">{m.text}</div>{m.products?.length > 0 && <div className="scai-products">{m.products.map((p,j)=><Link key={j} href={`/shop/product/${encodeURIComponent(p.id)}`} className="scai-product"><strong>{p.name}</strong><span>{p.price != null ? `৳${p.price}` : ""}</span><small>View product ↗</small></Link>)}</div>}{m.stock?.length > 0 && seller && <table className="scai-stock"><thead><tr><th>Product</th><th>Stock</th></tr></thead><tbody>{m.stock.map((p,j)=><tr key={j}><td>{p.name}</td><td>{p.stockQuantity}</td></tr>)}</tbody></table>}</div></div>)}
      {busy && <div className="scai-thinking"><span/> Thinking…</div>}{error && <div className="scai-error" role="alert">{error} <button onClick={()=>send(lastPrompt,true)}>Retry</button></div>}<div ref={end}/>
    </div>
    <div className="scai-bottom">{session.status === "loading" ? <p>Checking your session…</p> : session.status !== "authenticated" ? <p><Link href="/authentication/login" onClick={onClose}>Sign in</Link> to start chatting.</p> : sellerOnly && !seller ? <p>This workspace is for shop accounts. <Link href="/ai">Open shopping assistant</Link>.</p> : <form className="scai-composer" onSubmit={e=>{e.preventDefault();send(draft);}}><textarea ref={input} aria-label="Message SocialCart AI" placeholder={seller ? "Ask about your shop…" : "What are you looking for today?"} value={draft} maxLength={4000} rows={2} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();send(draft);}}}/><button disabled={busy || !draft.trim()} aria-label="Send message" type="submit">↑</button></form>}<p className="scai-note">AI can make mistakes. Verify important information. Each request is currently independent.</p></div></div></section>;
}
export default function FloatingAI() {
  const path = usePathname(); const [open, setOpen] = useState(false);
  useEffect(()=>{ if(!open)return; const close=e=>{if(e.key==="Escape")setOpen(false);}; window.addEventListener("keydown",close); return ()=>window.removeEventListener("keydown",close);},[open]);
  if(path === "/ai" || path === "/seller/ai" || path.startsWith("/authentication") || path.startsWith("/admin")) return null;
  return <div className="scai-float">{open && <div className="scai-panel"><AIWorkspace compact onClose={()=>setOpen(false)}/></div>}<button className="scai-launch" aria-label={open ? "Close AI assistant" : "Open AI assistant"} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open ? <span>×</span> : <Sparkle/>}<span>{open ? "Close" : "Ask AI"}</span></button></div>;
}
