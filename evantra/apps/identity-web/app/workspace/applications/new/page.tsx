"use client";

import {
	FormEvent,
	useMemo,
	useState,
} from "react";

import Link from "next/link";

import {
	ArrowLeft,
	CheckCircle2,
	Clock,
	Loader2,
	TriangleAlert,
} from "lucide-react";

import {
	registerOAuthClient,
	registerOAuthRedirectUri,
} from "../../../lib/api";

import {
	useIdentitySession,
} from "../../../../components/identity/IdentitySessionProvider";
import { EvantraBrandIcon } from "../../../../components/brand/EvantraBrandIcon";
import { GlassCard } from "../../../../components/ui/GlassCard";

export default function RegisterApplicationPage() {
	const {
		account,
		session,
		loading: sessionLoading,
	} = useIdentitySession();

	const [name, setName] = useState("");
	const [slug, setSlug] = useState("");
	const [homepageUrl, setHomepageUrl] =
		useState("");
	const [redirectUri, setRedirectUri] =
		useState("");
	const [description, setDescription] =
		useState("");


	const [clientType, setClientType] =
		useState<"public" | "confidential">(
			"confidential",
		);

	const [loading, setLoading] =
		useState(false);

	const [error, setError] =
		useState("");

	const [result, setResult] = useState<{
		clientId: string;
		clientSecret: string | null;
		redirectUri: string;
		status: string;
	} | null>(null);

	/*
	 * The client was created but its primary
	 * redirect URI was not.
	 *
	 * These two writes are separate requests to
	 * two endpoints, so the second can fail after
	 * the first has already committed. When that
	 * happened the page showed nothing at all: no
	 * error, no credentials, no way back — the
	 * worst possible outcome, because the client
	 * ID had already been issued and the slug was
	 * now taken, so retrying the same form failed
	 * with a conflict and the developer was
	 * stranded with a half-built, unusable client.
	 *
	 * A partial result is surfaced explicitly with
	 * the credentials the developer must keep.
	 */
	const [partial, setPartial] = useState<{
		clientId: string;
		clientSecret: string | null;
		redirectUri: string;
		status: string;
		message: string;
	} | null>(null);

	const canSubmit = useMemo(
		() =>
			Boolean(
				account?.id &&
					name.trim() &&
					slug.trim() &&
					redirectUri.trim(),
			),
		[account?.id, name, redirectUri, slug],
	);

	async function handleSubmit(
		event: FormEvent<HTMLFormElement>,
	) {
		event.preventDefault();

		setError("");
		setResult(null);
		setPartial(null);

		if (!account?.id || !session?.sessionId) {
			setError(
				"Sign in again to register an application.",
			);
			return;
		}

		if (!name.trim()) {
			setError("Application name is required.");
			return;
		}

		if (!slug.trim()) {
			setError("Application slug is required.");
			return;
		}

		if (!redirectUri.trim()) {
			setError("At least one redirect URI is required.");
			return;
		}

		setLoading(true);

		let created:
			| Awaited<ReturnType<typeof registerOAuthClient>>
			| null = null;

		try {
			created = await registerOAuthClient({
				name,
				slug,
				homepageUrl,
				description,
				clientType,
			});
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Unable to register this application.",
			);
			setLoading(false);
			return;
		}

		/*
		 * From here the client EXITS. Every
		 * failure below must still show the
		 * developer what was created, because the
		 * client id and the one-time secret can
		 * never be retrieved again.
		 */
		const base = {
			clientId: created.client.clientId,
			clientSecret: created.clientSecret,
			status: created.client.status,
		};

		try {
			const createdRedirect =
				await registerOAuthRedirectUri({
					clientId: created.client.clientId,
					redirectUri: redirectUri.trim(),
					primary: true,
				});

			setResult({
				...base,
				redirectUri:
					createdRedirect.redirectUri.redirectUri,
			});
		} catch (err) {
			setPartial({
				...base,
				redirectUri: redirectUri.trim(),
				message:
					err instanceof Error
						? err.message
						: "The redirect URI could not be registered.",
			});
		} finally {
			setLoading(false);
		}
	}

	if (sessionLoading) {
		return (
			<main className="min-h-screen bg-[#06131f] text-white">
				<div className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-6">
					<Loader2
						size={28}
						className="animate-spin text-[#e6b24a]"
					/>
				</div>
			</main>
		);
	}

	if (!account || !session) {
		return (
			<main className="min-h-screen bg-[#06131f] text-white">
				<div className="mx-auto flex min-h-screen max-w-xl items-center justify-center px-6">
					<GlassCard variant="elevated" className="w-full p-8 text-center sm:p-10">
						<EvantraBrandIcon size={48} className="mx-auto" />

						<h1 className="mt-6 text-2xl font-semibold">
							Sign in required
						</h1>

						<p className="mt-3 text-sm text-white/50">
							Sign in to register an OAuth application.
						</p>

						<Link
							href="/login"
							className="mt-7 inline-flex rounded-xl bg-[#e6b24a] px-6 py-3 text-sm font-semibold text-[#06131f] transition hover:bg-[#f0c261]"
						>
							Sign in
						</Link>
					</GlassCard>
				</div>
			</main>
		);
	}

	return (
		<main className="min-h-screen bg-[#06131f] text-white">
			<div className="mx-auto w-full max-w-4xl px-6 py-10 md:px-8 md:py-14">
				<header className="mb-10 flex flex-col gap-4 border-b border-white/10 pb-7 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e6b24a]">
							Evantra OAuth
						</p>
						<h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
							Register application
						</h1>
					</div>

					<Link
						href="/workspace/applications"
						className="inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-white"
					>
						<ArrowLeft size={16} />
						Back to applications
					</Link>
				</header>

				<section className="rounded-3xl border border-white/10 bg-white/[0.03] p-7 shadow-2xl">
					<form
						onSubmit={handleSubmit}
						className="space-y-5"
					>
						<div>
							<label
								htmlFor="name"
								className="mb-2 block text-sm text-white/75"
							>
								Application name
							</label>
							<input
								id="name"
								value={name}
								onChange={(event) =>
									setName(event.target.value)
								}
								placeholder="Acme Dashboard"
								disabled={loading}
								className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#e6b24a]/60 focus:ring-2 focus:ring-[#e6b24a]/10 disabled:opacity-50"
							/>
						</div>

						<div>
							<label
								htmlFor="slug"
								className="mb-2 block text-sm text-white/75"
							>
								Slug
							</label>
							<input
								id="slug"
								value={slug}
								onChange={(event) =>
									setSlug(
										event.target.value
											.toLowerCase()
											.replace(/[^a-z0-9-]/g, "-")
											.replace(/-{2,}/g, "-"),
									)
								}
								placeholder="acme-dashboard"
								disabled={loading}
								className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#e6b24a]/60 focus:ring-2 focus:ring-[#e6b24a]/10 disabled:opacity-50"
							/>
						</div>

						<div>
							<label
								htmlFor="homepageUrl"
								className="mb-2 block text-sm text-white/75"
							>
								Homepage URL (optional)
							</label>
							<input
								id="homepageUrl"
								type="url"
								value={homepageUrl}
								onChange={(event) =>
									setHomepageUrl(event.target.value)
								}
								placeholder="https://app.example.com"
								disabled={loading}
								className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#e6b24a]/60 focus:ring-2 focus:ring-[#e6b24a]/10 disabled:opacity-50"
							/>
						</div>

						<div>
							<label
								htmlFor="clientType"
								className="mb-2 block text-sm text-white/75"
							>
								Application type
							</label>

							<select
								id="clientType"
								value={clientType}
								onChange={(event) =>
									setClientType(
										event.target
											.value as
												| "public"
												| "confidential",
									)
								}
								disabled={loading}
								className="w-full appearance-none rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition focus:border-[#e6b24a]/60 focus:ring-2 focus:ring-[#e6b24a]/10 disabled:opacity-50"
							>
								<option value="confidential">
									Confidential — runs on a
									server (backend, CLI, worker)
								</option>
								<option value="public">
									Public — runs in a browser
									or mobile app (no secret)
								</option>
							</select>

							<p className="mt-2 text-xs leading-relaxed text-white/45">
								{clientType === "public"
									? "No client secret is issued. Sign-in is proven with PKCE, which is the only correct arrangement for an app that ships to users."
									: "A client secret is issued once and shown only here. Keep it on your server."}
							</p>
						</div>

						<div>
							<label
								htmlFor="redirectUri"
								className="mb-2 block text-sm text-white/75"
							>
								Primary redirect URI
							</label>
							<input
								id="redirectUri"
								type="url"
								value={redirectUri}
								onChange={(event) =>
									setRedirectUri(event.target.value)
								}
								placeholder="https://app.example.com/oauth/callback"
								disabled={loading}
								className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#e6b24a]/60 focus:ring-2 focus:ring-[#e6b24a]/10 disabled:opacity-50"
							/>
						</div>

						<div>
							<label
								htmlFor="description"
								className="mb-2 block text-sm text-white/75"
							>
								Description (optional)
							</label>
							<textarea
								id="description"
								rows={4}
								value={description}
								onChange={(event) =>
									setDescription(event.target.value)
								}
								placeholder="Describe what this OAuth client is used for."
								disabled={loading}
								className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#e6b24a]/60 focus:ring-2 focus:ring-[#e6b24a]/10 disabled:opacity-50"
							/>
						</div>

						{error && (
							<div
								role="alert"
								className="rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300"
							>
								{error}

								{/*
								 * A slug conflict is
								 * recoverable in place:
								 * tell the developer
								 * exactly what to change so
								 * they do not conclude the
								 * portal is broken.
								 */}
								{/slug/i.test(error) && (
									<p className="mt-2 text-xs leading-5 text-red-200/80">
										Slugs are unique across all
										Evantra applications. Try a
										variant such as{" "}
										<span className="font-mono text-[#fae59a]">
											{slug || "your-app"}-1
										</span>
										.
									</p>
								)}
							</div>
						)}

						<button
							type="submit"
							disabled={!canSubmit || loading}
							className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e6b24a] px-5 py-3.5 text-sm font-semibold text-[#06131f] transition hover:bg-[#f0c261] disabled:cursor-not-allowed disabled:opacity-60"
						>
							{loading ? (
								<>
									<Loader2
										size={17}
										className="animate-spin"
									/>
									Registering application...
								</>
							) : (
								"Create OAuth client"
							)}
						</button>

						<p className="text-center text-xs leading-5 text-white/35">
							Every new client starts pending
							approval. You can close this page
							without losing anything you have
							entered.
						</p>
					</form>
				</section>

				{partial && (
					<section
						role="alert"
						className="mt-7 rounded-3xl border border-amber-400/25 bg-amber-400/[0.06] p-6"
					>
						<div className="flex items-center gap-2 text-amber-200">
							<TriangleAlert size={18} />
							<p className="text-sm font-semibold">
								Application created — one step needs
								attention
							</p>
						</div>

						<p className="mt-3 text-sm leading-relaxed text-white/70">
							Your OAuth client exists and its
							credentials below are valid. The
							redirect URI could not be saved
							because:{" "}
							<span className="text-amber-200">
								{partial.message}
							</span>
						</p>

						<p className="mt-2 text-xs leading-5 text-white/50">
							Keep the client secret now — it is
							shown only once. Then contact
							Evantra Support with the client ID
							below to have the redirect URI
							registered. Do not create the
							application again: the slug{" "}
							<span className="font-mono text-[#fae59a]">
								{slug}
							</span>{" "}
							is now taken.
						</p>

						<div className="mt-5 space-y-4 text-sm">
							<div>
								<p className="text-xs uppercase tracking-[0.16em] text-white/35">
									Client ID
								</p>
								<p className="mt-1 break-all text-white/85">
									{partial.clientId}
								</p>
							</div>

							{partial.clientSecret && (
								<div>
									<p className="text-xs uppercase tracking-[0.16em] text-white/35">
										Client Secret
									</p>
									<p className="mt-1 break-all text-white/85">
										{partial.clientSecret}
									</p>
								</div>
							)}

							<div>
								<p className="text-xs uppercase tracking-[0.16em] text-white/35">
									Requested Redirect URI (not
									saved)
								</p>
								<p className="mt-1 break-all text-white/85">
									{partial.redirectUri}
								</p>
							</div>
						</div>

						<Link
							href="/workspace/applications"
							className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-[#e6b24a]/40 hover:text-[#fae59a]"
						>
							<ArrowLeft size={14} />
							Back to applications
						</Link>
					</section>
				)}

				{result && (
					<section className="mt-7 rounded-3xl border border-emerald-400/20 bg-emerald-400/[0.06] p-6">
						<div className="flex items-center gap-2 text-emerald-300">
							<CheckCircle2 size={18} />
							<p className="text-sm font-semibold">
								Application submitted
							</p>
						</div>

						
						<div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#e6b24a]/25 bg-[#e6b24a]/10 p-4">
							<Clock
								size={17}
								className="mt-0.5 shrink-0 text-[#fae59a]"
							/>
							<div className="text-sm leading-relaxed text-white/75">
								<p className="font-semibold text-[#fae59a]">
									{result.status === "PENDING_APPROVAL"
										? "Pending admin approval"
										: `Status: ${result.status}`}
								</p>
								<p className="mt-1.5 text-white/65">
									Your application has been registered and is now
									queued for review. An Evantra administrator must
									approve it before it can complete an OAuth flow.
									There is nothing else to submit — you do not need
									to register it again.
								</p>
								<p className="mt-1.5 text-white/50">
									You will be able to use these credentials once the
									client is approved.
								</p>
							</div>
						</div>

						<div className="mt-5 space-y-4 text-sm">
							<div>
								<p className="text-xs uppercase tracking-[0.16em] text-white/35">
									Client ID
								</p>
								<p className="mt-1 break-all text-white/85">
									{result.clientId}
								</p>
							</div>

							
							{result.clientSecret ? (
								<>
									<div>
										<p className="text-xs uppercase tracking-[0.16em] text-white/35">
											Client Secret
										</p>
										<p className="mt-1 break-all text-white/85">
											{result.clientSecret}
										</p>
									</div>

									<p className="text-xs text-white/45">
										Store the client secret now. It is only
										returned at creation time.
									</p>
								</>
							) : (
								<p className="text-xs text-white/45">
									This is a public client, so no secret was
									issued. That is correct: a secret shipped
									inside an app is extractable and proves
									nothing. Sign-in is proven with PKCE instead.
								</p>
							)}

							<div>
								<p className="text-xs uppercase tracking-[0.16em] text-white/35">
									Redirect URI
								</p>
								<p className="mt-1 break-all text-white/85">
									{result.redirectUri}
								</p>
							</div>
						</div>

						<Link
							href="/workspace/applications"
							className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-[#e6b24a]/40 hover:text-[#fae59a]"
						>
							<ArrowLeft size={14} />
							Back to applications
						</Link>
					</section>
				)}
			</div>
		</main>
	);
}
