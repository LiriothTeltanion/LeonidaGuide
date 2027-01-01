'use strict';
// Hosts may prohibit fetch even for same-origin files. The adjacent data script
// is static, shared by both locales, and never contacts a streaming provider.
window.showLeonidaTours = ({ english, el, button, link, modal, setHash, zones, back }, requested) => {
  const data = window.LeonidaTours;
  const tr = (en, es) => (english ? en : es);
  const title = tr('Area videos', 'Vídeos por zona');
  const host = modal(title, 'paseos');
  const root = el('section', 'areaTours');
  root.id = 'area-tours';
  root.setAttribute('aria-label', title);
  host.append(root);
  if (!data?.videos || !Array.isArray(data.featured)) {
    root.append(el('p', '', tr('Video index unavailable.', 'El índice de vídeos no está disponible.')));
    root.append(button(tr('Walkthrough', 'Recorrido'), back));
    return;
  }

  const lang = english ? 'en' : 'es';
  const format = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const mm = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
    return (h ? h + ':' : '') + mm + ':' + String(seconds % 60).padStart(2, '0');
  };
  const names = {
    walk: tr('Walk', 'A pie'),
    transit: tr('Transit', 'Transporte'),
    drive: tr('Drive', 'En coche'),
    boat: tr('Boat', 'En barco'),
    explore: tr('Exploration', 'Exploración'),
    flight: tr('Flyover', 'Sobrevuelo'),
    collect: tr('Collectibles', 'Coleccionables'),
    story: tr('Mission', 'Misión'),
  };
  const counties = { vicedale: 'Vice-Dale', mariana: 'Mariana', kelly: 'Kelly', leonard: 'Leonard', lummox: 'Lummox' };
  const nameOf = (key) => {
    if (key.endsWith('|')) return counties[key.slice(0, -1)] + ' County';
    if (key === 'vicedale|vcia') return 'VCIA';
    if (key === 'kelly|mckittrick farm') return 'McKittrick Farm';
    if (key === 'leonard|cecilia’s mansion') return 'Cecilia’s Mansion';
    return zones[key][2].split(' · ')[0];
  };
  const byZone = new Map(Object.keys(zones).filter((k) => k !== '_none').map((k) => [k, []]));
  for (const [id, video] of Object.entries(data.videos)) {
    // Build the destination from a validated ID, never from text or user data.
    if (!/^[A-Za-z0-9_-]{11}$/.test(id) || !Number.isInteger(video.duration)) continue;
    for (const stop of video.stops) {
      if (stop.start !== null && (!Number.isInteger(stop.start) || stop.start < 0 ||
          !Number.isInteger(stop.until) || stop.until <= stop.start || stop.until > video.duration)) continue;
      byZone.get(stop.zone)?.push({ id, video, stop });
    }
  }
  const label = el('label', 'tourField', tr('Explore a place', 'Explorar una zona'));
  const field = el('select');
  field.id = 'tourZone';
  field.add(new Option(tr('Six destinations', 'Seis destinos'), ''));
  for (const [key, county] of Object.entries(counties)) {
    const group = el('optgroup');
    group.label = county + ' County';
    const keys = [...byZone.keys()].filter((name) => name.startsWith(key + '|'));
    keys.sort((a, b) => nameOf(a).localeCompare(nameOf(b), lang));
    for (const name of keys) group.append(new Option(nameOf(name), name));
    field.append(group);
  }
  field.value = byZone.has(requested) ? requested : '';
  label.append(field);
  const intro = el('p', 'tourNote', tr(
    'YouTube opens in a new tab. Locations and events may contain spoilers.',
    'YouTube se abre en otra pestaña. Los lugares y los eventos pueden revelar sorpresas.',
  ));
  const list = el('div', 'tourList');
  const status = el('p', 'tourStatus');
  status.setAttribute('role', 'status');
  const controls = el('div', 'tourControls');
  controls.append(label, button(tr('Walkthrough', 'Recorrido'), back));
  const about = el('details', 'tourSource');
  about.append(el('summary', '', tr('About the references', 'Sobre los enlaces')));
  about.append(el('p', '', tr(
    'We checked public YouTube listings and chapter markers on 1 January 2027. Videos run at least 20 minutes. A chapter may be shorter or cover several places. Its end is a guide, not a playback limit.',
    'Cotejamos las fichas públicas y los capítulos de YouTube el 1 de enero de 2027. Cada vídeo dura al menos 20 minutos. Un capítulo puede ser más corto o abarcar varios lugares. Al terminar el tramo, el vídeo sigue.',
  )));
  root.append(controls, intro, status, list, about);
  const isExtra = (v) => v.kind === 'story' || v.kind === 'collect';
  const rank = ({ video, stop }) => {
    if (isExtra(video)) return -3;
    if (video.kind === 'flight') return -2;
    if (stop.shared && stop.start === null) return -1;
    return stop.start === null ? video.duration : stop.until - stop.start;
  };
  function tile({ id, video, stop }, feature) {
    const row = el('article', 'tourRow');
    const place = feature?.name || nameOf(stop.zone);
    const timed = stop.start !== null;
    const point = stop.start === null ? '' : format(stop.start) + ' – ' + format(stop.until);
    const total = format(video.duration);
    const heading = el('h3', '', feature ? place : video.title[lang]);
    const caption = el('p', 'tourCaption', feature ? video.title[lang] : names[video.kind]);
    const details = el('p', 'tourDetails', video.channel + ' · ' + total + (timed ? tr(' total', ' en total') : ''));
    const copy = el('div', 'tourCopy');
    copy.append(heading, caption, details);
    if (point) {
      const shared = stop.shared;
      const segment = shared ? tr('Shared chapter', 'Capítulo compartido') : tr('Chapter', 'Capítulo');
      const cue = el('p', 'tourCue', segment + ' · ' + format(stop.until - stop.start));
      cue.append(el('span', 'tourRange', point));
      copy.append(cue);
    } else if (stop.shared) {
      copy.append(el('p', 'tourCue', tr('Route · arrival time unknown', 'Ruta sin minuto de llegada')));
    }
    if (video.warning === 'discoveries') {
      copy.append(el('p', 'tourWarning', tr('Reveals discoveries', 'Revela hallazgos')));
    }
    const when = stop.start ? format(stop.start) : tr('Start', 'Inicio');
    const target = 'https://www.youtube.com/watch?v=' + id + (stop.start ? '&t=' + stop.start + 's' : '');
    const a = link(when, target);
    a.setAttribute('aria-label', [when, place, video.title[lang], video.channel,
      tr('YouTube, new tab', 'YouTube, pestaña nueva')].join(' · '));
    row.append(copy, a);
    return row;
  }
  function paint() {
    const key = field.value;
    setHash(key ? 'paseos:' + key : 'paseos');
    list.replaceChildren();
    if (!key) {
      status.textContent = tr('Six places to start', 'Seis lugares para empezar');
      for (const feature of data.featured) {
        const match = byZone.get(feature.zone)?.find((row) => row.id === feature.id);
        if (match) {
          const row = tile(match, feature);
          const browse = button(feature.name, () => {
            field.value = feature.zone;
            paint();
            field.focus();
          }, 'tourJump');
          browse.setAttribute('aria-label', tr('All videos for ', 'Todos los vídeos de ') + feature.name);
          row.querySelector('h3').replaceChildren(browse);
          list.append(row);
        }
      }
      return;
    }
    const all = byZone.get(key).slice().sort((a, b) => rank(b) - rank(a));
    const routes = all.filter((x) => !isExtra(x.video));
    const extras = all.filter((x) => isExtra(x.video));
    status.textContent = nameOf(key) + ' · ' + tr('References', 'Referencias') + ' ' + all.length;
    if (!routes.length) list.append(el('p', 'tourEmpty', tr(
      'No verified free-roam tour here yet.',
      'Sin paseo libre verificado para esta zona.',
    )));
    for (const row of routes) list.append(tile(row));
    if (extras.length) {
      const spoiler = el('details', 'tourExtra');
      spoiler.append(el('summary', '', tr('Missions or collectibles · spoilers', 'Misiones o coleccionables · spoilers')));
      for (const row of extras) spoiler.append(tile(row));
      list.append(spoiler);
    }
  }
  field.addEventListener('change', paint);
  paint();
};
