const chapters = [
  [0, 'Start with a brief'],
  [4.3, 'Follow the handoffs'],
  [13.7, 'See both candidates'],
  [19.4, 'Inspect the run'],
  [24.5, 'Review the exact cut'],
  [31.3, 'Try the example']
];

const cues = [
  [0.22, 2.42, 'Give your video team a clear brief,'],
  [2.75, 4.16, 'then see what happens to it.'],
  [4.65, 6.92, 'This is Kujo VideoOps Factory.'],
  [7.35, 9.75, 'The producer hands the work to a creative director,'],
  [10.01, 11.8, 'the assets get checked,'],
  [11.8, 13.76, 'and the editor builds the video from that plan.'],
  [14.21, 16.5, 'Here, one Software Factory campaign'],
  [16.5, 19.4, 'becomes a landscape launch clip and a portrait cutdown.'],
  [19.82, 22.3, 'You can inspect the handoffs, open both renders,'],
  [22.3, 24.49, 'and see how long each run took.'],
  [24.94, 27.56, 'Review stays tied to the exact video file.'],
  [27.97, 31.25, 'If a required check is missing, that candidate stays pending.'],
  [31.69, 33.95, 'Start with this example, change the brief,'],
  [33.95, 36.3, 'and build your next factory with Kujo.']
];

const video = document.querySelector('video');
const transcript = document.querySelector('#lines');
const chapterList = document.querySelector('#chapters');
const captionToggle = document.querySelector('#captions');

function timeLabel(seconds) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(Math.floor(seconds % 60)).padStart(2, '0');
  return minutes + ':' + remainder;
}

function seekButton(time) {
  const button = document.createElement('button');
  button.type = 'button';
  button.addEventListener('click', () => {
    video.currentTime = time;
    syncChapter();
  });
  return button;
}

const chapterButtons = chapters.map(([time, name]) => {
  const item = document.createElement('li');
  const button = seekButton(time);
  const stamp = document.createElement('span');
  stamp.className = 'time';
  stamp.textContent = timeLabel(time);
  button.append(stamp, document.createTextNode(name));
  item.append(button);
  chapterList.append(item);
  return button;
});

function syncChapter() {
  const active = chapters.findLastIndex(([time]) => video.currentTime >= time);
  chapterButtons.forEach((button, index) => {
    if (index === active) {
      button.setAttribute('aria-current', 'true');
    } else {
      button.removeAttribute('aria-current');
    }
  });
}

for (const event of ['loadedmetadata', 'timeupdate', 'seeked']) {
  video.addEventListener(event, syncChapter);
}
syncChapter();

const track = typeof VTTCue === 'function' ? video.addTextTrack('captions', 'English', 'en') : null;
if (track) {
  track.mode = 'hidden';
  for (const [start, end, words] of cues) {
    track.addCue(new VTTCue(start, end, words));
  }
  captionToggle.disabled = false;
  captionToggle.addEventListener('click', () => {
    track.mode = track.mode === 'showing' ? 'hidden' : 'showing';
  });
  video.textTracks.addEventListener('change', () => {
    captionToggle.setAttribute('aria-pressed', String(track.mode === 'showing'));
  });
}

for (const [time, , words] of cues) {
  const item = document.createElement('li');
  const button = seekButton(time);
  button.className = 'time';
  button.textContent = timeLabel(time);
  button.setAttribute('aria-label', 'Seek to ' + timeLabel(time));
  item.append(button, document.createTextNode(words));
  transcript.append(item);
}
