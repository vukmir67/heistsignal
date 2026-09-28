# Operator and provider review — September 28, 2026

## Confirmed disclosures

The operator supplied these public details directly: Ognjen Vukmir; Serbia; Filipa Višnjića 20, 22240 Šid; natural person (fizičko lice); contact vukoslav08@gmail.com. Shared legal pages now disclose the address and status. No registered business, registration number or PIB was supplied; none is claimed. This is owner confirmation, not government identity or registry verification.

The current site is the existing Free creator-research workspace. Paddle and OpenAI are unconfigured; checkout and AI generation remain unavailable. No paid onboarding, payment, registry filing or new provider account was performed. Terms identify Serbian governing law while preserving mandatory consumer protections and access to competent courts. Privacy explains actual processors, rights, account data, public sources and the limited backup procedure.

## Serbian commercial operation

The Ministry's [Electronic Commerce Act](https://must.gov.rs/extfile/sr/2208/zakon_o_elektronskoj_trgovini.pdf), articles 3–6, distinguishes registration for commercial activity from special permission to offer information-society services and requires accessible operator/contact disclosures. The [Ministry's current legislation list](https://www.must.gov.rs/tekst/407/sektor-trzisne-inspekcije.php) identifies amendments 41/09, 95/13 and 52/19. A free interface or merchant-of-record integration does not by itself establish a business-registration exemption.

**Commercial readiness is not established for this unregistered natural person.** Before commercial use, obtain a Serbian professional determination of registration, business activity, tax/fiscalization and consumer-contract obligations, including whether the existing free promotional activity already falls within registered commercial activity. Do not enable paid checkout until that is resolved. Website text cannot register a business or discharge taxes.

[APR eRegistration](https://apr.gov.rs/usluge/eservisi/eregistracija-osnivanja-preduzetnika.2406.html) requires the registrant's identity/signing credentials and a completed application. No such credentials, chosen business/legal form, activity or tax election are available in this workspace. No invented filing or government approval is reported.

## Processing record

Controller/contact: the operator above. Data subjects: registered adult users, support correspondents and creators identified by public source metadata. No intentional special-category data, advertising profiling or decisions about individual eligibility. This scope assessment must be revisited if features/audience change.

| Processing | Purpose and basis | Recipients | Retention/control |
| --- | --- | --- | --- |
| Confirmed account, password hash, authentication/factor records | Requested account service; security legitimate interests | Supabase; application hosting | Account deletion cascades into personal tables; plaintext passwords never stored by the app |
| Profiles, watchlists, tracked channels, usage and briefs | Requested workspace; plan enforcement | Supabase, Render | Account-owned access; verified export/deletion procedure in DATA-OPERATIONS |
| Policy acceptance | Evidence of terms version and service administration | Supabase | Immutable to browser roles; account deletion cascades; no claim of historical acceptance |
| Email confirmation/recovery | Requested transactional communication | Supabase SMTP through Resend | Provider operational retention; no marketing consent inferred |
| Public YouTube metadata/statistics and source-grounded results | Creator research; proportionate legitimate interests assessed below | Google/YouTube, Supabase, Render | 29-day observed-source window, including nested copies; hourly database cleanup |
| Security counters and hosting logs | Abuse prevention, diagnosis; legitimate interests | Hosting providers, Supabase | Keyed identifier digests; counters expire in 15 minutes; provider logs follow provider settings |
| Encrypted recovery copy | Resilience; security legitimate interests | Operator's restricted local Windows profile | Maximum 24-hour usable window, shortened by source expiry; authenticated restore refusal; cleanup depends on online PC |

Legitimate-interest assessment: account/abuse protection is necessary for reliable requested service. Shared public-source research exposes source-linked content statistics rather than sensitive user profiles. Minimize collected fields, keep source access public, avoid automated decisions about people, enforce retention and honor objections/deletion. Public availability alone is not a lawful-basis or YouTube-permission exemption. Outstanding YouTube derived-metrics review is a separate authorization issue; restrict/adjust affected processing if Google requires it. No blanket permission for every creator use is inferred.

## Provider terms and transfers

The nine current public terms/DPA/subprocessor pages were retrieved and retained locally in `.ops/legal-evidence/`. [provider-contract-evidence.json](provider-contract-evidence.json) records dates, URLs and SHA-256 digests without account credentials. The table below identifies published contract incorporation, not proof of an account-specific signed agreement or historical version accepted by the operator.

| Provider and actual use | Contract review | Geography/transfer finding |
| --- | --- | --- |
| Supabase: database/Auth | [Current DPA](https://supabase.com/legal/customer-resources/data-processing-addendum), version 1, August 1, 2026, forms part of [Terms](https://supabase.com/terms); incorporates SCCs in applicable circumstances and equates agreement acceptance with SCC signing. [Subprocessors](https://supabase.com/legal/customer-resources/subprocessor-list) archived. | Contract entity is in Singapore; selected primary region does not exclude support/onward transfers. Do not rely on the earlier separately signed PDF as the current contract. Account-specific version/region and Serbian transfer basis need verification. |
| Render: web hosting | [Terms](https://render.com/terms), July 10, 2026, incorporate [DPA](https://render.com/dpa), December 19, 2024. Data-processing purpose and transfer terms reviewed. | Existing service is in Frankfurt; a regional deployment is not a promise all operational processing remains in Germany. |
| Cloudflare: DNS/proxied traffic/security | [Self-serve agreement](https://www.cloudflare.com/terms/), September 12, 2025, incorporates the [DPA](https://www.cloudflare.com/cloudflare-customer-dpa/) under its stated applicability conditions; reviewed DPA v6.4, April 3, 2026. | Global edge processing; inspect regional/transfer scope rather than describing the service as Serbia-only or EEA-only. No additional enterprise regional product was purchased. |
| Resend: configured Auth SMTP | [Terms](https://resend.com/legal/terms-of-service), August 27, 2026, include the [DPA](https://resend.com/legal/dpa) in the agreement. SMTP sender domain is already verified. | Transactional recipient/address and message processing; do not infer local-only storage from mail-routing geography. |
| Google/YouTube | [API terms/policies](https://developers.google.com/youtube/terms/developer-policies) apply to public source access; an API key is not derived-metrics approval. | Source provider; no Google OAuth/private YouTube access requested. Review decision pending. |

Transfer assessment outcome: active processors receive account/connection/source data for the stated service purposes. HTTPS, owner filters, private server credentials, data minimization and short retention reduce exposure. Providers necessarily decrypt relevant data to perform processing; application encryption does not make them technically unable to access it. Operator recovery exports add a restricted encrypted copy in Serbia. No access to provider government-demand histories or account-specific executed agreements was available; no transfer risk is declared eliminated.

The Serbian [Data Protection Act, 87/2018](https://pravno-informacioni-sistem.rs/SlGlasnikPortal/eli/rep/sgrs/skupstina/zakon/2018/87/13/reg), articles 63–70, requires an applicable basis for transfers/onward transfers. EU SCCs or a provider's GDPR claim must **not automatically be treated as sufficient for a Serbian exporter**. Verify adequacy/Serbian safeguards and whether authority approval or additional processor terms are necessary for each recipient. EEA targeting and the need for an Article 27 representative/DPO/DPIA also require an actual scope assessment; a globally reachable English page alone does not settle them. This source-based review is not a lawyer's signed opinion or regulatory approval.

## External decisions and account security

Google's September 28 message at 12:56 Europe/Belgrade confirms receipt of project information/attachments and says the review is in progress. No additional material was requested and no approval was found. No email was sent or review decision fabricated.

Actual application MFA was tested against a single disposable confirmed account using the real Supabase provider and a loopback-only admin allowlist. Password-gated TOTP enrollment, wrong-code denial, AAL2 authorization, factor replacement denial, password re-login downgrade and exact account/factor deletion passed. The test exposed/fixed initial enrollment verification: the SDK's `totp` list includes verified factors only; unverified TOTP ownership must be checked in `all`.

This proves the tested application flow, not MFA enrollment/recovery on the owner's Google, Supabase, Render, Cloudflare, registrar or GitHub accounts. Their authenticators/recovery materials belong with the operator; no owner password or factor was changed. Independent legal advice, transfer verification, business registration where required and Google's decision remain external work, not completed by a code release.
