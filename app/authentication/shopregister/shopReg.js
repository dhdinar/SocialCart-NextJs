"use client";

import Link from "next/link";
import { useState } from "react";
import { API_ENDPOINTS, apiRequest } from "../../lib/api";
import "./shopreg.css";

const initialAccount = {
	username: "",
	email: "",
	password: "",
};

const initialShop = {
	shopname: "",
	description: "",
	address: "",
	city: "",
	state: "",
	postalCode: "",
	country: "",
	phone: "",
	website: "",
};

async function readResponse(response) {
	const contentType = response.headers.get("content-type") || "";
	const data = contentType.includes("application/json")
		? await response.json()
		: await response.text();

	return {
		data,
		message: typeof data === "string" ? data : data?.message,
	};
}

export default function ShopRegister() {
	const [step, setStep] = useState(1);
	const [account, setAccount] = useState(initialAccount);
	const [shop, setShop] = useState(initialShop);
	const [showPassword, setShowPassword] = useState(false);
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState({ type: "", text: "" });

	const updateAccount = (event) => {
		const { name, value } = event.target;
		setAccount((current) => ({ ...current, [name]: value }));
	};

	const updateShop = (event) => {
		const { name, value } = event.target;
		setShop((current) => ({ ...current, [name]: value }));
	};

	const handleAccountSubmit = async (event) => {
		event.preventDefault();
		setLoading(true);
		setMessage({ type: "", text: "" });

		try {
			const data = await apiRequest(API_ENDPOINTS.register, {
				method: "POST",
				body: JSON.stringify({ ...account, role: "SHOP" }),
			});
			const result = { data, message: typeof data === "string" ? data : data?.message };

			if (!result.data) {
				setMessage({
					type: "error",
					text: result.message || `Account creation failed (${response.status}).`,
				});
				return;
			}

			setStep(2);
			setMessage({
				type: "success",
				text: result.message || "Account created. Add your shop details to continue.",
			});
		} catch (error) {
			setMessage({
				type: "error",
				text: "Cannot connect to server (http://localhost:8080).",
			});
		} finally {
			setLoading(false);
		}
	};

	const handleShopSubmit = async (event) => {
		event.preventDefault();
		setLoading(true);
		setMessage({ type: "", text: "" });

		try {
			const data = await apiRequest("/api/shop", {
				method: "POST",
				body: JSON.stringify({ username: account.username, ...shop }),
			});
			const result = { data, message: typeof data === "string" ? data : data?.message };

			if (!result.data) {
				setMessage({
					type: "error",
					text: result.message || `Shop registration failed (${response.status}).`,
				});
				return;
			}

			setMessage({
				type: "success",
				text: result.message || "Your shop has been registered successfully.",
			});
			setAccount(initialAccount);
			setShop(initialShop);
			setStep(1);
		} catch (error) {
			setMessage({
				type: "error",
				text: "Cannot connect to server (http://localhost:8080).",
			});
		} finally {
			setLoading(false);
		}
	};

	const handleBack = () => {
		setStep(1);
		setMessage({ type: "", text: "" });
	};

	return (
		<main className="shop-register-page">
			<section className="shop-register-card" aria-labelledby="shop-register-title">
				<div className="shop-register-header">
					<Link href="/" className="shop-register-logo">
						Shop<span>Flare</span>
					</Link>
					<p className="eyebrow">Seller onboarding</p>
					<h1 id="shop-register-title">Open your shop</h1>
					<p className="shop-register-subtitle">
						Create your seller account, then tell customers what makes your shop special.
					</p>
				</div>

				<div className="steps" aria-label={`Step ${step} of 2`}>
					<div className={`step ${step >= 1 ? "step-active" : ""}`}>
						<span>1</span> Account
					</div>
					<div className={`step-line ${step === 2 ? "step-line-active" : ""}`} />
					<div className={`step ${step === 2 ? "step-active" : ""}`}>
						<span>2</span> Shop details
					</div>
				</div>

				{message.text && (
					<div className={`shop-alert ${message.type === "success" ? "alert-success" : "alert-error"}`} role="alert">
						{message.text}
					</div>
				)}

				{step === 1 ? (
					<form onSubmit={handleAccountSubmit} className="shop-form">
						<div className="form-group">
							<label htmlFor="username">Username</label>
							<input id="username" name="username" type="text" placeholder="Choose a username" value={account.username} onChange={updateAccount} autoComplete="username" required />
						</div>
						<div className="form-group">
							<label htmlFor="email">Email address</label>
							<input id="email" name="email" type="email" placeholder="you@example.com" value={account.email} onChange={updateAccount} autoComplete="email" required />
						</div>
						<div className="form-group">
							<label htmlFor="password">Password</label>
							<div className="password-wrapper">
								<input id="password" name="password" type={showPassword ? "text" : "password"} placeholder="Create a secure password" value={account.password} onChange={updateAccount} autoComplete="new-password" required />
								<button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>
									{showPassword ? "Hide" : "Show"}
								</button>
							</div>
						</div>
						<button type="submit" className="shop-submit" disabled={loading}>
							{loading ? "Creating account..." : "Continue to shop details"}
						</button>
					</form>
				) : (
					<form onSubmit={handleShopSubmit} className="shop-form">
						<div className="form-group">
							<label htmlFor="shopname">Shop name</label>
							<input id="shopname" name="shopname" type="text" placeholder="The name customers will see" value={shop.shopname} onChange={updateShop} required />
						</div>
						<div className="form-group">
							<label htmlFor="description">Description</label>
							<textarea id="description" name="description" placeholder="What do you sell?" value={shop.description} onChange={updateShop} rows="4" required />
						</div>
						<div className="form-group">
							<label htmlFor="address">Street address</label>
							<input id="address" name="address" type="text" placeholder="123 Market Street" value={shop.address} onChange={updateShop} required />
						</div>
						<div className="field-grid">
							<div className="form-group">
								<label htmlFor="city">City</label>
								<input id="city" name="city" type="text" value={shop.city} onChange={updateShop} required />
							</div>
							<div className="form-group">
								<label htmlFor="state">State / province</label>
								<input id="state" name="state" type="text" value={shop.state} onChange={updateShop} required />
							</div>
							<div className="form-group">
								<label htmlFor="postalCode">Postal code</label>
								<input id="postalCode" name="postalCode" type="text" value={shop.postalCode} onChange={updateShop} required />
							</div>
							<div className="form-group">
								<label htmlFor="country">Country</label>
								<input id="country" name="country" type="text" value={shop.country} onChange={updateShop} required />
							</div>
						</div>
						<div className="field-grid">
							<div className="form-group">
								<label htmlFor="phone">Phone number</label>
								<input id="phone" name="phone" type="tel" placeholder="Optional" value={shop.phone} onChange={updateShop} />
							</div>
							<div className="form-group">
								<label htmlFor="website">Website</label>
								<input id="website" name="website" type="url" placeholder="https://example.com" value={shop.website} onChange={updateShop} />
							</div>
						</div>
						<div className="shop-actions">
							<button type="button" className="back-button" onClick={handleBack} disabled={loading}>Back</button>
							<button type="submit" className="shop-submit" disabled={loading}>
								{loading ? "Registering shop..." : "Register my shop"}
							</button>
						</div>
					</form>
				)}

				<p className="shop-signin">
					Already have an account? <Link href="/authentication/login">Sign in</Link>
				</p>
			</section>
		</main>
	);
}

/*
Request 1: POST /auth/register
{ "username": "shop-owner", "email": "owner@example.com", "password": "secret", "role": "SHOP" }
Request 2: POST /api/shop
{ "username": "shop-owner", "shopname": "Morrow House", "description": "...", "address": "...", "city": "...", "state": "...", "postalCode": "...", "country": "...", "phone": "...", "website": "..." }
Response: { "message": "Shop registered successfully" }
*/
