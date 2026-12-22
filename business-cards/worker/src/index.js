/* Sits between the Business Card Generator (on GitHub Pages) and the "Save
   business card" flow. It holds the flow's signed trigger URL and the team
   passcode as secrets, so neither is ever in this public repo, and passes on
   nothing but a well-formed card. See ../DEPLOY.md.

   Secrets: POWER_AUTOMATE_CARD_URL, CARD_PASSCODE. */
const ALLOWED_ORIGIN = 'https://fuserecruitment.github.io';
const MAX_BODY_BYTES = 4000000;
const NAME_PART = /^[^"*:<>?\/\\|#%_.\x00-\x1f]{1,100}$/;
/* Every PNG file starts with these characters once encoded. */
const PNG = /^iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/;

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

/* The file name must be <name>_Business_Card.png, with no underscore in the
   name. The flow replaces files starting `<name>_`, so it can only ever match
   that one person's card. */
function cardFrom(data) {
  const fileName = String(data.fileName || '');
  const image = String(data.image || '');
  const end = '_Business_Card.png';
  const name = fileName.slice(0, -end.length);
  if (!fileName.endsWith(end) || !NAME_PART.test(name) || !PNG.test(image)) return null;
  /* The flow puts `empId` inside quotes in its search (the field keeps its
     first name), so an apostrophe, as in O'Brien, has to be doubled. */
  return { empId: name.replace(/'/g, "''"), fileName, image, overwrite: data.overwrite === true };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders() });
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/api/save') {
      return json({ error: 'Not found.' }, 404);
    }
    if (!env.POWER_AUTOMATE_CARD_URL || !env.CARD_PASSCODE) {
      return json({ error: 'The save service isn\'t set up yet.' }, 500);
    }

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return json({ error: 'That card is too large.' }, 413);
    let data;
    try { data = JSON.parse(text); } catch { data = null; }
    if (!data || typeof data !== 'object') return json({ error: 'That request wasn\'t understood.' }, 400);
    if (data.passcode !== env.CARD_PASSCODE) return json({ error: 'Wrong passcode.' }, 401);
    const card = cardFrom(data);
    if (!card) return json({ error: 'The card details weren\'t accepted. Check the name.' }, 400);

    let answer;
    try {
      const response = await fetch(env.POWER_AUTOMATE_CARD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(card),
      });
      if (!response.ok) return json({ error: `The flow couldn't save the card (error ${response.status}).` }, 502);
      answer = await response.json();
    } catch {
      return json({ error: 'The flow didn\'t answer. Check the folder before trying again.' }, 502);
    }
    if (!['saved', 'exists'].includes(answer && answer.status)) {
      return json({ error: 'The flow gave an answer the page doesn\'t understand.' }, 502);
    }
    return json({ status: answer.status });
  },
};
