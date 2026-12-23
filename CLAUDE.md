# Fuse Hub — notes for Claude

Fuse Recruitment's internal tools, hosted on GitHub Pages at
https://fuserecruitment.github.io/hub/. Each tool is a single static
`index.html` in its own folder. There is no build step.

The person working on this is Pam (Marketing Automation Specialist). She isn't
a developer and prefers GUI tools (GitHub Desktop, Power Automate, Cloudflare
dashboard) over the command line. Explain changes in plain English, and give
step-by-step instructions for anything she has to do outside the repo.

## The repo is public

- Never commit register data, candidate or client details, staff names
  attached to records, flow trigger URLs, `sig=` tokens or API keys.
- Data comes in at runtime from a Power Automate flow, through a Cloudflare
  Worker that holds the flow URL as a secret. See
  `automation-finder/FLOW_SPEC.md` and `*/worker/DEPLOY.md`.
- Workers only accept requests from `https://fuserecruitment.github.io`.
- The only thing the hub writes to the register is the Last Checked date,
  through the worker's `/api/check` route and its own flow
  (`automation-finder/CHECK_FLOW_SPEC.md`). The worker only passes on a known
  record type and a Herefish automation link.
- Links to SharePoint files are fine (they need a Fuse sign-in). The
  Automation Finder and Journey Map sidebars both link to the register.

## Every page must have

1. `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex">`
2. The sign-in check script in `<head>`: it reads `fuseHub.email` from
   localStorage and sends people to `../?next=...` if it's missing. Copy it
   from `automation-finder/index.html`. It's a soft gate, not security.
   The hub sign-in also asks for a first name (`fuseHub.name`), used for the
   home page greeting ("How can I make your work easier today, Sam?") and to
   prefill names in tools. People signed in before it was added are asked
   for it once, with their email filled in.
3. The shared navy sidebar: Fuse logo (`../fuse-logo.png`), tool name (no
   tag line under it), and a `← Back to Fuse Hub` button (`.sidebar-nav-btn.hub-back`).
4. An entry in the `TOOLS` list in the root `index.html` (sidebar + home card)
   with its `group`, and a row in `README.md`. Groups (`GROUPS`): `everyone`
   is Bullhorn Categorisation and the Social Post Generator, the tools the
   whole team uses; everything else is `marketing`, including an outside link to the Top
   Talent Campaign Planner (`../top-talent/`, its own repo; don't edit it
   from here). The Marketing group (`onlyFor: 'marketing'`) only shows for
   emails in `MARKETING_EMAIL_HASHES`: SHA-256 of the lower-case email, one
   per line, commented with the team and date only. Never put a plain email
   or a name in that list (public repo). Hash with
   `python -c "import hashlib;print(hashlib.sha256('name@fuserecruitment.com'.encode()).hexdigest())"`.
   It hides the menu only; tool pages don't check it.

## Branding

Match `automation-finder/index.html`, the reference tool page.

- Font: Work Sans (Google Fonts), weights 300–700.
- Colours: navy `#151A36`, blue `#009CDD`, concrete `#A2C8D8`,
  steel `#E6EFF3` (page background), line `#CBD9E1`, ink-soft `#5B6178`,
  warn `#B23B3B`. Status pills: green `#1E7B4F` on `#E3F3EA` (Active),
  amber `#8A5A00` on `#FBF0D9` (Paused), ink-soft on `#EDEFF3` (Retired).
- Layout: 300px sticky navy sidebar + workspace (`padding:32px 36px 80px`),
  white cards with 1px `--line` border and 10px radius, 28px page heading.
  Below 860px the sidebar stacks on top.
- Light theme only, same as the other tool pages.
- Plain Australian English in UI copy. No emoji.

## Tools

| Folder | What it is | Data source |
|---|---|---|
| `bullhorn-category/` | Works out industry / category / sub-category for Bullhorn records | AI lookup via `bullhorn-category/worker/` |
| `automation-finder/` | Plain-English search of the Active Automation Register | `bullhorn-automation-finder` worker → Power Automate flow → register spreadsheet |
| `journeys/` | One page: candidate and sales contact journeys as flowcharts (steps, hand-offs, recommendations, active automations by stage with "Might need update" flags) | Same worker and flow as Automation Finder, request body includes `"mode": "register"` |
| `present-feedback/` | Static report on the Present survey (Sept 2026) | None (static) |
| `candidate-emails/` | Static audit of the Active and Passive candidate email workflows (Oct 2026): click rates, proposed per-stage flows, content to create | None (static, data baked into the page) |
| `social-posts/` | Social Post Generator: pick one live job from fuserecruitment.com (or up to 5 for a roundup post), a blog post, a Top Talent candidate (or up to 10 for a roundup) or a pasted-in client testimonial, get two AI caption drafts with a button to post each one (or copy a prompt for Copilot) | `fuse-social-posts` worker → "Get jobs" / "Write caption" flows → SharePoint Jobs list (kept in step with the website by an hourly "Sync jobs" flow). Blog posts: the same worker reads the public blog feed itself (`/api/blogs`). Top talent: "Get top talent" flow (a copy of the planner's getAllCandidates flow) → planner's Candidate Pool list, via `/api/talent`. See `social-posts/FLOW_SPEC.md` |
| `business-cards/` | Makes a new starter's digital business card (front and back) as a PNG | Typed, pasted or from the link; on approval the picture goes to the `fuse-business-cards` worker → "Save business card" flow → SharePoint. See `business-cards/FLOW_SPEC.md` |
| `shared/` | Code used by more than one tool (no page of its own) | None |

### Social Post Generator (`social-posts/`)

- Job data is never committed: job ads can name consultants. It reaches the
  page at runtime from the Jobs list via `/api/jobs`, and is kept in
  sessionStorage for an hour (`JOBS_CACHE_MINUTES`).
- The prompt is editable per person: the page fills `PROMPT_TEMPLATE` with
  the job and options, shows it under "See or edit the prompt", and sends
  whatever is in that box as `prompt`. Edits are kept until "Reset to
  standard prompt" or every job is unticked, and aren't saved. The same box
  is the Copilot fallback (Copy prompt).
- `/api/caption` passes on a job reference, a platform, an angle, short
  name/role/notes and `prompt` (max 15,000 characters, `MAX_PROMPT_CHARS` in
  both the page and the worker; the page refuses longer ones rather than let
  the end get cut off). The "Write caption" flow sends `prompt` to an AI
  Builder prompt that's a thin wrapper with a few fixed rules
  (`FLOW_SPEC.md` 3.2). The standard wording everyone starts from is
  `PROMPT_TEMPLATE` / `PLATFORMS` / `ANGLES` in the page.
- Platform and angle keys must match in `PLATFORMS` / `ANGLES` in the page
  and the same lists in `worker/src/index.js`.
- The AI returns two drafts separated by a line containing only `---`.
- `sharepoint-version/` is a backup, kept "in case": a standalone HTML file
  with a job snapshot built in, for the SharePoint file preview (no AI, as
  the preview blocks flow calls). See its README. Its `data/` and `dist/`
  hold job ads and are git-ignored; never commit them. It isn't a hub page,
  so it has no sign-in check, sidebar or `TOOLS` entry.
- One **Jobs** post type: tick jobs in the list (the whole row toggles).
  One ticked job is a single-job post (details card, `PROMPT_TEMPLATE`);
  two or more, up to `MAX_PICK` = 5, is a roundup ("Your jobs" card,
  optional theme, `MULTI_PROMPT_TEMPLATE`, each ad cut to `EXCERPT_CHARS` =
  1,200 so 5 jobs fit well under the 15,000 limit). `currentMode()` decides, and
  the option chips switch wording to match: same platform and angle keys,
  different text (`PLATFORMS.single` / `.multi`, `ANGLES.single` /
  `.multi`), so the worker's lists don't change. The worker's `jobId` is the
  first ticked job; the flow only uses `prompt`. `STYLE_RULES` (style rules
  and the --- OUTPUT section) is shared by both prompts. Ticked rows use the
  `ticked` class; don't reuse `picked`, which is the "Your jobs" list.
- **Blog posts** post type (sidebar `data-type="blogs"`, `setType()`): pick
  one post. The site has about 420 posts (Dec 2026) and the feed gives 5 per
  page, so they load 30 at a time: `/api/blogs` takes `{ "page": n }` and
  reads feed pages `(n-1)*6+1` to `n*6` of
  https://www.fuserecruitment.com/feed/ one after another
  (`FEED_PAGES_PER_BATCH`, up to `MAX_BLOG_BATCH`; well under Cloudflare's
  ~50 requests per visit). Not side by side: the website turned away bursts
  from Cloudflare (tested 3 Dec 2026), so each page is retried up to 3 times
  and a batch with a failed page returns an error instead of a short batch,
  with no flow or secret. It tidies them to `{id,title,url,date,categories,
  author,summary,text}`, returns `{ page, more, blogs }` and keeps each batch
  in memory for an hour. The page shows the newest 30 with a "Load 30 older
  posts" button (`loadOlderBlogs()`), and keeps everything loaded in
  sessionStorage for an hour. Search and the category filter only cover
  loaded posts (the list says so); the website's own search feed returned
  nothing when tested, so it isn't used. Blog posts are public, so this is fine to
  fetch directly, unlike job data. The prompt is `BLOG_PROMPT_TEMPLATE`
  (wording in `PLATFORMS.blog` / `ANGLES.blog`, same keys; post text cut to
  `BLOG_PROMPT_CHARS` = 9,000) and shares `WRITING_RULES` and `OUTPUT_RULES`
  with the job prompts, with `BLOG_FACTS` in place of `JOB_FACTS`.
  `/api/caption` is sent with no `jobId` for blogs; the worker accepts that
  as long as there's a prompt.
- **Top talent** post type (`data-type="talent"`). Switched on and off by
  `TALENT_READY` in the page: while it's `false` the sidebar button is
  disabled and shows "Soon". Switched on 3 Dec 2026 once the "Get top
  talent" flow and `POWER_AUTOMATE_TALENT_URL` secret were set up (about
  1,240 candidates; the planner's Skills column is empty and Industry is
  mostly blank, and every blurb is rich text that `blurbText()` turns into
  "- " dot points). Tick candidates from the Top Talent Campaign Planner's
  Candidate Pool (Bullhorn Top Talent export), like jobs: one is a single
  post (details card, `TALENT_PROMPT_TEMPLATE`); two to `MAX_TALENT_PICK` = 10
  (as in the Top Talent emails) is a roundup ("Your candidates" card,
  `#talentPicked`, optional theme, `TALENT_MULTI_PROMPT_TEMPLATE`, wording in
  `PLATFORMS.talentMulti` / `ANGLES.talentMulti`, each blurb cut to
  `TALENT_EXCERPT_CHARS` = 900, about 11,500 characters for 10).
  `state.talentPicked` holds the ticked IDs. Source: the "Get top talent" flow (FLOW_SPEC.md section 5), a
  copy of the planner's `getAllCandidates` flow that sends only pool members
  and only safe fields; the planner itself is never edited from here. The
  worker's `/api/talent` keeps only `TALENT_FIELDS` (candidateId,
  currentTitle, state, industry, skills, bullets, blurb, poolStatus,
  promptDate), so names and contact details can't reach the page even if
  the flow sends them. Never add a name, contact or employer field there.
  Prompt: `TALENT_PROMPT_TEMPLATE` (wording in `PLATFORMS.talent` /
  `ANGLES.talent`) with `TALENT_FACTS` (keep the candidate anonymous). The
  AI Builder wrapper also forbids identifying candidates. Posts invite
  employers to quote the candidate ID.
- Top talent filters: industry, location and pool status (`fTStatus`; in
  Dec 2026 the pool had "Queued for Top Talent" ~1,156, "Priority for Top
  Talent" ~84 and "Secondary Top Talent Pool" 1).
- **Add a candidate yourself** (`#manualForm`, added 4 Dec 2026): for
  someone not in the pool. Role, optional candidate ID, location, industry
  and "About them". Kept in `MANUAL_TALENT` on the page only (never saved or
  sent anywhere except in the prompt), listed first with the status "Added
  by you", ticked straight away, and mixed freely with pool candidates in a
  roundup. `allTalent()` is the pool plus these. Each candidate has `id`
  (the internal key, `manual-N` for these) and `ref` (the candidate ID shown
  and put in the prompt, may be blank: the prompt then says "Not given").
  An ID that's already in the pool just ticks that candidate.
- The Top Talent pool is kept for up to a day: in each browser's
  localStorage (`fuseSocial.talent`, `TALENT_CACHE_MINUTES`) and in the
  worker's memory (`TALENT_CACHE_MS`, shared by everyone). It refreshes by
  itself when the pool changes: the "Get top talent" flow answers
  `{ "mode": "version" }` with the list's latest Modified date
  (FLOW_SPEC.md 5.6); the worker asks at most every 5 minutes
  (`TALENT_VERSION_MS`) and reloads the full pool when it changes, and the
  page checks the version before reusing its saved copy. If the flow can't
  answer, the worker only re-asks every 6 hours (`TALENT_NO_VERSION_MS`) and
  falls back to the one-day copy. The Refresh link sends `{ "fresh": true }`,
  which skips both copies.
- Long lists (jobs, top talent) show `LIST_PAGE` = 100 rows at a time with a
  "Show more" button; search and filters cover every row.
- Placed candidates and opt-outs aren't handled yet. Options noted 3 Dec
  2026: filter on the planner's `inLatestExport` if the Bullhorn export drops
  placed candidates, and/or a "Social posts: exclude" list of candidate IDs
  that the flow skips.
- **Client testimonial** post type (`data-type="testimonials"`): pasted in
  each time (decided 3 Dec 2026), nothing saved and no flow. The form
  (`#testiForm`, in place of the list) takes the quote, client or candidate,
  name/role/company (optional), an "OK to use their name and company" tick
  and the source. Without the tick, `attributionLine()` gives only "A client
  (role)" and the name and company never go into the prompt. Prompt:
  `TESTI_PROMPT_TEMPLATE` (`PLATFORMS.testi` / `ANGLES.testi`) with
  `TESTI_FACTS`: quote word for word, may shorten with ..., never reword.
  The same details feed the testimonial image. A
  "Find reviews on SEEK" link opens Fuse's SEEK reviews page
  (au.seek.com/recruiters/agencies/fuse-recruitment) in a new tab for people
  to copy from by hand; the page never reads SEEK itself. SEEK
  reviews can't be collected automatically (SEEK terms, sections 7 and 9);
  reusing them should be cleared with SEEK.
- **Post buttons** on each draft ("Post on LinkedIn" / "Post on Facebook" /
  "Open Instagram", for the platform the drafts were written for,
  `state.draftFor`): `postDraft()` copies the caption first, then opens
  LinkedIn's composer with the text filled in
  (`linkedin.com/feed/?shareActive=true&text=`, unofficial, so the toast says
  to paste if it's empty), Facebook's sharer with the job or blog link
  (`shareLink()`; Facebook doesn't allow prefilled text), or instagram.com
  (posting is app-only). Posts go to the person's own profile, not a company
  page.
- **Caption** and **Image** tabs (`#outTabs`, `state.tab`, `showTab()`, added
  23 Dec 2026) sit under the details card. They only show for post types that
  have an image (`imageSource()`): jobs, blog posts and testimonials. Top
  talent just shows the caption card. "Make an image" under the drafts also opens the Image tab. The Image
  tab has its own "Anything to focus on" box (`#imNotes`).
- **Image** card (`#imageCard`, added 22 Dec 2026; blog posts and testimonials so far):
  a 1080 x 1350 PNG in one of four designs, picked from small previews
  (`IMAGE_DESIGNS`; `PostImage.TEMPLATES`). The first, `tips`, has a heading,
  subheading, lead-in line and four points.
  `post-image.js` draws it on a canvas (`window.PostImage`: `ICONS`, `draw`,
  `check`, `hidesSub`), rebuilt from Marketing's "Social Post Template.pdf";
  no Canva (filling templates automatically needs Enterprise). Sizes and
  positions are in `LAYOUT`, the template's rules in `RULES`: heading 2 or 3
  lines, subheading up to 2 (required, but dropped when the heading fills 3),
  lead-in 1, points up to 3. Download and Copy stay off while a rule is
  broken. `post-image-logo.png` is the dark-text logo from the template
  (`../fuse-logo.png` has white text).
- Three more designs (added 23 Dec 2026, measured from Marketing's PNGs):
  `stats` (four numbers, optional partner logo that never leaves the browser),
  `percent` (one percentage or "1 in 4", with a bar filled to match) and
  `quote` (3 to 5 lines, key word in blue). Each comes in Light, White and
  Navy (`THEMES`). Sizes are in `STATS`, `PERCENT` and `QUOTE` in
  `post-image.js`. They use navy `#0D1D32` and blue `#40A3EB`, as supplied,
  not the brand colours above. Each design keeps its own text when switching.
- Facts on those three: the prompts make the AI answer NONE rather than
  invent a number, and `imageChecks()` shows an amber "check this" note for
  any number that isn't in the blog post or a quote that isn't word for word
  (it doesn't block the download). For quotes the AI offers three and
  `bestQuote()` uses the first that fits and is word for word. The post's own
  words are credited to "Fuse Recruitment" unless someone changes it.
- The previews (`showThumbs()`, `thumb()`) are drawn by `post-image.js` from
  the example wording in `SAMPLES`, so they follow any change to a design. For
  testimonials they show the three colours instead.
- Testimonials use only the `quote` design, with
  `TESTI_IMAGE_PROMPT_TEMPLATE`. `imageSource()` gives the image code the blog
  post or testimonial it's about. The name under the quote comes from the
  form through `testimonialCredit()`, which must follow the same rule as
  `attributionLine()`: without the "OK to use their name" tick it's only "A
  client" or "A candidate" plus their role. The name and company are never
  sent to the AI from those boxes, and an amber note shows if the quote
  itself mentions them. Cuts marked with ... count as word for word.
  A testimonial that already fits is used whole (`testimonialQuote()`); if the
  AI finds no line in a longer one, the full text is put in the box to trim.
- The image text comes from the same `/api/caption` route and "Write caption"
  flow, with one prompt per design (`BLOG_IMAGE_PROMPT_TEMPLATE`,
  `BLOG_STATS_`, `BLOG_PERCENT_` and `BLOG_QUOTE_PROMPT_TEMPLATE`);
  `parseImageText()` reads the labelled lines (HEADING, STAT 1 and so on), so
  keep the labels the same in the prompt and in `IMAGE_DESIGNS`. `refreshImage()` clears it when another post is picked.
- **Job images** (`job` in `post-image.js`, sizes in `JOB`, added 23 Dec 2026):
  one page per ticked job, measured from Marketing's PNGs, in navy and white
  only (`image.jobTheme`). One job downloads as a PNG; 2 to 5 make one PDF
  (`PostImage.pdf()`, written by hand, one JPEG per page), because LinkedIn
  shows a PDF as pages to swipe through ("Add a document"). "Download as
  images" gives PNGs for Instagram and Facebook. The tab is then called
  "Slides (PDF)" and `#slideNav` switches between jobs.
- Each job's text is kept in `image.jobText` by job id until the page is
  closed, so ticking another job doesn't lose it. `writeJobs()` sends one
  request per job, and only for jobs without text (or the one showing, to
  write it again).
- `JOB_IMAGE_PROMPT_TEMPLATE` holds Marketing's "Why this role" rules. Pay can
  be one amount, a range, "From" or "Up to", per hour, day, week, month or
  annum, plus or incl. super. With no pay in the ad, the panel shows only the
  location and type of work. Location and pay come from the ad: the website's
  location field is sometimes missing or wrong and its salary field is empty.
- The contact comes from the ad if it has a Fuse email address (the address is
  checked against the ad, never taken from the AI alone), otherwise it's the
  signed-in person (`jobFromAI()`). Ads often give only a first name, so full
  names are required before downloading (`PostImage.fullName()`), and ones
  typed in are remembered by email in localStorage
  (`fuseSocial.consultants`). Never commit consultant names or emails.
- Next for images: single candidates. Photos will come from a SharePoint folder.
- Image icons: each point has a "Change icon" button that opens a grid
  (`setIcon()`, `openIcons()`, choices in `image.icons`); clicking an icon on
  the preview opens the same grid (`PostImage.iconAt()`). `ICONS` holds the 4
  from the template (filled, `d`) and 26 outline ones drawn to match (`s`).
  New ones go there and appear in the picker by themselves.

### Business Card Generator (`business-cards/`)

- No data in the repo: starter names and mobiles must never be committed to this
  public site.
- The details line from the Teams reminder is
  `ID | Name | Job title | Specialisation | Office | Email` (`LINE_ORDER`). The
  fifth part is the starter's location, turned into that office's number
  (`OFFICES`); cards carry office numbers, not mobiles. The reminder's link carries it URL-encoded after `#` to pre-fill the page (it can
  still be pasted in). Keep it in the `#` part, never a `?` query: only the `#`
  part stays in the browser.
- `card-image.js` draws the card on a 1000 x 1000 grid at 2x (`LAYOUT`),
  matching Marketing's Canva card. `card-logo.png` is the dark-text logo;
  `card-back.png` is the burst panel without the industry list, which is
  drawn as text (`INDUSTRIES`).
- "Approve and send" posts `First-Last_Business_Card.png` to the
  `fuse-business-cards` worker (`worker/`), which checks a team passcode and
  passes it to the "Save business card" flow (`FLOW_SPEC.md`). That saves it
  into "Business cards to send" (Marketing Assets), replacing a card with the
  same name after the page asks.
- The file name comes from the reminder's name and isn't editable
  (`fileWho()`); correcting the name on the card doesn't change it. The new
  starter flow builds the same name (full stops removed, spaces to dashes) and
  posts that file, so change both together. Two starters with the same name
  would share a file; the starter flow only takes one saved after their tracker
  item was created. The Employee ID in the details line is not used.
- The flow URL and passcode are worker secrets, never committed.

### Automation checks (`shared/automation-checks.js`)

- Works out which automations look out of date, unfinished or inconsistent
  (old sends, temporary ones still running, long-paused or stale drafts,
  missing register details, contradictory dates, past-FY names, duplicates).
  Every flag is labelled "Might need update"; its colour and group (Check
  first, Tidy up, When there's time) show how urgent. Retired automations
  are never flagged.
- Used by the Automation Finder (a label and reasons on each answer card) and
  the Journey Map (a label on step chips and cards; each stage's automation
  list counts and puts flagged ones first).
- Marking one as checked: the **Checked – looks fine** tick box (Journey Map
  cards, Automation Finder answers) calls `markChecked()`, which goes
  worker `/api/check` → "Mark checked" flow (`automation-finder/CHECK_FLOW_SPEC.md`)
  → writes today's date to **Last Checked** in the register, matched by
  Automation URL. A date typed into the register directly works too. The flag
  is hidden for `LIMITS.recheckDays` (90) days, or until the automation's Date
  Last Modified is after that date. Automations with no link can't be ticked
  (the flow needs the link to find the row).
- Thresholds are in `LIMITS`, word lists in `SENDS` / `SEASONAL`. Change them
  there; both pages pick it up. Automations are matched between pages with
  `keyFor()` (the number at the end of the Herefish URL).

### Automation Journey Map (`journeys/`)

- Stages are assigned by the number at the end of each automation's
  Herefish URL, in `STAGE_IDS`. Families (state/postcode clean-up, bulk
  category tools, Map to New Categories, Top Talent sends) are grouped by
  name in `placeAutomation()`.
- Anything not in `STAGE_IDS` and not matched by a name rule appears in a
  "Not on the map yet" section at the bottom of the page. To place it, add
  its ID to the right stage.
- `ALSO` lists automations shown on both journeys.
- One page, read top to bottom: the Candidate journey, then the Sales contact
  journey (`#cand`, `#sales` jump to them), then "Not on the map yet". Each
  journey is a flowchart, hand-written in `FLOW` (reviewed 29 Oct 2026, paused
  workflows added as recommendations 24 Nov 2026): one person's path, grouped
  by the stage keys in `JOURNEYS`, with decisions, field changes and
  hand-offs to the other journey. Under each stage heading, "All N active
  automations" folds out the stage's list from the register, flagged ones
  first; the search box opens the stages with matches.
- Only Active automations are shown (`state.show`). Paused workflows are left
  off; where one matters it's named in a recommendation instead.
- Recommendations (purple, `--sugg`, a colour used only for them) combine
  notes (`note`: `['Gap' | 'Fix' | 'Check', text]`) and suggested new
  workflows (`sugg`, or a `k:'sugg'` node). "Show recommendations" hides them.
- Tabs removed in Nov 2026 (column view, Flowchart, How they connect, Gaps &
  checks, Might need update) were duplicates of this page; old `#flow`,
  `#conn`, `#flags` and `#checks` links open at the top.
- It keeps the register in localStorage (`automationJourneys.register`) and
  treats it as stale once the latest weekly update has passed. The register's
  scheduled update runs Mondays 6:00 am Philippine time, so the cutoff is
  Monday 7:00 am PHT, set as Sunday 23:00 UTC in `WEEKLY_UPDATE_UTC`. Change
  that if the schedule moves. "Try again" (shown after a failed load)
  always fetches fresh.

## Register (source data)

Active Automation Register 2026.xlsx, SharePoint Marketing site ›
BH Automation (Herefish). Sheets read by the flow: Candidate, Sales Contact,
Placement, Job, Submission (Excel tables `Table1`–`Table5`, in that order).
The Hibernated sheet (about 1,400 hibernated automations, its own columns) is
deliberately not read: it would swamp the AI prompt and the Journey Map.
The flow returns
`{ reply, automations:[{record,name,status,activation,purpose,list,exclusion,days,start,end,timezone,reentry,reentryFrequency,groups,created,modified,url,checked}] }`.
`checked` is the register's **Last Checked** column (date someone last
reviewed it), used by the shared checks to hide a flag for 90 days.

## Testing

Pages call the live worker, so to test locally serve the folder and either
use the real worker from a github.io page, or stub the `/api/ask` response in
the browser (e.g. Playwright `page.route('**/api/ask', ...)`) and set
`localStorage['fuseHub.email']` first. Check the page at 400px width too.

## Commits

Pam commits and pushes with GitHub Desktop. Keep commit messages short and
plain ("Add Automation Journey Map tool").
