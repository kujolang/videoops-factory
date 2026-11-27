/* The paused HyperFrames timeline uses Motion's easing curves for each camera move. */
const timeline = gsap.timeline({ paused: true });
const travel = Motion.cubicBezier(0.22, 0.72, 0.23, 1);
const settle = Motion.cubicBezier(0.2, 0.65, 0.25, 1);
const chapters = [
  { id: 'overview', at: 0, end: 4.3 },
  { id: 'handoffs', at: 4.3, end: 13.7 },
  { id: 'deliverables', at: 13.7, end: 19.4 },
  { id: 'evidence', at: 19.4, end: 24.5 },
  { id: 'review', at: 24.5, end: 31.3 },
  { id: 'close', at: 31.3, end: 38 }
];

function camera(at, duration, { x, y, scale }) {
  timeline.to('#camera', { x, y, scale, duration, ease: travel }, at);
}

function highlight(at, end, { x, y, width, height }) {
  timeline.set('#focus', { x, y, width, height }, at);
  timeline.to('#focus', { opacity: 1, duration: 0.3, ease: settle }, at);
  timeline.to('#focus', { opacity: 0, duration: 0.3, ease: settle }, end - 0.3);
}

timeline.set('#camera', { x: 0, y: -16, scale: 0.613 });
timeline.fromTo('#monitor', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: travel }, 0);
timeline.fromTo('#progress', { scaleX: 0 }, { scaleX: 1, duration: 38, ease: 'none' }, 0);

camera(4.05, 1.05, { x: -162, y: -215, scale: 0.91 });
highlight(5.1, 7.7, { x: 98, y: 83, width: 603, height: 134 });
camera(7.7, 1.15, { x: -610, y: -223, scale: 0.94 });
highlight(8.85, 12.9, { x: 160, y: 87, width: 838, height: 131 });
camera(12.85, 1.12, { x: 0, y: -16, scale: 0.613 });

timeline.fromTo('#formats', { opacity: 0, scale: 0.975 }, { opacity: 1, scale: 1, duration: 0.78, ease: travel }, 13.57);
timeline.to('#formats', { opacity: 0, scale: 1.025, duration: 0.72, ease: travel }, 18.96);

camera(19.06, 1.18, { x: -1090, y: -471, scale: 1.17 });
highlight(20.24, 23.8, { x: 328, y: 107, width: 766, height: 411 });
camera(23.8, 1.12, { x: -249, y: -103, scale: 0.905 });
timeline.to('#review-screen', { opacity: 1, duration: 0.55, ease: settle }, 24.32);
highlight(24.98, 30.55, { x: 12, y: 136, width: 1128, height: 52 });

camera(30.58, 1.28, { x: 0, y: -16, scale: 0.613 });
timeline.to('#review-screen', { opacity: 0, duration: 0.65, ease: settle }, 31.18);

for (const { id, at, end } of chapters) {
  timeline.fromTo('#' + id, { y: 22, opacity: 0 }, {
    y: 0, opacity: 1, duration: 0.55, ease: travel, immediateRender: false
  }, at);
  if (end < 38) {
    timeline.to('#' + id, { y: -12, opacity: 0, duration: 0.22, ease: settle }, end - 0.22);
  }
}

window.__timelines = window.__timelines || {};
window.__timelines.tour = timeline;
