/**
 * Help messages for Bot Commands
 * displayed when user sends command without arguments
 */

export const SPOTIFY_HELP = `
🎵 *HOW TO USE: Spotify Student Verification*

1️⃣ *GET THE URL*
   • Go to [Spotify Student](https://www.spotify.com/us/student/)
   • Log in to your account
   • Click "**Get Premium**" or "**Verify**"
   • When the SheerID form appears, **COPY the URL** from your browser address bar.
   • It should verify \`sheerid.com\` and contain \`verificationId\`.

2️⃣ *RUN COMMAND*
   \`/spotify <PASTE_URL_HERE>\`

⚠️ *DANGER ZONE / WARNINGS*
   • **Proxy**: Use a **Residential Proxy** (US) if possible. Datacenter IPs are often flagged.
   • **Fraud Check**: If you see "fraudRulesReject", your IP or Browser Fingerprint is flagged.
     - 🛑 **STOP**. Do not retry the same link.
     - 🔄 Get a FRESH link.
     - 🛡️ Use a better proxy or wait 10 mins.

⏳ *WHAT HAPPENS NEXT?*
   • The bot will submit student details and generate an ID card.
   • It will upload the ID to SheerID.
   • **Wait 24-48 hours** for SheerID to manually review the document.
   • Check your email for approval.
`;

export const YOUTUBE_HELP = `
🎬 *HOW TO USE: YouTube Premium Student*

1️⃣ *GET THE URL*
   • Go to [YouTube Premium Student](https://www.youtube.com/premium/student)
   • Click "**Try it for free**"
   • You will be redirected to a SheerID form.
   • **COPY the URL** from your browser address bar.

2️⃣ *RUN COMMAND*
   \`/youtube <PASTE_URL_HERE>\`

⚠️ *WARNINGS*
   • **Region**: Ensure your YouTube account region matches your IP/Proxy (preferably US).
   • **Fresh Link**: Use a fresh link for every attempt.

⏳ *WHAT HAPPENS NEXT?*
   • Bot submits details & uploads a generated Student ID.
   • **Wait 24-48 hours** for email confirmation.
`;

export const GEMINI_HELP = `
🤖 *HOW TO USE: Google One AI Premium (Gemini)*

1️⃣ *GET THE URL*
   • Go to [Google One AI Premium](https://one.google.com/explore-plan/gemini-advanced)
   • Look for Student Verification logic (often via SheerID popup).
   • **COPY the SheerID URL** (starts with \`services.sheerid.com/verify/...\`).

2️⃣ *RUN COMMAND*
   \`/gemini <PASTE_URL_HERE>\`

⚠️ *CRITICAL WARNINGS*
   • **Strict Geo-Lock**: Google is very strict. You MUST use a **US Residential Proxy**.
   • **Browser**: Use strict anti-detect browser settings if doing this manually, but the bot handles some headers.

⏳ *WHAT HAPPENS NEXT?*
   • Document upload & submission.
   • **Wait 24-48 hours** for review.
`;

export const BOLTNEW_HELP = `
⚡ *HOW TO USE: Bolt.new Teacher Discount*

1️⃣ *GET THE URL*
   • Go to [Bolt.new Education](https://bolt.new/education) (or relevant offer page).
   • Click "**Verify as Teacher**".
   • **COPY the SheerID URL**.

2️⃣ *RUN COMMAND*
   \`/boltnew <PASTE_URL_HERE>\`

⚠️ *NOTE*
   • This tool generates a **Teacher Employment Certificate** (implied age 25+), not a Student ID.

⏳ *WHAT HAPPENS NEXT?*
   • Bot submits Teacher PII & Uploads Certificate.
   • **Wait 24-48 hours**.
`;

export const K12_HELP = `
🏫 *HOW TO USE: ChatGPT Plus K12 Teacher*

1️⃣ *GET THE URL*
   • Go to [OpenAI for Schools](https://openai.com/chatgpt/pricing) (or search ChatGPT K12 discount).
   • Start verification.
   • **COPY the SheerID URL**.

2️⃣ *RUN COMMAND*
   \`/k12 <PASTE_URL_HERE>\`

🚀 *AUTO-PASS TIP*
   • K12 verification often **Auto-Approves** without documents if the School Type is "K12".
   • The bot targets specific K12 schools for this.

⚠️ *EMAIL LOOP*
   • If the bot says "**Email Verification Required**", you MUST check the email (provided in output) to click the link.
`;

export const PERPLEXITY_HELP = `
🧠 *HOW TO USE: Perplexity Pro Student*

1️⃣ *GET THE URL*
   • **IMPORTANT**: Switch IP to **NETHERLANDS (NL)** 🇳🇱.
   • Login to Perplexity -> Settings.
   • Click "**Get Student Discount**".
   • When the popup appears, right-click -> "Inspect" -> "Network" tab.
   • Find the request starting with \`verification\`.
   • **COPY the Request URL** (e.g. \`https://services.sheerid.com/.../verification/...\`).

2️⃣ *RUN COMMAND*
   \`/perplexity <PASTE_URL_HERE>\`

⚠️ *STRATEGY: GRONINGEN BYPASS*
   • This tool uses a specific **Dutch University (Groningen)** bypass.
   • It generates a Tuition Fee Invoice (PDF).
   • You MUST use a **Netherlands Proxy** for the link to be valid.

⏳ *WHAT HAPPENS NEXT?*
   • Bot skips SSO and uploads the invoice.
   • Approval is often faster (sometimes instant or few hours).
`;

export const VETERANS_HELP = `
🪖 *HOW TO USE: ChatGPT Veterans*

1️⃣ *NO URL REQUIRED*
   • This tool interacts directly with ChatGPT API.

2️⃣ *RUN COMMAND*
   \`/veterans\`
   *(Or \`/veterans <ACCESS_TOKEN>\` if not configured)*

⚠️ *REQUIREMENTS*
   • **ChatGPT Access Token**: You need a valid \`accessToken\` from \`chatgpt.com/api/auth/session\`.
   • **Email Access**: You will need to verify your email manually.

⏳ *FLOW*
   • Bot creates verification session.
   • Submits "Veteran" status.
   • **YOU** check your email -> Click Link.
   • **YOU** return to ChatGPT to confirm.
`;
