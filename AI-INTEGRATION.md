# SocialCart AI integration

Run `npm ci` then `npm run dev`. Open `/ai` or use Ask AI. Shop accounts can open `/seller/ai` from Account Center. Sign in first. Existing API base URL is reused; for a local backend set NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 in .env.local and restart Next.js.

POST /api/ai/chat sends raw text/plain and the existing Bearer JWT. The current Spring controller returns plain text. Optional future JSON response: {"message":"...","products":[{"id":1,"name":"Example","price":100}],"stock":[{"name":"Example","stockQuantity":3}]}. These fields are a proposed contract, not a claim that the backend implements them. Backend must enforce ownership and role authorization; frontend role checks are presentation only. Enable CORS for the frontend origin and Authorization/Content-Type headers if needed.

Messages are held in component memory, reset on account change and unmount. No conversation context is sent to the current stateless endpoint. No fake product or analytics results are shown. Product and seller data require backend tools. No API keys are needed in frontend.

Changed: app/layout.js, app/lib/api.js, app/components/navbar/navbar.js, app/profile/sellerDashboard.js. Added app/components/ai/AIWorkspace.js, ai.css, app/ai/page.js, app/seller/ai/page.js.

Validation: existing Node tests passed (19). Dependency installation offline failed due to missing cached packages; full Next build and live browser/backend testing not performed.
