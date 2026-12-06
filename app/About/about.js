"use client";

import Link from "next/link";
import { useState } from "react";
import "../commerce.css";
import "./about.css";

const shopperSteps = [
  {
    num: "01",
    title: "Discover Small-Batch Goods",
    desc: "Browse authentic collections directly from ceramicists, woodworkers, slow fashion ateliers, and independent studios.",
  },
  {
    num: "02",
    title: "Connect with Makers",
    desc: "Ask questions, read provenance stories, and communicate directly with creators behind the work you love.",
  },
  {
    num: "03",
    title: "Shop Consciously",
    desc: "Check out seamlessly with full transparency. Your purchase directly fuels sustainable creative businesses.",
  },
];

const makerSteps = [
  {
    num: "01",
    title: "Set Up Your Studio Space",
    desc: "Create your storefront in minutes with intuitive tools designed specifically for craftspeople and artisans.",
  },
  {
    num: "02",
    title: "Share Your Process & Drops",
    desc: "Post behind-the-scenes previews, announce limited collections, and cultivate a community of dedicated collectors.",
  },
  {
    num: "03",
    title: "Keep What You Earn",
    desc: "Enjoy transparent, fair fees and prompt payouts so your business can continue to grow sustainably.",
  },
];

const featuredMakers = [
  {
    name: "Morrow House",
    category: "Ceramics",
    image:
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800&q=80",
    desc: "Small-batch stoneware inspired by Scandinavian minimalism and daily rituals.",
    link: "/shop",
  },
  {
    name: "The Green Edit",
    category: "Workspace",
    image:
      "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=800&q=80",
    desc: "Tactile linen organizers, natural desk pieces, and tools made for calm workflows.",
    link: "/shop",
  },
  {
    name: "Soft Studio",
    category: "Wellness & Apparel",
    image:
      "https://images.unsplash.com/photo-1602874801006-e26c6d8f3c3f?w=800&q=80",
    desc: "Organic soy candles, botanicals, and slow fashion cut from breathable natural cotton.",
    link: "/shop",
  },
];

export default function About() {
  const [activeTab, setActiveTab] = useState("shoppers");

  const currentSteps = activeTab === "shoppers" ? shopperSteps : makerSteps;

  return (
    <main className="commerce-page about-page">
      <div className="commerce-shell">
        {/* Hero Section */}
        <section className="about-hero">
          <div className="about-hero-grid">
            <div className="about-hero-content">
              <div className="about-badge">
                <span className="about-badge-dot" />
                Our Story & Philosophy
              </div>
              <h1 className="about-hero-title">
                Shopping should feel <em>more human</em>.
              </h1>
              <p className="about-hero-subtitle">
                SocialCart connects independent shops, creators, and conscious
                customers in one simple place to discover, discuss, and buy
                goods people genuinely cherish.
              </p>
              <div className="about-hero-actions">
                <Link href="/shop" className="about-btn-primary">
                  Explore Curations
                </Link>
                <Link
                  href="/authentication/register"
                  className="about-btn-secondary"
                >
                  Join as a Creator
                </Link>
              </div>
            </div>

            {/* Visual Collage */}
            <div className="about-hero-visual">
              <div className="about-visual-card tall">
                <img
                  src="https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=900&q=80"
                  alt="Ceramicist handcrafting pottery"
                  loading="lazy"
                />
                <span className="about-visual-tag">Handcrafted In Studio</span>
              </div>
              <div className="about-visual-card short">
                <img
                  src="https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=900&q=80"
                  alt="Minimalist design objects"
                  loading="lazy"
                />
                <span className="about-visual-tag">Intentional Goods</span>
              </div>
              <div className="about-visual-card short">
                <img
                  src="https://images.unsplash.com/photo-1544816155-12df9643f363?w=900&q=80"
                  alt="Artisanal canvas tote"
                  loading="lazy"
                />
                <span className="about-visual-tag">Sustainable Craft</span>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Ribbon */}
        <section className="about-stats-ribbon">
          <div className="about-stats-grid">
            <div className="about-stat-item">
              <span className="about-stat-value">1,200+</span>
              <span className="about-stat-label">Independent Studios</span>
            </div>
            <div className="about-stat-item">
              <span className="about-stat-value">45,000+</span>
              <span className="about-stat-label">Curated Pieces</span>
            </div>
            <div className="about-stat-item">
              <span className="about-stat-value">99.4%</span>
              <span className="about-stat-label">Happy Collectors</span>
            </div>
            <div className="about-stat-item">
              <span className="about-stat-value">$1.8M+</span>
              <span className="about-stat-label">Paid Directly to Makers</span>
            </div>
          </div>
        </section>

        {/* Narrative Section */}
        <section className="about-story-section">
          <div className="about-story-grid">
            <div className="about-story-text">
              <p className="commerce-eyebrow">Why We Started</p>
              <h3>Born from a craving for slower, more honest commerce.</h3>
              <p>
                The modern internet turned retail into an endless feed of
                disposable trends, algorithmic drops, and anonymous supply
                chains. Somewhere along the way, we lost the magic of meeting the
                artisan, hearing why a glaze took two years to perfect, or knowing
                who carved the wooden bowl on your dining table.
              </p>
              <p>
                SocialCart was built to restore that connection. We designed a
                platform where commerce is a conversation, makers are treated as
                artists, and buyers discover timeless objects crafted with care
                and intention.
              </p>
            </div>

            <div className="about-quote-box">
              <blockquote>
                &ldquo;When you purchase from an independent maker, you aren&apos;t
                just buying an object. You are investing in someone&apos;s
                obsession, patience, and craft.&rdquo;
              </blockquote>
              <div className="about-quote-author">
                <div className="about-author-avatar">EV</div>
                <div className="about-author-info">
                  <strong>Elena Vance</strong>
                  <span>Founder & Head of Curation</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pillars / Values Section */}
        <section className="about-pillars-section">
          <div className="about-section-header">
            <p className="commerce-eyebrow">Our Guiding Pillars</p>
            <h2>What sets SocialCart apart</h2>
            <p>
              We prioritize longevity over volume, relationships over algorithms,
              and craftsmanship over mass production.
            </p>
          </div>

          <div className="about-pillars-grid">
            <div className="about-pillar-card">
              <div className="about-pillar-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                </svg>
              </div>
              <h3>Human-First Curation</h3>
              <p>
                Every shop and product on SocialCart is reviewed by real humans.
                No automated drop-shipping or generic factory inventory.
              </p>
            </div>

            <div className="about-pillar-card">
              <div className="about-pillar-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <h3>Empowered Creators</h3>
              <p>
                Independent makers retain full creative freedom and keep the
                overwhelming majority of every sale, ensuring their studios
                prosper.
              </p>
            </div>

            <div className="about-pillar-card">
              <div className="about-pillar-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </div>
              <h3>Enduring Quality</h3>
              <p>
                We advocate for slow design and durable materials meant to last
                decades, keeping unnecessary waste out of landfills.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="about-how-section">
          <div className="about-section-header">
            <p className="commerce-eyebrow">How It Works</p>
            <h2>Built for meaningful exchanges</h2>
            <p>
              Whether you are discovering your next favorite home piece or
              sharing your studio creations, the experience is simple.
            </p>
          </div>

          <div className="about-tabs-nav">
            <button
              type="button"
              className={`about-tab-btn ${
                activeTab === "shoppers" ? "active" : ""
              }`}
              onClick={() => setActiveTab("shoppers")}
            >
              For Conscious Shoppers
            </button>
            <button
              type="button"
              className={`about-tab-btn ${
                activeTab === "makers" ? "active" : ""
              }`}
              onClick={() => setActiveTab("makers")}
            >
              For Independent Makers
            </button>
          </div>

          <div className="about-steps-grid">
            {currentSteps.map((step) => (
              <div key={step.num} className="about-step-card">
                <span className="about-step-num">{step.num}</span>
                <h4>{step.title}</h4>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Makers Spotlight */}
        <section className="about-makers-section">
          <div className="about-section-header">
            <p className="commerce-eyebrow">Spotlight</p>
            <h2>Meet our makers</h2>
            <p>
              Here are just a few of the thoughtful studios sharing their work on
              SocialCart.
            </p>
          </div>

          <div className="about-makers-grid">
            {featuredMakers.map((maker) => (
              <div key={maker.name} className="about-maker-card">
                <img
                  src={maker.image}
                  alt={maker.name}
                  className="about-maker-cover"
                  loading="lazy"
                />
                <div className="about-maker-body">
                  <div className="about-maker-meta">
                    <strong>{maker.name}</strong>
                    <span className="about-maker-category">
                      {maker.category}
                    </span>
                  </div>
                  <p>{maker.desc}</p>
                  <Link href={maker.link} className="about-maker-link">
                    Explore items &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Call to Action */}
        <section className="about-cta-card">
          <h2>Ready to discover something made with intention?</h2>
          <p>
            Explore handcrafted pieces from independent makers or set up your
            own studio shop today.
          </p>
          <div className="about-cta-actions">
            <Link href="/shop" className="about-btn-primary">
              Browse the Shop
            </Link>
            <Link
              href="/authentication/register"
              className="about-btn-outline"
            >
              Open Your Shop
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
