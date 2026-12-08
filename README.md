# IdahoWatchCollective

**Getting started:** `npm install` then `npm run web` opens the app in demo mode with sample data. To connect the real backend, follow [docs/SETUP.md](docs/SETUP.md).

Idaho Watch Collective App — Product Spec (MVP)
Dec 2, 2026 · @Ethan
Overview
The Idaho Watch Collective app gives existing Simmons customers a private vault for their collection and one place for new releases, events, education and the store. It launches as a web app for a small invited group on January 1, 2027, then ships to the App Store and Google Play once it has been proven.
Who it's for first: existing Simmons customers. Newer collectors come later, through education and community.
Guiding principles
• Warm, not ranked. No points, tiers or leaderboards based on spend, which follows the Collective's existing membership direction.
• Every feature leads back to Simmons. Service reminders, valuations, trade-ins, wishlists and reservations each end in a conversation or a visit.
• Private by default. A collection, its serial numbers and its values are visible only to the owner and Simmons staff.
• Light on staff time. Staff keep publishing products, events and articles in WordPress, where they already work. The app reads from it.
Decisions so far
These came from Ethan's answers on December 2, 2026. Each one shapes what gets built.
Topic
Decision
What it means for the build
Audience
Existing Simmons customers first
Sign-up is by invitation. Staff can pre-create a member and send a link.
Membership
Everything open at launch. A paid tier, or a paid app, may come later.
No paywall code in the MVP. Accounts carry a membership field so a tier can be added later without a migration.
Watch values
Estimated by hand by Simmons at first
"Request a valuation" sends photos and details to staff. The answer is saved as "Estimated by Simmons" with the date. No market-data feed yet.
Trade-ins
Store manager replies, usually in 3–5 days
The app says "expect a reply within 5 business days." Staff see how long each request has waited.
Selling watches
Both online checkout and reserving in-store pieces
Online pieces link to WooCommerce checkout. In-store pieces get a "Reserve to view" request that staff confirm.
Swag store
A new WooCommerce category
The app shows the Swag category and checks out on the website.
Community
Public posts allowed. Moderated by an AI bot plus Ethan and Blake.
Needs report, hide and block tools, plus an AI first pass that holds flagged posts for review.
Development
Claude writes the code. January 1 is the target.
Scope is cut to fit about four weeks (see Timeline).
Gemini POS
MPI Systems hasn't been asked about an API
Purchase history can't be pulled in automatically yet. Members add watches themselves, or staff add them.
Vault design
A vault door that opens onto watches on winders
Reference: a navy safe with quilted door lining, rows of winders and drawers below. We design our own version rather than copying that product or its branding.
Feature scope by phase
The January 1 release is the vault plus everything that reads from the website. Community, notifications and the app-store builds come next, once real members are using it.
Feature
Phase
Notes
Invite-only accounts (email sign-in link, no passwords)
MVP — Jan 1
Staff invite from the admin screen
Vault door and winder display
MVP — Jan 1
The signature moment. Plays once a session and can be skipped.
Add a watch: brand, model, reference, serial, purchase date, price paid, notes
MVP — Jan 1
Serial is encrypted. Price paid is optional.
Watch photos with a round crop so the dial fits the winder
MVP — Jan 1
Location data stripped from photos on upload
Box, papers, receipts and warranty cards
MVP — Jan 1
Shown as the vault's drawers
Service log
MVP — Jan 1
Members or staff can add entries
Wishlist / grail list
MVP — Jan 1
Staff see a combined demand list
Request a valuation
MVP — Jan 1
Answered by hand by staff
Request a trade-in offer
MVP — Jan 1
Store manager replies within 3–5 days
New releases feed
MVP — Jan 1
Pulled from a WooCommerce "New Arrivals" category
Shop and Swag
MVP — Jan 1
Browse in the app, check out on the website
Reserve an in-store piece
MVP — Jan 1
A request that staff confirm. No payment in the app.
Event calendar with RSVP
MVP — Jan 1
Events published in WordPress
Watch education
MVP — Jan 1
WordPress articles in an "Education" category
Staff admin screen
MVP — Jan 1
Required for everything above
Community: wrist checks, event threads, comments
Phase 2 — Q1 2027
With AI moderation and report/block tools
Service reminders and warranty-expiry alerts
Phase 2 — Q1 2027
Email first, push notifications later
Insurance export (PDF of the collection)
Phase 2 — Q1 2027
Lead-in to a Simmons appraisal
Weekly trivia with an in-store reward
Phase 2 — Q1 2027

Book walk-in watch hours and service drop-off
Phase 2 — Q1 2027

Wishlist alerts when a matching watch arrives
Phase 2 — Q1 2027
Staff tap "notify wishlist matches" on a new arrival
iOS and Android apps with push notifications
Phase 3
Same code base as the web app
Digital member card in Apple Wallet / Google Wallet
Phase 3

Paid tier or app subscription
Phase 3
Depends on the app-store payment rules below
Market values from a data provider
Phase 3
Needs a paid display license
Purchase history from Gemini POS
Phase 3
Depends on MPI Systems' answer
Screens and flows
The app has five tabs: Vault, Releases, Events, Learn and Shop. A profile menu holds requests, settings and account deletion.
The vault experience
1.  Closed door. A full-screen navy vault door with the Collective emblem, a brushed-steel handle and locking bolts down the edge. Text below: "Tap to open."
2.  Opening. The bolts retract, the handle turns, and the door swings out on a hinge. Built with lightweight CSS 3D and animation, with no heavy 3D engine, and about 1.5 seconds long.
3.  Inside. A quilted navy interior with a grid of winder cells, five across on desktop and three on a phone. Each cell shows the member's round-cropped watch photo, turning slowly as if on a winder. Empty cells show "Add a watch."
4.  Drawers. Drawers below the winders hold the papers: box and papers, receipts, warranty cards and service records.
5.  Watch detail. Tapping a winder opens the watch: photos, reference, serial (hidden until tapped), purchase details, service log, documents and Simmons' latest estimate. Buttons: "Request a valuation," "Request a trade-in offer" and "Log service."
Rules for the animation: it plays the first time the vault opens each session, and later visits go straight inside. A tap skips it at any time. Users with the reduced-motion setting see a simple fade. The winder rotation pauses when the cell is off screen to save battery.
Other screens
• Releases: new arrivals from Simmons, newest first. Each links to buy online or "Reserve to view in store."
• Events: an upcoming list with date, place and an RSVP button, plus a member's own RSVPs.
• Learn: education articles grouped by topic (movements, complications, care, buying pre-owned).
• Shop: Watches and Swag. Product pages open the website's checkout.
• My requests: valuation, trade-in and reservation requests, each with its status (Sent, In review, Answered, Closed).
Key flows
1.  Add a watch: pick a brand → type model and reference → enter serial (optional) → add photos and crop the dial → add purchase date and papers → the watch appears in an empty winder.
2.  Valuation or trade-in: choose the watch → confirm condition and box/papers → add any new photos → send. The store manager gets an email and a queue item, replies in the admin screen, and the member gets an email and sees the answer on the watch.
3.  Reserve an in-store piece: tap "Reserve to view" → choose a day and time window → staff confirm or suggest another time → the member gets an email confirmation.
Staff admin
Staff get a separate admin screen in the same web app. It handles requests and members, and links out to WordPress for content.
Area
What staff do
Who
Requests queue
Answer valuations and trade-ins. Shows days waiting, turning amber at 3 days and red at 5.
Store manager
Reservations
Confirm, reschedule or decline in-store viewing requests
Store manager, sales staff
Members
Invite customers, add watches or service entries for them, deactivate accounts
Ethan, Blake
Wishlist demand
A combined list of the references members are hunting, with counts
Ethan (buying decisions)
Content
Links to WordPress/WooCommerce to add releases, events, articles and swag
Whoever posts today
Moderation (Phase 2)
Review posts the AI held back, plus reported posts and users
Ethan, Blake
Roles: Owner (everything), Admin (members, content, moderation) and Staff (requests and reservations). Staff accounts need two-step sign-in, and every time staff view a member's serial number it is logged.
Tech stack and architecture
One code base serves the web now and iOS and Android later. The vault lives in its own private database, and the website stays the source for products, events and articles.
Staff keep publishing in WordPress. The app reads that content and never takes payment itself.
Layer
Choice
Why
App
Expo (React Native) with TypeScript
One code base for web, iOS and Android, so there's no rewrite for the app stores
Backend
Supabase (Postgres database, sign-in, file storage, server functions)
Row-level security keeps each member's vault private, and storage is private by default
Content and commerce
Existing WordPress + WooCommerce, read through its REST API with read-only keys
Staff publish where they already work. Checkout stays on the website.
In-store-only pieces
A WooCommerce tag such as "In store only"
Tagged products show "Reserve to view" instead of "Buy"
Web hosting
Vercel or Netlify, on a subdomain such as collective.simmonsfinejewelry.com
Fast, cheap, and deploys automatically from GitHub
Email
A transactional email service (Postmark or Resend)
Invites, sign-in links and request replies
Code
A GitHub repository owned by Simmons
Simmons owns the code and can hand it to any developer
Data model
Nine tables in Supabase cover the MVP. Products, events and articles are not copied: they stay in WordPress and are read when needed.
Table
Holds
Key fields
members
One row per person
name, email, phone, role (member / staff / admin / owner), membership (free for now), invited_by, joined_at
watches
One row per watch in a vault
member, brand, model, reference, serial (encrypted), purchase date, price paid (optional), purchased at Simmons (yes/no), winder slot, notes
watch_photos
Photos of a watch
watch, file path (private), crop circle, is_primary
watch_documents
Box, papers, receipts, warranty cards
watch, type, file path (private), warranty expiry date
service_events
Service log
watch, date, type (cleaning, battery, overhaul, repair), done by Simmons (yes/no), notes
wishlist_items
Grail list
member, brand, model, reference, notes
requests
Valuations and trade-in requests
member, watch, type, condition, status, staff reply, estimate low/high, answered_by, answered_at
reservations
Requests to view an in-store piece
member, WooCommerce product ID, preferred date and window, status, staff note
event_rsvps
RSVPs to WordPress events
member, WordPress event ID, guests, status
Phase 2 adds posts, comments, reports and blocks for community, plus trivia questions and answers.
Security and privacy
The vault holds a list of who owns which valuable watches, so it is protected from day one rather than added later.
• Private by default. Row-level security in the database means a member can only read their own vault. Staff access is by role, and staff viewing a serial number is logged.
• Serial numbers encrypted. Serials are stored encrypted and shown only when the owner taps to reveal them. They never appear in community posts, exports shared with others or emails.
• Photos cleaned. Location and camera data are removed from every photo on upload. Photos sit in private storage and are served through short-lived links.
• No passwords to steal. Members sign in with an emailed link. Staff accounts need two-step sign-in.
• No home addresses. The app doesn't ask for one. Shipping addresses stay in WooCommerce.
• Account deletion in the app. Members can delete their account and everything in it from Settings. Apple requires this for apps that let people create accounts.
• Backups and a privacy policy. Daily database backups. A plain-English privacy policy and terms are published before launch (Simmons to review with its attorney).
App store and payment risks
Selling watches and swag through the app is fine with Apple, but charging for the app itself or for in-app features is not, unless Apple and Google take their cut. Decide on any paid tier with that in mind.
Risk
What the rule says
What we do
Selling watches, swag and in-person services
Physical goods and services used outside the app must be paid for without Apple's in-app purchase (guideline 3.1.3(e))
Checkout stays on the WooCommerce website. Reservations need no payment.
A paid app subscription or paid tier that unlocks app features
Unlocking features or premium content in the app must go through Apple's in-app purchase (3.1.1). Google Play has a similar rule.
If the subscription goes ahead, iOS and Android buyers pay through the stores and the stores take a cut. Members who joined on the web can still sign in (3.1.3(b)), as long as the same plan can also be bought in the app. A paid tier whose perks are physical (events, cleanings, swag) sits on safer ground.
An app that is "just the website"
Apple rejects apps that are little more than a repackaged website (4.2)
The vault, photos, service log and notifications make it a real app. Ship the app-store builds after those exist.
Community posts
Apps with posts from users need filtering, reporting, blocking and published contact details (1.2)
Built into Phase 2 before community launches
Accounts
Apps that create accounts must let people delete them in the app (5.1.1(v))
In the MVP
Restricted brands sold online
Some authorized-dealer agreements ban online sales outright
Show restricted pieces as "Reserve to view" only, until each brand confirms in writing
Displaying market values
WatchCharts requires a separate distribution license to show its data in an app
Hand estimates for now. Budget for a license in Phase 3.
Sources: Apple App Review Guidelines · WatchCharts API license
Timeline to January 1
January 1 works for a soft launch to 10–20 invited customers, not a launch to the whole customer list. The four build weeks fall in the store's busiest season, so staff have little time to test before Christmas.
The iOS and Android builds follow in Phase 3. Start the Apple and Google developer enrollments now anyway, because enrolling as a business takes extra verification.
What Ethan needs to provide
[ ] Create a GitHub repository owned by Simmons and connect it here, so the code is committed to Simmons' own account
[ ] Create Supabase and Vercel accounts with a Simmons email. Enter the keys yourself: I'll walk you through it.
[ ] Generate a read-only WooCommerce REST API key (WooCommerce → Settings → Advanced → REST API)
[ ] Pick the app's web address (for example collective.simmonsfinejewelry.com) and add the DNS record
[ ] Add WooCommerce categories "New Arrivals" and "Collective Swag," plus an "In store only" tag
[ ] Tell me how events are published on the website today (plugin name, or none yet)
[ ] Publish the seven Learn guides in the Journal's Watches category (see docs/learn-articles/README.md). Learn already reads the Watches category.
[ ] Send brand colors and fonts beyond the logo
[ ] Choose the 10–20 pilot customers
[ ] Agree the reply process for valuations, trade-ins and reservations with the store manager
[ ] Ask MPI Systems whether Gemini has an API or a data export
[ ] Start Apple Developer Program and Google Play Console enrollment as Simmons Fine Jewelry
[ ] Have the privacy policy and terms reviewed
Open questions
[ ] How long does a reservation hold a piece, and does it ever need a deposit? (A deposit would be paid on the website.)
[ ] Should a member's Simmons estimate show as one number or as a low–high range?
[ ] How many winder slots does the vault show before it scrolls, and should a big collection get a second "cabinet"?
[ ] Should the app replace the new-arrivals text list over time, or run alongside it?
[ ] Who besides Ethan, Blake and the store manager needs a staff login?
[ ] If the app becomes a paid subscription, is the store cut on iOS and Android acceptable, or should paid perks stay physical?
[ ] Which customers are in the January pilot, and what feedback do we want from them?
