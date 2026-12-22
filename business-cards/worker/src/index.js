/* Sits between the Business Card Generator (on GitHub Pages) and the "Save
   business card" flow. It holds the flow's signed trigger URL and the team
   passcode as secrets, so neither is ever in this public repo, and passes on
   nothing but a well-formed card. See ../DEPLOY.md.

   Secrets: POWER_AUTOMATE_CARD_URL, CARD_PASSCODE. */
const ALLOWED_ORIGIN = 'https://fuserecruitment.github.io';
const MAX_BODY_BYTES = 4000000;
const EMPLOYEE_ID = /^[A-Za-z0-9-]{1,20}$/;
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

/* The file name must be <ID>_<name>_Business_Card.png. Both flows find a
   person's card by the ID at the front, and replacing deletes what they find. */
function cardFrom(data) {
  const empId = String(data.empId || '');
  const fileName = String(data.fileName || '');
  const image = String(data.image || '');
  const start = `${empId}_`, end = '_Business_Card.png';
  if (!EMPLOYEE_ID.test(empId) || !fileName.startsWith(start) || !fileName.endsWith(end)) return null;
  if (!NAME_PART.test(fileName.slice(start.length, -end.length))) return null;
  if (!PNG.test(image)) return null;
  return { empId, fileName, image, overwrite: data.overwrite === true };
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
    if (!card) return json({ error: 'The card details weren\'t accepted. Check the name and Employee ID.' }, 400);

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
