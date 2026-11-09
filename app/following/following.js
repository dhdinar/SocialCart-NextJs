"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../lib/api";
import "../commerce.css";

const fallback = [
  {
    id: "maya",
    name: "Maya Chen",
    handle: "@mayamakes",
    description: "Home, ceramics, and quiet mornings.",
  },
  {
    id: "green",
    name: "The Green Edit",
    handle: "@thegreenedit",
    description: "Intentional spaces and useful objects.",
  },
];

export default function Following() {
  const [people, setPeople] = useState(fallback);
  useEffect(() => {
    apiRequest(API_ENDPOINTS.following)
      .then((data) =>
        setPeople(Array.isArray(data) ? data : data.people || fallback),
      )
      .catch(() => {});
  }, []);
  return (
    <main className="commerce-page account-following-page">
      <div className="commerce-shell">
        <div className="commerce-heading-plain">
          <div>
            <p className="commerce-eyebrow">Your people</p>
            <h1>Following</h1>
          </div>
          <p>
            New posts and products from the shops and creators you chose to keep
            close.
          </p>
        </div>
        <div className="simple-grid">
          {people.map((person) => (
            <div className="dashboard-card" key={person.id}>
              <h2>{person.name}</h2>
              <p>
                {person.handle} · {person.description}
              </p>
              <Link href="/" className="commerce-button light">
                See latest posts
              </Link>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

/*
Request: GET /api/following (Authorization: Bearer <jwt>)
Response: { "people": [{ "id": "user-1", "name": "Maya Chen", "handle": "@mayamakes", "description": "..." }] }
*/
