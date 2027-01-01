'use strict';
// A three-hour upload may only spend seconds at the selected stop. Count a
// dedicated listing or one continuous, unshared chapter, never a sum of visits.
const sustainedTourSeconds = ({ video, stop }) => {
  if (!['walk', 'drive', 'transit', 'boat', 'explore'].includes(video.kind) || stop.shared) return 0;
  if (stop.start === null) return stop.source === 'listing' ? video.duration : 0;
  return stop.until - stop.start;
};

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
  label.append(field);
  const minutes = data.minimumSeconds / 60;
  const longTours = new Map();
  for (const [key, rows] of byZone) {
    const matches = rows.filter((row) => sustainedTourSeconds(row) >= data.minimumSeconds);
    if (matches.length) longTours.set(key, matches.sort((a, b) => sustainedTourSeconds(b) - sustainedTourSeconds(a)));
  }
  const longFilter = el('label', 'tourFilter');
  const toggle = el('input');
  toggle.type = 'checkbox';
  toggle.id = 'tourLong';
  const areaCount = longTours.size + tr(' areas', ' zonas');
  longFilter.append(toggle, el('span', '', tr('Tours of ', 'Paseos de ') + minutes +
    tr(' min or more', ' min o más')), el('span', 'tourCount', areaCount));
  const localeSort = (a, b) => nameOf(a).localeCompare(nameOf(b), lang);
  const destinations = [...longTours.keys()].sort(localeSort);
  function options(selected) {
    field.replaceChildren();
    field.add(new Option(toggle.checked ? tr('All areas', 'Todas las zonas') :
      tr('Six destinations', 'Seis destinos'), ''));
    // Keep a location with no long tour selected until the reader chooses a
    // different one. Never silently send them to another area or a story video.
    for (const [key, county] of Object.entries(counties)) {
      const group = el('optgroup');
      group.label = county + ' County';
      const keys = [...byZone.keys()].filter((name) => name.startsWith(key + '|'));
      for (const name of keys.sort(localeSort)) {
        if (!toggle.checked || name === selected || longTours.has(name)) {
          const option = new Option(nameOf(name), name);
          if (toggle.checked && !longTours.has(name)) option.className = 'tourUnavailable';
          group.append(option);
        }
      }
      if (group.childElementCount) field.append(group);
    }
    field.value = byZone.has(selected) ? selected : '';
  }
  // The mode precedes the existing county|place key, so old links keep working.
  const isLongLink = requested === 'long' || requested?.startsWith('long:');
  const destination = isLongLink ? requested.slice('long:'.length) : requested;
  toggle.checked = isLongLink && (!destination || byZone.has(destination));
  options(destination);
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
  about.append(el('p', '', tr(
    'The long tour filter counts a full tour of one area or one continuous chapter. It leaves out shared chapters, flights, missions and collectible guides.',
    'El filtro de paseos largos cuenta un recorrido por una zona o un capítulo continuo. Excluye los capítulos compartidos, los vuelos, las misiones y las guías de coleccionables.',
  )));
  root.append(controls, longFilter, intro, status, list, about);
  const isExtra = (v) => v.kind === 'story' || v.kind === 'collect';
  const rank = ({ video, stop }) => {
    if (isExtra(video)) return -3;
    if (video.kind === 'flight') return -2;
    if (stop.source === 'route-start' || (stop.shared && stop.start === null)) return -1;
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
    const fullRoute = timed || stop.shared || stop.source === 'route-start';
    const details = el('p', 'tourDetails', video.channel + ' · ' + total + (fullRoute ? tr(' total', ' en total') : ''));
    const copy = el('div', 'tourCopy');
    copy.append(heading, caption, details);
    if (point) {
      const shared = stop.shared;
      const segment = shared ? tr('Shared chapter', 'Capítulo compartido') : tr('Chapter', 'Capítulo');
      const cue = el('p', 'tourCue', segment + ' · ' + format(stop.until - stop.start));
      cue.append(el('span', 'tourRange', point));
      copy.append(cue);
    } else if (stop.source === 'route-start') {
      copy.append(el('p', 'tourCue', tr('Route starts here · Time in this area unknown',
        'La ruta empieza aquí · Sin duración confirmada en la zona')));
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
  function jump(key) {
    options(key);
    paint();
    field.focus();
  }
  function preview(entry, name) {
    const row = tile(entry, { name });
    const browse = button(name, () => jump(entry.stop.zone), 'tourJump');
    const prefix = toggle.checked ? tr('Long tours in ', 'Paseos largos en ') : tr('All videos for ', 'Todos los vídeos de ');
    browse.setAttribute('aria-label', prefix + name);
    row.querySelector('h3').replaceChildren(browse);
    list.append(row);
  }
  function paint() {
    const key = field.value;
    setHash('paseos' + (toggle.checked ? ':long' : '') + (key ? ':' + key : ''));
    list.replaceChildren();
    if (toggle.checked) {
      if (!key) {
        status.textContent = tr('Longest tour in each area', 'El paseo más largo de cada zona');
        for (const zone of destinations) preview(longTours.get(zone)[0], nameOf(zone));
        return;
      }
      const rows = longTours.get(key) || [];
      status.textContent = nameOf(key) + ' · ' + tr('Long tours', 'Paseos largos') + ' · ' + rows.length;
      if (!rows.length) {
        list.append(el('p', 'tourEmpty', tr(
          'No single tour or chapter of this length is listed for this area.',
          'Todavía no hay un paseo o capítulo de esa duración para esta zona.',
        )), button(tr('See all videos here', 'Ver todos los vídeos de la zona'), () => {
          toggle.checked = false;
          jump(key);
        }), button(tr('Explore ', 'Explorar ') + areaCount, () => jump('')));
      }
      for (const row of rows) list.append(tile(row));
      return;
    }
    if (!key) {
      status.textContent = tr('Six places to start', 'Seis lugares para empezar');
      for (const feature of data.featured) {
        const match = byZone.get(feature.zone)?.find((row) => row.id === feature.id);
        if (match) preview(match, feature.name);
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
  toggle.addEventListener('change', () => {
    options(field.value);
    paint();
  });
  field.addEventListener('change', () => {
    // Keep native keyboard navigation intact while browsing the list.
    const unavailable = field.querySelector('.tourUnavailable');
    if (unavailable && !unavailable.selected) {
      const group = unavailable.parentElement;
      unavailable.remove();
      if (!group.childElementCount) group.remove();
    }
    paint();
  });
  paint();
};
