/* Draws Fuse's social images (1080 x 1350) on a canvas, for the Social Post
   Generator (index.html). Five designs, all rebuilt from Marketing's files
   (Dec 2026), with sizes and positions measured from them:
     tips     heading and four points with icons (LAYOUT)
     stats    four numbers, optional partner logo (STATS)
     percent  one big percentage with a bar (PERCENT)
     quote    a quote with one key word highlighted (QUOTE)
     job      one job: pay, place and four reasons to apply (JOB)
   The last four come in the colours in THEMES. When a design changes, update
   its numbers here.

   To add an icon: give it a key, a label for the picker, its SVG path scaled
   to 100 wide, and its height at that size (h). Use d for filled shapes (the
   four from the template) or s for outlines, drawn STROKE wide. */
window.PostImage = (function () {
/* Path helpers for the outline icons. */
const STROKE = 3.1;
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const rect = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const star = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI * (i / 5 - 0.5), q = i % 2 ? r * 0.45 : r;
  return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
}).join('L') + 'Z';

const ICONS = {
  people: { label: 'People search', h: 86.0, d: 'M48.9 53.2C36.2 53.2 25.9 42.9 25.9 30.2C25.9 17.5 36.2 7.2 48.9 7.2C61.6 7.2 71.9 17.5 71.9 30.2C71.9 42.9 61.6 53.2 48.9 53.2ZM48.9 10.1C37.8 10.1 28.8 19.1 28.8 30.2C28.8 41.3 37.8 50.3 48.9 50.3C60 50.3 69 41.3 69 30.2C69 19.1 60 10.1 48.9 10.1ZM48.9 60.4C32.2 60.4 18.7 46.9 18.7 30.2C18.7 13.6 32.2 0 48.9 0C65.6 0 79.1 13.6 79.1 30.2C79.1 46.9 65.6 60.4 48.9 60.4ZM48.9 2.9C33.8 2.9 21.5 15.1 21.5 30.2C21.5 45.3 33.8 57.6 48.9 57.6C64 57.6 76.2 45.3 76.2 30.2C76.3 15.1 64 2.9 48.9 2.9ZM69.6 61.8C69.2 61.8 68.9 61.7 68.6 61.4L62.9 55.8C62.4 55.2 62.4 54.3 62.9 53.7C63.5 53.2 64.4 53.2 65 53.7L70.6 59.4C71.2 59.9 71.2 60.8 70.6 61.4C70.3 61.7 70 61.8 69.6 61.8ZM74.9 57.7C74.6 57.7 74.2 57.5 73.9 57.2L68.6 51.9C68 51.4 68 50.5 68.6 49.9C69.1 49.3 70 49.3 70.6 49.9L76 55.2C76.5 55.8 76.5 56.7 76 57.3C75.7 57.5 75.3 57.7 74.9 57.7ZM92.5 86C90.5 86 88.6 85.2 87.2 83.8L69.7 66.3C69 65.6 68.6 64.6 68.6 63.5C68.6 62.4 69 61.4 69.7 60.7L74.2 56.2C75.8 54.7 78.2 54.6 79.8 56.1L97.6 73.1C99.1 74.5 100 76.3 100 78.4C100 80.4 99.2 82.4 97.8 83.8C96.4 85.2 94.5 86 92.5 86ZM77 57.9C76.7 57.9 76.5 58 76.2 58.2L71.7 62.7C71.5 62.9 71.4 63.2 71.4 63.5C71.4 63.8 71.5 64.1 71.7 64.3L89.2 81.8C91 83.6 93.9 83.6 95.7 81.8C96.6 80.9 97.1 79.7 97.1 78.4C97 77.2 96.5 76 95.6 75.1L77.8 58.2C77.6 58 77.3 57.9 77 57.9ZM48.9 36.7C42.7 36.7 37.7 31.7 37.7 25.5C37.7 19.3 42.7 14.3 48.9 14.3C55.1 14.3 60.1 19.3 60.1 25.5C60.1 31.7 55.1 36.7 48.9 36.7ZM48.9 17.2C44.3 17.2 40.5 20.9 40.5 25.5C40.5 30.1 44.3 33.9 48.9 33.9C53.5 33.9 57.2 30.1 57.2 25.5C57.2 20.9 53.5 17.2 48.9 17.2ZM65.1 45.9C64.4 45.9 63.8 45.4 63.7 44.7C63.2 41.7 58.6 40.5 56.9 40.2C55.8 41.2 53.3 43 48.9 43C48.1 43 47.5 42.4 47.5 41.6C47.5 40.8 48.1 40.1 48.9 40.1C53.4 40.1 55.1 37.9 55.2 37.8C55.5 37.3 56 37.1 56.5 37.2C56.9 37.2 65.5 38.3 66.5 44.2C66.6 45 66.1 45.7 65.3 45.8C65.3 45.9 65.2 45.9 65.1 45.9ZM32.7 45.9C32.6 45.9 32.6 45.9 32.5 45.9C31.7 45.7 31.2 45 31.3 44.2C32.3 38.3 40.9 37.3 41.3 37.2C41.8 37.1 42.3 37.4 42.6 37.8C42.7 37.9 44.4 40.1 48.9 40.1C49.7 40.1 50.3 40.8 50.3 41.6C50.3 42.4 49.7 43 48.9 43C44.5 43 42 41.2 40.9 40.2C39.1 40.5 34.6 41.7 34.1 44.7C34 45.4 33.4 45.9 32.7 45.9ZM82.4 31.1C80.3 31.1 78.3 30.5 76.7 29.2C76.1 28.8 76 27.9 76.5 27.2C76.9 26.6 77.8 26.5 78.5 27C79.6 27.8 80.9 28.3 82.3 28.3C85.8 28.3 88.7 25.4 88.7 21.9C88.7 18.4 85.8 15.6 82.3 15.6C79.9 15.6 77.6 17.1 76.6 19.3C76.2 20 75.4 20.3 74.7 20C74 19.7 73.6 18.8 74 18.1C75.5 14.8 78.8 12.7 82.4 12.7C87.4 12.7 91.6 16.8 91.6 21.9C91.6 27 87.4 31.1 82.4 31.1ZM93 53.6L72.3 53.6C71.5 53.6 70.8 53 70.8 52.2C70.8 51.4 71.5 50.8 72.3 50.8L93 50.8C94 50.8 94.9 49.9 94.9 48.8L94.9 42.7C94.9 38.7 91.8 35.5 87.4 34.8L77.7 34.8C76.9 34.8 76.2 34.2 76.2 33.4C76.2 32.6 76.9 32 77.7 32L87.5 32C87.5 32 87.6 32 87.6 32C93.5 32.8 97.8 37.3 97.8 42.8L97.8 48.8C97.8 51.5 95.6 53.6 93 53.6ZM15.4 31.1C10.4 31.1 6.2 27 6.2 21.9C6.2 16.9 10.4 12.7 15.4 12.7C19 12.7 22.3 14.8 23.8 18.1C24.1 18.8 23.8 19.7 23.1 20C22.4 20.3 21.5 20 21.2 19.3C20.2 17.1 17.9 15.6 15.5 15.6C12 15.6 9.1 18.5 9.1 22C9.1 25.5 11.9 28.3 15.5 28.3C16.9 28.3 18.2 27.9 19.3 27C19.9 26.5 20.8 26.6 21.3 27.3C21.8 27.9 21.7 28.8 21.1 29.3C19.4 30.5 17.5 31.1 15.4 31.1ZM28.7 53.6L4.8 53.6C2.2 53.6 0 51.5 0 48.8L0 42.7C0 37.3 4.2 32.8 10.1 32C10.2 32 10.3 31.9 10.3 31.9L20.1 31.9C20.9 31.9 21.5 32.6 21.5 33.4C21.5 34.2 20.9 34.8 20.1 34.8L10.4 34.8C6 35.5 2.9 38.7 2.9 42.7L2.9 48.8C2.9 49.9 3.7 50.8 4.8 50.8L28.6 50.8C29.4 50.8 30.1 51.4 30.1 52.2C30.1 53 29.5 53.6 28.7 53.6Z' },
  skills: { label: 'Skills and ideas', h: 94.8, d: 'M46.9 26.5C50.7 26.5 54.1 24.2 55.6 20.7C57 17.2 56.2 13.2 53.5 10.5C50.9 7.8 46.8 7 43.3 8.5C39.8 9.9 37.5 13.4 37.5 17.2C37.5 22.3 41.7 26.5 46.9 26.5ZM46.9 10.5C49.6 10.5 52 12.1 53 14.6C54.1 17.1 53.5 19.9 51.6 21.8C49.7 23.7 46.9 24.3 44.4 23.3C41.9 22.3 40.3 19.8 40.3 17.2C40.3 13.5 43.2 10.5 46.9 10.5ZM100 31.9C100 30 98.8 28.2 97 27.5C95.2 26.7 93.2 27.1 91.8 28.5L80.8 39.5L78.9 37.6C79.6 34.6 78.7 31.4 76.4 29.2C73.8 26.6 70 25.8 66.6 27.1C66.2 27.3 65.9 27.7 65.8 28.1C65.7 28.6 65.8 29.1 66.2 29.4L70.6 33.9L70.1 35.7L68.3 36.2L63.8 31.7C63.5 31.4 63 31.3 62.6 31.3C62.1 31.4 61.8 31.7 61.6 32.2C60.2 35.6 61 39.4 63.6 42C65.8 44.2 69 45.1 72.1 44.4L74 46.3L66.7 53.6C66.5 53.8 66.4 54.1 66.3 54.4L65.3 60.2C65.2 60.6 65.4 61.1 65.7 61.4C66 61.7 66.5 61.9 66.9 61.8L72.7 60.8C73 60.7 73.3 60.6 73.5 60.4L80.8 53.1L88.8 61.2C89.6 62 90.7 62.4 91.8 62.4L91.8 62.4C92.9 62.4 93.9 62 94.7 61.2L95.6 60.3C97.2 58.7 97.2 56 95.6 54.4L87.6 46.3L98.6 35.3C99.5 34.4 100 33.2 100 31.9ZM73.4 41.9C73.1 41.5 72.5 41.4 72 41.6C69.7 42.4 67.2 41.8 65.5 40.1C64.3 38.8 63.6 37.2 63.7 35.4L66.9 38.7C67.3 39 67.8 39.2 68.2 39.1L71.6 38.1C72.1 38 72.5 37.7 72.6 37.2L73.5 33.8C73.6 33.3 73.5 32.8 73.1 32.5L69.9 29.2C69.9 29.2 69.9 29.2 70 29.2C71.7 29.2 73.3 29.9 74.5 31.1C76.2 32.8 76.8 35.3 76 37.6C75.9 38.1 76 38.6 76.4 39L78.8 41.5L75.9 44.4ZM93.7 56.3C94.2 56.9 94.2 57.8 93.7 58.3L92.8 59.3C92.5 59.5 92.2 59.7 91.8 59.7L91.8 59.7C91.4 59.7 91 59.5 90.8 59.3L82.7 51.2L85.6 48.3ZM71.9 58.2L68.3 58.8L68.9 55.2L91 33.1L94 36.1ZM96.7 33.4L95.9 34.1L93 31.2L93.7 30.4C94.5 29.6 95.8 29.6 96.7 30.4L96.7 30.4C97.5 31.3 97.5 32.6 96.7 33.4ZM66.6 76.9C65.6 69.3 60.2 63.9 53.4 63.9L40.4 63.9C33.6 63.9 28.2 69.3 27.2 76.9L25.7 88.7C25.5 90.4 26 92 27 93.1C27.9 94.2 29.3 94.8 30.8 94.7L63.1 94.7C64.5 94.8 65.9 94.2 66.9 93.1C67.9 92 68.3 90.4 68.1 88.7ZM64.8 91.3C64.4 91.8 63.7 92 63.1 92L30.8 92C30.1 92 29.5 91.8 29 91.3C28.5 90.7 28.3 89.9 28.4 89.1L29.9 77.3C30.6 72.2 34.2 66.6 40.4 66.6L53.4 66.6C58.8 66.6 63.1 71 63.9 77.3L65.4 89.1C65.5 89.9 65.3 90.7 64.8 91.3ZM31.6 21.5L33.6 22C33.7 22.4 33.9 22.7 34.1 23.1L33.1 24.9C32.6 25.7 32.7 26.7 33.2 27.4C34.2 28.7 35.4 29.9 36.7 30.8C37.4 31.4 38.4 31.4 39.1 31L40.9 30C41.3 30.2 41.7 30.3 42.1 30.5L42.6 32.4C42.8 33.3 43.6 33.9 44.5 34.1C46.1 34.3 47.7 34.3 49.4 34.1C50.3 33.9 51 33.3 51.2 32.4L51.8 30.5C52.1 30.3 52.5 30.2 52.9 30L54.7 31C55.4 31.5 56.4 31.4 57.1 30.8C58.5 29.9 59.6 28.7 60.6 27.4C61.1 26.7 61.2 25.7 60.8 24.9L59.7 23.1C59.9 22.8 60.1 22.4 60.2 22L62.2 21.5L62.2 21.5C63.1 21.2 63.7 20.5 63.8 19.6C64.1 18 64.1 16.3 63.8 14.7C63.7 13.8 63.1 13.1 62.2 12.8L60.2 12.3C60.1 11.9 59.9 11.5 59.7 11.2L60.8 9.4C61.2 8.6 61.2 7.6 60.6 6.9C59.6 5.6 58.4 4.4 57.1 3.5C56.4 2.9 55.4 2.9 54.7 3.3L52.9 4.3C52.5 4.1 52.2 4 51.8 3.8L51.2 1.9C51 1 50.3 0.4 49.4 0.2C47.7 0 46.1 0 44.4 0.2C43.6 0.4 42.8 1 42.6 1.9L42.1 3.8C41.7 4 41.3 4.1 40.9 4.3L39.2 3.3C38.4 2.9 37.4 2.9 36.7 3.5C35.4 4.4 34.2 5.6 33.2 6.9C32.7 7.6 32.6 8.6 33.1 9.4L34.1 11.2C33.9 11.6 33.7 11.9 33.6 12.3L31.6 12.8C30.8 13.1 30.1 13.8 30 14.7C29.8 16.3 29.8 18 30 19.6C30.1 20.5 30.8 21.2 31.6 21.5ZM32.7 15.4L34.6 14.9C35.3 14.7 35.9 14.1 36.1 13.4C36.3 13 36.4 12.6 36.6 12.1C37 11.5 36.9 10.7 36.6 10L35.6 8.3C36.3 7.4 37.1 6.6 38.1 5.8L39.8 6.8C40.5 7.2 41.2 7.2 41.9 6.9C42.3 6.7 42.7 6.5 43.2 6.3C43.9 6.1 44.4 5.5 44.6 4.8L45.2 2.9C46.3 2.8 47.5 2.8 48.7 2.9L49.2 4.8C49.4 5.5 49.9 6.1 50.6 6.3C51.1 6.5 51.5 6.7 51.9 6.9C52.6 7.2 53.4 7.2 54 6.8L55.7 5.8C56.7 6.6 57.5 7.4 58.2 8.3L57.2 10.1C56.9 10.7 56.9 11.5 57.2 12.1L57.2 12.2C57.4 12.6 57.6 13 57.7 13.4C57.9 14.1 58.5 14.7 59.2 14.9L61.2 15.4C61.3 16.6 61.3 17.7 61.2 18.9L59.2 19.4C58.5 19.6 58 20.2 57.7 20.9C57.6 21.3 57.4 21.7 57.2 22.1C56.9 22.8 56.9 23.6 57.2 24.3L58.2 26C57.5 26.9 56.7 27.7 55.7 28.5L54 27.5C53.4 27.1 52.6 27.1 51.9 27.4C51.5 27.6 51.1 27.8 50.6 28C49.9 28.2 49.4 28.8 49.2 29.5L48.7 31.4C47.5 31.5 46.3 31.5 45.2 31.4L44.6 29.5C44.4 28.8 43.9 28.2 43.2 27.9C42.7 27.8 42.3 27.6 41.9 27.4C41.2 27.1 40.5 27.1 39.8 27.5L38.1 28.5C37.1 27.7 36.3 26.9 35.6 26L36.6 24.3C36.9 23.6 37 22.8 36.6 22.2C36.4 21.7 36.3 21.3 36.1 20.9C35.9 20.2 35.3 19.6 34.6 19.4L32.7 18.9C32.5 17.7 32.5 16.6 32.7 15.4ZM15.1 22.4C6.8 22.4 0 29.2 0 37.6C0 43.2 2.7 46.5 5.1 49.4C7.2 51.8 9 54 9 57.4L9 59.4C9 60.5 9.5 61.5 10.4 62.1L10.4 63.6C10.4 65.2 11.8 66.5 13.6 66.5L16.7 66.5C18.5 66.5 19.9 65.2 19.9 63.6L19.9 62.1C20.8 61.5 21.3 60.5 21.3 59.4L21.3 57.4C21.3 54 23.1 51.8 25.2 49.4C27.6 46.5 30.3 43.2 30.3 37.6C30.3 29.2 23.5 22.4 15.1 22.4ZM17.2 63.6C17 63.7 16.9 63.8 16.7 63.8L13.6 63.8C13.4 63.8 13.3 63.7 13.1 63.6L13.1 62.7L17.2 62.7ZM18.6 59.4C18.6 59.7 18.3 60 18 60L12.3 60C12 60 11.7 59.7 11.7 59.4L11.7 58.8L18.6 58.8ZM23.1 47.6C21.1 50 19.1 52.4 18.7 56L16.5 56L16.5 38.4L19.8 35.8C20.4 35.4 20.5 34.5 20 33.9C19.5 33.3 18.7 33.2 18.1 33.7L15.1 36L12.2 33.7C11.6 33.2 10.8 33.3 10.3 33.9C9.8 34.5 9.9 35.4 10.5 35.8L13.8 38.4L13.8 56L11.6 56C11.2 52.4 9.2 50 7.2 47.6C4.9 44.9 2.7 42.2 2.7 37.6C2.7 33.1 5.1 29 8.9 26.8C12.8 24.5 17.5 24.5 21.4 26.8C25.2 29 27.6 33.1 27.6 37.6C27.6 42.2 25.4 44.9 23.1 47.6ZM46.9 36C41.5 36 36.7 39.2 34.7 44.2C32.6 49.2 33.7 54.9 37.5 58.7C41.3 62.5 47 63.6 52 61.5C56.9 59.5 60.2 54.6 60.2 49.3C60.2 41.9 54.2 36 46.9 36ZM46.9 59.8C41.1 59.8 36.4 55.1 36.4 49.3C36.4 43.5 41.1 38.7 46.9 38.7C52.7 38.7 57.4 43.5 57.4 49.3C57.4 55.1 52.7 59.8 46.9 59.8Z' },
  time: { label: 'Time and work', h: 99.9, d: 'M85.3 22.6L93.7 14.2C94.4 13.6 94.4 12.6 93.7 12C93.1 11.3 92.1 11.3 91.5 12L84.4 19.1C75.6 7.1 61.6 0 46.7 0C34.2 0 22.5 4.9 13.7 13.7C4.9 22.5 0 34.2 0 46.7C0 61.6 7.1 75.6 19.1 84.4L12 91.5C11.3 92.1 11.3 93.1 12 93.7C12.3 94 12.7 94.2 13.1 94.2C13.5 94.2 13.9 94 14.2 93.7L85.3 22.6L85.3 22.6ZM3.1 46.7C3.1 22.7 22.7 3.1 46.7 3.1C60.8 3.1 73.9 9.9 82.1 21.4L79.1 24.4C77.8 22.5 76.3 20.7 74.6 19C74.6 19 74.6 18.9 74.5 18.9C74.5 18.8 74.4 18.8 74.4 18.8C71.9 16.3 69.2 14.2 66.1 12.5C60.2 9.1 53.5 7.3 46.7 7.3L46.7 7.3C35.9 7.3 26.2 11.7 19.1 18.7C19 18.8 18.9 18.8 18.9 18.9C18.8 18.9 18.8 19 18.7 19.1C11.7 26.2 7.3 35.9 7.3 46.7C7.3 53.5 9.1 60.2 12.5 66.1C14.2 69.2 16.3 71.9 18.8 74.4C18.8 74.4 18.8 74.5 18.9 74.5C18.9 74.6 19 74.6 19 74.6C20.7 76.3 22.5 77.8 24.4 79.1L21.4 82.1C9.9 73.9 3.1 60.8 3.1 46.7ZM26.6 76.8C25.1 75.8 23.6 74.6 22.2 73.4L25.3 70.3C25.9 69.7 25.9 68.7 25.3 68.1C24.7 67.5 23.7 67.5 23.1 68.1L20 71.2C14.3 65 10.9 56.9 10.5 48.3L14.8 48.3C15.7 48.3 16.4 47.6 16.4 46.7C16.4 45.8 15.7 45.1 14.8 45.1L10.5 45.1C10.9 36.3 14.4 28.3 20 22.2L23.1 25.3C23.4 25.6 23.8 25.7 24.2 25.7C24.6 25.7 25 25.6 25.3 25.3C25.9 24.7 25.9 23.7 25.3 23.1L22.2 20C28.3 14.4 36.3 10.9 45.1 10.5L45.1 14.8C45.1 15.7 45.8 16.4 46.7 16.4C47.6 16.4 48.3 15.7 48.3 14.8L48.3 10.5C56.9 10.9 65 14.3 71.2 20L68.1 23.1C67.5 23.7 67.5 24.7 68.1 25.3C68.4 25.6 68.8 25.7 69.2 25.7C69.6 25.7 70 25.6 70.3 25.3L73.4 22.2C74.6 23.6 75.8 25.1 76.8 26.6L26.6 76.8ZM48.6 17.5C48.3 17 47.8 16.7 47.2 16.7C47.2 16.7 47.2 16.7 47.2 16.7C46.6 16.7 46.1 17 45.8 17.5L41.7 24.6C41.6 24.9 41.5 25.2 41.5 25.6L42.8 37.8L35.8 29.2C35.5 28.9 35.2 28.7 34.8 28.7L29.2 27.7C28.7 27.6 28.2 27.7 27.8 28.1C27.5 28.5 27.3 29 27.4 29.5L28.5 35.1C28.5 35.4 28.7 35.7 29 36L41 45.7C40.9 46 40.9 46.4 40.9 46.7C40.9 49.9 43.5 52.5 46.7 52.5C49.9 52.5 52.5 49.9 52.5 46.7C52.5 44.9 51.7 43.3 50.4 42.3L52.7 25.7C52.7 25.4 52.7 25.1 52.5 24.8L48.6 17.5ZM31.4 33.9L30.9 31.2L33.7 31.6L42.6 42.6C42.5 42.7 42.4 42.7 42.4 42.8L31.4 33.9ZM46.7 49.4C45.2 49.4 44 48.2 44 46.7C44 45.7 44.5 44.9 45.3 44.4C45.3 44.4 45.4 44.4 45.4 44.4C45.4 44.4 45.4 44.4 45.4 44.4C45.5 44.3 45.6 44.3 45.6 44.3C45.6 44.3 45.7 44.3 45.7 44.3C45.7 44.2 45.7 44.2 45.8 44.2C46.1 44.1 46.4 44 46.7 44C48.2 44 49.4 45.2 49.4 46.7C49.4 48.2 48.2 49.4 46.7 49.4ZM46.7 40.9C46.5 40.9 46.4 40.9 46.2 40.9L44.7 25.7L47.1 21.5L49.5 25.8L47.4 40.9C47.2 40.9 46.9 40.9 46.7 40.9ZM93.3 61.8L88.8 61.8C88 53 80.6 46.1 71.6 46.1C62.6 46.1 55.2 53 54.4 61.8L49.9 61.8C46.2 61.8 43.2 64.8 43.2 68.5L43.2 93.2C43.2 96.9 46.2 99.9 49.9 99.9L93.3 99.9C97 99.9 100 96.9 100 93.2L100 68.5C100 64.8 97 61.8 93.3 61.8ZM71.6 49.2C78.9 49.2 84.9 54.7 85.6 61.8L83.7 61.8C82.9 55.8 77.8 51.2 71.6 51.2C65.4 51.2 60.3 55.8 59.5 61.8L57.5 61.8C58.3 54.7 64.3 49.2 71.6 49.2ZM80.5 61.8L62.7 61.8C63.4 57.5 67.1 54.3 71.6 54.3C76 54.3 79.7 57.5 80.5 61.8ZM49.9 64.9L93.3 64.9C95.3 64.9 96.9 66.5 96.9 68.5L96.9 68.8C93.1 76.2 86.2 81.6 78.2 83.5L78.2 80.6C78.2 79.2 77.1 78 75.6 78L67.6 78C66.1 78 64.9 79.2 64.9 80.6L64.9 83.5C56.9 81.6 50.1 76.2 46.3 68.8L46.3 68.5C46.3 66.5 47.9 64.9 49.9 64.9ZM75.1 81.2L75.1 87.1C75.1 89 73.5 90.6 71.6 90.6C69.7 90.6 68.1 89 68.1 87.1L68.1 81.2L75.1 81.2ZM93.3 96.8L49.9 96.8C47.9 96.8 46.3 95.2 46.3 93.2L46.3 74.7C50.8 80.8 57.5 85.1 64.9 86.7L64.9 87.1C64.9 90.7 67.9 93.7 71.6 93.7C75.2 93.7 78.2 90.7 78.2 87.1L78.2 86.7C85.7 85.1 92.3 80.8 96.9 74.7L96.9 93.2C96.9 95.2 95.3 96.8 93.3 96.8Z' },
  plan: { label: 'Plan and tools', h: 100.0, d: 'M23.3 61.7C22.4 61.7 21.7 62.4 21.7 63.3L21.7 71.7C21.7 72.6 22.4 73.3 23.3 73.3C24.3 73.3 25 72.6 25 71.7L25 63.3C25 62.4 24.3 61.7 23.3 61.7M96.7 78.3L36.7 78.3L36.7 66.7C36.7 59.3 30.7 53.3 23.3 53.3C16 53.3 10 59.3 10 66.7L10 78.3L3.3 78.3L3.3 33.3L13.3 33.3C14.3 33.3 15 32.6 15 31.7L15 21.7L80 21.7L80 45C80 45 80 45 80 45.1C80 45.3 80.1 45.4 80.1 45.6C80.1 45.6 80.1 45.6 80.1 45.7C80.1 45.7 80.1 45.7 80.1 45.7L85.1 57.3C85.4 57.9 86 58.3 86.7 58.3C87.3 58.3 87.9 57.9 88.2 57.3L93.2 45.7C93.2 45.7 93.2 45.7 93.2 45.7C93.2 45.6 93.2 45.6 93.2 45.6C93.3 45.4 93.3 45.3 93.3 45.1C93.3 45 93.3 45 93.3 45L93.3 21.7L96.7 21.7ZM33.3 86.7C33.3 92.2 28.8 96.7 23.3 96.7C17.8 96.7 13.3 92.2 13.3 86.7L13.3 66.7C13.3 61.2 17.8 56.7 23.3 56.7C28.8 56.7 33.3 61.2 33.3 66.7ZM11.7 24L11.7 30L5.7 30ZM9.3 21.7L3.3 27.6L3.3 21.7ZM83.3 3.3L90 3.3L90 6.7L83.3 6.7ZM89.1 46.7L86.7 52.4L84.2 46.7ZM90 43.3L83.3 43.3L83.3 10L90 10ZM98.3 18.3L93.3 18.3L93.3 1.7C93.3 0.7 92.6 0 91.7 0L81.7 0C80.7 0 80 0.7 80 1.7L80 18.3L1.7 18.3C0.7 18.3 0 19.1 0 20L0 80C0 80.9 0.7 81.7 1.7 81.7L10 81.7L10 86.7C10 94 16 100 23.3 100C30.7 100 36.7 94 36.7 86.7L36.7 81.7L98.3 81.7C99.3 81.7 100 80.9 100 80L100 20C100 19.1 99.3 18.3 98.3 18.3M91.7 71.7L88.3 71.7C87.4 71.7 86.7 72.4 86.7 73.3C86.7 74.3 87.4 75 88.3 75L91.7 75C92.6 75 93.3 74.3 93.3 73.3C93.3 72.4 92.6 71.7 91.7 71.7M81.7 71.7L78.3 71.7C77.4 71.7 76.7 72.4 76.7 73.3C76.7 74.3 77.4 75 78.3 75L81.7 75C82.6 75 83.3 74.3 83.3 73.3C83.3 72.4 82.6 71.7 81.7 71.7M68 30.6C67.4 29.9 66.3 29.8 65.6 30.4L48.4 44.5L32.8 30.4C32.2 29.9 31.4 29.9 30.7 30.3L9 45.3C8.3 45.8 8.1 46.9 8.6 47.6C9 48.1 9.5 48.3 10 48.3C10.3 48.3 10.7 48.2 11 48L31.5 33.8L47.2 47.9C47.8 48.5 48.8 48.5 49.4 48L67.7 33C68.4 32.4 68.5 31.3 68 30.6M56.3 65L61.7 56.5L67 65ZM63.1 52.4C62.5 51.5 60.9 51.5 60.3 52.4L51.9 65.8C51.6 66.3 51.6 66.9 51.9 67.5C52.2 68 52.7 68.3 53.3 68.3L70 68.3C70.6 68.3 71.2 68 71.5 67.5C71.8 66.9 71.7 66.3 71.4 65.8L63.1 52.4' },
  /* Drawn to match the four above (Dec 2026). */
  search: { label: 'Search', h: 96, s: circle(40, 40, 34) + 'M65 65L94 94' },
  team: { label: 'Team', h: 86, s: circle(50, 24, 14) + 'M26 84V72a24 24 0 0 1 48 0V84Z' + circle(16, 36, 9) + 'M4 78V70a13 13 0 0 1 16-13' + circle(84, 36, 9) + 'M96 78V70a13 13 0 0 0-16-13' },
  chat: { label: 'Conversation', h: 94, s: 'M14 8H62a8 8 0 0 1 8 8V42a8 8 0 0 1-8 8H34L20 64V50H14a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8ZM80 34H86a8 8 0 0 1 8 8V70a8 8 0 0 1-8 8H80V92L66 78H42a8 8 0 0 1-8-8V62M22 24H54M22 35H44' },
  question: { label: 'Question', h: 96, s: circle(50, 50, 44) + 'M36 38a14 14 0 1 1 20 13c-4 2-6 5-6 11M50 74v0.5' },
  cv: { label: 'CV', h: 98, s: 'M18 4H62L84 26V96H18ZM62 4V26H84' + circle(42, 40, 8) + 'M28 66a14 12 0 0 1 28 0ZM30 76H72M30 86H60' },
  checklist: { label: 'Checklist', h: 98, s: 'M34 12H22a8 8 0 0 0-8 8V88a8 8 0 0 0 8 8H78a8 8 0 0 0 8-8V20a8 8 0 0 0-8-8H66' + rect(34, 4, 32, 16, 5) + 'M26 38l5 5 9-10M50 39H74M26 58l5 5 9-10M50 59H74M26 78l5 5 9-10M50 79H74' },
  calendar: { label: 'Calendar', h: 96, s: rect(6, 14, 88, 80, 8) + 'M6 36H94M28 4V24M72 4V24M34 64l11 11 21-22' },
  stopwatch: { label: 'Stopwatch', h: 96, s: circle(50, 56, 38) + 'M50 56V34M50 56L64 64M40 5H60M50 5V18M79 27L87 19' },
  target: { label: 'Target', h: 96, s: circle(44, 56, 38) + circle(44, 56, 24) + circle(44, 56, 10) + 'M44 56L87 13M74 26V13L85 2V15H98L87 26Z' },
  growth: { label: 'Growth', h: 96, s: 'M6 6V94H94M20 94V68H34V94M46 94V58H60V94M72 94V42H86V94M20 48L42 30L58 40L86 12M70 12H86V28' },
  money: { label: 'Salary', h: 96, s: circle(50, 50, 44) + 'M64 37C62 30 56 27 50 27C42 27 36 31 36 38C36 52 64 46 64 61C64 68 58 73 50 73C43 73 37 69 36 62M50 18V27M50 73V82' },
  award: { label: 'Award', h: 98, s: circle(50, 36, 31) + star(50, 37, 18) + 'M31 62L23 96L50 82L77 96L69 62' },
  star: { label: 'Star', h: 91, s: star(50, 50, 47) },
  shield: { label: 'Safety and compliance', h: 98, s: 'M50 4L88 18V48C88 72 72 88 50 96C28 88 12 72 12 48V18ZM32 50l13 13 24-26' },
  scales: { label: 'Fairness', h: 94, s: 'M50 8V92M30 92H70M16 22H84M16 22L4 58H28ZM4 58a12 11 0 0 0 24 0M84 22L72 58H96ZM72 58a12 11 0 0 0 24 0' },
  idea: { label: 'Idea', h: 96, s: 'M36 74C36 62 20 56 20 36A30 30 0 0 1 80 36C80 56 64 62 64 74ZM38 84H62M42 94H58M40 44l10 9 10-9M50 53V74' },
  training: { label: 'Training', h: 84, s: 'M50 14L96 36L50 58L4 36ZM22 45V68C22 76 36 82 50 82S78 76 78 68V45M90 39V66' + circle(90, 71, 4) },
  briefcase: { label: 'Work', h: 90, s: rect(4, 26, 92, 62, 8) + 'M34 26V16a6 6 0 0 1 6-6H60a6 6 0 0 1 6 6V26M4 52H42M58 52H96' + rect(42, 45, 16, 14, 3) },
  office: { label: 'Workplace', h: 96, s: 'M4 94H96M20 94V12a6 6 0 0 1 6-6H74a6 6 0 0 1 6 6V94M42 94V74H58V94M34 22H42M58 22H66M34 38H42M58 38H66M34 54H42M58 54H66' },
  hardhat: { label: 'Construction', h: 84, s: 'M10 70A40 40 0 0 1 40 31.3M60 31.3A40 40 0 0 1 90 70M40 54V28a5 5 0 0 1 5-5H55a5 5 0 0 1 5 5V54' + rect(2, 70, 96, 12, 6) },
  laptop: { label: 'Technology', h: 88, s: rect(16, 14, 68, 52, 6) + 'M4 76H96V78a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8ZM42 32L32 40L42 48M58 32L68 40L58 48' },
  email: { label: 'Email', h: 84, s: rect(4, 18, 92, 64, 8) + 'M8 24L50 56L92 24' },
  promote: { label: 'Promote', h: 92, s: 'M10 38H34L80 14V82L34 60H10ZM34 38V60M20 60L28 90H42L36 61M90 38a14 14 0 0 1 0 20' },
  location: { label: 'Location', h: 98, s: 'M50 96C50 96 84 62 84 38A34 34 0 0 0 16 38C16 62 50 96 50 96Z' + circle(50, 38, 13) },
  globe: { label: 'Global', h: 96, s: circle(50, 50, 44) + 'M6 50H94M50 6C24 32 24 68 50 94M50 6C76 32 76 68 50 94M13 27H87M13 73H87' },
  heart: { label: 'Wellbeing', h: 90, s: 'M50 88C20 66 6 50 6 32A22 22 0 0 1 50 26A22 22 0 0 1 94 32C94 50 80 66 50 88Z' },
};

/* ---------- Layout (pixels on the 1080 x 1350 image) ---------- */
const NAVY = '#151A36', BLUE = '#009CDD', WHITE = '#FFFFFF';
const FONT = '"Work Sans"';
const LAYOUT = {
  width: 1080, height: 1350,
  heading: { x: 63.4, y: 164.3, size: 93.6, line: 111.6, weight: 600, max: 954 },
  sub:     { x: 63.7, y: 371.4, size: 32.4, line: 38.7, weight: 400, max: 954 },
  lead:    { x: 104.4, y: 514.5, size: 32.4, line: 38.7, weight: 400, max: 872 },
  bar:     { x: 63.4, y: 461.5, w: 953.8, h: 83.5 },
  point:   { size: 32.4, line: 38.7, weight: 400, max: 378 },
  boxes: [
    { x: 63.4,  y: 574.7, textX: 104.4 }, { x: 555.3, y: 574.7, textX: 598.5 },
    { x: 63.4,  y: 860.3, textX: 104.4 }, { x: 555.3, y: 860.3, textX: 598.5 },
  ],
  box: { w: 461.9, h: 255.3, textY: 62.8, iconRight: 36, iconBottom: 33, icon: 86 },
  radius: 25.2, stroke: 3.6,
  footer: { x: 63.7, y: 1284.1, size: 30, weight: 400, text: 'fuserecruitment.com' },
  logo: { x: 825.9, y: 1169.7, w: 208.9, h: 121.6 },
};
/* The template's rules, in lines. */
const RULES = { headingMin: 2, headingMax: 3, subMax: 2, leadMax: 1, pointMax: 3 };

/* The three newer designs. Their navy and blue differ from the ones above:
   both are as Marketing supplied them. */
const INK = '#0D1D32', SKY = '#40A3EB', TRACK = '#C8D1D9';
const THEMES = {
  light: { label: 'Light', bg: '#F1F5F9', box: '#DDEFFB', boxText: INK, ink: INK, source: '#47586E', footer: INK },
  white: { label: 'White', bg: WHITE, box: '#F1F5F9', boxText: INK, ink: INK, source: '#47586E', footer: INK },
  navy:  { label: 'Navy', bg: INK, box: '#113250', boxText: SKY, ink: WHITE, source: '#9FAEBE', footer: '#9FAEBE', dark: true },
};
const NEW_LOGO = { x: 829, y: 1174.8, w: 200.4, h: 116.7 };
const STATS = {
  boxes: [{ x: 62, y: 64 }, { x: 557, y: 64 }, { x: 62, y: 595.7 }, { x: 557, y: 595.7 }],
  w: 461, h: 498, radius: 38.7, textX: 40.5,
  stat: { size: 117.2, weight: 700, max: 380, min: 70, y: 139 },
  text: { size: 40, line: 48, weight: 600, max: 375, y: 286, lines: 4 },
  source: { x: 61.6, y: 1278, size: 29.3, weight: 400, italic: true, max: 730 },
  sourceMaxPartner: 500,
  partner: { right: 815, bottom: 1290, w: 218, h: 90, lineX: 840.5, lineY: 1193, lineW: 3, lineH: 94, logoX: 868.9, logoY: 1191.5, logoW: 160.8, logoH: 93.7 },
};
const PERCENT = {
  burst: { x: 859, y: 62, w: 158.5, h: 157 },
  stat: { x: 61.5, y: 653, size: 350, weight: 700, max: 956, min: 180 },
  bar: { x: 62, y: 709, w: 956, h: 56.5, radius: 27 },
  line: { x: 62.5, y: 882.4, size: 53.1, line: 63, weight: 600, max: 956, lines: 2 },
  sub: { x: 61, y: 1055.5, size: 40, line: 48, weight: 400, max: 956, lines: 2 },
  source: { x: 61.4, y: 1283, size: 29.3, weight: 400, italic: true, max: 956 },
};
const QUOTE = {
  text: { x: 62, y: 300, size: 106, line: 122, weight: 600, italic: true, max: 950, min: 3, lines: 5 },
  name: { right: 1018, y: 923, size: 40, weight: 600, max: 956 },
  role: { right: 1018, y: 969, size: 40, weight: 400, max: 956 },
  footer: { x: 61, y: 1283.6, size: 29.4, weight: 400 },
};

/* One job. In navy and white only; several jobs make a PDF, one per page. */
const JOB = {
  label: { x: 64.2, y: 97, size: 29.2, weight: 600 },
  title: { x: 64, y: 217, size: 117.4, line: 128.7, weight: 600, max: 952, lines: 2 }, titleSizes: [117.4, 106, 95, 85],
  sub: { x: 64.2, y: 434.3, size: 39.8, line: 48, weight: 400, max: 952, lines: 2 },
  panel: { x: 64, y: 555, w: 952, h: 129.6, radius: 19 },
  pay: { x: 92, y: 645.5, size: 75.8, weight: 600, min: 38 }, payGap: 28, payRight: 648,
  small: { size: 29.3, line: 35.3, weight: 400 }, perY: 612,
  fact: { size: 29.3, weight: 400, x: 725.5, max: 274, min: 22, y: [608, 653] },
  why: { x: 64, y: 783, size: 39.7, weight: 600 },
  boxes: [{ x: 64, y: 821 }, { x: 554, y: 821 }, { x: 64, y: 978 }, { x: 554, y: 978 }], w: 462, h: 129.6,
  point: { size: 29.2, line: 32.5, weight: 400, max: 330, lines: 2 }, pointFits: [{}, { max: 352 }, { max: 352, size: 26.5 }, { max: 352, size: 24.5 }], pointX: 99.6, pointY: 58.5, dotX: 51, dotY: 64.7, dotR: 26.3,
  contact: { x: 64.6, y: 1197, size: 29.4, weight: 500, max: 745, min: 22 },
  email: { x: 64.6, y: 1232, size: 29.3, weight: 400, max: 745, min: 20 },
  site: { x: 64.2, y: 1286, size: 29.5, weight: 400 },
  navyLogo: { x: 829.3, y: 1170.2, w: 199.8, h: 116.3 },
};
const PIN = 'M688 614.2L678.8 598.2A12 12 0 1 1 699.2 598.2L690 614.2A1.1 1.1 0 0 1 688 614.2ZM689 585.4a6.4 6.4 0 1 0 0 12.8a6.4 6.4 0 1 0 0-12.8Z';
const CASE = 'M674.6 633.6H703.4a1.4 1.4 0 0 1 1.4 1.4V641.2H696.6a2 2 0 0 0-3.4 0H685.1a2 2 0 0 0-3.4 0H673.2V635a1.4 1.4 0 0 1 1.4-1.4ZM673.2 642.8H681.4a2 2 0 0 0 4 0H692.9a2 2 0 0 0 4 0H704.8V654.6a1.4 1.4 0 0 1-1.4 1.4H674.6a1.4 1.4 0 0 1-1.4-1.4ZM683 633.6V630.2a0.8 0.8 0 0 1 0.8-0.8H694.2a0.8 0.8 0 0 1 0.8 0.8V633.6H694V630.4H684V633.6Z';

const logo = new Image(), whiteLogo = new Image();
const loaded = (img, src) => new Promise(done => { img.onload = img.onerror = done; img.src = src; });
const ready = Promise.all([
  loaded(logo, 'post-image-logo.png'), loaded(whiteLogo, '../fuse-logo.png'),
  document.fonts.load(`700 117px ${FONT}`), document.fonts.load(`600 40px ${FONT}`),
  document.fonts.load(`italic 600 106px ${FONT}`), document.fonts.load(`italic 400 29px ${FONT}`),
  document.fonts.load(`600 93px ${FONT}`), document.fonts.load(`400 32px ${FONT}`),
]).catch(() => {});

const measure = document.createElement('canvas').getContext('2d');
function setFont(ctx, s) { ctx.font = `${s.italic ? 'italic ' : ''}${s.weight} ${s.size}px ${FONT}, sans-serif`; }

/* Breaks text into lines that fit. A single word wider than the space stays
   on its own line and is reported by check(). */
function wrap(text, s) {
  setFont(measure, s);
  const lines = [];
  let line = '';
  for (const word of String(text || '').trim().split(/\s+/).filter(Boolean)) {
    const next = line ? line + ' ' + word : word;
    if (line && measure.measureText(next).width > s.max) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function tooWide(lines, s) { setFont(measure, s); return lines.some(l => measure.measureText(l).width > s.max); }

/* What breaks the template's rules, as { field, text }. Empty means it's
   ready to download. */
function checkTips(d) {
  const out = [], add = (field, text) => out.push({ field, text });
  const heading = wrap(d.heading, LAYOUT.heading), sub = wrap(d.sub, LAYOUT.sub), lead = wrap(d.lead, LAYOUT.lead);
  if (!heading.length) add('heading', 'Add a heading.');
  else if (tooWide(heading, LAYOUT.heading)) add('heading', 'One word is too long for the heading.');
  else if (heading.length > RULES.headingMax) add('heading', `The heading runs to ${heading.length} lines. Shorten it to 2 or 3.`);
  else if (heading.length < RULES.headingMin) add('heading', 'The heading only fills 1 line. Make it a little longer, so it fills 2 or 3.');
  if (heading.length <= 2) {
    if (!sub.length) add('sub', 'Add a subheading, or make the heading fill 3 lines.');
    else if (sub.length > RULES.subMax || tooWide(sub, LAYOUT.sub)) add('sub', 'The subheading is too long. Shorten it to 2 lines.');
  }
  if (!lead.length) add('lead', 'Add a line leading into the points.');
  else if (lead.length > RULES.leadMax || tooWide(lead, LAYOUT.lead)) add('lead', 'The lead-in line is too long. Shorten it to 1 line.');
  d.points.forEach((p, i) => {
    const lines = wrap(p.text, LAYOUT.point);
    if (!lines.length) add('point' + i, `Add point ${i + 1}.`);
    else if (lines.length > RULES.pointMax || tooWide(lines, LAYOUT.point)) add('point' + i, `Point ${i + 1} is too long. Shorten it to 3 lines.`);
  });
  return out;
}
/* A 3-line heading takes the subheading's space, so it isn't shown. */
function hidesSub(d) { return wrap(d.heading, LAYOUT.heading).length >= 3; }

function drawLines(ctx, lines, x, y, s, colour) {
  setFont(ctx, s); ctx.fillStyle = colour; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * (s.line || 0)));
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* Draws d = { heading, sub, lead, points: [{ text, icon } x 4] }. */
function drawTips(ctx, d) {
  const L = LAYOUT;
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, L.width, L.height);
  drawLines(ctx, wrap(d.heading, L.heading).slice(0, RULES.headingMax), L.heading.x, L.heading.y, L.heading, NAVY);
  if (!hidesSub(d)) drawLines(ctx, wrap(d.sub, L.sub).slice(0, RULES.subMax), L.sub.x, L.sub.y, L.sub, NAVY);
  roundRect(ctx, L.bar.x, L.bar.y, L.bar.w, L.bar.h, L.radius); ctx.fillStyle = BLUE; ctx.fill();
  drawLines(ctx, wrap(d.lead, L.lead).slice(0, RULES.leadMax), L.lead.x, L.lead.y, L.lead, WHITE);
  L.boxes.forEach((b, i) => {
    const h = L.stroke / 2, p = d.points[i];
    roundRect(ctx, b.x + h, b.y + h, L.box.w - L.stroke, L.box.h - L.stroke, L.radius - h);
    ctx.strokeStyle = BLUE; ctx.lineWidth = L.stroke; ctx.stroke();
    const icon = ICONS[p.icon] || Object.values(ICONS)[i];
    const k = L.box.icon / 100;
    ctx.save();
    ctx.translate(b.x + L.box.w - L.box.iconRight - L.box.icon, b.y + L.box.h - L.box.iconBottom - icon.h * k);
    ctx.scale(k, k); ctx.fillStyle = ctx.strokeStyle = BLUE;
    if (icon.d) ctx.fill(new Path2D(icon.d));
    else { ctx.lineWidth = STROKE; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(new Path2D(icon.s)); }
    ctx.restore();
    drawLines(ctx, wrap(p.text, L.point).slice(0, RULES.pointMax), b.textX, b.y + L.box.textY, L.point, NAVY);
  });
  setFont(ctx, L.footer); ctx.fillStyle = NAVY; ctx.fillText(L.footer.text, L.footer.x, L.footer.y);
  if (logo.naturalWidth) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(logo, L.logo.x, L.logo.y, L.logo.w, L.logo.h); }
}

/* ---------- The three newer designs ---------- */
const textWidth = (text, s) => { setFont(measure, s); return measure.measureText(text).width; };
/* One line of text, made smaller if it's too wide. */
function shrink(text, s) {
  const w = textWidth(text, s);
  return w > s.max ? { ...s, size: s.size * s.max / w } : s;
}
const tooSmall = (text, s) => shrink(text, s).size < s.min;
const clean = (t) => String(t || '').trim().replace(/\s+/g, ' ');
const sourceText = (t) => { const v = clean(t).replace(/^source\s*:\s*/i, ''); return v ? 'Source: ' + v : ''; };
/* The quote without any quote marks around it: the design adds its own. */
const bareQuote = (t) => clean(t).replace(/^["\u201c\u2018']+|["\u201d\u2019']+$/g, '').trim();
/* How much of the bar to fill: "90%", "90 per cent" or "1 in 4". */
function share(text) {
  const of = clean(text).match(/^(\d+)\s*(?:in|out of|\/)\s*(\d+)$/i);
  const pc = clean(text).match(/^\D{0,2}(\d+(?:\.\d+)?)\s*(?:%|per\s?cent)$/i);
  const v = of ? of[1] / of[2] : pc ? pc[1] / 100 : NaN;
  return v >= 0 && v <= 1 ? v : null;
}
function rightText(ctx, text, s, colour) {
  setFont(ctx, s); ctx.fillStyle = colour; ctx.textAlign = 'right'; ctx.fillText(text, s.right, s.y); ctx.textAlign = 'left';
}
function lineRule(add, field, name, text, s, lines) {
  const w = wrap(text, s);
  if (!w.length) add(field, `Add ${name}.`);
  else if (w.length > lines || tooWide(w, s)) add(field, `${name[0].toUpperCase() + name.slice(1)} is too long. Shorten it to ${lines} line${lines > 1 ? 's' : ''}.`);
}

function checkStats(d) {
  const out = [], add = (field, text) => out.push({ field, text });
  [0, 1, 2, 3].forEach(i => {
    const stat = clean(d['stat' + i]);
    if (!stat) add('stat' + i, `Add stat ${i + 1}.`);
    else if (tooSmall(stat, STATS.stat)) add('stat' + i, `Stat ${i + 1} is too long. Keep it to a number or a date.`);
    lineRule(add, 'text' + i, `the text for stat ${i + 1}`, d['text' + i], STATS.text, STATS.text.lines);
  });
  lineRule(add, 'source', 'the source', sourceText(d.source), { ...STATS.source, max: d.partner ? STATS.sourceMaxPartner : STATS.source.max }, 1);
  return out;
}
function drawStats(ctx, d, t) {
  STATS.boxes.forEach((b, i) => {
    const first = i === 0, colour = first ? INK : t.boxText, x = b.x + STATS.textX, stat = clean(d['stat' + i]);
    roundRect(ctx, b.x, b.y, STATS.w, STATS.h, STATS.radius); ctx.fillStyle = first ? SKY : t.box; ctx.fill();
    drawLines(ctx, [stat], x - 0.5, b.y + STATS.stat.y, shrink(stat, STATS.stat), colour);
    drawLines(ctx, wrap(d['text' + i], STATS.text).slice(0, STATS.text.lines), x, b.y + STATS.text.y, STATS.text, colour);
  });
  drawLines(ctx, wrap(sourceText(d.source), { ...STATS.source, max: 1e9 }), STATS.source.x, STATS.source.y, STATS.source, t.source);
  if (!d.partner) { drawLogo(ctx, t); return; }
  const P = STATS.partner, k = Math.min(P.w / d.partner.width, P.h / d.partner.height), w = d.partner.width * k, h = d.partner.height * k;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(d.partner, P.right - w, P.bottom - h, w, h);
  ctx.fillStyle = t.ink; ctx.fillRect(P.lineX, P.lineY, P.lineW, P.lineH);
  drawLogo(ctx, t, { x: P.logoX, y: P.logoY, w: P.logoW, h: P.logoH });
}

function checkPercent(d) {
  const out = [], add = (field, text) => out.push({ field, text }), stat = clean(d.stat);
  if (!stat) add('stat', 'Add the percentage.');
  else if (share(stat) === null) add('stat', 'The big number needs to be a percentage such as 90%, or a share such as 1 in 4, so the bar can match it.');
  else if (tooSmall(stat, PERCENT.stat)) add('stat', 'The big number is too long.');
  lineRule(add, 'line', 'the main line', d.line, PERCENT.line, PERCENT.line.lines);
  if (clean(d.sub)) lineRule(add, 'sub', 'the extra context', d.sub, PERCENT.sub, PERCENT.sub.lines);
  lineRule(add, 'source', 'the source', sourceText(d.source), PERCENT.source, 1);
  return out;
}
function drawPercent(ctx, d, t) {
  const P = PERCENT, stat = clean(d.stat), b = P.bar, burst = getBurst();
  if (burst) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(burst, P.burst.x, P.burst.y, P.burst.w, P.burst.h); }
  drawLines(ctx, [stat], P.stat.x, P.stat.y, shrink(stat, P.stat), SKY);
  ctx.save();
  roundRect(ctx, b.x, b.y, b.w, b.h, b.radius); ctx.fillStyle = TRACK; ctx.fill(); ctx.clip();
  const w = b.w * (share(stat) || 0);
  if (w) { roundRect(ctx, b.x, b.y, w, b.h, Math.min(b.radius, w / 2)); ctx.fillStyle = SKY; ctx.fill(); }
  ctx.restore();
  drawLines(ctx, wrap(d.line, P.line).slice(0, P.line.lines), P.line.x, P.line.y, P.line, t.ink);
  drawLines(ctx, wrap(d.sub, P.sub).slice(0, P.sub.lines), P.sub.x, P.sub.y, P.sub, t.ink);
  drawLines(ctx, wrap(sourceText(d.source), { ...P.source, max: 1e9 }), P.source.x, P.source.y, P.source, t.source);
}

/* Where the key word sits in the quote, as [start, end], or null. Whole
   words only; the last match wins, and any punctuation after it goes with it. */
function keyRange(full, key) {
  const k = bareQuote(key).replace(/[.,!?]+$/, ''); if (!k) return null;
  const letter = /[\p{L}\p{N}]/u, low = full.toLowerCase();
  for (let i = low.lastIndexOf(k.toLowerCase()); i >= 0; i = i ? low.lastIndexOf(k.toLowerCase(), i - 1) : -1) {
    let end = i + k.length;
    if (letter.test(full[i - 1] || '') || letter.test(full[end] || '')) continue;
    while (end < full.length && !/[\s\p{L}\p{N}]/u.test(full[end])) end++;
    return [i, end];
  }
  return null;
}
function checkQuote(d) {
  const out = [], add = (field, text) => out.push({ field, text }), q = bareQuote(d.quote), T = QUOTE.text;
  const lines = wrap(`\u201c${q}\u201d`, T);
  if (!q) add('quote', 'Add a quote.');
  else if (tooWide(lines, T)) add('quote', 'One word is too long for the quote.');
  else if (lines.length > T.lines) add('quote', `The quote runs to ${lines.length} lines. It needs to fit 3 to 5.`);
  else if (lines.length < T.min) add('quote', `The quote only fills ${lines.length} line${lines.length > 1 ? 's' : ''}. It needs to fill 3 to 5.`);
  if (q && clean(d.key) && !keyRange(q, d.key)) add('key', 'The key word isn\'t in the quote.');
  if (!clean(d.name)) add('name', 'Add the name of the person being quoted.');
  else if (textWidth(clean(d.name) + ',', QUOTE.name) > QUOTE.name.max) add('name', 'The name is too long.');
  if (textWidth(clean(d.role), QUOTE.role) > QUOTE.role.max) add('role', 'The role is too long. Shorten it to 1 line.');
  return out;
}
function drawQuote(ctx, d, t) {
  const T = QUOTE.text, q = bareQuote(d.quote), full = `\u201c${q}\u201d`, key = keyRange(full, d.key);
  const lines = wrap(full, T).slice(0, T.lines);
  // A shorter quote moves down, and the name up, so the block stays centred.
  const shift = (T.lines - Math.max(lines.length, 1)) * T.line / 2;
  let at = 0;
  setFont(ctx, T); ctx.textBaseline = 'alphabetic';
  lines.forEach((l, n) => {
    const cut = (v) => Math.min(Math.max(v - at, 0), l.length);
    const a = key ? cut(key[0]) : l.length, b = key ? cut(key[1]) : l.length, y = T.y + shift + n * T.line;
    [[0, a, t.ink], [a, b, SKY], [b, l.length, t.ink]].forEach(([from, to, colour]) => {
      if (to <= from) return;
      ctx.fillStyle = colour; ctx.fillText(l.slice(from, to), T.x + ctx.measureText(l.slice(0, from)).width, y);
    });
    at += l.length + 1;
  });
  const name = clean(d.name), role = clean(d.role);
  rightText(ctx, name && role ? name + ',' : name, { ...QUOTE.name, y: QUOTE.name.y - shift }, t.ink);
  rightText(ctx, role, { ...QUOTE.role, y: QUOTE.role.y - shift }, t.ink);
  drawLines(ctx, [LAYOUT.footer.text], QUOTE.footer.x, QUOTE.footer.y, QUOTE.footer, t.footer);
  drawLogo(ctx, t);
}

const jobTitle = (d) => {
  const sizes = JOB.titleSizes.map(size => ({ ...JOB.title, size }));
  return sizes.find(s => { const l = wrap(d.title, s); return l.length <= s.lines && !tooWide(l, s); }) || sizes[sizes.length - 1];
};
/* The lines beside the pay: "per hour", then "plus super". */
const payLines = (d) => [clean(d.per) && 'per ' + clean(d.per), clean(d.super)].filter(Boolean);
function payStyle(d) {
  const beside = payLines(d), room = beside.length ? JOB.payGap + Math.max(...beside.map(l => textWidth(l, JOB.small))) : 0;
  return { ...JOB.pay, max: JOB.payRight - JOB.pay.x - room };
}
// Wraps as the template does, or a little wider and then smaller if that's what it takes to fit.
const pointStyle = (p) => {
  const all = JOB.pointFits.map(x => ({ ...JOB.point, ...x }));
  return all.find(s => { const l = wrap(p, s); return l.length <= s.lines && !tooWide(l, s); }) || all[0];
};
const jobPoints = (d) => [0, 1, 2, 3].map(i => clean(d['why' + i]));
/* A first and last name, each at least 2 letters, so "Mat" and "Mat J." don't pass. */
const fullName = (t) => clean(t).split(' ').filter(w => (w.match(/\p{L}/gu) || []).length > 1).length > 1;
function checkJob(d) {
  const out = [], add = (field, text) => out.push({ field, text });
  lineRule(add, 'title', 'the job title', d.title, jobTitle(d), JOB.title.lines);
  lineRule(add, 'sub', 'the line about the role', d.sub, JOB.sub, JOB.sub.lines);
  if (clean(d.pay) && tooSmall(clean(d.pay), payStyle(d))) add('pay', 'The pay is too long. Keep it to an amount or a range, such as $32-$34.');
  [['location', 'the location'], ['type', 'the type of work']].forEach(([k, name]) => {
    if (!clean(d[k])) add(k, `Add ${name}.`);
    else if (tooSmall(clean(d[k]), JOB.fact)) add(k, `${name[0].toUpperCase() + name.slice(1)} is too long.`);
  });
  jobPoints(d).forEach((p, i) => lineRule(add, 'why' + i, `reason ${i + 1}`, p, pointStyle(p), JOB.point.lines));
  if (!clean(d.name)) add('name', 'Add the consultant\'s name.');
  else if (!fullName(d.name)) add('name', 'Add the consultant\'s surname. The image needs their first and last name.');
  else if (tooSmall('Apply now or contact ' + clean(d.name), JOB.contact)) add('name', 'The consultant\'s name is too long.');
  if (!/^\S+@\S+\.\S+$/.test(clean(d.email))) add('email', 'Add the consultant\'s email address.');
  else if (tooSmall(clean(d.email), JOB.email)) add('email', 'The email address is too long.');
  return out;
}
function drawJob(ctx, d, t) {
  const J = JOB, line = (text, s, colour) => drawLines(ctx, [text], s.x, s.y, s.max ? shrink(text, s) : s, colour);
  const T = jobTitle(d), title = wrap(d.title, T).slice(0, T.lines), P = J.panel;
  const down = title.length < 2 ? J.title.line / 2 : 0;       // a 1-line title: share the space above and below
  line('NOW HIRING', { ...J.label, y: J.label.y + down }, SKY);
  drawLines(ctx, title, T.x, T.y + down, T, t.ink);
  drawLines(ctx, wrap(d.sub, J.sub).slice(0, J.sub.lines), J.sub.x, J.sub.y - down, J.sub, t.dark ? '#D0DBE6' : t.ink);

  roundRect(ctx, P.x, P.y, P.w, P.h, P.radius); ctx.fillStyle = t.dark ? t.box : '#DDEFFB'; ctx.fill();
  const pay = clean(d.pay), facts = [[PIN, 0, clean(d.location)], [CASE, 1, clean(d.type)]];
  const fact = (path, text, dx, dy, y) => {
    ctx.save(); ctx.translate(dx, dy); ctx.fillStyle = SKY; ctx.fill(new Path2D(path), 'evenodd'); ctx.restore();
    drawLines(ctx, [text], J.fact.x + dx, y, shrink(text, J.fact), t.ink);
  };
  if (pay) {
    const s = payStyle(d), beside = payLines(d), size = shrink(pay, s);
    drawLines(ctx, [pay], s.x, s.y - (s.size - size.size) * 0.3, size, SKY);
    drawLines(ctx, beside, s.x + textWidth(pay, size) + J.payGap, J.perY + (2 - beside.length) * J.small.line / 2, J.small, t.ink);
    facts.forEach(([path, i, text]) => fact(path, text, 0, 0, J.fact.y[i]));
  } else {                                                    // no pay in the ad: place and type side by side
    facts.forEach(([path, i, text]) => fact(path, text, i ? -83 : -573, i ? -22.8 : 22.2, 630));
  }

  line('Why this role:', J.why, t.ink);
  jobPoints(d).forEach((p, i) => {
    const b = J.boxes[i], s = pointStyle(p), lines = wrap(p, s).slice(0, s.lines), x = b.x + J.dotX, y = b.y + J.dotY;
    roundRect(ctx, b.x, b.y, J.w, J.h, P.radius); ctx.fillStyle = t.box; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, J.dotR, 0, 7); ctx.fillStyle = SKY; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 10.3, y - 0.5); ctx.lineTo(x - 3.3, y + 6.6); ctx.lineTo(x + 10.4, y - 7.6);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.lineCap = 'round'; ctx.lineJoin = 'miter'; ctx.stroke();
    drawLines(ctx, lines, b.x + J.pointX, b.y + J.pointY + (2 - lines.length) * s.line / 2, s, t.ink);
  });
  line(clean(d.name) ? 'Apply now or contact ' + clean(d.name) : 'Apply now', J.contact, t.ink);
  line(clean(d.email), J.email, SKY);
  line(LAYOUT.footer.text, J.site, t.source);
  drawLogo(ctx, t, t.dark ? J.navyLogo : LAYOUT.logo);
}

function drawLogo(ctx, t, box = NEW_LOGO) {
  const img = t.dark ? whiteLogo : logo;
  if (img.naturalWidth) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, box.x, box.y, box.w, box.h); }
}
/* The burst on its own, cut out of the hub's logo and recoloured. */
let burstCanvas = null;
function getBurst() {
  if (burstCanvas || !whiteLogo.naturalWidth) return burstCanvas;
  const c = document.createElement('canvas'), w = c.width = whiteLogo.naturalWidth, h = c.height = whiteLogo.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(whiteLogo, 0, 0);
  const px = x.getImageData(0, 0, w, h), D = px.data;
  let l = w, r = 0, top = h, bottom = 0;
  for (let i = 0; i < D.length; i += 4) {
    if (D[i + 3] && D[i + 2] - D[i] < 60) D[i + 3] = 0;       // the white letters
    if (D[i + 3] > 40) { const n = i / 4, cx = n % w, cy = (n - cx) / w; l = Math.min(l, cx); r = Math.max(r, cx); top = Math.min(top, cy); bottom = Math.max(bottom, cy); }
    D[i] = 0x40; D[i + 1] = 0xA3; D[i + 2] = 0xEB;
  }
  x.putImageData(px, 0, 0);
  burstCanvas = document.createElement('canvas');
  burstCanvas.width = r - l + 1; burstCanvas.height = bottom - top + 1;
  burstCanvas.getContext('2d').drawImage(c, -l, -top);
  return burstCanvas;
}

const TEMPLATES = {
  tips:    { check: checkTips, draw: drawTips },
  stats:   { check: checkStats, draw: drawStats, themed: true },
  percent: { check: checkPercent, draw: drawPercent, themed: true },
  quote:   { check: checkQuote, draw: drawQuote, themed: true },
  job:     { check: checkJob, draw: drawJob, themed: true, themes: ['navy', 'white'] },
};
/* d.template picks the design (tips if it's missing), d.theme the colours. */
const pick = (d) => TEMPLATES[d.template] || TEMPLATES.tips;
const check = (d) => pick(d).check(d);
function draw(canvas, d, scale = 1) {
  const T = pick(d), t = THEMES[d.theme] || THEMES.light, ctx = canvas.getContext('2d');
  if (canvas.width !== LAYOUT.width * scale) { canvas.width = LAYOUT.width * scale; canvas.height = LAYOUT.height * scale; }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (T.themed) { ctx.fillStyle = t.bg; ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height); }
  T.draw(ctx, d, t);
}

const toBlob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('No image'))), type, q));
/* Several images as one PDF, which LinkedIn shows as pages to swipe through.
   One full-page JPEG per page at twice the size, written by hand so the page
   needs no library. */
async function pdf(pages, title) {
  await ready;
  const enc = new TextEncoder(), parts = [], offsets = []; let size = 0;
  const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
  const obj = (n, head, stream) => {
    offsets[n] = size; put(`${n} 0 obj\n`);
    if (stream) { put(`<<${head}/Length ${stream.length}>>\nstream\n`); put(stream); put('\nendstream'); } else put(head);
    put('\nendobj\n');
  };
  const hex = Array.from('\ufeff' + clean(title), c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`);
  obj(3, `<</Title<${hex}>/Creator(Fuse Social Post Generator)>>`);
  for (let i = 0; i < pages.length; i++) {
    const n = 4 + i * 3, c = document.createElement('canvas');
    draw(c, pages[i], 2);
    const jpg = new Uint8Array(await (await toBlob(c, 'image/jpeg', 0.92)).arrayBuffer());
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 810 1012.5]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, '', enc.encode('q 810 0 0 1012.5 0 0 cm /I Do Q'));
    obj(n + 2, `/Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, jpg);
  }
  const at = size, count = offsets.length;
  put(`xref\n0 ${count}\n0000000000 65535 f \n` + offsets.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  put(`trailer\n<</Size ${count}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${at}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
/* One image as a PNG. */
async function png(d) {
  await ready;
  const c = document.createElement('canvas'); draw(c, d);
  return toBlob(c, 'image/png');
}

/* The icon as an SVG, for the picker. Takes the colour of the text around it. */
function iconSvg(key) {
  const icon = ICONS[key];
  const paint = icon.d ? `fill="currentColor" d="${icon.d}"` : `fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round" d="${icon.s}"`;
  return `<svg viewBox="-2 ${(icon.h - 100) / 2 - 2} 104 104" aria-hidden="true"><path ${paint}/></svg>`;
}
/* Which box's icon (0 to 3) is at this point on the image, or -1. */
function iconAt(x, y) {
  const b = LAYOUT.box, pad = 16;
  return LAYOUT.boxes.findIndex(o => {
    const right = o.x + b.w - b.iconRight, bottom = o.y + b.h - b.iconBottom;
    return x > right - b.icon - pad && x < right + pad && y > bottom - b.icon - pad && y < bottom + pad;
  });
}

return { ICONS, TEMPLATES, THEMES, ready, draw, check, pdf, png, fullName, hidesSub, bareQuote, iconSvg, iconAt };
})();
