import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL('../docs/' + path, import.meta.url), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(read('data/tours.js'), sandbox);
const { videos, featured, minimumSeconds, preferredSeconds } = sandbox.window.LeonidaTours;
const zones = (lang) => vm.runInNewContext(
  read('data/entries.' + lang + '.js') + '\nObject.keys(LEONIDA.zones).filter(key => key !== "_none")',
  { window: {} },
);
test('All catalog entries use genuine guide keys shared by both locales', () => {
  const touched = new Set();
  for (const [id, video] of Object.entries(videos)) {
    assert.match(id, /^[\w-]{11}$/);
    assert.ok(video.title.en && video.title.es && video.channel);
    assert.ok(Number.isInteger(video.duration) && video.duration >= minimumSeconds);
    assert.ok(video.date >= '2026-11-19');
    assert.ok(video.stops.length);
    for (const point of video.stops) {
      touched.add(point.zone);
      if (point.start === null) {
        assert.equal(point.until, null);
        assert.equal(point.source, 'listing');
      } else {
        assert.ok(Number.isInteger(point.start) && Number.isInteger(point.until));
        assert.ok(point.start >= 0 && point.until > point.start && point.until <= video.duration);
        assert.ok(['description', 'youtube-chapter'].includes(point.source));
      }
      const same = video.stops.filter((s) => s.start === point.start);
      assert.equal(Boolean(point.shared), same.length > 1);
    }
    if (video.kind === 'story') assert.equal(video.warning, 'story');
    if (video.kind === 'collect') assert.equal(video.warning, 'collectibles');
  }
  for (const lang of ['en', 'es']) assert.deepEqual(touched, new Set(zones(lang)));
});

test('The six featured destinations open a long video or a named sustained chapter', () => {
  assert.equal(featured.length, 6);
  assert.equal(new Set(featured.map((f) => f.name)).size, 6);
  for (const feature of featured) {
    const video = videos[feature.id];
    assert.equal(video.warning, 'scenery');
    assert.ok(video.duration >= preferredSeconds);
    const stop = video.stops.find((s) => s.zone === feature.zone);
    assert.ok(stop && !stop.shared);
    if (stop.start !== null) assert.ok(stop.until - stop.start >= minimumSeconds);
  }
});

test('The index loads locally and links only to the public YouTube watch page', () => {
  for (const page of ['index.html', 'es.html']) {
    const html = read(page);
    const scripts = ['data/tours.js', 'tours.js', 'guide.js'].map((s) => html.indexOf('src="' + s + '"'));
    assert.ok(scripts[0] > -1 && scripts[0] < scripts[1] && scripts[1] < scripts[2]);
  }
  const src = read('tours.js');
  new vm.Script(src);
  assert.match(src, /https:\/\/www\.youtube\.com\/watch\?v=/);
  assert.doesNotMatch(src, /innerHTML|(?:fetch|XMLHttpRequest)\s*\(|localStorage|sessionStorage|iframe|autoplay|ytimg|youtube\.com\/embed/);
});
