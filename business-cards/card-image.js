/* Draws the Fuse digital business card (front and back on concrete blue) on a
   canvas. Used by the Business Card Generator (index.html). Positions match
   Marketing's Canva card, on a 1000 x 1000 grid drawn at twice that size.
   When the design changes, update LAYOUT.

   card-logo.png is the dark-text logo. card-back.png is the burst panel from
   the back of the card, without the industry list (drawn here as text). */
window.CardImage = (function () {
const NAVY = '#151A36', INK = '#0B0B0B', WHITE = '#FFFFFF', CONCRETE = '#A2C8D8';
const FONT = '"Work Sans"';
const SIZE = 1000, SCALE = 2;
const LAYOUT = {
  front: { x: 100, y: 75, w: 800, h: 408 },
  back:  { x: 101, y: 514, w: 799, h: 407 },
  radius: 18,
  logo: { x: 657, y: 111, w: 210, h: 122 },
  left: 149.5,
  name:  { y: 234, size: 31.5, weight: 600, max: 495, color: NAVY },
  title: { y: 272, size: 28,   weight: 400, max: 700, color: INK },
  spec:  { y: 314, size: 24,   weight: 400, max: 700, color: INK },
  phone: { y: 373, size: 24,   weight: 400, max: 700, color: INK },
  email: { y: 406, size: 24,   weight: 400, max: 700, color: INK, underline: true },
  web:   { y: 439, size: 24,   weight: 400, max: 700, color: INK },
  list:  { x: 720.5, y: 594, gap: 43.7, size: 25 },
};
const WEBSITE = 'fuserecruitment.com';
const INDUSTRIES = ['Insurance', 'Financial Services', 'Government', 'Manufacturing', 'Infrastructure', 'Renewable Energy', 'Technology'];

const load = src => new Promise(done => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => done(null);
  img.src = src;
});
let logo = null, back = null;
const ready = Promise.all([
  load('card-logo.png').then(i => { logo = i; }),
  load('card-back.png').then(i => { back = i; }),
  document.fonts.load(`600 32px ${FONT}`), document.fonts.load(`400 27px ${FONT}`),
]).catch(() => {});

const measure = document.createElement('canvas').getContext('2d');
function setFont(ctx, s) { ctx.font = `${s.weight} ${s.size}px ${FONT}, sans-serif`; }

/* Which lines are too wide for the card: ['name', 'title', ...]. */
function tooWide(d) {
  return ['name', 'title', 'spec', 'email'].filter(key => {
    setFont(measure, LAYOUT[key]);
    return measure.measureText(d[key] || '').width > LAYOUT[key].max;
  });
}

function rounded(ctx, box, r) {
  ctx.beginPath();
  ctx.moveTo(box.x + r, box.y);
  ctx.arcTo(box.x + box.w, box.y, box.x + box.w, box.y + box.h, r);
  ctx.arcTo(box.x + box.w, box.y + box.h, box.x, box.y + box.h, r);
  ctx.arcTo(box.x, box.y + box.h, box.x, box.y, r);
  ctx.arcTo(box.x, box.y, box.x + box.w, box.y, r);
  ctx.closePath();
}

function line(ctx, text, s) {
  if (!text) return;
  setFont(ctx, s);
  ctx.fillStyle = s.color;
  ctx.fillText(text, LAYOUT.left, s.y);
  if (s.underline) ctx.fillRect(LAYOUT.left, s.y + 4, ctx.measureText(text).width, 1.6);
}

function draw(canvas, d) {
  canvas.width = canvas.height = SIZE * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = CONCRETE;
  ctx.fillRect(0, 0, SIZE, SIZE);

  rounded(ctx, LAYOUT.front, LAYOUT.radius);
  ctx.fillStyle = WHITE;
  ctx.fill();
  if (logo) ctx.drawImage(logo, LAYOUT.logo.x, LAYOUT.logo.y, LAYOUT.logo.w, LAYOUT.logo.h);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  line(ctx, d.name, LAYOUT.name);
  line(ctx, d.title, LAYOUT.title);
  line(ctx, d.spec, LAYOUT.spec);
  /* Without a specialisation line the contact block moves up to close the gap. */
  const up = d.spec ? 0 : 30;
  line(ctx, d.phone, { ...LAYOUT.phone, y: LAYOUT.phone.y - up });
  line(ctx, d.email, { ...LAYOUT.email, y: LAYOUT.email.y - up });
  line(ctx, WEBSITE, { ...LAYOUT.web, y: LAYOUT.web.y - up });

  ctx.save();
  rounded(ctx, LAYOUT.back, LAYOUT.radius);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.clip();
  if (back) ctx.drawImage(back, LAYOUT.back.x, LAYOUT.back.y, LAYOUT.back.w, LAYOUT.back.h);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = WHITE;
  setFont(ctx, { weight: 400, size: LAYOUT.list.size });
  INDUSTRIES.forEach((name, i) => ctx.fillText(name, LAYOUT.list.x, LAYOUT.list.y + i * LAYOUT.list.gap));
}

return { ready, draw, tooWide, loaded: () => Boolean(logo && back) };
})();
