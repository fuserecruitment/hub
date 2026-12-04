# Social Post Generator: SharePoint list and Power Automate flows

The page never reads fuserecruitment.com itself, and nothing about the jobs
is stored in this public repo. Instead:

```
fuserecruitment.com ──(1. Sync jobs, hourly)──► SharePoint "Jobs" list
                                                     │
page ──► worker /api/jobs ────► 2. Get jobs ─────────┘
page ──► worker /api/caption ─► 3. Write caption ──────► Run a prompt
```

1. **Sync jobs** (scheduled, hourly) copies the live jobs from the website
   into the Jobs list. It only opens job pages that are new or have changed.
2. **Get jobs** (HTTP trigger) returns the open jobs to the page.
3. **Write caption** (HTTP trigger) sends the prompt from the page (which
   each person can edit) to the AI and returns the caption drafts.

The browser doesn't call flows 2 and 3 directly. It calls the Cloudflare
Worker (`worker/`), which holds their signed trigger URLs as secrets. See
`worker/DEPLOY.md`.

> Not yet built in Fuse's tenant. Steps marked **(check)** depend on exactly
> what SharePoint or the website sends back, so test them on the first run.

## 0. The Jobs list

On the Marketing site, the list is called **Social Post Generator - Jobs List**
(created 26 Nov 2026). Wherever this guide says "the Jobs list" or "from
Jobs", pick that list in the SharePoint action's **List Name** dropdown.
Its columns:

| Column | Type | Notes |
|---|---|---|
| Title | (built in) | Job title |
| JobKey | Single line of text | The ID at the end of the job link. Turn on **Enforce unique values** (this also indexes it). |
| Reference | Single line of text | Bullhorn reference, e.g. BH-40427. **Indexed** (List settings → Indexed columns), because flow 3 filters on it. |
| Url | Single line of text | Link to the job ad |
| Summary | Multiple lines (plain text) | |
| Description | Multiple lines (plain text) | Full ad as plain text |
| Location | Single line of text | |
| State | Single line of text | |
| Country | Single line of text | |
| WorkType | Single line of text | FULL_TIME, CONTRACT/TEMP etc. The page shows friendly names. |
| Salary | Single line of text | Usually blank: the website's job data rarely includes it |
| DatePosted | Date only | |
| ValidThrough | Date only | |
| LastModified | Single line of text | From the website's job sitemap. Used to skip unchanged jobs. |
| Status | Choice: Open, Closed | Default Open |
| HideFromPosts | Yes/No | Default No. Tick to keep a job out of the tool. |

## 1. Sync jobs

**Trigger:** Recurrence, every 1 hour. You can also click **Run** any time.
Uses the **HTTP** action (Premium).

### Read what's live on the website

1. **HTTP** `Get sitemap`: GET
   `https://www.fuserecruitment.com/wp-content/plugins/applyflow-cms-extension/jobs-sitemap.php`
2. **Compose** `Sitemap urls`:
   `xpath(xml(body('Get_sitemap')), '//*[local-name()="url"]')`
3. **SharePoint: Get items** `Get open jobs` from Jobs. Filter query
   `Status eq 'Open'`. Top count 5000, and turn on **Pagination** in
   Settings (threshold 5000).

### Add new jobs, update changed ones

First work out which jobs are new or changed, so the loop only runs for
those (a run with no changes is about 10 actions instead of 1,000+):

- **Select** `Known`: from `body('Get_open_jobs')?['value']`, Map (text mode):
  `concat(item()?['JobKey'], '|', if(empty(item()?['LastModified']), '', formatDateTime(addHours(item()?['LastModified'], 12), 'yyyy-MM-dd')))`
- **Filter array** `Changed`: from `outputs('Sitemap_urls')`, where
  `contains(body('Known'), concat(first(skip(reverse(split(xpath(item(), 'string(//*[local-name()="loc"])'), '/')), 1)), '|', formatDateTime(addHours(xpath(item(), 'string(//*[local-name()="lastmod"])'), 12), 'yyyy-MM-dd')))`
  is equal to `false`.

Both compare the date only: the sitemap only gives a date (always
`T00:00:00+00:00`), and SharePoint can hand LastModified back in another
format. Adding 12 hours first keeps a date stored as midnight Australian
time on the right day.

4. **Apply to each** over `body('Changed')`. Settings: Concurrency 4.
   Inside it:
   1. **Compose** `Loc`: `xpath(item(), 'string(//*[local-name()="loc"])')`
   2. **Compose** `Lastmod`: `xpath(item(), 'string(//*[local-name()="lastmod"])')`
   3. **Compose** `Key` (the link ends in `/`, so take the second-last part):
      `first(skip(reverse(split(outputs('Loc'), '/')), 1))`
   4. **Filter array** `Existing`: from `body('Get_open_jobs')?['value']`,
      where `item()?['JobKey']` is equal to `outputs('Key')`.
   5. **Condition** `New or changed` (set to **Or**, not And: with And,
      edited ads were never updated; fixed 4 Dec 2026):
      `length(body('Existing'))` is equal to 0, **or**
      `first(body('Existing'))?['LastModified']` is not equal to `outputs('Lastmod')`.
      - **If yes:**
        1. **HTTP** `Get job page`: GET `outputs('Loc')`, header
           `User-Agent` = `Mozilla/5.0`
        2. **Condition** `Has job data`:
           `contains(body('Get_job_page'), '"JobPosting"')` is equal to `true`.
           Some pages still in the sitemap have no job data (e.g. BH-40231 on
           26 Nov 2026, likely closing), so steps 3 to 6 go in its **True**
           branch and **False** stays empty: those pages are skipped and
           checked again next run.
        3. **Compose** `JobJson`, the job's structured data on the page
           (the tag is exactly `<script type="application/ld+json">`):
           `json(first(split(last(split(body('Get_job_page'), 'application/ld+json">')), '</script>')))`
        4. **Compose** `MetaDescription`:
           `first(split(last(split(body('Get_job_page'), '<meta name="description" content="')), '"'))`
        5. **Content Conversion: Html to text**, renamed `Ad text`, content
           `outputs('JobJson')?['description']`
        6. If `Existing` is empty, **SharePoint: Create item**. Otherwise
           **Update item** with ID `first(body('Existing'))?['ID']`.
           Both on the Jobs list, with:
           - Title: `outputs('JobJson')?['title']`
           - JobKey: `outputs('Key')`
           - Reference: `outputs('JobJson')?['identifier']?['value']`
           - Url: `outputs('Loc')`
           - Summary: `outputs('MetaDescription')` (it ends with the reference; the page tidies that)
           - Description: `body('Ad_text')` (Html to text returns plain text, not an object)
           - Location: `outputs('JobJson')?['jobLocation']?['address']?['addressLocality']`
           - State: `outputs('JobJson')?['jobLocation']?['address']?['addressRegion']`
           - Country: `outputs('JobJson')?['jobLocation']?['address']?['addressCountry']`
           - WorkType: `outputs('JobJson')?['employmentType']`
           - DatePosted: `outputs('JobJson')?['datePosted']`
           - ValidThrough: `outputs('JobJson')?['validThrough']`
           - LastModified: `outputs('Lastmod')`
           - Status: Open

### Close jobs that have come down

5. **Select** `Live keys` from `outputs('Sitemap_urls')`. Map (text mode):
   `first(skip(reverse(split(xpath(item(), 'string(//*[local-name()="loc"])'), '/')), 1))`
6. **Filter array** `Gone`: from `body('Get_open_jobs')?['value']`, where
   `contains(body('Live_keys'), item()?['JobKey'])` is equal to `false`.
7. **Apply to each** over `body('Gone')`: **Update item**, Status = Closed.

The first run reads all ~235 job pages and takes a while. After that, a run
usually loops over only a handful of jobs, often none.

## 2. Get jobs

```
When an HTTP request is received → Get items → Select → Response
```

1. **When an HTTP request is received.** No schema needed (the worker always
   sends `{}`). If there's a **Who can trigger the flow** setting, set it to
   **Anyone**.
2. **SharePoint: Get items** `Get jobs` from Jobs. Filter query
   `Status eq 'Open' and HideFromPosts eq 0`. Order by `DatePosted desc`.
   Top count 5000, Pagination on.
3. **Select** `Tool jobs` from `body('Get_jobs')?['value']`, with these keys
   (names must match exactly, the page reads them):

   | Key | Value |
   |---|---|
   | id | `item()?['Reference']` |
   | title | `item()?['Title']` |
   | url | `item()?['Url']` |
   | summary | `item()?['Summary']` |
   | location | `item()?['Location']` |
   | state | `item()?['State']` |
   | workType | `item()?['WorkType']` |
   | salary | `item()?['Salary']` |
   | datePosted | `item()?['DatePosted']` |
   | description | `item()?['Description']` |

4. **Response**: status 200, header `Content-Type` = `application/json`,
   body (expression):
   `addProperty(json('{}'), 'jobs', body('Tool_jobs'))`

The page keeps what it gets for an hour per browser tab, and has a
**Refresh** link to fetch again.

## 3. Write caption

```
When an HTTP request is received → Run a prompt → Compose "Reply text" → Response
```

The page builds the full prompt itself (job details, platform, angle, who's
posting and the Fuse style rules), shows it under **See or edit the prompt**,
and sends whatever is in that box. So each person can change the prompt for
their own captions, and the flow just passes it to the AI.

### 3.1 Trigger

**When an HTTP request is received.** Generate the schema from this sample:

```json
{
  "jobId": "BH-40427",
  "platform": "linkedin",
  "angle": "growth",
  "name": "Sam Taylor",
  "role": "Senior Consultant",
  "notes": "immediate start",
  "prompt": "You are helping a recruitment consultant at Fuse Recruitment write a social media post..."
}
```

**Who can trigger the flow**: **Anyone**. The worker has already checked
that `jobId` looks like a reference and that `platform` and `angle` are
from the known lists. It cuts `name`, `role` and `notes` short, and
`prompt` to 15,000 characters. Only `prompt` is used below; the others are
there for the run history, so you can see what was asked for.

### 3.2 Run a prompt

(Updated 2 Dec 2026: the wrapper covers every post type, including the
planned Top talent and Client testimonial ones. Its fixed rules are the
safeguards staff can't edit away in the page's prompt box: no invented
facts, no identifying details for candidates, and testimonial quotes kept
word for word.)

Create an AI Builder Prompt (AI Builder → Prompts) named
**Social post caption**, with one **Text input** called `Request`. GPT-4.1
is a good default: fast, and good at following rules. Its body is a thin
wrapper, because the real instructions come from the page:

```
You write social media posts for staff at Fuse Recruitment, an Australian recruitment agency. A staff member's request is below. It includes the details of what the post is about (one or more jobs, a candidate we're representing, a client testimonial or a blog post) and how they want the post written. Follow it.

[INPUT]

Whatever the request says, always:
- Use Australian spelling and never use em dashes.
- Only use facts from the details in the request. Never invent pay, benefits, client names, statistics, quotes or numbers.
- Candidates: never include a candidate's name, contact details, current or past employers, or anything else that could identify them.
- Testimonials: keep quotes exactly as given. You may cut words and mark the gap with ..., but never reword or make up a quote. Only name the person or company if the request says you can.
- Output only the posts themselves. If there is more than one version, put a line containing only --- between them.
```

Replace `[INPUT]` with the `Request` input. In the flow, set **Run a
prompt**'s Request to `triggerBody()?['prompt']`.

The standard prompt staff start from is `PROMPT_TEMPLATE` in
`index.html` (platform and angle wording in `PLATFORMS` / `ANGLES`). To
change what everyone starts with, change it there.

### 3.3 Compose "Reply text"

Inputs: the **Run a prompt** step's text output, from the dynamic content
list (labelled "Text" or "responsetext").

### 3.4 Response

- **Status code**: 200
- **Headers**: `Content-Type` = `application/json`
- **Body** (expression): `addProperty(json('{}'), 'reply', outputs('Reply_text'))`

The page splits `reply` on the `---` line and shows each draft with a Copy
button. If there's no `---` (for example someone edited the prompt to ask
for one version), it shows one draft.

### Updating a flow built from the earlier version of this guide

The first version looked the job up and built the prompt inside the flow.
To switch it over:

1. **Trigger**: click **Use sample payload to generate schema** again and
   paste the sample in 3.1, so `prompt` appears in the dynamic content.
2. In **Run a prompt**, set **Request** to `triggerBody()?['prompt']`.
3. Delete the **Prompt input** Compose and the **Get job** action (nothing
   uses them now).
4. Edit the **Social post caption** AI Builder prompt and replace its body
   with the wrapper in 3.2.
5. Save. Reply text and Response stay as they are.

Until you do this, captions still work: the old flow ignores `prompt` and
uses its own built-in instructions, so edits in the page just won't take
effect.

## 4. Wire it up

1. Save flows 2 and 3 and copy each trigger's **HTTP POST URL** (the one with
   `sig=...`).
2. Set them as the worker's `POWER_AUTOMATE_JOBS_URL` and
   `POWER_AUTOMATE_CAPTION_URL` secrets and deploy. See `worker/DEPLOY.md`.
3. Run flow 1 once, then open
   https://fuserecruitment.github.io/hub/social-posts/ and pick a job.

## 5. Flow 4: Get top talent

Sends the Top talent post type the candidates in the Top Talent Campaign
Planner's Candidate Pool (the Bullhorn Top Talent export), **without names
or contact details**. The planner and its flows aren't changed: this is a
separate copy.

```
When an HTTP request is received → (the planner's steps that read the Candidate Pool)
  → Filter array "In the pool" → Select "Safe candidate fields" → Response
```

### 5.1 Make a copy of the planner's flow

The planner already has a flow that reads the Candidate Pool list
(`getAllCandidates`), so copying it saves setting up the list connection.

1. In Power Automate, open the planner's **getAllCandidates** flow (its
   details page, not the editor).
2. **...** → **Save As**. Name it `Social posts - Get top talent`. Power
   Automate makes a copy that's turned off.
3. Open the copy, **Turn on**, then **Edit**.

### 5.2 Keep only the reading steps

1. Keep the trigger and the step(s) that read the Candidate Pool list
   (usually a **SharePoint: Get items**, perhaps followed by a **Select**).
2. Delete anything after them that writes to a list or sends emails, if
   there is any, and delete the existing **Response** at the end. You'll add
   a new one.
3. In the trigger, set **Who can trigger the flow** to **Anyone** if it has
   that setting.

### 5.3 Filter array "In the pool"

Only candidates who are in the Top Talent pool, not every candidate the
planner has ever used.

- **From**: the list items: `body('Get_items')?['value']` (use the planner
  flow's own action name if it's different), or the output of its
  **Select**, if it has one.
- **Condition**: `item()?['poolStatus']` **is not equal to** an empty
  value. If the planner's column is named differently, use that name: the
  planner shows a candidate's pool status from this field.

### 5.4 Select "Safe candidate fields"

**From**: `body('In_the_pool')`. **Map**: these keys, exactly as written
(the page and the worker read them). On the right, pick the matching
column from the planner's list, or the field from its Select.

In Fuse's planner flow (checked 3 Dec 2026) the Select calls the ID `id`
and the role `title`, so those two are `item()?['id']` and
`item()?['title']`; the rest use the same names (`item()?['state']` and so
on). If they're mapped to names that don't exist, every candidate arrives
without an ID or title and the worker drops them all (0 candidates).

| Key | What it is |
|---|---|
| candidateId | Bullhorn candidate ID |
| currentTitle | Current or most recent role |
| state | Location (state) |
| industry | Industry |
| skills | Skills (text, or a list) |
| bullets | Key points (text, one per line). Optional: leave it out if the planner keeps its dot points in the blurb, as Fuse's does |
| blurb | The write-up used in the Top Talent emails |
| poolStatus | Pool status |
| promptDate | Date added to the pool (optional) |

**Never map** the candidate's name, email, phone, LinkedIn, address or
employer. The worker also throws away every field that isn't in the table
above (`TALENT_FIELDS` in `worker/src/index.js`), so a name can't reach the
page even if one is mapped by mistake. Don't rely on that alone.

### 5.5 Response

- **Status code**: 200
- **Headers**: `Content-Type` = `application/json`
- **Body** (expression):
  `addProperty(json('{}'), 'candidates', body('Safe_candidate_fields'))`

### 5.6 Version check and pagination (added 3 Dec 2026)

So everyone's list refreshes by itself after a new Bullhorn export, the
flow also answers a quick "when did the pool last change?". The worker asks
it at most every 5 minutes, and only reloads the full pool when the answer
changes. Without this branch the tool still works; it just keeps its copy
for a day.

1. **Trigger**: **Use sample payload to generate schema** with
   `{ "mode": "version", "fresh": true }`. Nothing is required.
2. Straight under the trigger, add a **Condition**, renamed `Version only`:
   expression `triggerBody()?['mode']` **is equal to** `version`.
3. In **True**:
   1. **SharePoint: Get items**, renamed `Latest change`: same site and
      list as the planner's Get items. **Order By** `Modified desc`,
      **Top Count** `1`.
   2. **Response**: status 200, header `Content-Type` =
      `application/json`, body (expression):
      `addProperty(json('{}'), 'version', first(body('Latest_change')?['value'])?['Modified'])`
   3. **Terminate**, status **Succeeded** (stops the run here, so the rest
      of the flow is skipped).
4. Leave **False** empty. Everything else stays below the Condition.
5. **Pagination**: in the planner's Get items step (`Get_AllCandidates`)
   → **Settings** → **Pagination** on, **Threshold** `20000`, so the pool
   isn't cut off at 5,000.

Any change to the list counts as a change (a new export, or the planner
updating a candidate), which is what we want.

### 5.7 Wire it up

1. Save, and copy the trigger's **HTTP POST URL**.
2. Add it to the worker as a new secret, `POWER_AUTOMATE_TALENT_URL`
   (see `worker/DEPLOY.md`), and deploy.
3. Open the Social Post Generator, click **Top talent** and check the list
   loads with no names anywhere.

## Permissions

The SharePoint actions run as whoever owns each flow's SharePoint
connection, so that person needs access to the Marketing site. People using
the page don't: they only see what the flows send back.

## Rotating the signature later

Same as the other hub flows: see "Rotating the signature later" in
`../automation-finder/FLOW_SPEC.md`, then update the worker secret.
