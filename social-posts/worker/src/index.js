/* Cloudflare Worker: proxies the Social Post Generator to its Power Automate
   flows, the same way bullhorn-automation-finder does for the Automation
   Finder. It keeps each flow's signed HTTP-trigger URL (with its sig= token)
   out of the public GitHub Pages frontend.

   Routes:
     /api/jobs     The live jobs from the SharePoint Jobs list
                   -> POWER_AUTOMATE_JOBS_URL    (../FLOW_SPEC.md, flow 2)
     /api/caption  AI caption drafts for the prompt the page sends
                   -> POWER_AUTOMATE_CAPTION_URL (../FLOW_SPEC.md, flow 3)
     /api/blogs    Blog posts, read straight from the public feed on
                   fuserecruitment.com (no flow or secret needed), 30 at a
                   time: { "page": 1 } is the newest 30, { "page": 2 } the
                   next 30, and so on. Each batch is kept for an hour.
     /api/talent   Top talent candidates from the planner's Candidate Pool
                   list, without names or contact details
                   -> POWER_AUTOMATE_TALENT_URL  (../FLOW_SPEC.md, flow 4)

   Set the flow URLs as secrets (never commit them):
     wrangler secret put POWER_AUTOMATE_JOBS_URL
     wrangler secret put POWER_AUTOMATE_CAPTION_URL
     wrangler secret put POWER_AUTOMATE_TALENT_URL

   See ./DEPLOY.md for the full setup. */

const ALLOWED_ORIGIN = 'https://fuserecruitment.github.io';

const ROUTES = {
  '/api/jobs': 'POWER_AUTOMATE_JOBS_URL',
  '/api/caption': 'POWER_AUTOMATE_CAPTION_URL',
  '/api/talent': 'POWER_AUTOMATE_TALENT_URL',
};

/* Top talent: the only fields passed on to the page, whatever the flow
   sends. Names, emails, phone numbers and employers are never in this list,
   so they can't reach the browser even if the flow sends them by mistake. */
const TALENT_FIELDS = ['candidateId', 'currentTitle', 'state', 'industry', 'skills', 'bullets', 'blurb', 'poolStatus', 'promptDate'];
const TALENT_TEXT_CHARS = 4000;
/* Caching the pool. The worker keeps one copy, shared by everyone, and the
   flow can answer a quick "when did the pool last change?" ({ "mode":
   "version" } -> { "version": "<latest Modified date>" }). The worker asks
   that at most every TALENT_VERSION_MS, and only fetches the full pool again
   when the answer changes (e.g. after a new Bullhorn export is imported).
   If the flow can't answer the version question yet, the copy is simply
   kept for TALENT_CACHE_MS. The page's Refresh link sends { "fresh": true }
   to skip the copy. (Kept in the worker's memory, so Cloudflare can drop it
   sooner when it restarts the worker; that just means one extra flow run.) */
const TALENT_CACHE_MS = 24 * 60 * 60 * 1000;
const TALENT_VERSION_MS = 5 * 60 * 1000;
/* If the flow can't answer the version question, asking it runs the whole
   (slow) flow, so wait this long before trying again. */
const TALENT_NO_VERSION_MS = 6 * 60 * 60 * 1000;
let talentCache = { at: 0, body: null, version: null };
let talentVersion = { checkAfter: 0, value: null };

/* Must match the platform and angle keys in ../index.html. */
const PLATFORMS = ['linkedin', 'instagram', 'facebook'];
const ANGLES = ['straight', 'growth', 'culture', 'urgent'];
const JOB_ID = /^BH-\d{1,10}$/;
const MAX_PROMPT_CHARS = 15000;
const MAX_BODY_BYTES = 20000;

/* Blog feed: WordPress shows 5 posts per feed page. The page asks for
   batches: batch 1 is feed pages 1 to 6 (the newest 30 posts), batch 2 is
   pages 7 to 12, and so on, so all ~420 posts can be reached without
   reading the whole feed at once (Cloudflare's free plan allows about 50
   requests per visit). */
const FEED_URL = 'https://www.fuserecruitment.com/feed/';
const FEED_PAGES_PER_BATCH = 6;     // 6 pages x 5 posts = 30 posts a batch
const MAX_BLOG_BATCH = 40;          // enough for 1,200 posts
const BLOG_TEXT_CHARS = 9000;       // most of each post's text to pass on
const BLOG_CACHE_MS = 60 * 60 * 1000;
const blogCache = new Map();        // batch number -> { at, body }

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders() },
  });
}

function shortText(value, max) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

/* Only pass a caption request on if it has a known platform and angle, and
   (for jobs) a real job reference, and rebuild the body so nothing else gets
   through. `prompt` is the (possibly edited) prompt from the page's
   "See or edit the prompt" box, kept to MAX_PROMPT_CHARS. Blog posts have no
   job reference, so they must send a prompt. */
function captionBody(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (!data || typeof data !== 'object') return null;
  const jobId = String(data.jobId || '').trim().toUpperCase();
  const platform = String(data.platform || '').trim();
  const angle = String(data.angle || '').trim();
  const prompt = String(data.prompt || '').trim().slice(0, MAX_PROMPT_CHARS);
  if (jobId && !JOB_ID.test(jobId)) return null;
  if (!jobId && !prompt) return null;
  if (!PLATFORMS.includes(platform) || !ANGLES.includes(angle)) return null;
  return JSON.stringify({
    jobId,
    platform,
    angle,
    name: shortText(data.name, 80),
    role: shortText(data.role, 80),
    notes: shortText(data.notes, 300),
    prompt,
  });
}

/* ---------- Blog feed ---------- */

function decodeEntities(s) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '...', ndash: '-', mdash: '-', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"' };
  return String(s || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in named ? named[n.toLowerCase()] : m));
}

function stripCdata(s) {
  return String(s || '').replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '');
}

function htmlToText(s) {
  return decodeEntities(String(s || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/(p|div|h[1-6]|li|ul|ol|blockquote)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ''))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .split('\n').map(l => l.trim()).join('\n')
    .trim();
}

function tag(item, name) {
  const m = item.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>'));
  return m ? stripCdata(m[1]) : '';
}

function parseFeed(xml) {
  return (xml.match(/<item>[\s\S]*?<\/item>/g) || []).map(item => {
    const url = tag(item, 'link').trim();
    const published = new Date(tag(item, 'pubDate'));
    // The feed's author is the website account, often an email address
    // (e.g. the marketing inbox). Only pass on real names.
    const author = htmlToText(tag(item, 'dc:creator'));
    return {
      id: tag(item, 'guid').trim() || url,
      title: htmlToText(tag(item, 'title')),
      url,
      date: isNaN(published) ? '' : published.toISOString().slice(0, 10),
      categories: (item.match(/<category>[\s\S]*?<\/category>/g) || []).map(c => htmlToText(stripCdata(c.replace(/<\/?category>/g, '')))),
      author: author.includes('@') ? '' : author,
      summary: htmlToText(tag(item, 'description')).replace(/\s*The post .* appeared first on .*$/s, '').trim(),
      text: htmlToText(tag(item, 'content:encoded')).slice(0, BLOG_TEXT_CHARS),
    };
  }).filter(b => b.title && b.url);
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* Reads one feed page. Returns its posts, [] past the last page, or null
   if the feed couldn't be read. The website turns some requests away when
   several arrive together from Cloudflare, so a failed page is tried again
   (up to 3 times, with a short pause). */
async function feedPage(page) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(page === 1 ? FEED_URL : FEED_URL + '?paged=' + page, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Fuse Hub social post generator)', 'Accept': 'application/rss+xml, application/xml, text/xml' },
      });
      if (res.status === 404) return [];
      if (res.ok) {
        const posts = parseFeed(await res.text());
        if (posts.length) return posts;
      }
    } catch {}
    if (attempt < 3) await sleep(600 * attempt);
  }
  return null;
}

async function blogsResponse(requestText) {
  let ask = {};
  try { ask = JSON.parse(requestText || '{}') || {}; } catch {}
  const batch = Math.min(Math.max(parseInt(ask.page, 10) || 1, 1), MAX_BLOG_BATCH);

  const cached = blogCache.get(batch);
  if (cached && Date.now() - cached.at < BLOG_CACHE_MS) {
    return new Response(cached.body, { headers: { 'Content-Type': 'application/json', ...corsHeaders() } });
  }

  // Read the batch's feed pages one after another (the website turns away
  // bursts of requests). If a page still fails after its retries, give up on
  // the whole batch rather than save a short one; the page can try again.
  const first = (batch - 1) * FEED_PAGES_PER_BATCH + 1;
  const blogs = [];
  const seen = new Set();
  let more = true;
  for (let i = 0; i < FEED_PAGES_PER_BATCH; i++) {
    const posts = await feedPage(first + i);
    if (posts === null) return json({ error: 'Failed to read the blog feed. Try again in a minute.' }, 502);
    if (!posts.length) { more = false; break; }         // past the last page
    for (const b of posts) {
      if (!seen.has(b.id)) { seen.add(b.id); blogs.push(b); }
    }
    if (posts.length < 5) { more = false; break; }      // a short page is the last one
  }
  if (batch >= MAX_BLOG_BATCH) more = false;

  const body = JSON.stringify({ fetchedAt: new Date().toISOString(), page: batch, more, blogs });
  blogCache.set(batch, { at: Date.now(), body });
  return new Response(body, { headers: { 'Content-Type': 'application/json', ...corsHeaders() } });
}

function jsonWithCors(body) {
  return new Response(body, { headers: { 'Content-Type': 'application/json', ...corsHeaders() } });
}

/* Asks the flow when the pool last changed, at most every TALENT_VERSION_MS.
   Returns null if the flow can't say (no version branch yet, or an error). */
async function poolVersion(env, fresh) {
  // Refresh re-asks, unless we already know the flow can't answer.
  if (Date.now() < talentVersion.checkAfter && (!fresh || talentVersion.value === null)) return talentVersion.value;
  let value = null;
  try {
    const res = await fetch(env.POWER_AUTOMATE_TALENT_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'version' }),
    });
    if (res.ok) {
      const data = JSON.parse(await res.text());
      if (data && !Array.isArray(data) && data.version) value = String(data.version).slice(0, 60);
    }
  } catch {}
  talentVersion = { checkAfter: Date.now() + (value ? TALENT_VERSION_MS : TALENT_NO_VERSION_MS), value };
  return value;
}

/* /api/talent. The page sends {} for the pool, { "mode": "version" } to ask
   whether its saved copy is still current, or { "fresh": true } (Refresh). */
async function talentResponse(requestText, env) {
  let ask = {};
  try { ask = JSON.parse(requestText || '{}') || {}; } catch {}
  const fresh = ask.fresh === true;
  const version = await poolVersion(env, fresh);
  if (ask.mode === 'version') return json({ version });

  const cacheOk = talentCache.body && Date.now() - talentCache.at < TALENT_CACHE_MS &&
    (version === null || talentCache.version === version);
  if (!fresh && cacheOk) return jsonWithCors(talentCache.body);

  let flowResponse;
  try {
    flowResponse = await fetch(env.POWER_AUTOMATE_TALENT_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    });
  } catch {
    return json({ error: 'Failed to reach the Power Automate flow' }, 502);
  }
  if (!flowResponse.ok) return json({ error: 'Flow returned ' + flowResponse.status }, 502);
  const body = talentBody(await flowResponse.text(), version);
  if (!body) return json({ error: 'The top talent flow sent something unexpected' }, 502);
  talentCache = { at: Date.now(), body, version };
  return jsonWithCors(body);
}

/* Keeps only TALENT_FIELDS from each candidate the flow sends. */
function talentBody(text, version) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  const list = Array.isArray(data) ? data : (data && Array.isArray(data.candidates) ? data.candidates : null);
  if (!list) return null;
  const candidates = list.map(c => {
    const out = {};
    for (const k of TALENT_FIELDS) {
      const v = c && c[k];
      if (v === null || v === undefined || v === '') continue;
      out[k] = Array.isArray(v) ? v.map(x => String(x).slice(0, 300)).slice(0, 20) : String(v).slice(0, TALENT_TEXT_CHARS);
    }
    return out;
  }).filter(c => c.candidateId && c.currentTitle);
  return JSON.stringify({ version: version || null, candidates });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);
    if (url.pathname === '/api/blogs' && request.method === 'POST') {
      let ask = '';
      try { ask = (await request.text()).slice(0, 200); } catch {}
      return blogsResponse(ask);
    }

    const secret = ROUTES[url.pathname];
    if (!secret || request.method !== 'POST') {
      return json({ error: 'Not found' }, 404);
    }
    if (!env[secret]) {
      return json({ error: 'Worker is missing the ' + secret + ' secret' }, 500);
    }

    let body;
    try {
      body = await request.text();
    } catch {
      return json({ error: 'Invalid request body' }, 400);
    }
    if (body.length > MAX_BODY_BYTES) {
      return json({ error: 'Request is too large' }, 413);
    }

    if (url.pathname === '/api/talent') {
      return talentResponse(body, env);
    }

    if (url.pathname === '/api/caption') {
      body = captionBody(body);
      if (!body) return json({ error: 'Expected a platform, an angle, and a job reference or a prompt' }, 400);
    } else {
      body = '{}';
    }

    let flowResponse;
    try {
      flowResponse = await fetch(env[secret], {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
    } catch {
      return json({ error: 'Failed to reach the Power Automate flow' }, 502);
    }
    if (!flowResponse.ok) {
      return json({ error: 'Flow returned ' + flowResponse.status }, 502);
    }

    // Pass the flow's response straight through: /api/jobs returns
    // { "jobs": [...] } and /api/caption returns { "reply": "..." }
    // per ../FLOW_SPEC.md. (/api/talent is handled by talentResponse above.)
    const data = await flowResponse.text();
    return new Response(data, {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders() },
    });
  },
};
