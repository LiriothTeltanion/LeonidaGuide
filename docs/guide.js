'use strict';
(() => {
  // Language affects presentation only. Use canonical keys for progress and choices.
  const english = document.documentElement.lang === 'en';
  const labels = window.leonidaEnglish?.ui || Object.create(null);
  const renderLabel = (s) => (Object.hasOwn(labels, s) ? labels[s] : s);
  const reverseLabels = new Map(Object.entries(labels).map(([key, value]) => [value, key]));
  const rawChoice = (s) => reverseLabels.get(s) ?? s;
  const types = {
    'wa-landmark': ['WAiNK · lugares', 'WAiNK landmarks'],
    'wa-curiosity': ['WAiNK · curiosidades', 'WAiNK curiosities'],
    'wa-sculpture': ['WAiNK · esculturas', 'WAiNK sculptures'],
    'wa-tag': ['WAiNK · grafitis', 'WAiNK tags'],
    'wa-peewees': ['WAiNK · Peewees', 'WAiNK Peewees'],
    submarino: ['Bajo el agua', 'Underwater'],
    lectura: ['Lecturas', 'Reading'],
    intercambio: ['Intercambio', 'Book exchange'],
    meditacion: ['Meditación', 'Meditation'],
    poster: ['Póster', 'Poster'],
    canasta: ['Canastas', 'Hoops'],
    reloj: ['Relojes', 'Watches'],
    dron: ['Drones', 'Drones'],
    'tesoro-kenton': ['Tesoros de Kenton', 'Kenton treasures'],
    'estilo-jason': ['Estilos de Jason', 'Jason’s styles'],
    'estilo-lucia': ['Estilos de Lucía', 'Lucia’s styles'],
    tatuaje: ['Tatuajes', 'Tattoos'],
    'bajo-puente': ['Bajo puentes', 'Under bridges'],
    'vuelo-cuchillo': ['Vuelo a cuchillo', 'Knife flight'],
    'salto-base': ['Salto BASE', 'BASE jump'],
    'reto-carrera': ['Retos de carreras', 'Race challenges'],
    'fauna-caza': ['Caza', 'Hunting'],
    'fauna-peces': ['Peces', 'Fish'],
    'fauna-mamiferos': ['Mamíferos', 'Mammals'],
    'fauna-perros-gatos': ['Perros y gatos', 'Cats and dogs'],
    'fauna-reptiles': ['Reptiles', 'Reptiles'],
    'fauna-aves': ['Aves', 'Birds'],
    'fauna-acuaticos': ['Fauna acuática', 'Aquatic wildlife'],
    galeria: ['Galería', 'Gallery'],
    circuito: ['Circuito', 'Circuit'],
    'fauna-other': ['Otra fauna', 'Other wildlife'],
  };
  const moreKinds = Object.fromEntries(Object.entries(types).map(([k, v]) => [k, v[+english]]));
  // The language switch keeps the visible mission. Local records share one versioned namespace.
  // Carry map controls between languages once, within this tab. Never put a search
  // (which can match a private note) in the URL, analytics or an account backup.
  const mapTransferKey = 'leonida:atlas-language:' + new URL('.', location.href).pathname;
  let readMapView;
  function takeMapView() {
    try {
      const stored = sessionStorage.getItem(mapTransferKey);
      if (!stored) return;
      sessionStorage.removeItem(mapTransferKey);
      const view = JSON.parse(stored);
      if (view.hash !== location.hash || view.lang !== document.documentElement.lang ||
          Date.now() - view.at < 0 || Date.now() - view.at > 120000 ||
          ![view.at, view.cx, view.cy, view.zoom, view.yaw, view.pitch].every(Number.isFinite) ||
          typeof view.search !== 'string' || view.search.length > 140) return;
      return view;
    } catch {
      // Disabled storage must not prevent navigation to a public map link.
    }
  }
  for (const a of document.querySelectorAll('.language-link')) {
    const target = a.getAttribute('href');
    const link = () => {
      a.href = target + location.search + location.hash;
    };
    link();
    a.addEventListener('focus', link);
    a.addEventListener('pointerdown', link);
    a.addEventListener('click', (event) => {
      link();
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !readMapView) return;
      const view = readMapView();
      if (!view) return;
      try {
        sessionStorage.setItem(mapTransferKey, JSON.stringify({
          ...view, hash: location.hash, lang: a.hreflang, at: Date.now(),
        }));
      } catch {
        // The selected pin still travels in the fragment.
      }
    });
  }
  // Default to the local illustrations. A visitor can explicitly load external media for this tab.
  const allowPhotos = new URLSearchParams(location.search).get('photos') === '1';
  const mediaSwitch = document.getElementById('photoPermission');
  mediaSwitch.setAttribute('aria-pressed', String(allowPhotos));
  mediaSwitch.title = english
    ? 'Load external images from PowerPyx, GTA BOOM, GTA6Help and YouTube'
    : 'Cargar imágenes externas de PowerPyx, GTA BOOM, GTA6Help y YouTube';
  mediaSwitch.onclick = () => {
    const url = new URL(location.href);
    if (allowPhotos) url.searchParams.delete('photos');
    else url.searchParams.set('photos', '1');
    location.assign(url.href);
  };

  const D = LEONIDA,
    $ = (s) => document.getElementById(s),
    el = (t, c = '', s = '') => {
      let x = document.createElement(t);
      if (c) x.className = c;
      x.textContent = s;
      return x;
    };
  const button = (t, fn, c = '') => {
    let b = el('button', c, t);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const line = (...nodes) => {
    const x = el('div', 'line');
    x.append(...nodes);
    return x;
  };
  const number = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, english ? ',' : '.');
  const entryUnit = (n) => (n === 1 ? renderLabel(' ficha') : renderLabel(' fichas'));
  const objectiveUnit = (n) => (n === 1 ? renderLabel(' objetivo') : renderLabel(' objetivos'));
  const fold = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const iso = () => new Date().toISOString(),
    str = (x) => typeof x === 'string',
    obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const L = {
    all: renderLabel('Todas'),
    mision: renderLabel('Misiones'),
    secreto: renderLabel('Secretos'),
    easter: renderLabel('Curiosidades'),
    actividad: renderLabel('Actividades'),
    coleccionable: renderLabel('Coleccionables'),
    tienda: renderLabel('Tiendas'),
  };
  const colors = {
    mision: '#acead3',
    secreto: '#ffba9e',
    easter: '#f5dd87',
    actividad: '#85d8ff',
    coleccionable: '#cbb7f9',
    tienda: '#f7a7cb',
  };
  const statuses = {
    planned: renderLabel('Pendiente'),
    playing: renderLabel('En curso'),
    done: renderLabel('Completada'),
    retry: renderLabel('Reintentar'),
  };
  const kindNames = {
    propia: renderLabel('Ficha propia'),
    'm-historia': renderLabel('Historia'),
    'm-opcional': renderLabel('Opcionales'),
    'm-secundaria': renderLabel('Secundarias'),
    easter: renderLabel('Curiosidades'),
    secreto: renderLabel('Secretos'),
    tienda: renderLabel('Tiendas'),
    carta: renderLabel('Cartas'),
    salto: renderLabel('Saltos'),
    flamenco: renderLabel('Flamencos'),
  };
  const kind = (k) => moreKinds[k] || kindNames[k] || k[0].toUpperCase() + k.slice(1).replaceAll('-', ' ');
  const zoneName = (k) => (k === '_none' ? renderLabel('Sin zona indicada') : D.zones[k][2]);
  const all = D.items.map(([id, layer, type, title, sub, zone, source, anchor]) => ({
    id,
    layer,
    type,
    title,
    sub,
    zone,
    source,
    anchor,
    terms: fold(
      [
        id,
        title,
        sub,
        kind(type),
        zoneName(zone),
        ...(D.details[id]?.steps || []),
        ...(D.details[id]?.text || []),
      ].join(' '),
    ),
  }));
  const byId = new Map(all.map((x) => [x.id, x])),
    legacyKeys = new Set(D.keys),
    storage = 'leonida-public/v1';
  for (const k of Object.keys(D.legacyFinal)) legacyKeys.add('legacy-' + k);
  const fresh = () => ({
    app: 'leonida-maestra',
    version: 1,
    schema: 'leonida.maestra/1',
    records: {},
    route: [],
    book: {},
    edition: 8,
    extras8: {},
    personal: {},
    sessions: {},
    events: [],
    last: null,
    updated: iso(),
  });
  const fields = ['note', 'alternative', 'secret', 'stealth'];
  const blank = () => ({
    status: 'planned',
    favorite: false,
    note: '',
    alternative: '',
    secret: '',
    stealth: '',
    next: '',
    date: '',
    due: '',
    priority: false,
    pin: null,
    checked: [],
    updated: iso(),
  });
  const warn = (s) => {
    $('notice').hidden = !s;
    $('notice').textContent = s;
  };
  const assert = (b, t = renderLabel('La copia tiene campos incompatibles.')) => {
    if (!b) throw Error(t);
  };
  /* Additive data model. The app id, origin, storage key and file header stay compatible with the 6.0 reader. */
  const standard = all.slice(),
    official = new Set(standard.map((x) => x.id));
  const localDay = (date = new Date()) =>
    new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const dayText = (day) => (day ? day.split('-').reverse().join('-') : renderLabel('Sin fecha'));
  const uid = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(16).padStart(2, '0')).join('');
  const ident = (s) => str(s) && /^[a-f0-9]{20}$/.test(s);
  const ownId = (s) => str(s) && /^u-[a-f0-9]{20}$/.test(s);
  const validateDay = (s) =>
    str(s) &&
    (!s ||
      (/^\d{4}-\d\d-\d\d$/.test(s) &&
        Number.isFinite(Date.parse(s)) &&
        new Date(s).toISOString().slice(0, 10) === s));
  const textValue = (s, max = 2400) => {
    assert(str(s) && s.length <= max);
    return s;
  };
  const markValid = (v) =>
    v === null ||
    (Array.isArray(v) &&
      v.length === 2 &&
      v.every((n, i) => Number.isFinite(n) && n >= 0 && n <= (i ? 1100 : 1000)));
  const copyValue = (v) => JSON.parse(JSON.stringify(v));
  function extraRecord(r, o) {
    for (const field of ['date', 'due']) {
      assert(validateDay(r[field] ?? ''));
      o[field] = r[field] ?? '';
    }
    o.next = textValue(r.next ?? '', 480);
    o.pin = r.pin ?? null;
    assert(markValid(o.pin));
    o.priority = r.priority ?? false;
    assert(typeof o.priority === 'boolean');
  }
  function syncPersonal() {
    all.splice(0, all.length, ...standard);
    byId.clear();
    for (const [id, v] of Object.entries(memory.personal)) {
      const item = {
        ...v,
        id,
        type: 'propia',
        source: null,
        anchor: '',
        terms: fold([id, v.title, v.sub, L[v.layer], zoneName(v.zone), 'propia'].join(' ')),
      };
      all.push(item);
    }
    for (const item of all) byId.set(item.id, item);
  }
  function cleanExtras(raw, result, time) {
    assert(
      [7, 8].includes(raw.edition ?? 7),
      renderLabel('Esta copia procede de otra edición. Consérvala sin cambios.'),
    );
    assert(obj(raw.personal ?? {}) && obj(raw.sessions ?? {}) && Array.isArray(raw.events ?? []));
    for (const [id, v] of Object.entries(raw.personal || {})) {
      assert(
        ownId(id) &&
          obj(v) &&
          Object.hasOwn(L, v.layer) &&
          v.layer !== 'all' &&
          Object.hasOwn(D.zones, v.zone),
      );
      const title = textValue(v.title, 110);
      assert(title.trim());
      const geo = v.geo ?? null;
      assert(
        geo === null ||
          (Array.isArray(geo) && geo.length === 2 && geo.every((x) => str(x) && x.length <= 140)),
      );
      result.personal[id] = {
        title,
        layer: v.layer,
        zone: v.zone,
        sub: textValue(v.sub),
        geo,
        updated: time(v.updated),
      };
    }
    const known = (id) => str(id) && (official.has(id) || Object.hasOwn(result.personal, id));
    for (const [id, v] of Object.entries(raw.sessions || {})) {
      assert(
        ident(id) &&
          obj(v) &&
          validateDay(v.date) &&
          v.date &&
          ['plan', 'played'].includes(v.mode) &&
          Number.isInteger(v.minutes) &&
          v.minutes >= 0 &&
          v.minutes <= 1440,
      );
      assert(
        Array.isArray(v.links) &&
          v.links.every(known) &&
          v.links.length <= 4000 &&
          typeof v.archived === 'boolean',
      );
      const title = textValue(v.title, 110);
      assert(title.trim());
      result.sessions[id] = {
        title,
        date: v.date,
        minutes: v.minutes,
        mode: v.mode,
        body: textValue(v.body),
        next: textValue(v.next, 480),
        links: [...new Set(v.links)],
        archived: v.archived,
        updated: time(v.updated),
      };
    }
    const seen = new Set();
    for (const e of raw.events || []) {
      assert(obj(e) && ident(e.id) && !seen.has(e.id) && str(e.key) && Object.hasOwn(eventKeys, e.kind));
      seen.add(e.id);
      if (e.kind === 'records' || e.kind === 'personal')
        assert(known(e.key) && (e.kind === 'records' || ownId(e.key)));
      if (e.kind === 'sessions') assert(ident(e.key));
      if (e.kind === 'book') assert(legacyKeys.has(e.key));
      if (e.kind === 'route') assert(e.key === 'route');
      for (const row of [e.before, e.after]) {
        assert(row === null || (obj(row) && Object.keys(row).every((k) => eventKeys[e.kind].includes(k))));
        if (row)
          for (const v of Object.values(row))
            assert(
              v === null ||
                ['boolean', 'number'].includes(typeof v) ||
                (str(v) && v.length <= 2400) ||
                (Array.isArray(v) &&
                  v.length <= 6000 &&
                  v.every((y) => Number.isFinite(y) || (str(y) && y.length <= 180))),
            );
      }
      assert(e.undoOf == null || ident(e.undoOf));
      result.events.push({
        id: e.id,
        key: e.key,
        kind: e.kind,
        at: time(e.at),
        label: textValue(e.label, 130),
        before: e.before,
        after: e.after,
        undoOf: e.undoOf || null,
      });
    }
    result.events.sort((a, b) => a.at.localeCompare(b.at));
  }
  const eventKeys = {
    records: [
      'checked',
      'status',
      'note',
      'alternative',
      'secret',
      'stealth',
      'favorite',
      'next',
      'pin',
      'date',
      'due',
      'priority',
    ],
    personal: ['title', 'sub', 'zone', 'layer'],
    book: ['text', 'checked'],
    sessions: ['title', 'mode', 'body', 'next', 'minutes', 'date', 'archived', 'links'],
    route: ['route'],
  };
  const changes = {
    status: renderLabel('Estado'),
    checked: renderLabel('Objetivos'),
    favorite: renderLabel('Favorita'),
    note: renderLabel('Nota'),
    alternative: renderLabel('Alternativa'),
    secret: renderLabel('Secreto'),
    stealth: renderLabel('Sigilo'),
    next: renderLabel('Siguiente paso'),
    date: renderLabel('Fecha del avance'),
    due: renderLabel('Fecha prevista'),
    priority: renderLabel('Prioridad'),
    pin: renderLabel('Marcador personal'),
  };
  let lastSaved = null,
    lastRoute = [],
    editing = null;
  function addEvent(kind, key, before, after, label, undoOf = null) {
    const at = iso(),
      last = memory.events.at(-1),
      phrase = Object.keys(after || {})
        .sort()
        .join('|');
    const mergeKey = kind + '-' + key + '-' + phrase;
    if (
      !undoOf &&
      last &&
      editing === mergeKey &&
      Date.now() - Date.parse(last.at) < 15000 &&
      !last.undoOf &&
      ['note', 'text', 'stealth', 'alternative', 'secret', 'next'].includes(phrase)
    ) {
      last.at = at;
      last.after = copyValue(after);
      return;
    }
    editing = undoOf ? null : mergeKey;
    memory.events.push({
      id: uid(),
      at,
      kind,
      key,
      before: copyValue(before),
      after: copyValue(after),
      label,
      undoOf,
    });
  }
  function changeBook(key, delta) {
    const previous = memory.book[key],
      field = Object.keys(delta)[0];
    addEvent(
      'book',
      key,
      { [field]: previous?.[field] ?? (field === 'text' ? '' : false) },
      delta,
      field === 'text' ? renderLabel('Nota del cuaderno') : renderLabel('Objetivo del cuaderno'),
    );
    memory.book[key] = { ...delta, updated: iso() };
    save();
    dirty = true;
  }
  function safeLoad(next) {
    memory = next;
    lastRoute = [...memory.route];
    editing = null;
    syncPersonal();
  }
  function putSnapshot(next) {
    assert(
      !locked && localStorage.getItem(storage) === lastSaved,
      renderLabel('Otra ventana cambió la partida. Exporta tus datos y vuelve a abrir la guía.'),
    );
    // A second import of the same backup must not consume the only rollback slot.
    // clean() normalizes field order, dates and defaults across supported editions.
    // Ignore only the envelope's clock, never individual record timestamps.
    const contents = (value) => JSON.stringify({ ...value, updated: null });
    if (lastSaved !== null && contents(clean(JSON.parse(lastSaved))) === contents(next) &&
        contents(clean(memory)) === contents(next)) return false;
    const raw = JSON.stringify(next);
    assert(
      new Blob([raw]).size <= 4080000,
      renderLabel('La copia es demasiado grande. No se modificó el guardado.'),
    );
    const previous = localStorage.getItem(storage + '/anterior');
    const rollback = JSON.stringify(memory);
    localStorage.setItem(storage + '/anterior', rollback);
    try {
      localStorage.setItem(storage, raw);
    } catch (e) {
      // A quota error on the second write must leave both original slots alone.
      try {
        if (localStorage.getItem(storage + '/anterior') === rollback) {
          if (previous === null) localStorage.removeItem(storage + '/anterior');
          else localStorage.setItem(storage + '/anterior', previous);
        }
      } catch {}
      throw e;
    }
    lastSaved = raw;
    safeLoad(next);
    return true;
  }
  function persist() {
    if (JSON.stringify(memory.route) !== JSON.stringify(lastRoute)) {
      addEvent('route', 'route', { route: lastRoute }, { route: memory.route }, renderLabel('Mi ruta'));
      lastRoute = [...memory.route];
    }
    memory.updated = iso();
    try {
      if (locked || localStorage.getItem(storage) !== lastSaved) throw Error('conflict');
      const raw = JSON.stringify(memory);
      if (new Blob([raw]).size > 4080000) throw Error();
      localStorage.setItem(storage, raw);
      lastSaved = raw;
      $('storageMark').textContent = renderLabel('Guardado en este dispositivo');
      warn('');
      return true;
    } catch (e) {
      $('storageMark').textContent = renderLabel('Cambios sin guardar');
      warn(
        e.message === 'conflict'
          ? renderLabel(
              'Hay otro guardado o no pudo leerse. Usa Mi copia para conservar esta sesión antes de volver a abrir la guía.',
            )
          : renderLabel('Falta espacio. Usa Mi copia y guarda el JSON antes de salir.'),
      );
      return false;
    }
  }
  function patch(id, changeset, refresh = true) {
    const prev = current(id),
      delta = { ...changeset };
    if (
      Object.hasOwn(delta, 'status') &&
      !Object.hasOwn(delta, 'date') &&
      (!prev.date || delta.status === 'done')
    )
      delta.date = localDay();
    const before = {};
    for (const k in delta) {
      if (JSON.stringify(prev[k]) === JSON.stringify(delta[k])) delete delta[k];
      else before[k] = prev[k];
    }
    if (!Object.keys(delta).length) return;
    const label = delta.status
      ? renderLabel('Estado · ') + statuses[delta.status]
      : changes[Object.keys(delta)[0]] || renderLabel('Avance');
    addEvent('records', id, before, delta, label);
    if (delta.status === 'done') setTimeout(() => asked9(id), 350);
    memory.records[id] = { ...prev, ...delta, updated: iso() };
    memory.last = id;
    reflect82(id, delta);
    const durable = save();
    dirty = true;
    if (refresh) draw();
    return durable;
  }
  function undoable(e) {
    if (e.undoOf || !e.before || !e.after || memory.events.some((u) => u.undoOf === e.id)) return false;
    const cur = e.kind === 'route' ? { route: memory.route } : memory[e.kind]?.[e.key];
    if (!cur) return false;
    return Object.entries(e.after).every(([k, v]) => JSON.stringify(cur[k]) === JSON.stringify(v));
  }
  function undo(e) {
    if (!undoable(e)) return false;
    // Test the inverse against the same schema used for imports before changing live data.
    const draft = { ...memory };
    if (e.kind === 'route') draft.route = e.before.route;
    else
      draft[e.kind] = {
        ...memory[e.kind],
        [e.key]: { ...memory[e.kind][e.key], ...e.before, updated: iso() },
      };
    try {
      const valid = clean(draft);
      if (e.kind === 'route') {
        memory.route = valid.route;
        lastRoute = valid.route.slice();
      } else memory[e.kind][e.key] = valid[e.kind][e.key];
      if (e.kind === 'records') reflect82(e.key, e.before);
      addEvent(e.kind, e.key, e.after, e.before, renderLabel('Deshecho · ') + e.label, e.id);
      syncPersonal();
      save();
      draw();
      return true;
    } catch {
      return false;
    }
  }

  function clean(raw) {
    assert(obj(raw));
    const result = fresh(),
      native = raw.app === result.app && raw.schema === result.schema && raw.version === 1;
    const v5 = raw.app === 'leonida-v5' && raw.schema === 'leonida.notebook/1' && raw.version === 5;
    const v3 = raw.app === 'leonida-v3' && raw.version === 3;
    assert(native || v5 || v3, renderLabel('Elige un JSON de esta guía o una copia anterior compatible.'));
    const time = (t) => {
      assert(str(t) && Number.isFinite(Date.parse(t)) && Date.parse(t) <= Date.now() + 300000);
      return new Date(t).toISOString();
    };
    if (native) {
      cleanExtras(raw, result, time);
      clean8(raw, result, time);
    }
    const known = (id) => str(id) && (official.has(id) || Object.hasOwn(result.personal, id));
    const record = (id, r) => {
      assert(known(id) && obj(r) && Object.hasOwn(statuses, r.status) && typeof r.favorite === 'boolean');
      const o = blank();
      extraRecord(r, o);
      o.status = r.status;
      o.favorite = r.favorite;
      o.updated = time(r.updated);
      for (const f of fields) {
        const value = r[f] ?? '';
        assert(str(value) && value.length <= 2400);
        o[f] = value;
      }
      assert(
        Array.isArray(r.checked ?? []) &&
          (r.checked ?? []).every(
            (n) => Number.isInteger(n) && n >= 0 && n < (D.details[id]?.steps.length || 0),
          ),
      );
      o.checked = [...new Set(r.checked || [])];
      result.records[id] = o;
    };
    const legacy = v5 ? raw.legacy : v3 ? raw : null;
    if (legacy) {
      assert(obj(legacy.check));
      for (const [id, v] of Object.entries(legacy.check))
        if (byId.has(id) && (v === 1 || v === true))
          result.records[id] = { ...blank(), status: 'done', updated: '1970-01-01T00:00:00.000Z' };
      if (Number.isInteger(legacy.donde) && byId.has('m' + legacy.donde)) result.last = 'm' + legacy.donde;
      if (obj(legacy.final))
        for (const key of Object.keys(D.legacyFinal))
          if ([1, true].includes(legacy.final[key]))
            result.book['legacy-' + key] = { checked: true, updated: '1970-01-01T00:00:00.000Z' };
    }
    if (native) {
      assert(obj(raw.records) && obj(raw.book) && Array.isArray(raw.route));
      for (const [id, r] of Object.entries(raw.records)) record(id, r);
      if (known(raw.last)) result.last = raw.last;
    }
    const book = native ? raw.book : v5 ? raw.items : {};
    assert(obj(book));
    for (const [k, x] of Object.entries(book)) {
      if (v5 && /^mission-\d+$/.test(k)) {
        record('m' + k.slice(8), x);
        continue;
      }
      assert(legacyKeys.has(k) && obj(x));
      const updated = time(x.updated);
      if (k.startsWith('note-')) {
        assert(str(x.text) && x.text.length <= 2400);
        result.book[k] = { updated, text: x.text };
      } else {
        assert(typeof x.checked === 'boolean');
        result.book[k] = { updated, checked: x.checked };
      }
    }
    const route = native ? raw.route : raw.map?.route || [];
    assert(
      Array.isArray(route) &&
        route.length <= standard.length + Object.keys(result.personal).length &&
        route.every(known),
    );
    result.route = [...new Set(route)];
    if (native && raw.updated) result.updated = time(raw.updated);
    return result;
  }
  let memory = fresh(),
    locked = false;
  try {
    const old = localStorage.getItem(storage);
    lastSaved = old;
    if (old) memory = clean(JSON.parse(old));
  } catch {
    locked = true;
    warn(
      renderLabel(
        'No pude leer el guardado de este navegador. El progreso anterior queda intacto. Usa Mi copia para guardar esta sesión.',
      ),
    );
  }
  const current = (id) => memory.records[id] || blank();
  function save() {
    return persist();
  }
  syncPersonal();
  function setState(el, value) {
    el.setAttribute('aria-pressed', String(!!value));
  }
  function option(host, value, label) {
    host.add(new Option(label, value));
  }
  const controls = ['kind', 'status', 'zone', 'chapter'];
  let layer = 'all',
    routeOnly = false,
    limit = 28,
    matches = [],
    activeZone = '',
    candidateRows = [],
    dirty = false;
  // Search can be reached before the chapter carousel. Neither the query nor
  // a private note it may match belongs in the address bar or browser history.
  function showResultsPane() {
    if ($('workspace').classList.contains('showMap')) view(false);
  }
  function focusResult(index = 0) {
    showResultsPane();
    const rows = $('list').querySelectorAll('button.name');
    const target = rows[Math.min(index, rows.length - 1)] || $('list').querySelector('button') || $('q');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
  function focusQuery() {
    showResultsPane();
    $('q').focus({ preventScroll: true });
    $('q').scrollIntoView({ block: 'center', inline: 'nearest' });
  }
  function setup() {
    option($('kind'), '', renderLabel('Todos los tipos'));
    for (const k of [...new Set(all.map((x) => x.type))].sort((a, b) =>
      kind(a).localeCompare(kind(b), renderLabel('es')),
    ))
      option($('kind'), k, kind(k));
    if (![...$('kind').options].some((o) => o.value === 'propia'))
      option($('kind'), 'propia', renderLabel('Ficha propia'));
    option($('zone'), '', renderLabel('Todas las zonas'));
    option($('zone'), '_none', renderLabel('Sin zona indicada'));
    for (const z of Object.keys(D.zones)
      .filter((k) => k !== '_none')
      .sort((a, b) => zoneName(a).localeCompare(zoneName(b), renderLabel('es'))))
      option($('zone'), z, zoneName(z));
    option($('chapter'), '', renderLabel('Todos los capítulos'));
    for (const n of [...new Set(Object.values(D.chapters))].sort((a, b) => a - b))
      option($('chapter'), n, n ? renderLabel('Capítulo ') + n : renderLabel('Prólogo'));
    for (const [k, label] of Object.entries(L)) {
      const n =
        k === 'all'
          ? all.length
          : all.filter((x) => x.layer === k || (k === 'mision' && x.type === 'm-secundaria')).length;
      const b = button(label + ' ', () => {
        layer = k;
        routeOnly = false;
        $('kind').value = '';
        $('chapter').value = '';
        limit = 28;
        draw();
      });
      b.dataset.layer = k;
      b.append(el('b', '', number(n)));
      $('layers').append(b);
    }
    $('jumpSearch').onclick = focusQuery;
    $('jumpResults').onclick = () => focusResult();
    $('q').onkeydown = (event) => {
      if (event.key !== 'Enter' || event.isComposing || event.repeat) return;
      event.preventDefault();
      focusResult();
    };
    $('list').addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !$('detail').open) {
        event.preventDefault();
        focusQuery();
      }
    });
    $('q').oninput = () => {
      showResultsPane();
      limit = 28;
      draw();
    };
    for (const k of controls)
      $(k).onchange = () => {
        if (k === 'kind' || k === 'chapter') layer = 'all';
        limit = 28;
        draw();
        if (k === 'zone' && D.zones[$('zone').value]) focusZone($('zone').value);
      };
    $('filter').onclick = () => {
      $('filters').hidden = !$('filters').hidden;
      $('filter').setAttribute('aria-expanded', String(!$('filters').hidden));
    };
    $('more').onclick = () => {
      const previousCount = $('list').children.length;
      limit += 42;
      drawList();
      focusResult(previousCount);
    };
    $('clear').onclick = () => reset();
    $('reset').onclick = (e) => {
      e.preventDefault();
      reset();
      window.scrollTo(0, 0);
    };
    $('route').onclick = () => {
      const next = !routeOnly;
      reset(false);
      routeOnly = next;
      draw();
      view(false);
    };
    $('progress').onclick = () => {
      reset(false);
      $('status').value = 'done';
      draw();
      view(false);
      $('heading').focus({ preventScroll: true });
      $('heading').scrollIntoView({ block: 'start' });
    };
    $('offMap').onclick = () => selectZone('_none');
    $('resume').onclick = () => show(memory.last);
    $('viewList').onclick = () => view(false);
    $('viewMap').onclick = () => {
      view(true);
      $('viewMap').parentElement.scrollIntoView();
    };
    $('close').onclick = () => {
      setHash('');
      $('detail').close();
    };
    $('detail').onclose = () => {
      if (dirty) {
        draw();
        dirty = false;
      }
      if (!$('detail').open) setHash('');
    };
    $('overview').onclick = breakdown;
    $('journal').onclick = () => journal();
    $('agenda').onclick = () => journal(true);
    $('create').onclick = () => editItem();
    $('latest').onclick = () => timeline();
    $('drop').onclick = () => place('new');
    $('myMarks').onclick = () => gotoFilter({ status: 'pins' });
    $('geo').onclick = () => geo();
    $('centerMark').onclick = () => markHere([box.x, box.y]);
    $('cancelMark').onclick = () => place('');
    $('notes').onclick = notebook;
    $('copy').onclick = backup;
    $('quality').onclick = $('evidence').onclick = sources;
  }
  function reset(paint = true) {
    layer = 'all';
    routeOnly = false;
    $('q').value = '';
    controls.forEach((k) => ($(k).value = ''));
    limit = 28;
    activeZone = '';
    if (paint) {
      draw();
      fit();
    }
  }
  function view(isMap) {
    if (isMap) $('scheme83').open = true;
    $('workspace').classList.toggle('showMap', isMap);
    setState($('viewMap'), isMap);
    setState($('viewList'), !isMap);
    requestAnimationFrame(drawMap);
  }
  function draw() {
    refresh81();
    const [kindF, status, zone, chapter] = controls.map((k) => $(k).value);
    const tokens = fold($('q').value).split(/\s+/).filter(Boolean);
    activeZone = zone;
    const items = routeOnly ? memory.route.map((k) => byId.get(k)) : all;
    candidateRows = items.filter((x) => {
      if (
        (layer !== 'all' && x.layer !== layer && !(layer === 'mision' && x.type === 'm-secundaria')) ||
        (kindF && x.type !== kindF) ||
        (chapter && String(D.chapters[x.id]) !== chapter)
      )
        return false;
      const rec = memory.records[x.id];
      if (status) {
        if (status === 'personal') {
          if (!rec) return false;
        } else if (status === 'priority') {
          if (!rec?.priority) return false;
        } else if (status === 'mine') {
          if (!ownId(x.id)) return false;
        } else if (status === 'pins') {
          if (!rec?.pin) return false;
        } else if (status === 'agenda') {
          if (rec?.status === 'done' || !(rec?.next || rec?.due)) return false;
        } else if (status === 'steps') {
          if (!rec?.checked.length) return false;
        } else if (status === 'fav') {
          if (!rec?.favorite) return false;
        } else if (status === 'notes') {
          if (!rec || !fields.some((k) => rec[k])) return false;
        } else if (status === 'todo') {
          if (rec?.status === 'done') return false;
        } else if (status === 'unknown') {
          if (!['s:niko', 's:freddie'].includes(x.id)) return false;
        } else if (rec?.status !== status) return false;
      }
      if (!tokens.length) return true;
      const text =
        x.terms + (rec ? ' ' + fold([...fields, 'date', 'due', 'next'].map((k) => rec[k]).join(' ')) : '');
      return tokens.every((t) => text.includes(t));
    });
    matches = candidateRows.filter((x) => !zone || x.zone === zone);
    for (const b of $('layers').children) setState(b, b.dataset.layer === layer);
    setState($('route'), routeOnly);
    $('routeCount').textContent = memory.route.length;
    const done = Object.values(memory.records).filter((r) => r.status === 'done').length;
    $('done').textContent = number(done);
    $('progress').querySelector('progress').value = done;
    $('resume').hidden = !memory.last;
    const filters = controls.filter((k) => $(k).value).length;
    $('filter').textContent = renderLabel('Filtros') + (filters ? ' · ' + filters : '');
    $('choice').hidden = !filters;
    $('choice').replaceChildren(
      document.createTextNode(
        controls
          .filter((k) => $(k).value)
          .map((k) => $(k).selectedOptions[0].textContent)
          .join(' · '),
      ),
    );
    if (zone) $('choice').append(button(renderLabel('Quitar zona'), () => selectZone('')));
    $('heading').textContent = routeOnly
      ? renderLabel('Mi ruta')
      : layer === 'all'
        ? renderLabel('Explorar fichas')
        : L[layer];
    const completedMatches = matches.filter((x) => memory.records[x.id]?.status === 'done').length;
    $('summary').textContent =
      number(matches.length) +
      (matches.length === 1 ? renderLabel(' ficha · ') : renderLabel(' fichas · ')) +
      number(completedMatches) +
      (completedMatches === 1 ? renderLabel(' completada') : renderLabel(' completadas'));
    brief();
    drawList();
    drawMap();
  }
  function toggleFromList(event, id, delta, selector) {
    const control = event.currentTarget;
    const restore = document.activeElement === control;
    const before = control.closest('article');
    const index = Array.prototype.indexOf.call($('list').children, before);
    patch(id, delta);
    if (!restore || control.isConnected || $('detail').open) return;
    // A completed or unstarred item can disappear under an active filter.
    // Move to the next title in that case so a second press cannot mark a different item.
    const same = Array.from($('list').querySelectorAll('.name')).find((button) => button.dataset.id === id);
    if (same) same.closest('article').querySelector(selector).focus();
    else focusResult(Math.max(index, 0));
  }
  function drawList() {
    const host = $('list');
    host.replaceChildren();
    if (!matches.length) {
      const p = el(
        'p',
        'note',
        routeOnly && !memory.route.length
          ? renderLabel('Tu ruta está vacía. Abre una ficha y pulsa «Añadir a mi ruta».')
          : renderLabel('Ninguna ficha coincide. Prueba a quitar un filtro.'),
      );
      host.append(
        p,
        button(renderLabel('Explorar todo'), () => {
          reset();
          focusResult();
        }),
      );
      $('more').hidden = true;
      return;
    }
    const frag = document.createDocumentFragment();
    for (const x of matches.slice(0, limit)) {
      const r = memory.records[x.id],
        done = r?.status === 'done',
        row = el('article', 'entry'),
        actions = el('div', 'rowBtns');
      row.style.setProperty('--accent', colors[x.layer]);
      const a = button('', () => show(x.id), 'name');
      a.dataset.id = x.id;
      if (stories82[x.id]) a.append(preview83(x));
      const progress = r?.status && r.status !== 'planned' ? ' · ' + statuses[r.status] : '';
      a.append(
        el('small', '', (r?.priority ? '↑ ' : '') + kind(x.type) + progress),
        el('span', '', x.title),
        el('small', '', (x.id === 's:niko' ? renderLabel('Rumor · ') : '') + zoneName(x.zone)),
      );
      if (r?.next || r?.due)
        a.append(
          el(
            'small',
            'next',
            [r.due ? renderLabel('Volver · ') + dayText(r.due) : '', r.next].filter(Boolean).join(' · '),
          ),
        );
      const star = button(
        r?.favorite ? '★' : '☆',
        (event) => toggleFromList(event, x.id, { favorite: !r?.favorite }, '.star'),
        'star',
      );
      const check = button(
        done ? '✓' : '○',
        (event) => toggleFromList(event, x.id, { status: done ? 'planned' : 'done' }, '.check'),
        'check',
      );
      star.setAttribute('aria-label', renderLabel('Favorita · ') + x.title);
      check.setAttribute('aria-label', renderLabel('Completar · ') + x.title);
      setState(star, r?.favorite);
      setState(check, done);
      actions.append(star, check);
      row.append(el('span', 'barMark'), a, actions);
      frag.append(row);
    }
    host.append(frag);
    $('more').hidden = matches.length <= limit;
    $('more').textContent =
      renderLabel('Ver ') + Math.min(42, Math.max(0, matches.length - limit)) + renderLabel(' más');
  }
  function selectZone(z) {
    $('zone').value = z;
    limit = 28;
    draw();
    view(false);
    if (window.innerWidth <= 900) $('cards').scrollIntoView();
  }
  function setHash(id) {
    try {
      history.replaceState(
        null,
        '',
        location.pathname + location.search + (id ? '#' + encodeURIComponent(id) : ''),
      );
    } catch {}
  }
  function modal(t, id = '') {
    if (id !== 'atlas8' && !id.startsWith('punto-')) selecting82 = null;
    const d = $('detail');
    $('modalTitle').textContent = t;
    $('body').replaceChildren();
    editing = null;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
    $('close').focus({ preventScroll: true });
    setHash(id);
    return $('body');
  }
  function link(label, url) {
    const a = el('a', '', label + ' ↗');
    a.href = url;
    a.rel = 'noopener noreferrer';
    a.referrerPolicy = 'no-referrer';
    a.target = '_blank';
    return a;
  }
  function section(title, opened = false) {
    const x = el('details');
    x.append(el('summary', '', title));
    x.open = opened;
    return x;
  }
  function note(label, initial, set) {
    const field = el('label', '', label),
      t = el('textarea');
    t.rows = 3;
    t.maxLength = 2400;
    t.value = initial;
    t.oninput = () => {
      set(t.value);
      dirty = true;
    };
    field.append(t);
    return field;
  }
  function task(title, checked, onchange) {
    const label = el('label', 'task'),
      box = el('input');
    box.type = 'checkbox';
    box.checked = !!checked;
    box.onchange = () => onchange(box.checked);
    label.append(box, el('span', '', title));
    return label;
  }
  function bookCard(id, open = false) {
    const host = section(D.cards[id], open);
    for (const [key, title] of Object.entries(D.steps))
      if (key.startsWith(id + '-')) {
        host.append(
          task(title, memory.book[key]?.checked, (v) => {
            changeBook(key, { checked: v });
          }),
        );
      }
    const key = 'note-' + id;
    if (D.notes.includes(key))
      host.append(
        note(renderLabel('Anotación del cuaderno'), memory.book[key]?.text || '', (v) => {
          changeBook(key, { text: v });
        }),
      );
    const mission = Object.keys(D.extra).find((k) => D.extra[k] === id);
    if (mission && !open)
      host.append(button(renderLabel('Abrir misión ') + mission.slice(1), () => show(mission)));
    return host;
  }
  function notebook() {
    const host = modal(renderLabel('Cuaderno de campo'), 'cuaderno');
    host.append(
      el(
        'p',
        'muted',
        renderLabel(
          '77 marcas y 17 espacios para notas de la edición 5.2. Los finales y objetivos son referencias de la guía previa y pueden contener spoilers.',
        ),
      ),
    );
    for (const key of Object.keys(D.cards)) host.append(bookCard(key));
    const prior = section(renderLabel('Lista anterior al final · 10 marcas con spoilers'));
    for (const [key, label] of Object.entries(D.legacyFinal)) {
      const k = 'legacy-' + key;
      prior.append(
        task(label, memory.book[k]?.checked, (v) => {
          changeBook(k, { checked: v });
        }),
      );
    }
    host.append(prior);
  }
  function show(id) {
    const x = byId.get(id);
    if (!x) return;
    // Native dialog focus restoration cannot reach a row replaced by a list redraw.
    const opener = document.activeElement?.closest('#list button.name');
    if (opener) {
      const dialog = $('detail');
      dialog.addEventListener('close', () => {
        if (opener.isConnected || dialog.open || !dialog.querySelector('#body > .tracking')) return;
        if (document.activeElement !== document.body && !dialog.contains(document.activeElement)) return;
        const rows = [...$('list').querySelectorAll('button.name')];
        (rows.find((row) => row.dataset.id === id) || rows[0] || $('q')).focus();
      }, { once: true });
    }
    memory.last = id;
    save();
    $('resume').hidden = false;
    const r = current(id),
      article = D.details[id],
      host = modal(x.title, id);
    host.append(el('p', 'eyebrow', kind(x.type) + ' · ' + zoneName(x.zone)));
    const status = el('select');
    status.setAttribute('aria-label', renderLabel('Estado de la ficha'));
    for (const [v, s] of Object.entries(statuses)) option(status, v, s);
    status.value = r.status;
    status.onchange = () => {
      patch(id, { status: status.value });
      dateField.value = current(id).date;
    };
    const star = button('', '', 'star');
    star.setAttribute('aria-label', renderLabel('Favorita'));
    function update() {
      star.textContent = current(id).favorite ? '★' : '☆';
      setState(star, current(id).favorite);
    }
    star.onclick = () => {
      patch(id, { favorite: !current(id).favorite });
      update();
    };
    update();
    const route = button('', () => {
      if (memory.route.includes(id)) memory.route = memory.route.filter((it) => it !== id);
      else memory.route.push(id);
      save();
      draw();
      routeLabel();
    });
    function routeLabel() {
      route.textContent = memory.route.includes(id)
        ? renderLabel('Quitar de mi ruta')
        : renderLabel('Añadir a mi ruta');
      setState(route, memory.route.includes(id));
    }
    routeLabel();
    host.append(line(status, star, route));
    const controls = line();
    if (x.zone !== '_none')
      controls.append(
        button(
          renderLabel('Situar zona en el mapa'),
          () => {
            $('detail').close();
            reset(false);
            $('zone').value = x.zone;
            draw();
            view(true);
            requestAnimationFrame(() => {
              focusZone(x.zone);
              $('scheme83').scrollIntoView();
            });
          },
          'cta',
        ),
      );
    if (x.layer === 'easter' && byId.has(x.anchor.slice(1)))
      controls.append(
        button(renderLabel('Ir a la misión ') + x.anchor.slice(2), () => show(x.anchor.slice(1))),
      );
    if (memory.route.includes(id)) {
      const move = (n) => {
        const i = memory.route.indexOf(id),
          j = i + n;
        if (j >= 0 && j < memory.route.length) {
          [memory.route[i], memory.route[j]] = [memory.route[j], memory.route[i]];
          save();
          draw();
          show(id);
        }
      };
      for (const [label, n] of [
        [renderLabel('Subir en ruta'), -1],
        [renderLabel('Bajar en ruta'), 1],
      ]) {
        const b = button(label, () => move(n));
        b.disabled = memory.route.indexOf(id) + n < 0 || memory.route.indexOf(id) + n >= memory.route.length;
        controls.append(b);
      }
    }
    if (controls.children.length) host.append(controls);
    mission8(host, x, r, article);
    const dateField = extendRecord(host, x, r);
    const flag = ownId(id)
      ? renderLabel('Ficha personal. La descripción y los puntos que añadas son tuyos.')
      : x.id === 's:niko'
        ? renderLabel('Rumor. La guía original lo marca expresamente como sin confirmar.')
        : x.id === 's:freddie'
          ? renderLabel('Pista del búnker. La guía cita una sola fuente y queda por comprobar.')
          : renderLabel(
              'Referencia de la guía 5.2. Los objetivos y la ubicación exacta no se han verificado en tu partida.',
            );
    host.append(el('p', 'note', flag), el('p', '', x.sub));
    if (article?.steps.length) {
      const steps = section(
        renderLabel('Objetivos · ') + r.checked.length + renderLabel(' de ') + article.steps.length,
      );
      if (x.layer === 'mision' || x.type === 'm-secundaria') {
        steps.className = 'goals82';
        review81(host, x, steps);
      }
      article.steps.forEach((t, n) =>
        steps.append(
          task(t, r.checked.includes(n), (v) => {
            if (stories82[id]) updateStep82({ id, i: n }, v);
            else {
              const tmp = new Set(current(id).checked);
              if (v) tmp.add(n);
              else tmp.delete(n);
              patch(id, { checked: [...tmp] }, false);
            }
            const set = new Set(current(id).checked);
            const target = $('nextObjective8');
            if (target) {
              const todo = article.steps.findIndex((s, j) => !set.has(j));
              target.textContent =
                todo < 0
                  ? renderLabel('Objetivos marcados. Revisa las recompensas y el estado de la ficha.')
                  : renderLabel('Siguiente · ') + article.steps[todo];
              const count = target.previousElementSibling;
              count.textContent = count.textContent.replace(/^\d+/, String(set.size));
            }
            steps.firstChild.textContent =
              renderLabel('Objetivos · ') + set.size + renderLabel(' de ') + article.steps.length;
            dirty = true;
          }),
        ),
      );
      host.append(steps);
    }
    if (article?.text.length) {
      const sec = section(
        x.layer === 'secreto'
          ? renderLabel('Pistas y desenlace · spoilers')
          : renderLabel('Resumen, decisiones y recompensas · spoilers'),
      );
      if (stories82[id] || x.layer === 'secreto') sec.open = true;
      article.text.forEach((t) => sec.append(el('p', '', t)));
      host.append(sec);
    }
    if (D.extra[id]) host.append(bookCard(D.extra[id], true));
    const eggs = all.filter((y) => y.layer === 'easter' && y.anchor === '#' + id);
    if (eggs.length) {
      const related = section(renderLabel('Curiosidades de esta misión · ') + eggs.length);
      related.className = 'related';
      eggs.forEach((y) => related.append(button(y.title, () => show(y.id))));
      host.append(related);
    }
    host.append(note(renderLabel('Mis notas'), r.note, (v) => patch(id, { note: v }, false)));
    if (/^m\d+$/.test(id)) {
      const notes = section(renderLabel('Mi alternativa, secreto y sigilo'));
      for (const [k, n] of [
        ['alternative', renderLabel('Otra forma de hacerlo')],
        ['secret', renderLabel('Secreto que quiero comprobar')],
        ['stealth', renderLabel('Mi prueba de sigilo')],
      ])
        notes.append(note(n, r[k], (v) => patch(id, { [k]: v }, false)));
      host.append(notes);
    }
    if (!ownId(id)) {
      const url = D.sources[x.source];
      host.append(
        link(renderLabel('Referencia heredada · ') + new URL(url).hostname, url),
        el(
          'small',
          '',
          renderLabel('El enlace procede de la guía anterior. Su disponibilidad y contenido pueden cambiar.'),
        ),
      );
    }
    const index = matches.findIndex((y) => y.id === id);
    if (index >= 0 && matches.length > 1) {
      const nav = line();
      nav.classList.add('swap');
      for (const [txt, dir] of [
        [renderLabel('← Anterior'), -1],
        [renderLabel('Siguiente →'), 1],
      ]) {
        const item = matches[index + dir],
          b = button(txt, () => show(item.id));
        b.disabled = !item;
        nav.append(b);
      }
      host.append(nav);
    }
    if (stories82[x.id]) mission82(x, article, host, host.querySelector('.goals82'), status, dateField);
  }
  function sources() {
    const h = modal(renderLabel('Cómo leer las fuentes'), 'fuentes'),
      img = el('img', 'photo');
    img.src = 'arte/m2.webp';
    img.alt = renderLabel('Hidroavión sobre los Cayos, ilustración de la guía');
    h.append(
      img,
      el('h3', '', renderLabel('Lugares presentados por Rockstar')),
      el(
        'p',
        'example',
        renderLabel(
          'Vice City, Leonida Keys, Port Gellhorn, Ambrosia, Grassrivers y Mount Kalaga aparecen en el material oficial. Esto acredita los nombres de los destinos, sin validar los objetivos ni el dibujo del mapa.',
        ),
      ),
      link('Rockstar Games · Leonida', 'https://www.rockstargames.com/VI/only-in-leonida/leonida-keys'),
      el('h3', '', renderLabel('Tu guía anterior')),
      el(
        'p',
        '',
        renderLabel(
          'Las dos copias de Leonida 5.2 comparten 2.182 fichas. Las 150 misiones principales y opcionales, las 50 secundarias y los 22 secretos incluyen detalles de ese archivo. Cada ficha enlaza la referencia original. Su contenido y numeración no se atribuyen a Rockstar.',
        ),
      ),
      el('h3', '', renderLabel('Pistas por comprobar')),
      el(
        'p',
        'note',
        renderLabel(
          'La guía deja sin confirmar la pista de Niko. La del búnker tiene una única fuente. Esta distinción tampoco convierte a las demás fichas en hechos confirmados.',
        ),
      ),
      button(renderLabel('Ver estas dos pistas'), () => {
        $('detail').close();
        reset(false);
        $('status').value = 'unknown';
        draw();
        view(false);
      }),
      el('h3', '', renderLabel('Mapa y progreso')),
      el(
        'p',
        '',
        renderLabel(
          'El plano de la guía asocia 1.814 fichas a 86 zonas. Otras 368 no tienen posición. El orden de tu ruta es manual. No representa un itinerario por carretera. El contador refleja tus marcas en esta guía, sin acceso a tu consola.',
        ),
      ),
      el(
        'small',
        '',
        renderLabel('Edición 9.0 · Para conservar tu avance entre dispositivos, usa Mi copia.'),
      ),
    );
  }
  function backup() {
    const h = modal(renderLabel('Mi copia de progreso'), 'copia');
    h.append(
      el(
        'p',
        '',
        renderLabel(
          'Las marcas y notas se guardan en este dispositivo. Exporta una copia privada antes de cambiar de navegador. Para pasarla a otro dispositivo, importa allí el JSON.',
        ),
      ),
    );
    // Optional, explicit account backup. The static edition never imports this module.
    window.showCheckpoint?.(h, {
      read() {
        const rows = [];
        for (let n = 1; n <= 200; n++) {
          const item = current('m' + n);
          if (item.checked.length || item.status === 'done')
            rows.push([n, item.status === 'done', [...item.checked]]);
        }
        return rows;
      },
      add(rows) {
        const draft = clean(memory);
        for (const [n, done, checks] of rows) {
          const id = 'm' + n,
            r = current(id);
          const status = done ? 'done' : r.status;
          if (r.status === status && r.checked.length === checks.length && checks.every((i) => r.checked.includes(i))) continue;
          draft.records[id] = { ...r, status, checked: checks, updated: iso() };
        }
        draft.updated = iso();
        if (putSnapshot(clean(draft))) {
          cancelReview();
          draw();
        }
      },
    });
    const output = el('textarea');
    output.id = 'raw';
    output.rows = 5;
    output.spellcheck = false;
    output.autocomplete = 'off';
    output.setAttribute('autocorrect', 'off');
    output.setAttribute('autocapitalize', 'off');
    output.placeholder = renderLabel('Pega aquí el texto de una copia JSON…');
    output.setAttribute('aria-label', renderLabel('Contenido de la copia JSON'));
    const msg = el('p');
    msg.id = 'message';
    msg.role = 'status';
    msg.tabIndex = -1;
    const review = el('div', 'backupReview');
    let generation = 0;
    // Invalidating an old preview also cancels a slower read that is still in flight.
    function cancelReview() {
      generation++;
      review.replaceChildren();
      msg.textContent = '';
    }
    function report(text) {
      msg.textContent = text;
      const d = $('detail');
      if (!msg.isConnected || !d.open) return;
      msg.focus({ preventScroll: true });
      // Keep the summary and the first choice in view below the sticky header.
      const top = d.querySelector('.modalHeader').getBoundingClientRect().bottom + 12;
      const bottom = d.getBoundingClientRect().bottom - 12;
      const offset = msg.getBoundingClientRect().top - top;
      if (offset < 0 || Math.max(msg.getBoundingClientRect().bottom, review.getBoundingClientRect().bottom) > bottom) {
        d.scrollTop += offset;
      }
    }
    function commit(next, success, failure) {
      try {
        const changed = putSnapshot(clean(next));
        cancelReview();
        if (changed) draw();
        report(changed ? renderLabel(success) : renderLabel('Sin cambios. Se conserva la copia anterior.'));
      } catch {
        cancelReview();
        report(renderLabel(failure));
      }
    }
    const exportData = () => JSON.stringify({ ...memory, exportedAt: iso() });
    const prepare = () => {
      cancelReview();
      input.value = '';
      output.value = exportData();
      output.select();
      msg.textContent = renderLabel('Copia seleccionada. Guárdala en un lugar privado.');
    };
    const download = button(
      renderLabel('Guardar JSON'),
      async () => {
        try {
          cancelReview();
          const text = exportData();
          assert(
            new Blob([text]).size <= 4194304,
            renderLabel('Usa el campo de texto para copiar los datos.'),
          );
          if (
            typeof window.LeonidaExport?.save === 'function' &&
            (await window.LeonidaExport.save(text)) !== false
          ) {
            msg.textContent = renderLabel('Solicitud enviada al guardado de Android.');
            return;
          }
          const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
          const a = el('a');
          a.href = url;
          a.download = 'Leonida-Guia-VI.json';
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          msg.textContent = renderLabel('Descarga solicitada. Si no se abre, usa «Mostrar JSON».');
        } catch {
          prepare();
        }
      },
      'cta',
    );
    const input = el('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.setAttribute('aria-label', renderLabel('Elegir copia JSON'));
    input.onchange = async () => {
      cancelReview();
      const ticket = generation;
      const f = input.files[0];
      if (!f) return;
      if (f.size > 4194304) {
        input.value = '';
        report(renderLabel('El fichero supera el límite de 4 MiB. Se conserva el texto anterior.'));
        return;
      }
      let text;
      try {
        text = await f.text();
      } catch {
        if (ticket !== generation) return;
        input.value = '';
        report(renderLabel('No se pudo leer el archivo. Se conserva el texto anterior.'));
        return;
      }
      if (ticket !== generation || !input.isConnected || !$('detail').open) return;
      output.value = text;
      inspect();
    };
    function inspect() {
      cancelReview();
      try {
        assert(new Blob([output.value]).size <= 4194304, renderLabel('El límite para importar es de 4 MiB.'));
        const incoming = clean(JSON.parse(output.value)),
          snapshot = output.value;
        const totals = el('dl', 'backupTotals');
        for (const [label, count] of [
          ['Fichas con progreso', Object.keys(incoming.records).length],
          ['En la ruta', incoming.route.length],
          ['Cuaderno', Object.keys(incoming.book).length],
          ['Fichas propias', Object.keys(incoming.personal).length],
          ['Sesiones', Object.keys(incoming.sessions).length],
          ['Historial de cambios', incoming.events.length],
          ['Mapa y finales', Object.keys(incoming.extras8).length],
        ]) {
          if (!count) continue;
          const cell = el('div');
          cell.append(el('dt', '', renderLabel(label)), el('dd', '', number(count)));
          totals.append(cell);
        }
        if (totals.childElementCount) review.append(totals);
        const combine = button(renderLabel('Confirmar combinación'), () => {
          if (snapshot !== output.value) return inspect();
          const merged = clean(memory);
          for (const k of ['records', 'book', 'personal', 'sessions', 'extras8'])
            for (const [id, entry] of Object.entries(incoming[k]))
              if (!merged[k][id] || Date.parse(entry.updated) > Date.parse(merged[k][id].updated))
                merged[k][id] = entry;
          // While typing, one event can be extended for 15 seconds. Merge its
          // latest revision too, so the matching note can still be undone.
          const events = new Map(merged.events.map((e) => [e.id, e]));
          for (const event of incoming.events) {
            const seen = events.get(event.id);
            if (!seen || (event.kind === seen.kind && event.key === seen.key && event.at > seen.at))
              events.set(event.id, event);
          }
          merged.events = [...events.values()].sort((a, b) => a.at.localeCompare(b.at));
          merged.route = [...new Set([...memory.route, ...incoming.route])];
          merged.last = merged.last || incoming.last;
          commit(
            merged,
            'Copia incorporada. Tu progreso anterior sigue disponible en «Recuperar copia anterior».',
            'No se pudo guardar conservando ambas copias. Tu avance sigue intacto.',
          );
        }, 'cta');
        const replace = button(renderLabel('Usar la copia completa'), () => {
          if (snapshot !== output.value) return inspect();
          review.replaceChildren(
            line(
              button(renderLabel('Confirmar reemplazo'), () => {
                if (snapshot !== output.value) return inspect();
                commit(incoming, 'Partida restaurada desde el JSON.', 'No se pudo sustituir la partida. El guardado anterior sigue intacto.');
              }),
              button(renderLabel('Volver a la revisión'), inspect),
            ),
          );
          report(renderLabel('Se guardará tu partida actual como copia anterior. Se sustituirán todos los registros por los del JSON.'));
        });
        review.append(line(combine, replace));
        report(renderLabel(totals.childElementCount
          ? 'Copia validada. Al combinar se conserva la versión más reciente de cada registro y se unen las rutas.'
          : 'La copia no contiene registros. Si eliges reemplazar, se vaciarán los registros actuales.'));
      } catch (e) {
        report(e instanceof SyntaxError ? renderLabel('El JSON no es válido. Tu progreso está intacto.') : e.message);
      }
    }
    output.oninput = () => {
      input.value = '';
      cancelReview();
    };
    const restore = button(renderLabel('Recuperar copia anterior'), () => {
      cancelReview();
      try {
        const old = localStorage.getItem(storage + '/anterior');
        assert(old, renderLabel('Todavía no hay una copia anterior.'));
        const prev = clean(JSON.parse(old));
        review.append(
          button(renderLabel('Confirmar restauración'), () => {
            commit(prev, 'Se recuperó el progreso anterior.', 'No se pudo restaurar la copia.');
          }),
        );
        report(renderLabel('Se intercambiará el avance actual con la copia anterior.'));
      } catch {
        report(renderLabel('No hay una copia anterior válida en este navegador.'));
      }
    });
    h.append(
      line(download, button(renderLabel('Mostrar JSON'), prepare)),
      el('h3', '', renderLabel('Importar una copia')),
      el(
        'small',
        '',
        renderLabel(
          'Elige un archivo JSON de esta guía o pega su contenido. Límite de 4 MiB. Podrás revisarlo antes de guardarlo en este navegador.',
        ),
      ),
      input,
      output,
      line(button(renderLabel('Revisar texto'), inspect), restore),
      msg,
      review,
    );
  }
  // The legacy atlas is a 1000 by 1100 drawing. No real-world coordinates are inferred.
  const pane = $('mapPane'),
    svg = $('map'),
    W = 1000,
    H = 1100,
    box = { x: 500, y: 550, k: 1 };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const unit = () => Math.min(pane.clientWidth / W, pane.clientHeight / H) * box.k;
  const pos = (x, y) => [
    (x - box.x) * unit() + pane.clientWidth / 2,
    (y - box.y) * unit() + pane.clientHeight / 2,
  ];
  const setView = () => {
    box.x = clamp(box.x, 500 / box.k, 1000 - 500 / box.k);
    box.y = clamp(box.y, 550 / box.k, 1100 - 550 / box.k);
    drawMap();
  };
  function fit() {
    box.x = 500;
    box.y = 550;
    box.k = 1;
    setView();
  }
  function zoom(scale, px = 0, py = 0) {
    if (!unit()) return;
    const u = unit();
    box.k = clamp(box.k * scale, 1, 16);
    box.x += px / u - px / unit();
    box.y += py / u - py / unit();
    setView();
  }
  function focusZone(z) {
    if (z === '_none' || !D.zones[z]) return;
    [box.x, box.y] = D.zones[z];
    box.k = 3.7;
    setView();
  }
  function drawMap() {
    const host = $('pins');
    if (!pane.clientWidth) return;
    svg.setAttribute(
      'viewBox',
      [box.x - 500 / box.k, box.y - 550 / box.k, 1000 / box.k, 1100 / box.k].join(' '),
    );
    $('scale').textContent = box.k.toFixed(1).replace('.0', '') + '×';
    const tally = new Map();
    let off = 0;
    for (const x of candidateRows) {
      if (x.zone === '_none') {
        off++;
        continue;
      }
      tally.set(x.zone, (tally.get(x.zone) || 0) + 1);
    }
    $('offMap').textContent = renderLabel('Sin zona · ') + off;
    $('mapCount').textContent =
      tally.size + renderLabel(' zonas · ') + number(candidateRows.length - off) + renderLabel(' fichas');
    $('zoneLegend').textContent = activeZone
      ? zoneName(activeZone)
      : renderLabel('El número indica fichas. Toca para ampliar o abrir una zona.');
    const pins = [];
    const locations = [...tally].sort(
      ([a, m], [b, n]) => Number(b === activeZone) - Number(a === activeZone) || n - m,
    );
    for (const [key, total] of locations) {
      const [x, y] = D.zones[key],
        [left, top] = pos(x, y);
      if (left < -15 || left > pane.clientWidth + 15 || top < -15 || top > pane.clientHeight + 15) continue;
      const cluster = pins.find((p) => Math.hypot(p.left - left, p.top - top) < 43);
      if (cluster) {
        cluster.members.push(key);
        cluster.total += total;
      } else pins.push({ key, left, top, members: [key], total });
    }
    const frag = document.createDocumentFragment();
    for (const p of pins) {
      const grouped = p.members.length > 1,
        caption = grouped
          ? p.members.length + renderLabel(' zonas · ') + p.total + renderLabel(' fichas')
          : zoneName(p.key) + ' · ' + p.total + renderLabel(' fichas');
      const b = button(
        String(p.total),
        () => {
          if (grouped && box.k < 15.99) {
            [box.x, box.y] = D.zones[p.key];
            box.k = Math.min(16, box.k * 2.4);
            setView();
            return;
          }
          if (grouped) {
            const m = modal(renderLabel('Elegir zona'));
            p.members.forEach((key) =>
              m.append(
                button(zoneName(key) + ' · ' + tally.get(key), () => {
                  $('detail').close();
                  selectZone(key);
                }),
              ),
            );
            return;
          }
          selectZone(p.key);
        },
        'pin' + (grouped ? ' many' : '') + (p.members.includes(activeZone) ? ' marked' : ''),
      );
      b.setAttribute('aria-label', caption);
      b.title = caption;
      b.dataset.count = p.total;
      b.style.left = p.left + 'px';
      b.style.top = p.top + 'px';
      frag.append(b);
    }
    personalPins(frag);
    host.replaceChildren(frag);
    $('path').replaceChildren();
    if (routeOnly) {
      let path = '',
        next = 'M';
      for (const id of memory.route) {
        const z = byId.get(id).zone,
          position = memory.records[id]?.pin || (z !== '_none' && D.zones[z]);
        if (!position) {
          next = 'M';
          continue;
        }
        const [x, y] = position;
        path += next + x + ' ' + y + ' ';
        next = 'L';
      }
      if (path) {
        const trail = document.createElementNS(svg.namespaceURI, 'path');
        trail.setAttribute('d', path);
        $('path').append(trail);
      }
    }
  }
  for (const [x, y, label] of D.labels) {
    const text = document.createElementNS(svg.namespaceURI, 'text');
    text.textContent = label;
    text.setAttribute('x', x);
    text.setAttribute('y', y);
    $('labels').append(text);
  }
  $('fit').onclick = fit;
  $('zoomIn').onclick = () => zoom(1.65);
  $('zoomOut').onclick = () => zoom(1 / 1.65);
  pane.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const r = pane.getBoundingClientRect();
      zoom(
        e.deltaY < 0 ? 1.22 : 1 / 1.22,
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
      );
    },
    { passive: false },
  );
  pane.onkeydown = (e) => {
    if (['+', '=', '-'].includes(e.key)) {
      e.preventDefault();
      zoom(e.key === '-' ? 1 / 1.5 : 1.5);
      return;
    }
    const offset = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!offset) return;
    e.preventDefault();
    box.x += (offset[0] * 66) / unit();
    box.y += (offset[1] * 66) / unit();
    setView();
  };
  const points = new Map();
  let distance = 0;
  pane.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.pin')) return;
    pane.setPointerCapture(e.pointerId);
    points.set(e.pointerId, [e.clientX, e.clientY]);
    distance = 0;
  });
  pane.addEventListener('pointermove', (e) => {
    const prior = points.get(e.pointerId);
    if (!prior) return;
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size > 1) {
      const [a, b] = [...points.values()],
        next = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (distance > 0 && next > 0) {
        const r = pane.getBoundingClientRect();
        zoom(next / distance, (a[0] + b[0] - r.width) / 2 - r.left, (a[1] + b[1] - r.height) / 2 - r.top);
      }
      distance = next;
      return;
    }
    box.x -= (e.clientX - prior[0]) / unit();
    box.y -= (e.clientY - prior[1]) / unit();
    setView();
  });
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pane.addEventListener(evt, (e) => {
      points.delete(e.pointerId);
      distance = 0;
    });
  new ResizeObserver(drawMap).observe(pane);
  /* Field notes, sessions and progress are intentionally separate from the game data. */
  function inputField(parent, title, value = '', kind = 'text', limit = 110) {
    const label = el('label', 'formField', title),
      field = el(kind === 'textarea' ? 'textarea' : 'input');
    if (kind === 'textarea') field.rows = 3;
    else field.type = kind;
    field.maxLength = limit;
    field.value = value;
    field.dir = 'auto';
    field.autocomplete = 'off';
    label.append(field);
    parent.append(label);
    return field;
  }
  function pick(parent, title, pairs, value) {
    const label = el('label', 'formField', title),
      field = el('select');
    for (const [key, name] of pairs) option(field, key, name);
    field.value = value;
    label.append(field);
    parent.append(label);
    return field;
  }
  function grid(parent) {
    const x = el('div', 'formGrid');
    parent.append(x);
    return x;
  }
  const actions = (...buttons) => {
    const l = line(...buttons);
    l.classList.add('tools');
    return l;
  };
  const prettyMinutes = (n) =>
    (n >= 60 ? Math.floor(n / 60) + ' h ' : '') + (n % 60 || !n ? (n % 60) + ' min' : '');
  function brief() {
    const records = Object.values(memory.records),
      s = Object.values(memory.sessions).filter((q) => !q.archived);
    const mins = s.filter((q) => q.mode === 'played').reduce((n, x) => n + x.minutes, 0);
    $('time').textContent = mins ? prettyMinutes(mins) : renderLabel('Sin tiempo registrado');
    $('stats').textContent =
      records.filter((r) => r.status === 'playing').length +
      renderLabel(' en curso · ') +
      records.filter((r) => r.favorite).length +
      renderLabel(' favoritas');
    $('agendaCount').textContent =
      s.filter((q) => q.mode === 'plan').length +
      records.filter((r) => r.status !== 'done' && (r.due || r.next)).length;
    $('latest').disabled = !memory.events.length;
    $('max').textContent = number(all.length);
    $('progress').querySelector('progress').max = all.length;
    for (const b of $('layers').children) {
      const k = b.dataset.layer;
      b.querySelector('b').textContent = number(
        k === 'all'
          ? all.length
          : all.filter((x) => x.layer === k || (k === 'mision' && x.type === 'm-secundaria')).length,
      );
    }
  }
  function gotoFilter({ status = '', layerId = 'all', query = '', type = '' } = {}) {
    if ($('detail').open) $('detail').close();
    reset(false);
    $('status').value = status;
    layer = layerId;
    $('q').value = query;
    $('kind').value = type;
    draw();
    view(false);
    $('workspace').scrollIntoView();
  }
  function breakdown() {
    const host = modal(renderLabel('Mi partida'), 'partida');
    host.append(
      el(
        'p',
        'muted',
        renderLabel(
          'Los porcentajes cuentan tus fichas y tus marcas en esta guía. El progreso oficial del juego puede calcularse de otra forma.',
        ),
      ),
    );
    const box = el('div', 'ledger');
    host.append(box);
    function meter(title, done, total, fn) {
      const b = button('', fn, 'meter'),
        amount = el('span', '', done + ' / ' + number(total)),
        g = el('progress');
      g.value = done;
      g.max = total || 1;
      g.setAttribute('aria-label', title);
      const pct = (100 * done) / (total || 1);
      const displayed =
        pct > 0 && pct < 0.1
          ? renderLabel('<0,1')
          : pct > 99.9 && pct < 100
            ? renderLabel('>99,9')
            : pct.toLocaleString(renderLabel('es-ES'), { maximumFractionDigits: 1 });
      b.append(el('span', '', title), amount, g, el('small', '', displayed + ' %'));
      box.append(b);
    }
    const grouping = (title, items, opts) => {
      if (items.length)
        meter(title, items.filter((x) => memory.records[x.id]?.status === 'done').length, items.length, () =>
          gotoFilter(opts),
        );
    };
    for (const [k, v] of Object.entries(L))
      if (k !== 'all') {
        grouping(
          v,
          all.filter((x) => x.layer === k),
          { layerId: k },
        );
        for (const t of ['m-historia', 'm-opcional', 'm-secundaria'])
          grouping(
            '↳ ' + kind(t),
            all.filter((x) => x.layer === k && x.type === t),
            { type: t, layerId: k },
          );
      }
    grouping(
      renderLabel('Mis fichas nuevas'),
      all.filter((x) => ownId(x.id)),
      { type: 'propia' },
    );
    const objectives = all.filter((x) => D.details[x.id]?.steps?.length);
    meter(
      renderLabel('Objetivos de fichas'),
      objectives.reduce((s, x) => s + (memory.records[x.id]?.checked.length || 0), 0),
      objectives.reduce((s, x) => s + D.details[x.id].steps.length, 0),
      () => gotoFilter({ status: 'steps' }),
    );
    meter(
      renderLabel('Marcas del cuaderno'),
      Object.values(memory.book).filter((x) => x.checked).length,
      87,
      notebook,
    );
    host.append(
      actions(
        button(renderLabel('Ver pendientes'), () => gotoFilter({ status: 'todo' }), 'cta'),
        button(renderLabel('Favoritas'), () => gotoFilter({ status: 'fav' })),
        button(renderLabel('Con marcadores'), () => gotoFilter({ status: 'pins' })),
        button(renderLabel('Mi historial'), () => timeline()),
      ),
    );
    const logged = Object.values(memory.sessions).filter((s) => !s.archived && s.mode === 'played').length;
    host.append(
      el('h3', '', renderLabel('Tiempo anotado')),
      el(
        'p',
        'example',
        $('time').textContent +
          ' · ' +
          logged +
          (logged === 1 ? renderLabel(' sesión registrada.') : renderLabel(' sesiones registradas.')),
      ),
      button(renderLabel('Abrir sesiones'), () => journal()),
    );
  }
  function extendRecord(host, x, r) {
    const id = x.id;
    const part = el('div', 'tracking');
    host.append(part);
    const dates = grid(part),
      day = inputField(dates, renderLabel('Fecha del avance'), r.date, 'date'),
      due = inputField(dates, renderLabel('Volver el'), r.due, 'date');
    day.max = localDay();
    day.onchange = () => {
      if (day.value > localDay()) {
        day.value = current(id).date;
        day.setCustomValidity(renderLabel('Usa «Volver el» para una fecha futura.'));
        day.reportValidity();
        day.setCustomValidity('');
        return;
      }
      patch(id, { date: day.value });
    };
    due.onchange = () => patch(id, { due: due.value });
    const next = inputField(part, renderLabel('Siguiente paso'), r.next, 'text', 480);
    next.placeholder = renderLabel('Qué quieres hacer al volver…');
    next.oninput = () => patch(id, { next: next.value }, false);
    part.append(task(renderLabel('Dar prioridad'), r.priority, (v) => patch(id, { priority: v })));
    const tools = actions(
      button(renderLabel('Historial'), () => timeline(id)),
      button(renderLabel('Anotar sesión'), () => editSession('', id)),
      button(r.pin ? renderLabel('Mover marcador') : renderLabel('Poner marcador'), () => place(id)),
    );
    if (r.pin)
      tools.append(
        button(renderLabel('Ver marcador'), () => findMark(id)),
        button(renderLabel('Quitar marcador'), () => {
          patch(id, { pin: null });
          show(id);
        }),
      );
    if (ownId(id)) tools.append(button(renderLabel('Editar ficha'), () => editItem(id)));
    if (memory.personal[id]?.geo)
      tools.append(
        button(renderLabel('Ver punto de referencia'), () =>
          geo(memory.personal[id].geo[0], memory.personal[id].geo[1]),
        ),
      );
    part.append(tools);
    return day;
  }
  function timeline(id = '') {
    const host = modal(
      id ? renderLabel('Historial de la ficha') : renderLabel('Historial de la partida'),
      id ? '' : 'historial',
    );
    const tools = actions();
    if (id) tools.append(button(renderLabel('Volver a la ficha'), () => show(id), 'cta'));
    const search = inputField(host, renderLabel('Buscar en el historial'), '', 'search', 150);
    const results = el('div', 'feed');
    host.append(tools, results);
    const paint = () => {
      results.replaceChildren();
      const needle = fold(search.value);
      let limit = 40;
      function render() {
        results.replaceChildren();
        let found = 0;
        for (const e of [...memory.events].reverse()) {
          if (id && e.key !== id) continue;
          const title = byId.get(e.key)?.title || memory.sessions[e.key]?.title || D.steps[e.key] || '';
          const body = Object.entries(e.after || {})
            .filter(([k]) =>
              ['note', 'text', 'alternative', 'secret', 'stealth', 'next', 'body', 'due', 'date'].includes(k),
            )
            .map(([k, v]) => (['due', 'date'].includes(k) ? dayText(v) : v))
            .filter(Boolean)
            .join(' · ');
          // Only the event label belongs to the UI. Session names and notes stay verbatim.
          const eventLabel = e.label.split(' · ').map(renderLabel).join(' · ');
          if (!fold([title, eventLabel, e.label, body, e.at].join(' ')).includes(needle)) continue;
          if (++found > limit) break;
          const row = el('div', 'paper'),
            when = new Date(e.at).toLocaleString(renderLabel('es-ES'), {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
          row.append(el('small', '', when + ' · ' + eventLabel));
          if (title) row.append(el('strong', '', title));
          if (body) row.append(el('p', '', body));
          const btn = actions();
          if (byId.has(e.key) && !id) btn.append(button(renderLabel('Ficha'), () => show(e.key)));
          if (e.kind === 'sessions' && memory.sessions[e.key])
            btn.append(button(renderLabel('Sesión'), () => editSession(e.key)));
          if (undoable(e))
            btn.append(
              button(renderLabel('Deshacer'), () => {
                if (undo(e)) paint();
                else btn.append(el('p', 'note', renderLabel('Este cambio ya no se puede deshacer.')));
              }),
            );
          if (btn.children.length) row.append(btn);
          results.append(row);
        }
        if (!found) results.append(el('p', 'muted', renderLabel('Aún no hay cambios con esos criterios.')));
        if (found > limit)
          results.append(
            button(renderLabel('Cambios anteriores'), () => {
              limit += 40;
              render();
            }),
          );
      }
      render();
    };
    search.oninput = paint;
    paint();
  }
  function editItem(id = '', pin = null, ref = null) {
    const prior = memory.personal[id],
      host = modal(id ? renderLabel('Editar mi ficha') : renderLabel('Nueva ficha'));
    const name = inputField(host, renderLabel('Nombre de la ficha'), prior?.title || ref?.title || '');
    name.placeholder = renderLabel('Una pista, un reto o un hallazgo…');
    const two = grid(host),
      cat = pick(two, renderLabel('Apartado'), Object.entries(L).slice(1), prior?.layer || 'actividad');
    const zone = pick(
      two,
      renderLabel('Zona del atlas'),
      [
        ['_none', renderLabel('Sin zona indicada')],
        ...Object.keys(D.zones)
          .filter((k) => k !== '_none')
          .map((k) => [k, zoneName(k)]),
      ],
      prior?.zone || '_none',
    );
    const sub = inputField(host, renderLabel('Descripción'), prior?.sub || ref?.sub || '', 'textarea', 2400);
    const err = el(
      'p',
      'muted',
      pin
        ? renderLabel('Se guardará el punto que elegiste en el atlas.')
        : ref
          ? renderLabel('Se conserva el vínculo de referencia sin trasladarlo al dibujo de la guía.')
          : renderLabel('Puedes añadir después un marcador en el atlas.'),
    );
    const commit = (placeAfter = false) => {
      if (!name.value.trim()) {
        err.textContent = renderLabel('Escribe un nombre para la ficha.');
        name.focus();
        return;
      }
      const key = id || 'u-' + uid(),
        meta = { title: name.value.trim(), layer: cat.value, zone: zone.value, sub: sub.value };
      const snapshot = prior
        ? { title: prior.title, layer: prior.layer, zone: prior.zone, sub: prior.sub }
        : null;
      memory.personal[key] = { ...meta, geo: prior?.geo || ref?.geo || null, updated: iso() };
      addEvent(
        'personal',
        key,
        snapshot,
        meta,
        id ? renderLabel('Ficha editada') : renderLabel('Ficha personal creada'),
      );
      if (!id) memory.records[key] = { ...blank(), pin, date: localDay() };
      syncPersonal();
      reset(false);
      save();
      draw();
      if (placeAfter) place(key);
      else show(key);
    };
    host.append(
      err,
      actions(
        button(id ? renderLabel('Guardar cambios') : renderLabel('Crear ficha'), () => commit(), 'cta'),
        ...(!pin ? [button(renderLabel('Guardar y situar en el atlas'), () => commit(true))] : []),
      ),
    );
  }
  function editSession(key = '', linkId = '', mode = 'played') {
    const prior = memory.sessions[key],
      host = modal(
        key
          ? renderLabel('Editar sesión')
          : mode === 'plan'
            ? renderLabel('Planear sesión')
            : renderLabel('Nueva sesión'),
      );
    const row = grid(host),
      pickMode = pick(
        row,
        renderLabel('Tipo de sesión'),
        [
          ['played', renderLabel('Ya jugué')],
          ['plan', renderLabel('Planificada')],
        ],
        prior?.mode || mode,
      ),
      when = inputField(row, renderLabel('Día'), prior?.date || localDay(), 'date');
    const info = grid(host),
      title = inputField(
        info,
        renderLabel('Título de la sesión'),
        prior?.title || byId.get(linkId)?.title.slice(0, 110) || '',
      );
    const mins = inputField(info, renderLabel('Minutos'), String(prior?.minutes || 0), 'number');
    mins.min = '0';
    mins.max = '1440';
    mins.step = '1';
    const notes = inputField(host, renderLabel('Resumen de la sesión'), prior?.body || '', 'textarea', 2400),
      next = inputField(host, renderLabel('Qué queda para después'), prior?.next || '', 'text', 480);
    const ids = new Set(prior?.links || (linkId ? [linkId] : [])),
      links = el('div', 'line');
    const search = inputField(host, renderLabel('Vincular fichas'), '', 'search', 150),
      options = el('div', 'feed');
    search.placeholder = renderLabel('Busca una misión, una zona o un secreto…');
    function list() {
      links.replaceChildren(
        ...[...ids].map((id) =>
          button(byId.get(id).title + ' ×', () => {
            ids.delete(id);
            list();
          }),
        ),
      );
      options.replaceChildren();
      const query = fold(search.value);
      if (!query) return;
      for (const x of all.filter((x) => !ids.has(x.id) && x.terms.includes(query)).slice(0, 7)) {
        options.append(
          button(x.title + ' · ' + zoneName(x.zone), () => {
            ids.add(x.id);
            search.value = '';
            list();
          }),
        );
      }
    }
    const err = el('p', 'muted', renderLabel('Vincular una ficha no cambia su estado.'));
    err.setAttribute('role', 'status');
    function commit() {
      const duration = Number(mins.value),
        day = when.value;
      if (!day || !validateDay(day) || (pickMode.value === 'played' && day > localDay())) {
        err.textContent = renderLabel('Elige una fecha válida. Para jugar más adelante, usa «Planificada».');
        return;
      }
      if (!Number.isInteger(duration) || duration < 0 || duration > 1440) {
        err.textContent = renderLabel('Indica de 0 a 1.440 minutos.');
        return;
      }
      const id = key || uid(),
        value = {
          title: title.value.trim() || renderLabel('Sesión del ') + dayText(day),
          date: day,
          mode: pickMode.value,
          minutes: duration,
          body: notes.value,
          next: next.value,
          links: [...ids],
          archived: false,
        };
      const from = prior
        ? Object.fromEntries(Object.entries(prior).filter(([k]) => k !== 'updated'))
        : { archived: true };
      addEvent(
        'sessions',
        id,
        from,
        value,
        prior ? renderLabel('Sesión actualizada') : renderLabel('Sesión creada'),
      );
      memory.sessions[id] = { ...value, updated: iso() };
      save();
      draw();
      journal();
    }
    search.oninput = list;
    const form = actions(
      button(renderLabel('Guardar sesión'), commit, 'cta'),
      button(renderLabel('Volver a sesiones'), () => journal()),
    );
    if (prior && !prior.archived)
      form.append(
        button(renderLabel('Archivar'), () => {
          addEvent('sessions', key, { archived: false }, { archived: true }, renderLabel('Sesión archivada'));
          memory.sessions[key] = { ...prior, archived: true, updated: iso() };
          save();
          draw();
          journal();
        }),
      );
    host.append(links, options, err, form);
    list();
  }
  function journal(plan = false) {
    const host = modal(
      plan ? renderLabel('Próximos pasos') : renderLabel('Sesiones y planes'),
      plan ? 'agenda' : 'sesiones',
    );
    host.append(
      actions(
        button(renderLabel('Anotar sesión'), () => editSession(), 'cta'),
        button(renderLabel('Planear sesión'), () => editSession('', '', 'plan')),
        button(renderLabel('Historial'), () => timeline()),
      ),
    );
    const search = inputField(host, renderLabel('Buscar en mis datos'), '', 'search', 160);
    search.placeholder = renderLabel('Notas, fichas, fechas y sesiones…');
    const scope = pick(
      host,
      renderLabel('Mostrar'),
      [
        ['all', renderLabel('Toda mi partida')],
        ['plan', renderLabel('Próximos pasos')],
        ['played', renderLabel('Sesiones jugadas')],
        ['entries', renderLabel('Fichas con avances')],
        ['archived', renderLabel('Sesiones archivadas')],
      ],
      plan ? 'plan' : 'all',
    );
    const target = el('div', 'feed');
    host.append(target);
    function paint() {
      const q = fold(search.value),
        s = scope.value,
        query = (t) => fold(t).includes(q);
      target.replaceChildren();
      const rows = Object.entries(memory.sessions).filter(
        ([id, v]) =>
          v.archived === (s === 'archived') &&
          (s === 'all' || s === 'archived' || v.mode === s) &&
          query([v.title, v.body, v.next, v.date, ...v.links.map((id) => byId.get(id).title)].join(' ')),
      );
      rows.sort(([, a], [, b]) =>
        a.mode === b.mode
          ? (a.mode === 'plan' ? 1 : -1) *
            (a.date.localeCompare(b.date) || a.updated.localeCompare(b.updated))
          : a.mode === 'plan'
            ? -1
            : 1,
      );
      for (const [id, v] of rows) {
        const b = el('article', 'paper');
        b.append(
          el(
            'small',
            '',
            dayText(v.date) +
              ' · ' +
              (v.mode === 'plan' ? renderLabel('Planificada') : renderLabel('Jugada')) +
              (v.minutes ? ' · ' + prettyMinutes(v.minutes) : ''),
          ),
          el('strong', '', v.title),
        );
        if (v.body) b.append(el('p', '', v.body));
        if (v.next) b.append(el('p', 'next', renderLabel('Después · ') + v.next));
        const btn = actions(
          button(v.archived ? renderLabel('Abrir para recuperar') : renderLabel('Editar sesión'), () =>
            editSession(id),
          ),
        );
        for (const k of v.links) btn.append(button(byId.get(k).title, () => show(k)));
        b.append(btn);
        target.append(b);
      }
      if (['plan', 'entries', 'all'].includes(s)) {
        const found = all.filter((x) => {
          const r = memory.records[x.id];
          return (
            r &&
            (s !== 'plan' || (r.status !== 'done' && (r.due || r.next))) &&
            query([x.title, x.sub, r.date, r.due, r.next, ...fields.map((k) => r[k])].join(' '))
          );
        });
        found.sort((a, b) => {
          const x = current(a.id),
            y = current(b.id);
          return (
            Number(y.priority) - Number(x.priority) ||
            (s === 'plan' ? (x.due || 'z').localeCompare(y.due || 'z') : y.updated.localeCompare(x.updated))
          );
        });
        if (found.length) target.append(el('h3', '', number(found.length) + entryUnit(found.length)));
        let offset = 0;
        function batch() {
          for (const x of found.slice(offset, offset + 25)) {
            const v = current(x.id),
              b = button('', () => show(x.id), 'paper');
            b.append(
              el(
                'small',
                '',
                (v.priority ? renderLabel('Prioridad · ') : '') +
                  statuses[v.status] +
                  (v.due
                    ? renderLabel(' · Volver el ') + dayText(v.due)
                    : v.date
                      ? ' · ' + dayText(v.date)
                      : ''),
              ),
              el('strong', '', x.title),
            );
            if (v.next || v.note) b.append(el('span', '', (v.next || v.note).slice(0, 180)));
            target.append(b);
          }
          offset += 25;
          if (found.length > offset) {
            const b = button(renderLabel('Ver más fichas'), () => {
              b.remove();
              batch();
            });
            target.append(b);
          }
        }
        batch();
        if (s === 'all' && Object.values(memory.book).some((v) => v.text && query(v.text)))
          target.append(button(renderLabel('Abrir anotaciones del cuaderno'), notebook));
      }
      if (!target.children.length)
        target.append(
          el(
            'p',
            'example',
            q
              ? renderLabel('No hay resultados para esta búsqueda.')
              : renderLabel('Cuando anotes una sesión o añadas un siguiente paso, lo encontrarás aquí.'),
          ),
        );
    }
    search.oninput = scope.onchange = paint;
    paint();
  }

  /* Only points chosen by the player belong to the old diagram. Keep the reference layers in their own coordinates. */
  let placing = '',
    pointerStart = null;
  function place(id) {
    placing = id;
    $('placing').hidden = !id;
    pane.classList.toggle('dropping', !!id);
    if (!id) return;
    $('tip').textContent =
      renderLabel('Toca el mapa para situar ') +
      (id === 'new' ? renderLabel('una ficha nueva') : byId.get(id).title) +
      '. Arrastra para moverlo.';
    $('detail').close();
    view(true);
    $('scheme83').scrollIntoView({ block: 'start' });
    if (id !== 'new' && memory.records[id]?.pin) findMark(id);
  }
  function findMark(id) {
    const xy = memory.records[id]?.pin;
    if (!xy) return;
    $('detail').close();
    reset(false);
    draw();
    view(true);
    requestAnimationFrame(() => {
      [box.x, box.y] = xy;
      box.k = 5;
      setView();
      $('scheme83').scrollIntoView();
    });
  }
  function markHere(coords) {
    const id = placing;
    if (!id) return;
    const point = coords.map((n) => Math.round(n * 10) / 10);
    if (!markValid(point)) {
      $('tip').textContent = renderLabel('Elige un punto dentro de la cuadrícula.');
      return;
    }
    place('');
    if (id === 'new') {
      editItem('', point);
      return;
    }
    patch(id, { pin: point });
    show(id);
  }
  pane.addEventListener('pointerdown', (e) => {
    if (!placing) return;
    pointerStart = points.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  });
  pane.addEventListener('pointerup', (e) => {
    if (
      !placing ||
      !pointerStart ||
      e.pointerId !== pointerStart.id ||
      Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) > 7
    )
      return;
    const r = pane.getBoundingClientRect();
    markHere([
      box.x + (e.clientX - r.left - r.width / 2) / unit(),
      box.y + (e.clientY - r.top - r.height / 2) / unit(),
    ]);
    pointerStart = null;
  });
  pane.addEventListener('keydown', (e) => {
    if (placing && e.key === 'Enter') {
      e.preventDefault();
      markHere([box.x, box.y]);
    }
    if (e.key === 'Escape') place('');
  });
  function personalPins(frag) {
    const clusters = [];
    for (const item of matches) {
      const marker = memory.records[item.id]?.pin;
      if (!marker) continue;
      const [x, y] = pos(...marker);
      if (x < 0 || y < 0 || x > pane.clientWidth || y > pane.clientHeight) continue;
      const prev = clusters.find((o) => Math.hypot(o.x - x, o.y - y) < 32);
      if (prev) prev.items.push(item);
      else clusters.push({ x, y, items: [item] });
    }
    for (const { x, y, items } of clusters) {
      const many = items.length > 1;
      const b = button(
        many ? String(items.length) : '✦',
        () => {
          if (!many) return show(items[0].id);
          const body = modal(renderLabel('Mis puntos'));
          for (const i of items) body.append(button(i.title, () => show(i.id)));
        },
        'pin starPin',
      );
      b.dataset.count = 0;
      b.style.left = x + 'px';
      b.style.top = y + 'px';
      b.title = many ? items.length + renderLabel(' marcas personales') : items[0].title;
      b.setAttribute('aria-label', renderLabel('Mi marcador · ') + b.title);
      frag.append(b);
    }
    $('myMarks').textContent =
      renderLabel('Mis puntos · ') + Object.values(memory.records).filter((r) => r.pin).length;
  }
  function geo(layerId = 'leonida', selectedId = '') {
    const layers = window.LeonidaGeo?.layers || [],
      layer = layers.find((l) => l.id === layerId);
    const h = modal(renderLabel('Mapas de referencia'));
    if (!layer) {
      h.append(
        el(
          'p',
          'note',
          renderLabel('No se cargaron las referencias. Puedes seguir usando el atlas de la guía.'),
        ),
      );
      return;
    }
    const tabs = actions(
      ...layers.map((l) => {
        const b = button(
          l.kind === 'real' ? renderLabel('Florida real') : renderLabel('Leonida · Comunidad'),
          () => geo(l.id),
        );
        setState(b, l === layer);
        return b;
      }),
    );
    const allGeo = [...layer.regions, ...layer.points],
      real = layer.kind === 'real';
    const author = el('small', '', layer.attribution),
      searchBox = el('div', 'geoFilter');
    const query = inputField(
      searchBox,
      real ? renderLabel('Buscar un condado') : renderLabel('Buscar lugar o actividad'),
      '',
      'search',
      130,
    );
    const cat = pick(
      searchBox,
      renderLabel('Categoría'),
      [
        ['', renderLabel('Todas')],
        ['region', renderLabel('Distritos')],
        ...[...new Set(layer.points.map((p) => p.category))]
          .sort((a, b) => a.localeCompare(b, renderLabel('es')))
          .map((c) => [c, c]),
      ],
      '',
    );
    const region = pick(
      searchBox,
      renderLabel('Zona'),
      [['', renderLabel('Todas')], ...layer.regions.map((r) => [r.id, r.name])],
      '',
    );
    if (real) {
      cat.parentElement.hidden = true;
      region.parentElement.hidden = true;
    }
    const canvas = el('canvas', 'referenceMap');
    canvas.tabIndex = 0;
    canvas.setAttribute(
      'aria-label',
      renderLabel(
        'Mapa de referencia. Flechas para desplazar, más y menos para ampliar. Los puntos también se ofrecen como lista.',
      ),
    );
    const selected = el('div', 'feed'),
      results = el('div', 'feed'),
      count = el('p', 'muted');
    const zoomLevel = el('span', '');
    const bar = actions(
      button('−', () => zoomTo(0.5)),
      button('+', () => zoomTo(2)),
      button(renderLabel('Ajustar'), resetGeo),
      zoomLevel,
      button(renderLabel('Volver al atlas'), () => {
        $('detail').close();
        view(true);
        $('scheme83').scrollIntoView();
      }),
    );
    const credit = section(renderLabel('Fuentes y licencias'));
    for (const src of layer.sources)
      credit.append(
        el('p', '', src.title + ' · ' + src.author),
        el('p', '', src.license),
        el('p', '', src.changes || ''),
        el('p', '', src.url),
        el('p', '', src.licenseUrl || ''),
        el('small', '', src.copyright || ''),
      );
    h.append(
      tabs,
      el('p', 'muted', layer.notice),
      author,
      searchBox,
      bar,
      canvas,
      selected,
      count,
      results,
      credit,
    );
    const [west, south, east, north] = layer.bounds,
      dx = east - west,
      dy = north - south;
    let cx = (west + east) / 2,
      cy = (north + south) / 2,
      scale = 1,
      active = allGeo.find((p) => p.id === selectedId),
      list = allGeo,
      more = 30,
      groups = [],
      highlight = [];
    const basis = () => Math.min((canvas.clientWidth - 20) / dx, (canvas.clientHeight - 24) / dy) * scale;
    function coords(pt) {
      return [
        (pt[0] - cx) * basis() + canvas.clientWidth / 2,
        (cy - pt[1]) * basis() + canvas.clientHeight / 2,
      ];
    }
    const resize = new ResizeObserver(() => {
      if (!canvas.isConnected) {
        resize.disconnect();
        return;
      }
      paintMap();
    });
    resize.observe(canvas);
    function paintMap() {
      const w = canvas.clientWidth,
        t = canvas.clientHeight;
      if (!w || !t) return;
      const d = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * d;
      canvas.height = t * d;
      const ctx = canvas.getContext('2d');
      ctx.scale(d, d);
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#b9dfcf24';
      for (let i = 0; i < w; i += 35) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, t);
        ctx.stroke();
      }
      for (let i = 0; i < t; i += 35) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
      for (const r of layer.regions)
        for (const ring of r.polygons || []) {
          ctx.beginPath();
          ring.forEach((p, i) => (i ? ctx.lineTo(...coords(p)) : ctx.moveTo(...coords(p))));
          ctx.closePath();
          ctx.strokeStyle = '#b8eacf';
          ctx.fillStyle = r === active ? '#ffca88' : '#367468';
          ctx.fill();
          ctx.stroke();
        }
      const bins = new Map(),
        size = scale > 16 ? 24 : 33;
      for (const p of list) {
        const [x, y] = coords(p.point);
        if (x < 0 || x > w || y < 0 || y > t) continue;
        const k = Math.floor(x / size) + '-' + Math.floor(y / size);
        if (!bins.has(k)) bins.set(k, { x: 0, y: 0, n: [] });
        const b = bins.get(k);
        b.x += x;
        b.y += y;
        b.n.push(p);
      }
      // Bin centroids at opposite sides of a grid line can still overlap.
      // Consolidate those touch targets without moving any individual point.
      groups = [];
      for (const b of bins.values()) {
        b.x /= b.n.length;
        b.y /= b.n.length;
        let i;
        while ((i = groups.findIndex((g) => (g.x - b.x) ** 2 + (g.y - b.y) ** 2 < 31 ** 2)) >= 0) {
          const g = groups.splice(i, 1)[0],
            weight = g.n.length / (g.n.length + b.n.length);
          b.x += (g.x - b.x) * weight;
          b.y += (g.y - b.y) * weight;
          b.n.push(...g.n);
        }
        groups.push(b);
      }
      ctx.font = '600 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      function dot(x, y, rad, fill) {
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = '#072735';
        ctx.stroke();
      }
      for (const b of groups) {
        const total = b.n.length;
        dot(b.x, b.y, total > 1 ? 13 : 5, total > 1 ? '#acead3' : '#ffcc98');
        if (total > 1) {
          ctx.fillStyle = '#092931';
          ctx.fillText(String(total), b.x, b.y);
        }
      }
      if (active) {
        const [x, y] = coords(active.point);
        dot(x, y, 9, '#ff8060');
        dot(x, y, 4, '#fff');
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#092034';
        ctx.lineWidth = 4;
        ctx.strokeText(active.name, x, y - 18, w - 8);
        ctx.fillText(active.name, x, y - 18, w - 8);
      }
      zoomLevel.textContent = scale.toFixed(1).replace('.0', '') + '×';
    }
    function resetGeo() {
      scale = 1;
      cx = (west + east) / 2;
      cy = (north + south) / 2;
      active = null;
      selected.replaceChildren();
      paintMap();
    }
    function zoomTo(f, x = 0, y = 0) {
      const old = basis();
      scale = clamp(scale * f, 1, 64);
      cx = clamp(cx + x / old - x / basis(), west, east);
      cy = clamp(cy - y / old + y / basis(), south, north);
      paintMap();
    }
    function selectPoint(p, center = true) {
      active = p;
      if (center) {
        [cx, cy] = p.point;
        scale = Math.max(scale, real ? 2.5 : 6);
      }
      paintMap();
      const row = el('article', 'paper');
      row.append(
        el('small', '', p.category || (real ? renderLabel('Condado') : renderLabel('Distrito'))),
        el('strong', '', p.name),
      );
      const buttons = actions();
      for (const id of p.itemIds || [])
        if (byId.has(id))
          buttons.append(button(renderLabel('Ficha · ') + byId.get(id).title, () => show(id), 'cta'));
      for (const id of p.zoneIds || [])
        if (D.zones[id])
          buttons.append(
            button(renderLabel('Zona · ') + zoneName(id), () => {
              $('detail').close();
              reset(false);
              selectZone(id);
            }),
          );
      if (real)
        row.append(
          el(
            'small',
            '',
            p.point[1].toFixed(4) +
              '°, ' +
              p.point[0].toFixed(4) +
              renderLabel('° · Punto representativo del condado'),
          ),
        );
      if (!real) {
        const tracked = Object.entries(memory.personal).find(
          ([, v]) => v.geo?.[0] === layer.id && v.geo[1] === p.id,
        );
        buttons.append(
          tracked
            ? button(renderLabel('Abrir mi ficha'), () => show(tracked[0]))
            : button(renderLabel('Añadir a mi guía'), () =>
                editItem('', null, {
                  title: p.name.slice(0, 110),
                  sub: [p.category, renderLabel('Referencia comunitaria · ') + layer.attribution]
                    .filter(Boolean)
                    .join(' · '),
                  geo: [layer.id, p.id],
                }),
              ),
        );
      }
      row.append(buttons);
      selected.replaceChildren(row);
    }
    const drawList = () => {
      results.replaceChildren();
      count.textContent =
        number(list.length) +
        renderLabel(' referencias · ') +
        (real ? renderLabel('Condados') : renderLabel('El número agrupa puntos cercanos'));
      for (const p of list.slice(0, more))
        results.append(
          button(p.name + (p.category ? ' · ' + p.category : ''), () => {
            selectPoint(p);
            canvas.scrollIntoView({ block: 'center' });
          }),
        );
      if (more < list.length)
        results.append(
          button(renderLabel('Ver más resultados'), () => {
            more += 40;
            drawList();
          }),
        );
    };
    function filter() {
      const text = fold(query.value);
      list = allGeo.filter(
        (p) =>
          (!region.value || p.regionId === region.value || p.id === region.value) &&
          (!cat.value || (cat.value === 'region' ? !p.category : p.category === cat.value)) &&
          fold([p.name, p.category].join(' ')).includes(text),
      );
      more = 30;
      resetGeo();
      drawList();
      if (list.length === 1) selectPoint(list[0]);
    }
    query.oninput = region.onchange = cat.onchange = filter;
    canvas.onwheel = (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      zoomTo(
        e.deltaY < 0 ? 1.45 : 1 / 1.45,
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
      );
    };
    const pointer = new Map();
    let dragged = false,
      start = null;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointer.set(e.pointerId, [e.clientX, e.clientY]);
      dragged = pointer.size > 1;
      start = [e.clientX, e.clientY];
    };
    canvas.onpointermove = (e) => {
      if (!pointer.has(e.pointerId)) return;
      const [x, y] = pointer.get(e.pointerId),
        dx = e.clientX - x,
        dy = e.clientY - y;
      pointer.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointer.size === 2) {
        const [px, py] = [...pointer].find(([id]) => id !== e.pointerId)[1];
        zoomTo(Math.hypot(px - e.clientX, py - e.clientY) / Math.max(1, Math.hypot(px - x, py - y)));
        return;
      }
      if (Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 6) dragged = true;
      if (dragged) {
        cx = clamp(cx - dx / basis(), west, east);
        cy = clamp(cy + dy / basis(), south, north);
        paintMap();
      }
    };
    canvas.onpointerup = (e) => {
      pointer.delete(e.pointerId);
      if (dragged) return;
      const r = canvas.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top,
        dist = (b) => Math.hypot(b.x - x, b.y - y),
        b = groups.filter((b) => dist(b) < 20).sort((a, b) => dist(a) - dist(b))[0];
      if (!b) return;
      if (b.n.length === 1) {
        selectPoint(b.n[0]);
        return;
      }
      if (scale < 64) {
        cx += (b.x - r.width / 2) / basis();
        cy -= (b.y - r.height / 2) / basis();
        zoomTo(2.6);
      } else selected.replaceChildren(...b.n.map((p) => button(p.name, () => selectPoint(p))));
    };
    canvas.onpointercancel = (e) => pointer.delete(e.pointerId);
    canvas.onkeydown = (e) => {
      if (['+', '=', '-'].includes(e.key)) {
        e.preventDefault();
        zoomTo(e.key === '-' ? 0.6 : 1.6);
        return;
      }
      const dir = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (dir) {
        e.preventDefault();
        cx = clamp(cx + (dir[0] * 50) / basis(), west, east);
        cy = clamp(cy + (dir[1] * 50) / basis(), south, north);
        paintMap();
      }
    };
    drawList();
    paintMap();
    if (active) selectPoint(active);
  }

  /* One timestamp per visited pin or finale record, so two devices can add different points offline. */
  function clean8(raw, result, asTime) {
    const input = raw.extras8 ?? {};
    assert(obj(input) && Object.keys(input).length < 24000);
    for (const [k, e] of Object.entries(input)) {
      assert(/^(?:map[a-f0-9]{16}|final[A-Za-z0-9]{1,60})$/.test(k) && obj(e));
      const v = e.value;
      if (k.startsWith('map'))
        assert(
          obj(v) &&
            Object.keys(v).every((f) => ['d', 's', 'r', 'n', 'routeAt', 'o'].includes(f)) &&
            (v.routeAt === undefined ||
              (str(v.routeAt) && v.routeAt.length <= 32 && Number.isFinite(Date.parse(v.routeAt)))) &&
            ['d', 'r', 's', 'o'].every((f) => v[f] === undefined || typeof v[f] === 'boolean') &&
            typeof (v.n ?? '') === 'string' &&
            (v.n ?? '').length <= 380,
        );
      else assert(v !== undefined && JSON.stringify(v).length <= 32000);
      result.extras8[k] = { updated: asTime(e.updated), value: copyValue(v) };
    }
  }
  function leerExtra8(k, fallback) {
    return Object.hasOwn(memory.extras8, k) ? copyValue(memory.extras8[k].value) : fallback;
  }
  function guardarExtra8(k, value) {
    const prev = memory.extras8[k],
      test = { extras8: {} };
    clean8({ extras8: { [k]: { updated: iso(), value } } }, test, (s) => s);
    memory.extras8[k] = test.extras8[k];
    if (save()) return true;
    if (prev) memory.extras8[k] = prev;
    else delete memory.extras8[k];
    return false;
  }
  const A8 = window.Leonida8,
    map8by = new Map(A8.points.map((p) => [p[0], p])),
    match8 = new Map(A8.points.filter((p) => p[10]).map((p) => [p[10], p]));
  // Location references are navigation aids, not progress bindings. Visiting a
  // library or a meditation spot is different from completing its activity.
  const referencePins = new Map();
  const referenceEntries = new Map();
  // Use the location, not the order of a list. Different guides number the same seven stops differently.
  const shelfClues = new Map([
    ['mariana|watson bay', renderLabel(
      'Busca la bandera de la casa blanca donde se cruzan Beaumont Avenue y Longship Drive. El buzón de libros está enfrente.',
    )],
    ['mariana|key lento', renderLabel(
      'En Dolphin Drive, busca la casa azul. El estante con forma de tortuga está junto a la acera.',
    )],
    ['vicedale|southside', renderLabel(
      'Localiza la casa roja en el cruce de SW 3rd Avenue y SW 12th Avenue. Busca el pequeño tejado amarillo junto a la acera.',
    )],
    ['vicedale|vespucci island', renderLabel(
      'El mapa agrupa Vespucci Island en Rialto Islands. En el cruce de Neptune Circle y Rialto Causeway, busca un faro en miniatura junto a la acera.',
    )],
    ['leonard|waning sands', renderLabel(
      'En Mamey Circle, al sur del barrio, busca una seta frente a la casa de color crema. Dentro está el libro.',
    )],
    ['kelly|ambrosia', renderLabel(
      'Sigue Reservoir Street por la orilla suroeste del lago. Busca una pequeña barca entre dos árboles.',
    )],
    ['mariana|capri', renderLabel(
      'En la esquina de Fortuna Street y Viola Street, busca la casa decorada para Halloween. Abre el ataúd que hay delante.',
    )],
  ]);
  const shelfBooks = new Map();
  const pointName8 = (pin) => shelfBooks.get(pin[0])?.title || pin[4];
  function shelfSearch8(pin) {
    const item = shelfBooks.get(pin[0]);
    if (!item) return '';
    return [item.title, item.title.replaceAll('’', "'"), item.zone.split('|')[1], shelfClues.get(item.zone)].join(' ');
  }
  const spots = A8.points.filter((p) => p[1] === 'meditations' || p[1] === 'book-swaps');
  function referenceFor(item, matches) {
    if (matches.length !== 1) return;
    const pin = matches[0];
    if (pin[10] || referenceEntries.has(pin[0])) return;
    const refs = referencePins.get(item.id) || [];
    refs.push(pin);
    referencePins.set(item.id, refs);
    referenceEntries.set(pin[0], item.id);
    if (item.type === 'intercambio') shelfBooks.set(pin[0], item);
  }
  for (const item of standard) {
    if (item.type === 'meditacion') {
      const title = {
        'c:meditacion-001': "Meditation (Jason's House)",
        'c:meditacion-010': 'Ascent Meditation',
      }[item.id] || item.title;
      const find = (name) => spots.filter((p) => p[1] === 'meditations' && (p.source || p[4]) === name);
      referenceFor(item, find(title));
      if (item.id === 'c:meditacion-001') referenceFor(item, find('Learn to Meditate Together'));
    } else if (item.type === 'intercambio') {
      // Use the same bilingual landmarks in the main search and the map.
      const clue = shelfClues.get(item.zone);
      if (clue) item.terms += ' ' + fold(clue);
      // The lighthouse at Neptune Circle is on Vespucci Island. The atlas indexes the archipelago.
      const area = item.zone === 'vicedale|vespucci island' ? 'rialto islands' : item.zone.split('|')[1];
      if (area) referenceFor(item, spots.filter((p) => p[1] === 'book-swaps' && fold(p[5].split(',')[0]) === area));
    }
  }
  const ref8 = (label, url) => {
    const a = link(label, url);
    a.removeAttribute('target');
    return a;
  };
  const named8 = (p) => A8.categories[p[1]][0];
  function wire8() {
    for (const [id, key, page] of [
      ['adventure81', 'cocaine-flamingos', 'pins'],
      ['forks81', 'stunt-jumps', 'choices'],
      ['quests81', 'basketball', 'missions'],
    ]) {
      const m9 = el('span', 'sign81 sign9'),
        i9 = el('img');
      i9.src =
        'iconos/menu/' +
        { adventure81: 'aventura', forks81: 'decisiones', quests81: 'capitulos' }[id] +
        '.webp';
      i9.alt = '';
      i9.width = i9.height = 46;
      m9.append(i9);
      $(id).prepend(m9);
      $(id).onclick = () => log81(page);
    }
    refresh81();
    $('detail').addEventListener('close', refresh81);
    $('goMap8').onclick = $('open8').onclick = () => atlas8();
    $('goStory8').onclick = () => walk8();
    $('goEnd8').onclick = () => finales8('finales');
    $('goFull8').onclick = () => finales8('100');
  }

  /* Edition 8 · public reference coordinates. The schematic atlas and player observations remain independent. */
  const group8 = {
    [renderLabel('Coleccionables')]: ['#ffd18a', 'gem'],
    [renderLabel('Cartas')]: ['#ffacb0', 'card'],
    [renderLabel('Acrobacias y carreras')]: ['#81dafa', 'flag'],
    [renderLabel('Actividades')]: ['#b7ef89', 'target'],
    [renderLabel('Botín y delitos')]: ['#ff9782', 'box'],
    [renderLabel('Edificios y lugares')]: ['#b5c9eb', 'tower'],
    [renderLabel('Bares y comida')]: ['#ffbb82', 'cup'],
    [renderLabel('Tiendas y servicios')]: ['#c9aefa', 'shop'],
    [renderLabel('Vehículos y transporte')]: ['#85f2da', 'car'],
    [renderLabel('Ropa y calzado')]: ['#f5afd6', 'shirt'],
  };
  // Geometric marks drawn for the guide. No game UI files or sprite sheets.
  const symbol8 = {
    gem: 'M2 8L6 3H18L22 8L12 21ZM2 8H22M8 8L12 21L16 8',
    card: 'M5 2H19V22H5ZM12 7L15.5 12L12 17L8.5 12Z',
    flag: 'M5 22V3C9 0 14 7 20 3V14C14 18 9 11 5 14M12 5V14M5 9H20',
    target: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
    box: 'M3 3H21V21H3ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12M12 6V9M12 15V18M6 12H9M15 12H18',
    tower: 'M2 21H22M5 21V7L15 3V21M15 11H20V21M9 10H11M9 14H11M9 18H11',
    cup: 'M3 5H21L12 14L3 5M12 14V21M7 21H17M14 10L20 2',
    shop: 'M3 11L5 4H19L21 11ZM5 11V21H19V11M10 21V15H14V21M12 4V11',
    car: 'M3 18V11L6 5H18L21 11V18ZM3 11H21M6 14H8M16 14H18M5 18V20M19 18V20',
    shirt: 'M9 4Q12 9 15 4L22 7L19 12L17 11V21H7V11L5 12L2 7Z',
    bird: 'M21 7L18 4C14 1 12 6 15 10C19 17 8 19 3 12Q10 8 15 13M11 17V22M11 18L6 21',
    egg: 'M12 2C8 2 4 11 4 15C4 24 20 24 20 15C20 11 16 2 12 2ZM5 14L9 11L13 15L17 12L20 14',
    jump: 'M2 20H14V12L2 20M5 12L19 4M12 3L20 4L18 11',
    bridge: 'M2 7H22M4 7V19C4 8 20 8 20 19V7M8 20H16M12 17L16 20L12 23',
    plane: 'M12 2L14 10L22 14V16L14 14V19L16 22L12 21L8 22L10 19V14L2 16V14L10 10Z',
    ball: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2V22M5 5Q12 12 5 19M19 5Q12 12 19 19',
    wave: 'M2 8Q5 5 9 8T16 8T22 8M2 13Q5 10 9 13T16 13T22 13M2 18Q5 15 9 18T16 18T22 18',
    book: 'M2 4Q9 3 12 6Q15 3 22 4V19Q16 18 12 21Q8 18 2 19ZM12 6V21',
    photo: 'M3 7H8L10 4H14L16 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
    rock: 'M3 15L14 4M9 21L21 9M12 16A5 5 0 1 1 2 16A5 5 0 1 1 12 16M12 12L21 3',
    cash: 'M2 5H22V19H2ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M5 12H6M18 12H19',
    star: 'M12 2L15 9L22 9L17 14L19 21L12 17L5 21L7 14L2 9L9 9Z',
    done: 'M3 12L9 18L21 5',
  };
  const special8 = {
    'cocaine-flamingos': 'bird',
    'under-the-bridge': 'bridge',
    'stunt-jumps': 'jump',
    'easter-eggs': 'egg',
    basketball: 'ball',
    'knife-flights': 'plane',
    'base-jumps': 'jump',
    airports: 'plane',
    underwater: 'wave',
    fishing: 'wave',
    marinas: 'wave',
    reading: 'book',
    'book-swaps': 'book',
    'waink-scans': 'photo',
    sights: 'photo',
    meteorites: 'rock',
    atms: 'cash',
    banks: 'cash',
    'towable-atms': 'cash',
    doubloons: 'cash',
    'rare-animals': 'star',
  };
  const icons8 = Object.fromEntries(Object.entries(symbol8).map(([k, v]) => [k, new Path2D(v)]));
  const flag8 = (p) => memory.extras8['map' + p[0]]?.value || {};
  const routeTime8 = (p) => flag8(p).routeAt || memory.extras8['map' + p[0]].updated;
  const point8 = (p) => pointName8(p) + ' · ' + named8(p) + ' ' + p[11];
  const hue8 = (p) => art81[p[1]][0];
  const ico8 = (p) => special8[p[1]] || group8[A8.categories[p[1]][1]][1];
  const distance8 = (a, b) => Math.hypot(a[2] - b[2], a[3] - b[3]);
  const metres8 = (n) =>
    n < 1000 ? Math.round(n) + ' m' : (n / 1000).toFixed(1).replace('.', english ? '.' : ',') + ' km';
  const provenance8 = {
    game_files: renderLabel('Coordenada publicada a partir de datos del juego'),
    external_dataset: renderLabel('Aporte comunitario, sin comprobar en partida'),
    screenshot_derived: renderLabel('Estimación por captura · margen de una manzana'),
    description_derived: renderLabel('Descripción · busca en los alrededores'),
  };
  const source8 = { gtavimap: 'GTAVIMap', gtadb: 'GTADB', openmap: 'Open GTA 6 Map', gta6help: 'GTA6Help' };
  function licence8() {
    const box = section(renderLabel('Mapa, autoría y precisión'));
    box.append(
      el(
        'p',
        '',
        renderLabel(
          'Mapa comunitario YANIS V18 · Yanis y colaboradores. GTA VI Map Tiles (CC BY 4.0) y GTA VI Landmarks Data (CC BY 4.0), © 2025–2026 GTADB.ORG y colaboradores. De Landmarks Data salen también los nombres de edificios y los sitios reales en que se inspiran. Los dibujos de tiendas, coches, productos y edificios son ilustraciones de fans hechas para esta guía. 2.916 teselas JPEG originales en cuatro niveles de la zona jugable. El mayor detalle se concentra en las zonas con marcadores, superposición y símbolos propios. Las calles se reconstruyeron antes del lanzamiento y pueden diferir de tu PS5.',
        ),
      ),
      actions(
        ref8('GTADB', 'https://map.gtadb.org/'),
        ref8(
          renderLabel('Teselas originales'),
          'https://github.com/rolux/gtadb.org/tree/2e9e194b497d7a1a7da4f2288c1065dc0b913e80/maps/tiles/6/yanis%2C18',
        ),
        ref8(renderLabel('Licencia'), 'https://creativecommons.org/licenses/by/4.0/'),
      ),
      el(
        'p',
        '',
        renderLabel(
          'Catálogo de GTA6Help · revisión del 14-12-2026. Sus campos propios, Open GTA 6 Map de fbritoferreira y GTADB se acreditan bajo CC BY 4.0. GTAVIMap, de jeanropke, autoriza la reutilización de sus datos sujeta a los derechos del juego. Selección de campos, categorías en español, códigos de referencia, filtros, cruces y cálculo de distancias propios. Se mantienen las posiciones y nombres publicados.',
        ),
      ),
      actions(
        ref8(renderLabel('Datos y créditos'), 'https://gta6help.com/map/data/'),
        ref8('GTAVIMap', 'https://jeanropke.github.io/GTAVIMap/'),
        ref8('Open GTA 6 Map', 'https://github.com/fbritoferreira/gta6'),
      ),
      el(
        'p',
        '',
        renderLabel(
          'Las capturas enlazadas pertenecen a sus titulares y se consultan en línea. Los puntos son referencias de terceros. Los números dentro de cada categoría solo sirven para encontrarlos en esta edición. No equivalen a los de otras guías. El mapa anterior y Florida tienen otras escalas. Sin telemetría de la consola. Proyecto de aficionados independiente de Rockstar Games y Take-Two.',
        ),
      ),
    );
    return box;
  }
  let idx8;
  /* Vector edition 8.3. OpenGTAMap is a separate derivative database, © OpenGTAMap contributors, ODbL 1.0.
   Decode once. A record contains layer, bounding box, and one or more paths in half-metres. */
  let decoded83;
  function streets83() {
    if (decoded83) return decoded83;
    const b = atob(window.OGM83.body),
      raw = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) raw[i] = b.charCodeAt(i);
    const words = new Int16Array(raw.buffer),
      groups = Array.from({ length: 16 }, () => []);
    let pos = 0,
      seen = 0;
    while (pos < words.length) {
      const k = words[pos++],
        rings = words[pos++],
        a = words[pos++] / 2,
        y = words[pos++] / 2,
        u = words[pos++] / 2,
        v = words[pos++] / 2;
      const start = pos;
      for (let i = 0; i < rings; i++) {
        const n = (words[pos] & 65535) + 65536 * (words[pos + 1] & 65535);
        pos += n * 2 + 2;
      }
      groups[k & 127].push({ a, y, u, v, start, end: pos, line: !!(k & 128), dim: Math.max(u - a, v - y) });
      seen++;
    }
    if (seen !== OGM83.count || pos !== words.length)
      throw Error(renderLabel('La capa de vías está incompleta'));
    decoded83 = { words, groups };
    return decoded83;
  }
  function land83(c, w, h, cx, cy, unit, cam = null, towers = false, legend = false) {
    const { words, groups } = streets83();
    const a = cam
      ? [
          [-w / 2, -h / 2],
          [w / 2, -h / 2],
          [-w / 2, h / 2],
          [w / 2, h / 2],
        ].map(([x, y]) => cam.offset(x, y))
      : [
          [-w / 2 / unit, -h / 2 / unit],
          [w / 2 / unit, h / 2 / unit],
        ];
    const rangeX = a.map((z) => z[0] + cx),
      rangeY = a.map((z) => z[1] + cy);
    const pad = 4 / unit,
      west = Math.min(...rangeX) - pad,
      east = Math.max(...rangeX) + pad,
      south = Math.min(...rangeY) - pad,
      north = Math.max(...rangeY) + pad;
    const project = cam ? cam.project : (x, y) => [x + w * 0.5, y + h * 0.5];
    // Large coastlines and roads may cross behind a tilted camera at street zoom.
    // Clip in homogeneous coordinates, before the perspective divide. This keeps
    // Canvas from rasterising off-screen segments millions of pixels long.
    const marginX = w * 0.5 + 24, marginY = h * 0.5 + 24;
    const planes = [
      ([x, , z]) => marginX * z + x,
      ([x, , z]) => marginX * z - x,
      ([, y, z]) => marginY * z + y,
      ([, y, z]) => marginY * z - y,
    ];
    const intersect = (a, b, t) => [
      a[0] + t * (b[0] - a[0]),
      a[1] + t * (b[1] - a[1]),
      a[2] + t * (b[2] - a[2]),
    ];
    function traceClipped(points, line) {
      const move = ([x, y, z]) => c.moveTo(w * 0.5 + x / z, h * 0.5 + y / z);
      const draw = ([x, y, z]) => c.lineTo(w * 0.5 + x / z, h * 0.5 + y / z);
      if (line) {
        // Keep disconnected spans separate, even on dashed railway lines.
        let pen = false;
        for (let i = 1; i < points.length; i++) {
          let a = points[i - 1], b = points[i], visible = true;
          for (const plane of planes) {
            const p = plane(a), q = plane(b);
            if (p < 0 && q < 0) { visible = false; break; }
            if (p < 0) a = intersect(a, b, p / (p - q));
            else if (q < 0) b = intersect(a, b, p / (p - q));
          }
          if (visible) {
            if (!pen || a !== points[i - 1]) move(a);
            draw(b);
          }
          pen = visible && b === points[i];
        }
        return;
      }
      // Clip each polygon ring separately to preserve the even-odd fill rule.
      for (const plane of planes) {
        if (!points.length) return;
        const next = [];
        let a = points[points.length - 1], p = plane(a);
        for (const b of points) {
          const q = plane(b);
          if ((p < 0) !== (q < 0)) next.push(intersect(a, b, p / (p - q)));
          if (q >= 0) next.push(b);
          a = b;
          p = q;
        }
        points = next;
      }
      if (points.length < 3) return;
      move(points[0]);
      for (let i = 1; i < points.length; i++) draw(points[i]);
      c.closePath();
    }
    const fill = [
      '#254953',
      '#f4b875',
      '#336c65',
      '#32665b',
      '#4f6d5e',
      '#355467',
      '#494e69',
      '#655570',
      '#0e405d',
      '#5d7a89',
      '#ad9da4',
      '#4f737e',
      '#72919b',
      '#acc2be',
      '#ffce92',
      '#ff8769',
    ];
    c.save();
    const sea = c.createLinearGradient(0, 0, w * 0.25, h);
    sea.addColorStop(0, '#0c354d');
    sea.addColorStop(0.55, '#0c4e68');
    sea.addColorStop(1, '#086174');
    c.fillStyle = sea;
    c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const houses = [];
    const cutoff = [
      0, 0.02, 0.015, 0.014, 0.014, 0.009, 0.009, 0.009, 0, 0.15, 0.066, 0.33, 0.068, 0.028, 0, 0,
    ];
    const road = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 5, 7, 9, 12];
    for (let k = 0; k < groups.length; k++) {
      if (unit < cutoff[k]) continue;
      c.beginPath();
      let painted = 0;
      const min = (k === 0 ? 1.1 : k < 10 ? 2.2 : 0) / unit;
      const threshold = ((k === 15 || k === 14 ? 0.28 : 1.1) * 2) / unit;
      for (const r of groups[k]) {
        if (r.u < west || r.a > east || r.y > north || r.v < south || r.dim < min) continue;
        if (k === 9 && cam && towers && unit > 0.395 && r.dim * unit > 5) houses.push(r);
        for (let off = r.start; off < r.end;) {
          const len = (words[off] & 65535) + 65536 * (words[off + 1] & 65535);
          off += 2;
          const end = off + len * 2;
          const clip = cam && r.dim * unit > Math.min(w, h) * 0.55 ? [] : null;
          let prevX = -1e6,
            prevY = -1e6,
            first = true;
          for (; off < end; off += 2) {
            const a = words[off],
              b = words[off + 1];
            if (off + 2 < end && Math.abs(a - prevX) + Math.abs(b - prevY) < threshold) continue;
            prevX = a;
            prevY = b;
            const x = (a * 0.5 - cx) * unit,
              y = (cy - b * 0.5) * unit;
            if (clip) {
              const v = x * cam.sn + y * cam.cs;
              clip.push([x * cam.cs - y * cam.sn, v * cam.ct, 1 - (v * cam.st) / cam.f]);
            } else if (cam) {
              const [px, py] = project(x, y);
              if (first) c.moveTo(px, py);
              else c.lineTo(px, py);
            } else if (first) c.moveTo(x + w * 0.5, y + h * 0.5);
            else c.lineTo(x + w * 0.5, y + h * 0.5);
            first = false;
          }
          if (clip) traceClipped(clip, r.line);
          else if (!r.line) c.closePath();
          painted++;
        }
      }
      if (!painted) continue;
      if (k < 10) {
        if (k === 0) {
          c.strokeStyle = '#188392';
          c.lineWidth = 5;
          c.stroke();
          c.strokeStyle = '#6fd9bc';
          c.lineWidth = 1.85;
          c.stroke();
        }
        c.fillStyle = fill[k];
        c.fill('evenodd');
        if (k === 9 && unit > 0.6) {
          c.lineWidth = 0.8;
          c.strokeStyle = '#a5b6b9';
          c.stroke();
        }
      } else {
        const width = clamp(road[k] * unit * 0.69, k > 13 ? 1.18 : k === 13 ? 0.95 : 0.65, k > 13 ? 16 : 9);
        if (k >= 12 && unit > 0.17) {
          c.lineWidth = width + 1.6;
          c.strokeStyle = '#183e48';
          c.stroke();
        }
        if (k === 10) c.setLineDash([5, 3]);
        c.strokeStyle = fill[k];
        c.lineWidth = width;
        c.stroke();
        if (k === 10) c.setLineDash([]);
        if (k > 13 && width > 5) {
          c.lineWidth = 0.7;
          c.strokeStyle = '#603c49';
          c.stroke();
        }
      }
    }
    // Keep the vector fallback usable when GPU acceleration is unavailable. These
    // heights and surface details are illustrative, just like the WebGL layer.
    if (houses.length) {
      const path = (pts) => {
        c.moveTo(...pts[0]);
        for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
        c.closePath();
      };
      const face = (pts, color, stroke) => {
        c.beginPath();
        path(pts);
        c.fillStyle = color;
        c.fill();
        if (stroke) {
          c.strokeStyle = stroke;
          c.lineWidth = 0.8;
          c.stroke();
        }
      };
      const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      // Spend the extra strokes on nearby facades, where there are pixels for them.
      const compact = w < 600 || houses.length > 380;
      const blocks = [];
      for (const r of houses) {
        const dx = ((r.a + r.u) * 0.5 - cx) * unit,
          dy = (cy - (r.y + r.v) * 0.5) * unit;
        const [x, y] = project(dx, dy);
        const pad = r.dim * unit + 32;
        if (x < -pad || x > w + pad || y < -pad || y > h * 1.36 + pad) continue;
        const len = (words[r.start] & 65535) + 65536 * (words[r.start + 1] & 65535);
        const ring = [];
        let area = 0;
        for (let i = 0; i < len; i++) {
          const j = r.start + 2 + 2 * i, k = r.start + 2 + 2 * ((i + 1) % len);
          area += words[j] * words[k + 1] - words[k] * words[j + 1];
          ring.push([(words[j] / 2 - cx) * unit, (cy - words[j + 1] / 2) * unit]);
        }
        if (!area) continue;
        const span = Math.sqrt(Math.abs(area) / 8);
        const seed = Math.abs((r.a * 14 + r.y * 22) | 0) % 5;
        // Long narrow footprints include walkways and piers. Keep their relief low.
        const slim = span * span / Math.max(1, r.dim) < 4;
        const rise = slim ? 2.5 : clamp(span * (0.52 + seed * 0.081), 4, 68);
        const height = Math.min(h * 0.36, rise * unit);
        const base = ring.map(([x, y]) => project(x, y));
        const top = ring.map(([x, y]) => project(x, y, height));
        const shadow = height > 5 && span * unit > (compact ? 21 : 13)
          ? ring.map(([x, y]) => project(x + height * 0.78, y - height * 0.45))
          : null;
        blocks.push({ ring, base, top, shadow, height, seed, span, area, dx, dy, depth: dx * cam.sn + dy * cam.cs });
      }
      blocks.sort((p, q) => p.depth - q.depth);
      // Paint the whole ground pass first. Shadow direction is fixed in map
      // space so it rotates with the streets, independently of the camera.
      c.fillStyle = 'rgba(4,20,38,.39)';
      c.strokeStyle = 'rgba(7,23,32,.42)';
      c.lineWidth = clamp(unit * 2, 1, 5);
      for (const { base, shadow, area } of blocks) {
        if (!shadow) continue;
        // Trace only the outer silhouette. Many overlapping quads in a single
        // path are expensive to tessellate on software-only browsers.
        c.beginPath();
        let previous;
        for (let i = 0; i < base.length; i++) {
          const j = (i + 1) % base.length;
          const [x, y] = base[i], [u, v] = base[j], [a, b] = shadow[i];
          const edge = ((u - x) * (b - y) - (v - y) * (a - x)) * area > 0 ? shadow : base;
          if (!previous) c.moveTo(...edge[i]);
          else if (edge !== previous) c.lineTo(...edge[i]);
          c.lineTo(...edge[j]);
          previous = edge;
        }
        c.closePath();
        c.fill();
        if (unit > 0.8 && (!compact || unit > 1.6)) {
          c.beginPath();
          path(base);
          c.stroke();
        }
      }
      const palette = [
        ['#16364e', '#39748c', '#91c7ca', '#bdd5d0'],
        ['#293e56', '#56758a', '#e6cb98', '#dfc597'],
        ['#143b52', '#307489', '#85d2cf', '#93b7bc'],
        ['#363955', '#726e81', '#f7c599', '#e1b3a3'],
        ['#1b3d55', '#36617a', '#79abc2', '#c6cec7'],
      ];
      for (const { ring, base, top, height, seed, span, area, dx, dy } of blocks) {
        const colors = palette[seed], sign = Math.sign(area);
        for (let i = 0; i < ring.length; i++) {
          const j = (i + 1) % ring.length;
          const l = base[i], r = base[j], a = top[i], b = top[j];
          const cross = (r[0] - l[0]) * (a[1] - l[1]) - (r[1] - l[1]) * (a[0] - l[0]);
          if (sign * cross >= 0) continue;
          const vx = ring[j][0] - ring[i][0], vy = ring[j][1] - ring[i][1];
          const sun = sign * (vy * 0.86 + vx * 0.5) / (Math.hypot(vx, vy) || 1);
          const side = sun > 0.25 ? colors[2] : sun > -0.32 ? colors[1] : colors[0];
          const wall = [l, r, b, a];
          const pixels = Math.hypot(l[0] - a[0], l[1] - a[1]);
          const width = Math.hypot(l[0] - r[0], l[1] - r[1]);
          if (width < 8 || pixels < 8 || width * pixels < (compact ? 250 : 135)) {
            face(wall, side);
            continue;
          }
          if (pixels * width > (compact ? 900 : 530)) {
            const gradient = c.createLinearGradient(l[0], l[1], a[0], a[1]);
            gradient.addColorStop(0, colors[0]);
            gradient.addColorStop(1, side);
            face(wall, gradient);
          } else face(wall, side);
          const rows = Math.min(15, Math.floor(pixels / 4.2), Math.ceil(span / 5));
          const cols = Math.min(18, Math.floor(width / 7));
          if (rows) {
            c.beginPath();
            for (let k = 0; k < rows; k++) {
              const t = (k + 0.56) / rows;
              c.moveTo(...lerp(l, a, t));
              c.lineTo(...lerp(r, b, t));
            }
            c.lineWidth = Math.min(3, (pixels / rows) * 0.50);
            c.strokeStyle = 'rgba(11,37,62,.48)';
            c.stroke();
          }
          if (cols > 2 && pixels * width > (compact ? 560 : 320)) {
            c.beginPath();
            for (let k = 1; k < cols; k++) {
              c.moveTo(...lerp(l, r, k / cols));
              c.lineTo(...lerp(a, b, k / cols));
            }
            c.strokeStyle = 'rgba(214,241,238,.34)';
            c.lineWidth = 0.85;
            c.stroke();
          }
        }
        face(top, colors[3], span * unit > 22 ? '#eff4df9a' : null);
        if (span * unit < (compact ? 50 : 38) || height < 12) continue;
        // Clip the skylight and service core to the roof. No additional data or
        // animation is needed, and concave footprints keep their original shape.
        c.save();
        c.clip();
        const size = Math.min(span * unit, 200);
        const panel = (x, y, a, b, z) =>
          [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) =>
            project(dx + (x + u) * size, dy + (y + v) * size, height + z * size),
          );
        face(panel(0.06, -0.05, 0.22, 0.14, 0), 'rgba(20,41,63,.38)');
        face(panel(0, 0, 0.19, 0.12, 0.035), '#446983', '#edf0dc');
        if (size > 42) {
          face(panel(0, 0, 0.17, 0.10, 0.08), '#d7e4d9', '#faf4d9');
          for (const x of [-0.08, 0.08]) face(panel(x, 0, 0.046, 0.047, 0.08), '#516d7a');
          for (const x of [-0.13, 0.13]) face(panel(x, 0.24, 0.105, 0.061, 0.01), '#419ba5', '#f8efda');
        }
        c.restore();
      }
    }
    if (legend) {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const used = [];
      for (const [x, y, name, kind] of OGM83.names) {
        if (unit < 0.07 && kind !== 'city' && kind !== 'county' && kind !== 'town') continue;
        const [px, py] = project((x / 2 - cx) * unit, (cy - y / 2) * unit);
        if (
          px < 39 ||
          px > w - 39 ||
          py < 18 ||
          py > h - 20 ||
          used.some(([i, j]) => Math.abs(i - px) < 120 && Math.abs(j - py) < 34)
        )
          continue;
        used.push([px, py]);
        c.font = 'bold 12px system-ui';
        c.lineWidth = 3;
        c.strokeStyle = '#102a39';
        c.strokeText(name, px, py);
        c.fillStyle = '#fff1cf';
        c.fillText(name, px, py);
      }
    }
    c.restore();
  }
  function licence83() {
    const info = section(renderLabel('Cartografía de diciembre · fuentes y cobertura'));
    info.append(
      el(
        'p',
        '',
        renderLabel(
          '© OpenGTAMap contributors · ODbL 1.0. Edición publicada el 27 de diciembre de 2026 con cambios hasta el 16 de diciembre. Costas, vías, ferrocarril, agua y 9.896 contornos de edificios. De 44.555 elementos de origen, 41.701 están pendientes de revisión por la comunidad. Se han unido costas por extremos idénticos y redondeado las coordenadas a medio metro. Las alturas son ilustrativas.',
        ),
      ),
      actions(
        ref8(renderLabel('Datos originales'), 'https://opengtamap.org/db/'),
        ref8(renderLabel('Historial'), 'https://github.com/mKenfenheuer/opengtamap-db'),
        ref8(renderLabel('Licencia ODbL'), 'https://opendatacommons.org/licenses/odbl/1-0/'),
      ),
      el(
        'small',
        '',
        renderLabel(
          'Los marcadores y sus créditos se conservan por separado. El selector «Clásico» recupera el mapa comunitario anterior. Los guardados usan la misma identidad de lugar en ambos planos.',
        ),
      ),
    );
    return info;
  }

  const MARKS9 = window.LeonidaSigns;
  /* one sign for every shop and one piece for every named thing.
   * MARKS9.p maps a point to its tile; the first k tiles live in marcas.webp, the rest in cosas.webp. Tiles are our own drawings. */
  // The sprites weigh 6 MB together, so they load with the first map that needs them.
  const sheets9 = [];
  function sheet9of(g) {
    if (!sheets9[g]) {
      const i = (sheets9[g] = new Image());
      i.decoding = 'async';
      i.onload = () => wake9();
      i.src = 'iconos/' + MARKS9.g[g][0] + '.webp';
    }
    return sheets9[g];
  }
  /* a tile is a number (drawn sign or piece, in a sprite) or a text like «L123» (building miniature, one file) */
  function group9(i) {
    let g = 0,
      n = i;
    while (n >= MARKS9.g[g][1]) {
      n -= MARKS9.g[g][1];
      g++;
    }
    return [g, n];
  }
  function tile9(i, sharp) {
    if (typeof i === 'string') {
      if (i[1] === ':') {
        const k = deck9(i.slice(2));
        return k && [k, 0, 0, 192];
      }
      const f = file9(tileSrc9(i));
      return f && [f, 0, 0, f.naturalWidth];
    }
    if (sharp) {
      const f = file9(tileSrc9(i));
      if (f) return [f, 0, 0, f.naturalWidth];
    }
    const [g, n] = group9(i),
      img = sheet9of(g);
    return img.naturalWidth
      ? [img, (n % MARKS9.c) * MARKS9.t, Math.floor(n / MARKS9.c) * MARKS9.t, MARKS9.t]
      : null;
  }
  const tileSrc9 = (i) =>
    typeof i === 'string'
      ? 'iconos/' + (i[0] === 'r' ? 'reales/' + i.slice(1) : 'edificios/' + i) + '.webp'
      : 'iconos/' + MARKS9.g[group9(i)[0]][0] + '/' + MARKS9.ids[i] + '.webp';
  function tileSign9(i) {
    if (typeof i === 'string' && i[1] === ':') return cardSign9(i.slice(2));
    const s = el('span', 'sign81 sign9 shop9' + (typeof i === 'string' ? ' mini9' : '')),
      m = el('img');
    m.src = tileSrc9(i);
    m.alt = '';
    m.loading = 'lazy';
    m.decoding = 'async';
    m.width = m.height = 56;
    s.append(m);
    return s;
  }
  function pointIcon9(p) {
    const i = own9t(p);
    return i === undefined ? icon81(p[1]) : tileSign9(i);
  }
  /* collector cards keep the icon of their series and wear the colour of their edition */
  const EDITIONS9 = [
    ['light blue', '#7cc8ff'],
    ['navy', '#24418f'],
    ['blue', '#3d7dff'],
    ['dusty pink', '#d99aa8'],
    ['pink', '#ff6fb5'],
    ['gold', '#ffc93c'],
    ['silver', '#dfe7ee'],
    ['bronze', '#c98342'],
    ['bright orange', '#ff7a1f'],
    ['orange', '#ff9232'],
    ['deep red', '#b8142c'],
    ['maroon', '#7d1f36'],
    ['red', '#ee3b3b'],
    ['purple', '#9a5bff'],
    ['teal', '#22c7b8'],
    ['yellow', '#ffe14d'],
    ['green', '#3ccf74'],
    ['white', '#ffffff'],
    ['black', '#1c1c22'],
    ['standard', '#9fb4c4'],
  ];
  function edition9(p) {
    if (!p[1].startsWith('cards-')) return null;
    const t = ((p.source || p[4]).split(' - ').pop() || '').toLowerCase();
    return EDITIONS9.find(([k]) => t.startsWith(k))?.[1] || null;
  }
  /* names under the icons when there is room */
  const plates9 = [];
  function plates9draw(c) {
    const used = [];
    c.save();
    c.font = '700 12px "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const [x, y, text, hot] of plates9.sort((a, b) => b[3] - a[3])) {
      const t = text.length > 30 ? text.slice(0, 28) + '…' : text,
        k = c.measureText(t).width / 2 + 8;
      if (used.some(([a, b, q]) => Math.abs(a - x) < q + k + 4 && Math.abs(b - y) < 20)) continue;
      used.push([x, y, k]);
      c.beginPath();
      c.roundRect(x - k, y - 9.5, k * 2, 19, 9.5);
      c.fillStyle = hot ? 'rgba(255,111,174,.94)' : 'rgba(6,26,42,.84)';
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = 'rgba(255,255,255,.34)';
      c.stroke();
      c.fillStyle = hot ? '#22081a' : '#fffdf4';
      c.fillText(t, x, y + 0.5);
    }
    plates9.length = 0;
    c.restore();
  }
  /* every building wears a miniature drawn for this guide.
   * Miniatures are one file each and load only when they are about to be seen, so the whole state costs no memory. */
  const G9 = window.LeonidaPlaces || { x: [], n: {}, r: {}, c: {}, e: [], gone: [], i: {}, l: {}, s: {} },
    enter9 = new Set(G9.e),
    lost9 = new Set(G9.gone),
    anon9 = G9.u || new Set();
  const mini9 = (id) => G9.i[id] || G9.l[id] || G9.s[id];
  function own9t(p) {
    const m = G9.i[p[0]] || (p[1].startsWith('landmark-') && G9.l[p[0]]);
    return (
      m ||
      (MARKS9.p[p[0]] ??
        (p[1].startsWith('landmark-') ? G9.s[p[0]] : p[1].startsWith('cards-') ? 'c:' + p[0] : undefined))
    );
  }
  const files9 = new Map();
  let busy9 = 0;
  function file9(src) {
    let i = files9.get(src);
    if (i) {
      files9.delete(src);
      files9.set(src, i);
      return i.complete && i.naturalWidth ? i : null;
    }
    if (busy9 > 48) return null;
    busy9++;
    i = new Image();
    i.decoding = 'async';
    const done = () => {
      busy9--;
      wake9();
    };
    i.onload = done;
    i.onerror = done;
    i.src = src;
    files9.set(src, i);
    if (files9.size > 1100) files9.delete(files9.keys().next().value);
    return null;
  }
  function house9(host, p) {
    const r = G9.r[p[0]],
      land = p[1].startsWith('landmark-');
    if (enter9.has(p[0])) host.append(el('p', 'enter9', renderLabel('Se puede entrar')));
    if (r) {
      const d = el('div', 'real9');
      d.append(
        el('small', '', renderLabel('El sitio real en que se inspira')),
        el('b', '', r[0] || r[1].split(',')[0]),
        el('span', '', r[0] ? r[1] : r[1].split(',').slice(1).join(',').trim()),
      );
      if (lost9.has(p[0])) d.append(el('em', '', renderLabel('En la vida real ya lo derribaron.')));
      d.append(
        ref8(renderLabel('Verlo en Google Maps'), 'https://www.google.com/maps/search/?api=1&query=' + r[2] + ',' + r[3]),
      );
      host.append(d);
    }
    if (land) {
      const t = G9.l[p[0]]
        ? renderLabel('Icono dibujado a partir del edificio real.')
        : G9.s[p[0]] && MARKS9.p[p[0]] === undefined
          ? renderLabel('Icono orientativo: imita los edificios de su zona.')
          : '';
      if (t) host.append(el('small', 'guess9', t));
    }
  }

  /* collector cards without their own hero: the team emblem, the real name and a frame in the metal of that edition */
  const decks9 = new Map();
  function deck9(id) {
    if (decks9.has(id)) return decks9.get(id);
    const p = map8by.get(id),
      art = p && file9('iconos/' + p[1] + '.webp');
    if (!art) return null;
    const c = document.createElement('canvas');
    c.width = c.height = 192;
    const g = c.getContext('2d'),
      tone = edition9(p) || '#f4efe2',
      X = 35,
      Y = 8,
      W = 122,
      H = 176;
    g.imageSmoothingQuality = 'high';
    g.save();
    g.translate(96, 96);
    g.rotate(-0.05);
    g.translate(-96, -96);
    g.beginPath();
    g.roundRect(X - 5, Y - 5, W + 10, H + 10, 15);
    g.fillStyle = '#fff';
    g.fill();
    const m = g.createLinearGradient(X, Y, X + W, Y + H);
    for (const [q, k] of [
      [0, 0.55],
      [0.28, 0],
      [0.5, 0.62],
      [0.72, 0],
      [1, 0.35],
    ])
      m.addColorStop(q, mix9(tone, k));
    g.beginPath();
    g.roundRect(X, Y, W, H, 11);
    g.fillStyle = m;
    g.fill();
    g.beginPath();
    g.roundRect(X + 8, Y + 8, W - 16, H - 46, 7);
    const b = g.createLinearGradient(0, Y, 0, Y + H);
    b.addColorStop(0, '#12304a');
    b.addColorStop(1, '#07182a');
    g.fillStyle = b;
    g.fill();
    g.save();
    g.clip();
    g.globalAlpha = 0.3;
    g.fillStyle = tone;
    g.beginPath();
    g.arc(96, Y + 70, 58, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    g.drawImage(art, X + 6, Y + 12, W - 12, W - 12);
    g.restore();
    const full = p[4].split(' · ')[0].split(' - ')[0],
      words = full
        .replace(/\b(Jr\.|II|III)$/, '')
        .trim()
        .split(' '),
      name = (words.length > 1 && !/^(the|mr|dr)/i.test(words[0]) ? words.at(-1) : full).toUpperCase();
    g.beginPath();
    g.roundRect(X + 8, Y + H - 33, W - 16, 25, 6);
    g.fillStyle = 'rgba(6,20,34,.93)';
    g.fill();
    let z = 17;
    do {
      g.font = '800 ' + z + 'px "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif';
      z--;
    } while (z > 8 && g.measureText(name).width > W - 24);
    g.fillStyle = '#fffdf4';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, 96, Y + H - 20);
    g.restore();
    decks9.set(id, c);
    return c;
  }
  function mix9(hex, k) {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return 'rgb(' + v.map((a) => Math.round(a + (255 - a) * k)).join(',') + ')';
  }
  function cardSign9(id) {
    const s = el('span', 'sign81 sign9 shop9'),
      put = () => {
        const c = deck9(id);
        if (c) {
          const m = document.createElement('canvas');
          m.width = m.height = 192;
          m.getContext('2d').drawImage(c, 0, 0);
          m.setAttribute('aria-hidden', 'true');
          s.replaceChildren(m);
          return true;
        }
      };
    if (!put()) {
      let n = 0;
      const t = setInterval(() => {
        if (put() || ++n > 40) clearInterval(t);
      }, 120);
    }
    return s;
  }
  /* a short outing around the next mission: what is still pending nearby, in walking order */
  const near9 = { ids: new Set(), list: [], key: '' };
  const NEAR9 = [
    ['standout-vehicles', 2],
    ['unique-weapons', 2],
    ['clothing-pickups', 2],
    ['hidden-packages', 2],
    ['easter-eggs', 2],
    ['cards', 2],
    ['yellow-loot-boxes', 2],
    ['stunt-jumps', 2],
    ['cocaine-flamingos', 2],
    ['messages-in-bottles', 1],
    ['sights', 1],
    ['safes', 1],
    ['doubloons', 1],
    ['meteorites', 1],
  ];
  function outing9(x) {
    const xy = M9.z[x.zone];
    if (!xy) return [];
    const rank = new Map(NEAR9.map(([k, n], i) => [k, [i, n]])),
      kin = (p) => (p[1].startsWith('cards-') ? 'cards' : p[1]),
      far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const pool = A8.points
      .filter((p) => rank.has(kin(p)) && !found81(p) && !flag8(p).d)
      .map((p) => ({ p, d: far([p[2], p[3]], xy) }))
      .filter((q) => q.d < 2600)
      .sort((a, b) => a.d + rank.get(kin(a.p))[0] * 70 - (b.d + rank.get(kin(b.p))[0] * 70));
    const used = {},
      pick = [];
    for (const q of pool) {
      const k = kin(q.p);
      if ((used[k] || 0) >= rank.get(k)[1]) continue;
      used[k] = (used[k] || 0) + 1;
      pick.push(q.p);
      if (pick.length === 8) break;
    }
    const out = [];
    let at = xy;
    while (pick.length) {
      let b = 0;
      pick.forEach((p, i) => {
        if (far([p[2], p[3]], at) < far([pick[b][2], pick[b][3]], at)) b = i;
      });
      const p = pick.splice(b, 1)[0];
      out.push([p, far([p[2], p[3]], at)]);
      at = [p[2], p[3]];
    }
    return out;
  }
  function refreshNear9(x) {
    near9.list = outing9(x);
    near9.ids = new Set(near9.list.map((q) => q[0][0]));
    return near9.list;
  }
  const metres9 = (m) =>
    m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', (english ? '.' : ',')) + ' km';
  function outingCard9(x) {
    const l = refreshNear9(x);
    if (l.length < 3) return null;
    const s = el('section', 'ruta9'),
      h = el('div', 'rh9'),
      t = el('div');
    s.setAttribute('aria-label', renderLabel('Ruta corta'));
    t.append(
      el('small', '', renderLabel('De camino a «') + name9(x)[0] + renderLabel('»')),
      el('h3', '', l.length + renderLabel(' paradas pendientes cerca')),
      el(
        'p',
        '',
        zoneName(x.zone) +
          ' · ' +
          metres9(l.reduce((a, q) => a + q[1], 0)) +
          renderLabel(' en línea recta, en orden de cercanía'),
      ),
    );
    h.append(
      t,
      button(
        renderLabel('Ver la ruta en el mapa'),
        () => {
          atlas8('', '', 'near');
          requestAnimationFrame(() =>
            [...document.querySelectorAll('#detail button')]
              .find((b) => b.textContent === renderLabel('Ajustar'))
              ?.click(),
          );
        },
        'go9',
      ),
    );
    const o = el('ol', 'stops9r');
    for (const [p, d] of l) {
      const li = el('li'),
        b = button('', () => atlas8('', p[0])),
        w = el('span'),
        i = own9t(p);
      b.append(i !== undefined ? tileSign9(i) : pointIcon9(p));
      w.append(el('b', '', p[4]), el('small', '', A8.categories[p[1]][0] + ' · ' + metres9(d)));
      b.append(w);
      li.append(b);
      o.append(li);
    }
    s.append(h, o);
    return s;
  }
  const CODE9 = new Map(Object.entries(window.LeonidaSafeCodes));
  /* What closes with a mission, and the safe codes other players published. Marks use the same store as «Única vez». */
  const closes9 = (id) =>
    U9.u.filter((u) => u.fin === id && !gotU9(u.id)).sort((a, b) => order9(a.m) - order9(b.m));
  const called9 = (id) => missionName9(id);
  function row9(u, paint) {
    const r = el('li'),
      t = el('details'),
      s = el('summary');
    s.append(sign9u(u.tipo, u.p));
    const w = el('span');
    w.append(
      el('b', '', u.t),
      el(
        'small',
        '',
        KIND9[u.tipo][0] +
          ' · ' +
          (u.f.length > 1 ? renderLabel('según ') + u.f.length + renderLabel(' guías') : renderLabel('según una sola guía')),
      ),
    );
    s.append(w);
    t.append(s, el('p', '', u.como));
    if (u.da) t.append(el('p', 'u9g', u.da));
    if (u.p) t.append(pinGo9(u.p));
    r.append(
      t,
      button(
        renderLabel('Ya lo hice'),
        () => {
          if (guardarExtra8('finalUnico9' + u.id, { o: true })) paint();
        },
        'did9',
      ),
    );
    return r;
  }
  function before9(x) {
    const ids = [x.id].filter((id) => byId.has(id) && !isDone9(id)),
      box = el('section', 'stop9');
    box.setAttribute('aria-label', renderLabel('Antes de seguir'));
    const paint = () => {
      box.replaceChildren();
      const l = ids.map((id) => [id, closes9(id)]).filter((q) => q[1].length);
      if (!l.length) {
        box.remove();
        return;
      }
      const h = el('div', 'sth9'),
        n = l.reduce((a, q) => a + q[1].length, 0);
      h.append(
        el('small', '', renderLabel('Antes de seguir')),
        el(
          'h3',
          '',
          n === 1
            ? renderLabel('1 cosa se cierra con lo que tienes disponible')
            : n + renderLabel(' cosas se cierran con lo que tienes disponible'),
        ),
        el(
          'p',
          '',
          renderLabel('Las misiones no se repiten. No hace falta nada de esto para el 100 % ni para el platino.'),
        ),
      );
      box.append(h);
      for (const [id, q] of l) {
        const g = el('div', 'stg9'),
          o = el('ul');
        g.append(el('h4', '', renderLabel('Al terminar «') + called9(id) + renderLabel('»')));
        for (const u of q) o.append(row9(u, paint));
        g.append(
          o,
          button(renderLabel('Abrir misión ') + id.slice(1), () => show(id)),
        );
        box.append(g);
      }
    };
    paint();
    return box.childElementCount ? box : null;
  }
  /* after marking a mission as done: was anything left behind? */
  function asked9(id) {
    const l = closes9(id);
    if (!l.length || !isDone9(id)) return;
    document.querySelector('.toast9')?.remove();
    const t = el('div', 'toast9');
    t.setAttribute('role', 'status');
    const i = el('img');
    i.src = 'iconos/menu/unica.webp';
    i.alt = '';
    t.append(
      i,
      el(
        'p',
        '',
        l.length === 1
          ? renderLabel('Con esta misión se cierra 1 cosa que no tienes marcada.')
          : renderLabel('Con esta misión se cierran ') + l.length + renderLabel(' cosas que no tienes marcadas.'),
      ),
      button(
        renderLabel('Revisar'),
        () => {
          t.remove();
          review9(id);
        },
        'go9',
      ),
      button(renderLabel('Cerrar'), () => t.remove()),
    );
    document.body.append(t);
  }
  function review9(id) {
    const d = el('dialog', 'proof9 rev9'),
      o = el('ul');
    d.append(
      el('h3', '', renderLabel('¿Conseguiste esto antes de «') + called9(id) + renderLabel('»?')),
      o,
      button(renderLabel('Listo'), () => d.close(), 'go9'),
    );
    const paint = () => {
      const l = closes9(id);
      o.replaceChildren();
      if (!l.length) {
        d.close();
        return;
      }
      for (const u of l) o.append(row9(u, paint));
    };
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    });
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
    paint();
  }
  /* safe codes, on their own points */
  function code9(host, p) {
    const c = CODE9.get(p[0]);
    if (!c) return;
    const d = el('div', 'code9');
    d.append(el('small', '', renderLabel('Código de la caja')));
    const n = el('strong', '', c[0].split('').join(' '));
    n.setAttribute('aria-label', renderLabel('Código ') + c[0]);
    d.append(n);
    if (c[1]) d.append(el('b', '', c[1]));
    d.append(
      el(
        'p',
        '',
        renderLabel('Lo publican otros jugadores y no está probado en tu partida. Algunas de estas cajas están en sitios con gente armada.'),
      ),
    );
    const s = el('p', 'u9src', renderLabel('Fuente: '));
    s.append(ref8(renderLabel('GTAVIMap, de jeanropke'), 'https://jeanropke.github.io/GTAVIMap/'));
    d.append(s);
    host.append(d);
  }
  /* A line of directions per point reported on Open GTA 6 Map. Spoilers stay folded. */
  const OPEN9 = window.LeonidaPlayers || { d: {}, s: {} };
  function open9(host, p) {
    const d = OPEN9.d[p[0]],
      n = OPEN9.s[p[0]];
    if (!d) return;
    if (!n) {
      host.append(el('p', 'open9', d));
      return;
    }
    const t = el('details', 'open9 spoil9');
    t.append(el('summary', '', renderLabel('Ver qué es (con spoiler)')), el('b', '', n), el('p', '', d));
    host.append(t);
  }
  const ICON9 = {
    t: 112,
    c: 12,
    ids: [
      'ahol-street-art',
      'airports',
      'arcade',
      'atms',
      'banks',
      'barbers',
      'bars-clubs',
      'base-jumps',
      'basketball',
      'book-swaps',
      'bus-stops',
      'cafes',
      'car-meets',
      'car-washes',
      'cards-amhero',
      'cards-bywrestling',
      'cards-clubfutbol',
      'cards-corkers',
      'cards-delights',
      'cards-eduni',
      'cards-flamingos',
      'cards-hooker',
      'cards-jack-of-hearts',
      'cards-manatees',
      'cards-narcos',
      'cards-nine1nine',
      'cards-panic',
      'cards-penetrators',
      'cards-pounders',
      'cards-ratface',
      'cards-swingers',
      'cards-wrath',
      'casual-street',
      'clothing-pickups',
      'cocaine-flamingos',
      'contact-cars',
      'contacts',
      'convenience-stores',
      'criminal-compounds',
      'doubloons',
      'drone-races',
      'easter-eggs',
      'electronics',
      'ev-chargers',
      'fast-food',
      'ferry-terminals',
      'fishing',
      'footwear',
      'formal',
      'garages',
      'gas-stations',
      'golf',
      'gun-stores',
      'gyms',
      'helipads',
      'hidden-packages',
      'illegal-operations',
      'jewelry-stores',
      'kenton-relics',
      'kenton-treasures',
      'kirk-effigies',
      'kitty-litter-labs',
      'knife-flights',
      'landmark-named',
      'landmark-real',
      'landmark-unnamed',
      'liquor-stores',
      'luxury-watches',
      'marinas',
      'meditations',
      'messages-in-bottles',
      'meteorites',
      'mini-golf',
      'mission-optional',
      'mission-story',
      'mission-stranger',
      'mod-shops',
      'murals',
      'parking-garages',
      'pawn-shops',
      'pay-n-spray',
      'payday-loans',
      'playlists',
      'pool',
      'public-services',
      'race-challenges',
      'races',
      'random-events',
      'rare-animals',
      'reading',
      'safehouses',
      'safes',
      'scoop-containers',
      'secret',
      'shooting-ranges',
      'sights',
      'souvenir-swimwear',
      'sportswear',
      'standout-vehicles',
      'street-food',
      'stunt-jumps',
      'style-magazines',
      'tattoo-magazines',
      'tattoos',
      'thrift',
      'towable-atms',
      'train-stations',
      'trophy',
      'under-the-bridge',
      'underwater',
      'unique-weapons',
      'vehicle-rentals',
      'waink-scans',
      'yellow-loot-boxes',
      'weapon-pickups',
      'wildlife',
      'vehicle-spawns',
    ],
  };
  /* Edition 9 · living world, original icon set and shared view settings.
   * The renderer only paints the ground. Markers, filters, routes and notes stay in the canvas above. */
  const store9 = {
    get(k, d) {
      try {
        const v = JSON.parse(localStorage.getItem('leonida.public.v9.' + k));
        return v ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('leonida.public.v9.' + k, JSON.stringify(v));
      } catch {}
    },
  };
  const sprite9 = new Image(),
    spot9 = new Map(
      ICON9.ids.map((id, i) => [id, [(i % ICON9.c) * ICON9.t, Math.floor(i / ICON9.c) * ICON9.t]]),
    );
  sprite9.decoding = 'async';
  sprite9.onload = () => wake9();
  sprite9.src = 'iconos/atlas.webp';
  const view9 = {
    engine: null,
    wait: null,
    off: false,
    canvas: null,
    owner: null,
    last: null,
    run: false,
    seen: 0,
    maps: new Map(),
    hour: store9.get('hora', 'dia'),
    traffic: store9.get('trafico', true),
  };
  const MATS9 = [
    'cesped',
    'arena',
    'pantano',
    'bosque',
    'asfalto',
    'acera',
    'cultivo',
    'tierra',
    'azotea',
    'teja',
    'mar',
    'roca',
    'f-condo',
    'f-vidrio',
    'f-deco',
    'f-estuco',
    'f-oficina',
  ].map((n, i) => 'mundo/tex/' + String(i).padStart(2, '0') + '-' + n + '.webp');
  const HOURS9 = [
    ['auto', renderLabel('Ahora'), 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18ZM12 7v5l3.4 2'],
    [
      'amanecer',
      renderLabel('Amanecer'),
      'M3 18H21M6.5 18a5.5 5.5 0 0 1 11 0M12 4v5M9.5 6.5L12 4l2.5 2.5M4.5 10.5l1.6 1.4M19.5 10.5l-1.6 1.4',
    ],
    [
      'dia',
      renderLabel('Día'),
      'M12 7.4a4.6 4.6 0 1 0 0 9.2a4.6 4.6 0 0 0 0-9.2ZM12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19',
    ],
    [
      'atardecer',
      renderLabel('Atardecer'),
      'M3 18H21M6.5 18a5.5 5.5 0 0 1 11 0M12 4v5M9.5 6.5L12 9l2.5-2.5M4.5 10.5l1.6 1.4M19.5 10.5l-1.6 1.4',
    ],
    ['noche', renderLabel('Noche'), 'M19.5 14.5A8 8 0 1 1 9.6 4.4a6.4 6.4 0 0 0 9.9 10.1Z'],
  ];
  function hour9() {
    if (view9.hour !== 'auto') return view9.hour;
    const h = new Date().getHours();
    return h >= 5 && h < 8
      ? 'amanecer'
      : h >= 8 && h < 17
        ? 'dia'
        : h >= 17 && h < 20
          ? 'atardecer'
          : 'noche';
  }
  function script9(src) {
    return new Promise((ok, no) => {
      const s = el('script');
      s.src = src;
      s.onload = ok;
      s.onerror = () => no(Error(src));
      document.head.append(s);
    });
  }
  function wake9() {
    for (const [m, f] of view9.maps)
      if (m.isConnected) f();
      else view9.maps.delete(m);
  }
  // The classic map stays usable during a connection drop. Let both scripts settle so a
  // slow successful download is never requested again. The GPU checks are independent.
  async function loadWorldScripts9() {
    const files = ['mundo/mundo.js', 'mundo/motor.js'];
    const results = await Promise.allSettled(files.map(script9));
    const missing = files.filter((_, i) => results[i].status === 'rejected');
    if (!missing.length) return;

    // Retry once. A missing file must not create a request loop on each canvas repaint.
    if (navigator.onLine) await new Promise((resolve) => setTimeout(resolve, 1200));
    if (!navigator.onLine)
      await new Promise((resolve) => window.addEventListener('online', resolve, { once: true }));
    await Promise.all(missing.map(script9));
  }
  function engine9() {
    if (view9.wait || view9.off) return;
    view9.wait = (async () => {
      const probe = document
        .createElement('canvas')
        .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
      if (!probe || typeof DecompressionStream !== 'function')
        throw Error(renderLabel('WebGL 2 no disponible'));
      const gpu = probe.getExtension('WEBGL_debug_renderer_info'),
        chip = gpu ? String(probe.getParameter(gpu.UNMASKED_RENDERER_WEBGL)) : '';
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      if (/swiftshader|llvmpipe|basic render|software/i.test(chip))
        throw Error(renderLabel('Sin gráfica: se usa el mapa clásico'));
      await loadWorldScripts9();
      const c = el('canvas', 'world9');
      c.setAttribute('aria-hidden', 'true');
      view9.canvas = c;
      view9.engine = await LeonidaMotor.crear(c, LeonidaMundo, 'mundo/tinte.png', MATS9);
      view9.engine.listo.then((ok) => {
        view9.mats = ok;
        wake9();
      });
      delete window.LeonidaMundo;
      c.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        view9.off = true;
        view9.engine = null;
        c.remove();
        // The fallback draws its own markers. Retire the old WebGL overlay
        // before the next frame so pinned thumbnails cannot linger on pan.
        for (const media of view9.maps.keys()) media.querySelector(':scope>.pins9')?.remove();
        document.documentElement.classList.remove('has9');
        wake9();
      });
      document.documentElement.classList.add('has9');
      wake9();
    })().catch((e) => {
      view9.off = true;
      view9.why = String(e.message || e);
      wake9();
    });
  }
  function world9(media, w, h, v, again) {
    if (!view9.maps.has(media)) {
      view9.maps.set(media, again);
      for (const t of ['pointermove', 'pointerdown', 'wheel', 'keydown'])
        media.addEventListener(
          t,
          () => {
            view9.seen = performance.now();
            loop9();
          },
          { passive: true },
        );
    }
    if (view9.off) return false;
    if (!view9.engine) {
      engine9();
      return false;
    }
    const c = view9.canvas,
      top = $('detail');
    if (top.open && !top.contains(media) && top.contains(c)) return true;
    if (c.parentNode !== media) media.prepend(c);
    view9.owner = media;
    view9.last = { w, h, dpr: Math.min(2, devicePixelRatio || 1), f: Math.max(h * 1.6, w * 1.04), ...v };
    view9.seen = performance.now();
    draw9();
    loop9();
    pins9(media, w, h, v);
    return true;
  }
  const reducedMotion9 = matchMedia('(prefers-reduced-motion: reduce)');
  function draw9() {
    const o = view9.engine.opciones;
    o.hora = hour9();
    o.trafico = view9.traffic;
    o.edificios = view9.last.blocks;
    // Keep traffic in place across zooms, lighting changes and marker redraws.
    view9.engine.pintar(view9.last, reducedMotion9.matches ? 0 : performance.now() / 1000);
  }
  /* Water and traffic move only while somebody looks: 30 frames a second, then rest. */
  function loop9() {
    if (view9.run || reducedMotion9.matches) return;
    view9.run = true;
    let prev = 0;
    const step = (t) => {
      const c = view9.canvas;
      if (!view9.engine || !c.isConnected || document.hidden || reducedMotion9.matches || t - view9.seen > 40000) {
        view9.run = false;
        return;
      }
      if (t - prev > 31) {
        prev = t;
        const r = c.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight && r.width) draw9();
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && view9.last && view9.engine) {
      view9.seen = performance.now();
      loop9();
    }
  });
  function dials9(media) {
    const box = el('div', 'hours9');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', renderLabel('Luz del mapa'));
    const mark = () => {
      for (const b of box.querySelectorAll('button[data-h]')) setState(b, b.dataset.h === view9.hour);
      setState(cars, view9.traffic);
      setState(pic, view9.missions);
    };
    const glyph = (b, d) => {
      const ns = 'http://www.w3.org/2000/svg',
        s = document.createElementNS(ns, 'svg'),
        p = document.createElementNS(ns, 'path');
      s.setAttribute('viewBox', '0 0 24 24');
      s.setAttribute('aria-hidden', 'true');
      p.setAttribute('d', d);
      s.append(p);
      b.replaceChildren(s);
    };
    for (const [id, name, d] of HOURS9) {
      const b = button('', () => {
        view9.hour = id;
        store9.set('hora', id);
        mark();
        wake9();
      });
      b.dataset.h = id;
      b.title = name;
      b.setAttribute('aria-label', name);
      glyph(b, d);
      box.append(b);
    }
    const cars = button('', () => {
      view9.traffic = !view9.traffic;
      store9.set('trafico', view9.traffic);
      mark();
      wake9();
    });
    cars.title = renderLabel('Tráfico ilustrativo');
    cars.setAttribute('aria-label', cars.title);
    glyph(cars, 'M4 16v-3.2L6.2 8H17.8L20 12.8V16ZM4 12.8H20M6.5 16v2.2M17.5 16v2.2M7 14.4h1.4M15.6 14.4H17');
    box.append(cars);
    const pic = button('', () => {
      view9.missions = !view9.missions;
      store9.set('misiones', view9.missions);
      mark();
      wake9();
    });
    pic.title = renderLabel('Misiones con foto');
    pic.setAttribute('aria-label', renderLabel('Misiones con foto'));
    glyph(pic, 'M4 7h4l1.6-2.2h4.8L16 7h4v12H4ZM12 10a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 0 0 0-6.8Z');
    box.append(pic);
    const full = button(
      '',
      () => {
        const d = media.closest('dialog');
        if (!d) {
          atlas8();
          requestAnimationFrame(() => document.querySelector('#detail .full9')?.click());
          return;
        }
        const on = d.classList.toggle('wide9');
        store9.set('grande', on);
        setState(full, on);
        full.title = on ? renderLabel('Volver al tamaño normal') : renderLabel('Pantalla completa');
        full.setAttribute('aria-label', full.title);
      },
      'full9',
    );
    full.title = renderLabel('Pantalla completa');
    full.setAttribute('aria-label', renderLabel('Pantalla completa'));
    glyph(full, 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15');
    box.prepend(full);
    requestAnimationFrame(() => {
      const d = media.closest('dialog');
      if (d) {
        const on = !!store9.get('grande', false);
        d.classList.toggle('wide9', on);
        setState(full, on);
      }
    });
    mark();
    media.append(box);
  }
  function names9(c, w, h, cx, cy, unit, project) {
    const rank = { state: 0, city: 1, county: 2, town: 3, suburb: 4, island: 4, neighbourhood: 5 },
      used = [];
    const rows = [...OGM83.names].sort((a, b) => (rank[a[3]] ?? 5) - (rank[b[3]] ?? 5));
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const [x, y, name, kind] of rows) {
      if (
        kind === 'state' ||
        (kind === 'suburb' && unit < 0.055) ||
        (kind === 'island' && unit < 0.045) ||
        (kind === 'neighbourhood' && unit < 0.1) ||
        (kind === 'county' && unit > 0.22) ||
        (kind === 'city' && unit > 0.5)
      )
        continue;
      const [px, py] = project((x / 2 - cx) * unit, (cy - y / 2) * unit);
      const size = kind === 'city' ? 20 : kind === 'county' ? 12 : kind === 'town' ? 14 : 13,
        text = kind === 'county' || kind === 'city' ? name.toUpperCase() : name;
      c.font =
        (kind === 'city' ? '800 ' : '700 ') +
        size +
        'px "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif';
      c.letterSpacing = kind === 'city' ? '4px' : kind === 'county' ? '3px' : '.4px';
      const half = c.measureText(text).width / 2;
      if (
        px < half + 6 ||
        px > w - half - 6 ||
        py < 16 ||
        py > h - 18 ||
        used.some(([i, j, k]) => Math.abs(i - px) < k + half + 8 && Math.abs(j - py) < 24)
      )
        continue;
      used.push([px, py, half]);
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(5,24,38,.72)';
      c.shadowColor = 'rgba(4,18,30,.65)';
      c.shadowBlur = 7;
      c.strokeText(text, px, py);
      c.shadowBlur = 0;
      c.fillStyle = kind === 'county' ? '#ffe0b0' : kind === 'island' ? '#c8fbf4' : '#fffaf0';
      c.fillText(text, px, py);
    }
    c.letterSpacing = '0px';
    c.restore();
  }
  function mark9(c, p, x, y, n, highlight, mag, items) {
    if (!sprite9.complete || !sprite9.naturalWidth) return false;
    let id = p[1];
    if (n > 1 && items) {
      const t = {};
      let m = 0;
      for (const q of items) {
        const v = (t[q[1]] =
          (t[q[1]] || 0) +
          (q[1].startsWith('landmark-') ? 0.12 : q[1] === 'bus-stops' || q[1] === 'random-events' ? 0.4 : 1));
        if (v > m) {
          m = v;
          id = q[1];
        }
      }
    }
    const at = spot9.get(id);
    if (!at) return false;
    /* a shop or a named thing shows its own tile; a group shows the tile of its leading kind once the map is close enough */
    let own;
    if (n === 1) own = own9t(p);
    else if (items && (mag > 7 || n < 12)) {
      const q = items.find((v) => v[1] === id && own9t(v) !== undefined);
      if (q) own = own9t(q);
    }
    const house = typeof own === 'string' && own[1] !== ':',
      art = own === undefined ? null : tile9(own, highlight || mag > 16),
      ring = n === 1 && !(typeof own === 'string') && edition9(p);
    const done = n === 1 && found81(p),
      seen = n === 1 && flag8(p).d,
      s = highlight
        ? art
          ? house
            ? 98
            : 84
          : 58
        : n > 1
          ? mag < 2.4
            ? 31
            : art
              ? house
                ? 48
                : 44
              : 37
          : art
            ? mag > 16
              ? house
                ? 70
                : 60
              : mag > 6
                ? house
                  ? 54
                  : 48
                : 42
            : mag > 16
              ? 44
              : 38,
      T = ICON9.t;
    c.save();
    c.imageSmoothingQuality = 'high';
    if (highlight) {
      const g = c.createRadialGradient(x, y, 8, x, y, 46);
      g.addColorStop(0, 'rgba(255,214,130,.85)');
      g.addColorStop(1, 'rgba(255,120,150,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, 46, 0, 7);
      c.fill();
    }
    c.shadowColor = 'rgba(3,18,30,.62)';
    c.shadowBlur = highlight ? 13 : 6;
    c.shadowOffsetY = highlight ? 5 : 2.5;
    if (done) c.globalAlpha = 0.62;
    if (art) c.drawImage(art[0], art[1], art[2], art[3], art[3], x - s / 2, y - s / 2, s, s);
    else c.drawImage(sprite9, at[0], at[1], T, T, x - s / 2, y - s / 2, s, s);
    c.shadowColor = 'transparent';
    c.globalAlpha = 1;
    if (ring) {
      c.beginPath();
      c.arc(x + s * 0.34, y + s * 0.32, 7, 0, 7);
      c.fillStyle = ring;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#fffdf4';
      c.stroke();
    }
    if (n === 1 && (highlight || (mag > 26 && !anon9.has(p[0]))))
      plates9.push([
        x,
        y + s / 2 + 11,
        pointName8(p).split(/ [-–] (?=[A-Z])/)[0],
        highlight ? 2 : 0,
      ]);
    if (n > 1) {
      c.font = '800 11px "Segoe UI",system-ui,sans-serif';
      const t = number(n),
        k = Math.max(19, c.measureText(t).width + 11),
        a = x + s * 0.28,
        b = y + s * 0.4;
      c.beginPath();
      c.roundRect(a - k / 2, b - 8.5, k, 17, 8.5);
      c.fillStyle = 'rgba(6,26,42,.93)';
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = hue8(p);
      c.stroke();
      c.fillStyle = '#fffdf4';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, a, b + 0.5);
    } else if (done || seen) {
      const a = x + s * 0.36,
        b = y - s * 0.34;
      c.beginPath();
      c.arc(a, b, 8.5, 0, 7);
      c.fillStyle = done ? '#3df0a8' : '#fff2c2';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#07293a';
      c.stroke();
      c.beginPath();
      if (done) {
        c.moveTo(a - 3.8, b + 0.2);
        c.lineTo(a - 1, b + 3);
        c.lineTo(a + 4, b - 3);
      } else c.arc(a, b, 1.8, 0, 7);
      c.stroke();
    }
    c.restore();
    return true;
  }
  function sign9(key) {
    const s = el('span', 'sign81 sign9'),
      i = el('img');
    i.src = 'iconos/' + key + '.webp';
    i.alt = '';
    i.loading = 'lazy';
    i.decoding = 'async';
    i.width = i.height = 46;
    s.append(i);
    return s;
  }

  const M9 = {
    m: {
      m1: [
        3,
        [0, 1, 2, 3, 4],
        [],
        ['Zh6VrJuW_i8', 'GTA 6 - Prologue [Full Walkthrough - PS5 4K]', 'GTA Series Videos', 1068],
      ],
      m2: [
        6,
        [0, 1, 2, 4, 5, 6, 7, 9],
        [],
        ['5EUGKWjs3ac', 'GTA 6 - Gone Fishing - Full Walkthrough', 'Trophy Tom', 970],
      ],
      m3: [
        3,
        [2, 3],
        [0, 1],
        [
          'Lb6JyzX5gho',
          'GTA 6 Mission #3 - Gear Up (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          383,
        ],
      ],
      m4: [
        2,
        [2, 3, 4, 5, 6, 8],
        [0, 1, 7],
        [
          'IcmQT-rZoIw',
          'GTA 6 Mission #4 - Lab Fees (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          330,
        ],
      ],
      m5: [
        4,
        [2, 3, 4],
        [0, 1],
        [
          'A_UeksX3Is0',
          'GTA 6 Mission #5 - Just a Scratch (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          182,
        ],
      ],
      m6: [
        6,
        [2, 5, 6, 7, 8, 11, 12, 15],
        [0, 1, 3, 4, 9, 10, 14],
        [
          'm2APlrqUlqY',
          'GTA 6 Mission #6 - Unwanted Attention (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          735,
        ],
      ],
      m7: [
        5,
        [2, 3, 4, 5, 6, 7],
        [0, 1],
        [
          'gyGEkYIcpYY',
          'GTA 6 Mission #7 - Pipework (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          405,
        ],
      ],
      m8: [
        2,
        [2, 5, 7],
        [0, 1, 3, 4, 6],
        [
          'vOgdrzc2n5Y',
          "*MISSABLE* Get Shirley's Rum Side Event & Exotic Animals Front Robbery Walkthrough Guide (",
          'Luh Haiti',
          80,
        ],
      ],
      m9: [
        2,
        [2, 5, 6, 7],
        [0, 1, 3, 4],
        ['JyWGRdISFb0', 'GTA 6 - Steal the Scooter For Shirley - Walkthrough Part 18', 'Trophygamers', 331],
      ],
      m10: [
        8,
        [2, 3, 8, 9],
        [0, 1, 4, 5, 6, 7],
        [
          'eFMv_LH_k8M',
          'GTA 6 Mission #8 - Hey Arnold! (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          827,
        ],
      ],
      m11: [
        2,
        [2, 4, 5, 6, 8, 10, 12, 14],
        [0, 1, 3, 7, 9, 11],
        [
          'Sv1_DptbiYE',
          'GTA 6 Mission #9 - Island Dreams (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          878,
        ],
      ],
      m12: [
        0,
        [0, 3],
        [1, 2],
        [
          'n05E916smas',
          'GTA 6 Mission #10 - Feng Shui (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          1200,
        ],
      ],
      m13: [
        5,
        [0, 2, 3, 4, 5],
        [1],
        [
          'EE9GsnvlMK8',
          'GTA 6 - (Optional) Pick up & Drop Off Groceries (Missable)(Chapter 1) [Full Walkthrough-4K',
          'NoSkip Gaming Hub',
          150,
        ],
      ],
      m14: [
        0,
        [0, 2],
        [1],
        [
          'oztDwOkP5Fo',
          'GTA 6 How to Finish Buy Flowers Quest Full Guide - Grand Theft Auto VI',
          'Horizon Gaming',
          75,
        ],
      ],
      m15: [
        2,
        [2],
        [0, 1],
        ['12j_auRhwto', 'GTA 6 - Buy Lucia a Necklace - Full Quest Walkthrough', 'WoW Quests', 92],
      ],
      m16: [
        1,
        [0, 1, 2],
        [],
        ['zObQ9Xp-cxo', 'GTA 6 - Get The Chop - Full Quest Walkthrough', 'WoW Quests', 113],
      ],
      m17: [
        3,
        [2, 3, 4],
        [0, 1],
        [
          'ANcfe6mqMVg',
          "Get Lucia's Clothes | Collect Her Clothes Before Meeting Her Up | GTA 6 How to Mission Gui",
          'Desi Gamericano ',
          353,
        ],
      ],
      m18: [
        9,
        [2, 3, 7, 9, 11, 13, 14, 17],
        [0, 1, 4],
        [
          'eGwgSj-noMo',
          'GTA 6 - Coming Home | Mission 11 (Chapter 1 Story Walkthrough, PS5 4K)',
          'GtaGam3r',
          2285,
        ],
      ],
      m19: [
        6,
        [2, 4, 6, 7, 9],
        [0, 1, 3, 5, 8],
        [
          'XYMogXWZuUk',
          'GTA 6 Mission #13 - Clean Up After Donnie (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          845,
        ],
      ],
      m20: [
        4,
        [2, 3, 4],
        [0, 1],
        [
          'QDgttkhvNGY',
          'GTA 6 Mission #12 - Buck Me (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          525,
        ],
      ],
      m21: [
        8,
        [2, 3, 4, 5, 8, 9, 11, 13],
        [0, 1, 6, 10],
        [
          'Se-zLoWvB68',
          'GTA 6 Mission #14 - Down to Earth (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          1092,
        ],
      ],
      m22: [
        0,
        [0, 1, 4, 5],
        [2, 3],
        ['q-KmvBY_-qA', '#15 GTA 6 - Deposit Cash Into BuckMe (Full Walkthrough)', 'Game Time Live', 64],
      ],
      m23: [
        0,
        [0],
        [],
        ['w3ZSinDqFok', '#16 GTA 6 - Save For The Future (Full Walkthrough)', 'Game Time Live', 76],
      ],
      m24: [
        18,
        [2, 4, 7, 9, 11, 14, 17, 18],
        [0, 1, 3, 5, 6, 8, 10, 12, 13, 15, 16, 19],
        [
          'NKAmUuaFzcs',
          'GTA 6 - Find the Lost Drugs - Full Walkthrough (All Package Locations)',
          'Trophy Tom',
          491,
        ],
      ],
      m25: [
        10,
        [2, 3, 5, 6, 8, 9, 10, 11],
        [0, 1, 4],
        ['1XsVFRFTxpU', 'GTA 6 - Day Release (Meet Mattia & Kat) - Full Walkthrough', 'Trophy Tom', 1116],
      ],
      m26: [
        2,
        [0, 2, 3],
        [1],
        [
          '7k5prQEp1kc',
          'GTA 6 - Clock Out (Full Walkthrough) Required For 100% Completion',
          'Game Time Live',
          187,
        ],
      ],
      m27: [
        3,
        [2, 3, 5, 8, 9, 10, 12],
        [0, 1, 4, 6, 11],
        ['WuzeJ439TM4', 'GTA 6 - Clear Skies (Join Donnie On A Job) - Full Walkthrough', 'Trophy Tom', 957],
      ],
      m28: [
        0,
        [0, 1],
        [],
        ['lPkP0cV8UGk', 'GTA 6 Building a Life Main Quest Walkthrough', 'Jun Guides', 236],
      ],
      m29: [
        7,
        [2, 3, 6, 7, 8, 9, 10],
        [0, 1, 4, 5],
        [
          'EEtt8Zrwb6k',
          'GTA 6 Mission #17 - Swamped (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          1331,
        ],
      ],
      m30: [
        4,
        [2, 3, 4, 5],
        [0, 1],
        [
          '9KwTkHEm28o',
          'GTA 6 Mission #18 - Don Gone (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          955,
        ],
      ],
      m31: [
        5,
        [2, 3, 4, 5],
        [0, 1],
        ['GNKOnXHox0g', 'GTA 6 - Donnie’s Lost Drugs - Full Walkthrough', 'Trophy Tom', 189],
      ],
      m32: [
        7,
        [0, 4, 6, 7, 9, 10, 11],
        [2, 3, 5, 8],
        [
          '1w11tH5tUVU',
          'GTA 6 Mission #19 - Recalibration (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          1338,
        ],
      ],
      m33: [
        6,
        [2, 3, 4, 5, 6, 7, 8],
        [0, 1, 9],
        [
          'gDbkTlXe5FY',
          'GTA 6 - Tourist Trap (Take Up Mattia’s Offer) - Full Walkthrough',
          'Trophy Tom',
          739,
        ],
      ],
      m34: [
        2,
        [2, 3],
        [0, 1],
        [
          'fmRmM9TRphE',
          'GTA 6 Mission #21 - Home Sweet Home (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          442,
        ],
      ],
      m35: [
        3,
        [2, 3, 4, 5],
        [0, 1],
        [
          'dckQ56Ro5_0',
          'GTA 6 Mission #22 - Discharge Time (Chapter 1) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          837,
        ],
      ],
      m36: [
        2,
        [2, 3],
        [0, 1],
        ['0FmfgiOo_cU', "GTA 6 - What's In The Bag - Full Quest Walkthrough", 'WoW Quests', 280],
      ],
      m37: [
        0,
        [0],
        [1],
        [
          'VrVr86plUMY',
          'GTA 6 How to Finish Take Care of Jason Quest Full Guide - Check in regularly - Grand Theft',
          'Horizon Gaming',
          69,
        ],
      ],
      m38: [
        1,
        [0, 1, 2],
        [],
        [
          'MAjq6Xzu740',
          'GTA 6 - Overnight Charges (See Linda, The Manager), Just Moved In - Full Walkthrough',
          'Trophy Tom',
          247,
        ],
      ],
      m39: [
        2,
        [2, 4],
        [0, 1, 3, 5],
        [
          'UUKIre7ujEE',
          'GTA 6 Mission #25 - Just Moved In (Chapter 2) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          280,
        ],
      ],
      m40: [
        21,
        [2, 3, 5, 9, 13, 19, 21, 22],
        [0, 1, 7, 8, 11, 12, 14, 15, 17, 18, 23, 24],
        ['LrCH4W8bsgY', 'GTA 6 - Girl’s Trip (Find Painkillers) - Full Walkthrough', 'Trophy Tom', 1188],
      ],
      m41: [2, [0, 2], [1], ['FY5IzkP6xvw', 'GTA 6 - Pick Up A Gun - Full Walkthrough', 'Trophy Tom', 67]],
      m42: [
        2,
        [2, 3, 4, 5, 6, 7, 8],
        [0, 1],
        [
          'C6OtTIQn1HU',
          "Don't Make the WRONG Choice in GTA 6 Chapter 2! Best FREE Car for Moses",
          'PixelReveal',
          103,
        ],
      ],
      m43: [
        2,
        [2, 3],
        [0, 1],
        [
          'oXDkJx3bPjU',
          'GTA 6 - New Look & How Do I Look & Behind on Payments - Full Walkthrough',
          'Trophy Tom',
          268,
        ],
      ],
      m44: [
        2,
        [2],
        [0, 1],
        [
          'Rrhxqrhh1ow',
          'HOW TO COMPLETE HOW DO I LOOK? MISSION IN GTA 6! (LUCIA OUTFIT & JEWELRY LOCATION)',
          'KingAlexHD',
          1013,
        ],
      ],
      m45: [
        0,
        [0, 1],
        [],
        [
          'LReMi9iMMec',
          'GTA 6 Got Pills? Painkiller Supplier - Mission 35 Chapter 2 Full Walkthrough PS5 4K',
          'Xeon Hacker',
          143,
        ],
      ],
      m46: [
        2,
        [2, 3, 4, 7, 8, 9, 10],
        [0, 1, 5, 6],
        [
          'UR8LhJvw2kM',
          'GTA 6 - Chapter 2 Mission #1 - Ambulance Chaser [Mission Playthrough - 4K 60fps]',
          'Aquish GTA',
          216,
        ],
      ],
      m47: [
        7,
        [2, 3, 6, 7, 8, 9, 10, 11],
        [0, 1, 4, 5],
        [
          'Z91J2bRVRGI',
          'GTA 6 - Check Out McKittrick Farm - Full Walkthrough (Kyle Quest 1)',
          'Trophy Tom',
          331,
        ],
      ],
      m48: [
        2,
        [2],
        [0, 1],
        [
          'awak4VGOsrY',
          "HOW TO PAY LINDA $900 RENT & GET LUCIA'S NECKLACE BACK IN GTA 6! Complete Behind on Paymen",
          'KingAlexHD',
          661,
        ],
      ],
      m49: [
        4,
        [2, 3, 4, 7, 10, 11],
        [0, 1, 5, 6, 8, 9, 12],
        ['46hMImFnTPY', 'GTA 6 - Slam Dunk (Find Painkillers) - Full Walkthrough', 'Trophy Tom', 1044],
      ],
      m50: [
        4,
        [2, 3, 4, 7, 8],
        [0, 1, 5, 6],
        ['Y5ccyz64IPo', 'GTA 6 - Collect Chemicals for Kyle - Full Walkthrough', 'Trophy Tom', 344],
      ],
      m51: [
        4,
        [2, 4],
        [0, 1, 3, 5],
        [
          'rvdiXu3rG5k',
          'GTA 6 - Daily Driver (Steal the Crawler for Moses) - Full Walkthrough',
          'Trophy Tom',
          108,
        ],
      ],
      m52: [
        4,
        [2, 3, 4],
        [0, 1],
        ['_d4VDk4_j60', 'GTA 6 Breakfast Run Mission “Money For Nothing” Cut Scene', 'Da Browny', 408],
      ],
      m53: [
        4,
        [2, 4, 5, 6],
        [0, 1, 3],
        [
          'p_662qX75Ts',
          'GTA 6 Mission #31 - Coffee Break (Chapter 2) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          511,
        ],
      ],
      m54: [
        4,
        [2, 3, 4, 5, 7, 8],
        [0, 1, 6],
        ['StIHVCyRYxI', 'Thrillbillies – GTA 6', 'Game Guides Channel', 611],
      ],
      m55: [
        2,
        [2, 3, 4, 5],
        [0, 1],
        [
          '3Lgp-3jKklQ',
          'GTA 6 Mission #34 - Twist Wrist, Smash, Grab (Chapter 2) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          597,
        ],
      ],
      m56: [
        3,
        [2, 3, 4],
        [0, 1, 5, 6],
        [
          'UIH5Nvoa1r4',
          'GTA 6 Avery Pawn Shop Robbery Guide, Safe Code, Hit Avery Pawn Mission Guide',
          'Kibbles Gaming',
          166,
        ],
      ],
      m57: [
        2,
        [2, 4, 6, 8],
        [0, 1, 3, 5, 7],
        [
          'RAMCLPMciu4',
          'GTA 6 - Hit Kingpin Bowling - All Key Valuables - Full Walkthrough',
          'Trophy Tom',
          248,
        ],
      ],
      m58: [
        2,
        [2],
        [0, 1],
        [
          'Qmf6Vh-i0Eg',
          'How to get your IMPOUNDED Vehicle Vice City Tequesta Location! ALL 3 Methods! #gta6 #gtavi',
          'SlimeGamingX',
          443,
        ],
      ],
      m59: [
        0,
        [0],
        [],
        [
          'vfzucrX2jyM',
          'GTA 6 - Hit Avery Pawn (Prepare for Vice City) Full Mission [1080p60 No Commentary]',
          'GTA 6 | THE ACTION DOJO',
          742,
        ],
      ],
      m60: [
        6,
        [2, 3, 4, 5, 6, 7, 8],
        [0, 1],
        ['cWie-vmiDUk', 'GTA 6 - Veteran Hunted (Meet Bret) - Full Walkthrough', 'Trophy Tom', 296],
      ],
      m61: [
        5,
        [2, 3, 4, 5, 6, 8],
        [0, 1, 7],
        ['rkwmcjJmjOI', 'GTA 6 - Afternoon Delight (Rob Vicki’s Boss) - Full Walkthrough', 'Trophy Tom', 536],
      ],
      m62: [
        7,
        [2, 3, 4, 5, 6, 7],
        [0, 1],
        ['K7lEEKKxFFw', 'GTA 6 - Checking Out (Move to Vice City) - Full Walkthrough', 'Trophy Tom', 226],
      ],
      m63: [
        7,
        [2, 3, 5, 6, 7],
        [0, 1, 4],
        ['kAcSTf-Tcg8', 'GTA 6 - Welcome to Vice City - Full Walkthrough', 'Trophy Tom', 462],
      ],
      m64: [
        6,
        [3, 6, 7, 8, 10, 12, 13, 14],
        [0, 1, 2, 4, 5, 11, 16, 17],
        ['NSMOq_BJbBU', 'GTA 6 - Dealer’s Choice (Go See Dre’Quan) - Full Walkthrough', 'Trophy Tom', 1146],
      ],
      m65: [
        6,
        [6, 9, 14, 19, 25, 29, 31, 35],
        [0, 1, 2, 4, 5, 10, 11, 12, 17, 21, 22, 23, 24],
        ['0gFQXcGUZGI', "GTA 6 Dubious Provenance: Halifax Won't Call Back? Here's the Fix", 'Dot', 113],
      ],
      m66: [
        6,
        [2, 5, 6, 7, 9, 10, 11, 12],
        [0, 1, 3, 4, 13],
        [
          'z4b1dhnsHus',
          'GTA 6 Mission #40 - Mami Knows Best (Chapter 3) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          1184,
        ],
      ],
      m67: [0, [0, 1, 2], [], ['qaZQ4elVDq4', 'GTA 6 - Get Your Wheels | Full Mission', 'Gamerack ', 102]],
      m68: [
        3,
        [2, 3, 4],
        [0, 1],
        ['JNAC3pwfpEI', 'GTA 6 - Join a Street Race - Full Walkthrough', 'Trophy Tom', 272],
      ],
      m69: [
        6,
        [4, 5, 6, 9, 10, 11, 12],
        [0, 1, 2, 3, 7, 8],
        [
          'b78Xa-Jlsts',
          'GTA 6 - Here, Kitty Kitty (Speak with Tyrone) - Full Walkthrough',
          'Trophy Tom',
          541,
        ],
      ],
      m70: [
        0,
        [0, 1],
        [],
        [
          'Ho_GlYuXrro',
          'How To Send $5,000 to Lorena in GTA 6! (Complete Send Money to Lorena Mission)',
          'KingAlexHD',
          510,
        ],
      ],
      m71: [
        0,
        [0],
        [],
        ['Nw434Ht9vCc', 'GTA 6 - Jason & Lucia gives Raul the encrypted hard drive', 'ScereBro PSNU', 273],
      ],
      m72: [
        2,
        [2, 4, 6, 9, 10, 11, 12, 14],
        [0, 1, 3, 5, 7, 8, 13, 15],
        ['-BWqzOICZqQ', 'GTA 6 - Boobie Time (Talk to Boobie - Full Walkthrough', 'Trophy Tom', 530],
      ],
      m73: [
        9,
        [2, 3, 4, 5, 6, 7, 8, 9],
        [0, 1, 10],
        ['ZI3xnyRygWo', 'GTA 6 - Buddy - Full Quest Walkthrough', 'WoW Quests', 498],
      ],
      m74: [
        9,
        [6, 7, 9, 12, 14, 15, 17, 19],
        [0, 1, 2, 4, 5, 20, 21],
        ['uEIO0X1O_vs', 'GTA 6 - Meet the Heders (Meet Brian & Lori) - Full Walkthrough', 'Trophy Tom', 1122],
      ],
      m75: [
        10,
        [3, 5, 8, 10, 13, 15, 17, 20],
        [0, 1, 6, 7, 14, 21],
        ['2s4JufdNNHw', 'GTA 6 - Yasmani’s Jewelry Jobs - Full Walkthrough', 'Trophy Tom', 499],
      ],
      m76: [
        2,
        [2, 5, 8, 9],
        [0, 1, 3, 4, 6, 7, 10, 11],
        ['deAU19tjAEY', 'GTA 6 - Bumper to Bumper (Mentor Yago) - Full Walkthrough', 'Trophy Tom', 553],
      ],
      m77: [
        7,
        [2, 3, 4, 5, 6, 7, 10],
        [0, 1, 8, 9, 11],
        [
          'CJPnWAbSXGk',
          'GTA 6 Mission #45 - Car Service (Chapter 3) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          500,
        ],
      ],
      m78: [
        0,
        [0, 1],
        [],
        [
          'lGHLXbSu35Y',
          'GTA 6 How to Finish Send more money to Lorena Quest Full Guide - Grand Theft Auto VI',
          'Horizon Gaming',
          62,
        ],
      ],
      m79: [
        7,
        [3, 4, 7, 10, 11, 12, 13, 14],
        [0, 1, 2, 5, 6, 8, 9],
        ['WQVNZe7fTuY', 'GTA 6 - Top Billing (Watch the Real Dimez) - Full Walkthrough', 'Trophy Tom', 834],
      ],
      m80: [
        13,
        [2, 3, 6, 8, 9, 12, 13, 14],
        [0, 1, 4, 5, 10, 11, 15, 16],
        ['LW_zGbYg8MQ', 'GTA 6 - Mission #35 - First Impressions | 4K Ultra HD PS5', 'StoryDriven', 761],
      ],
      m81: [
        15,
        [5, 9, 11, 12, 15, 16, 19, 21],
        [0, 1, 2, 3, 4, 6],
        ['EDfkvvpSACs', 'GTA 6 - Crosstown Traffic (Meet Raul) - Full Walkthrough', 'Trophy Tom', 700],
      ],
      m82: [
        25,
        [3, 5, 7, 12, 17, 19, 21, 25],
        [0, 1, 8, 9, 13, 14, 22, 23, 28, 29],
        [
          'Mr-H3Kn9Bws',
          'How To GET MAX MONEY On The CREDIT CHECK HEISTS In GTA 6! (Full Guide)',
          'NoobBlox',
          395,
        ],
      ],
      m83: [
        11,
        [2, 4, 5, 8, 10, 11, 12],
        [0, 1, 3, 6, 7],
        [
          '9yBG8atjQs0',
          "How to Unlock the Key Cloner in GTA 6 (Clonin' Keys, Makin' Gs)",
          'Perfect Score',
          80,
        ],
      ],
      m84: [
        11,
        [2, 5, 6, 8, 9, 11, 12, 16],
        [0, 1, 3, 4, 14, 15],
        [
          'UUpfW_4XApE',
          'GTA 6 Mission #51 - Ride or Die (Chapter 3) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          868,
        ],
      ],
      m85: [
        0,
        [0],
        [],
        [
          'ye3IZBRelfo',
          "GTA 6 Raul's Next Job Walkthrough – SNB Bank Meeting & the Banker's House | No Commentary",
          'FrameDrop',
          1203,
        ],
      ],
      m86: [
        3,
        [2, 3],
        [0, 1],
        ['OB37t0FbIxs', 'GTA 6 - Race Against Yago - Walkthrough Part 66', 'Trophygamers', 254],
      ],
      m87: [
        8,
        [2, 3, 4, 5, 6, 7, 8],
        [0, 1],
        [
          'nvoYJtvCRUs',
          'GTA 6 - Sinfrontera National Bank (Scope Out the Bank) - Full Walkthrough',
          'Trophy Tom',
          360,
        ],
      ],
      m88: [
        1,
        [1, 2, 3, 4, 5, 6, 7],
        [0, 8, 9],
        ['5ctGFp_zOKo', 'GTA 6 - Security Expert - Full Walkthrough', 'Trophy Tom', 290],
      ],
      m89: [
        2,
        [0, 1, 2],
        [3, 4],
        ['uxoOymNZBaw', 'GTA 6 - Caught Slipping - Full Walkthrough', 'Trophy Tom', 302],
      ],
      m90: [
        0,
        [0],
        [],
        [
          'zp1-8v1HtO8',
          'gta 6 - how to complete heist planning Mission (complete prep work) | Vcia takedown',
          'GuidingLight',
          123,
        ],
      ],
      m91: [
        16,
        [2, 3, 7, 8, 11, 13, 14, 16],
        [0, 1, 4, 5, 10],
        ['KwdZlanNH4w', 'GTA 6 - Company Property (Meet Brian) - Full Walkthrough', 'Trophy Tom', 864],
      ],
      m92: [
        11,
        [5, 7, 8, 11, 13, 17, 20, 25],
        [0, 1, 3, 4, 15, 16, 22],
        ['57AFGuVn7hE', 'GTA 6 Safe Word Perfect Run - Practice on the Safe', 'GosuNoob', 351],
      ],
      m93: [
        2,
        [2, 3, 4, 6, 7, 11, 12, 15],
        [0, 1, 9, 10, 13],
        ['Q2BVcU-1-mE', 'GTA 6 - The Missing Link (Meet Andrea) - Full Walkthrough', 'Trophy Tom', 1039],
      ],
      m94: [
        6,
        [2, 3, 4, 5, 6, 7],
        [0, 1],
        ['8IuAAL_tU0E', 'GTA 6 - Mall Rats (Join Billy on a Job) - Full Walkthrough', 'Trophy Tom', 574],
      ],
      m95: [
        6,
        [0, 1, 2, 5, 6, 7, 8, 9],
        [3, 4],
        [
          'zU0SDbD2CxA',
          'GTA 6 Brother to Brother Mission Walkthrough, Meet up With Yago, Save or Leave Choice',
          'Kibbles Gaming',
          430,
        ],
      ],
      m96: [
        4,
        [2, 3, 4, 5, 6],
        [0, 1, 7, 8, 9, 10],
        ['qXzWHDWyJA4', 'FILMING A MUSIC VIDEO - COOTIES - GTA 6 Main Mission', 'Fredericma45 Gaming', 763],
      ],
      m97: [
        21,
        [2, 5, 10, 11, 15, 16, 20, 21],
        [0, 1, 3, 4, 8, 9, 13, 14, 17],
        ['x1m0Nl13VYM', 'Hidden Charges Quest Guide in GTA 6', 'Quick Tips', 323],
      ],
      m98: [
        8,
        [4, 5, 8, 9, 12, 13, 15, 16],
        [0, 1, 2, 3, 7, 17, 18],
        ['E3oPT93vZcY', 'GTA 6: Bricked Up (Mission Walkthrough)', 'Gamerpillar', 1144],
      ],
      m99: [
        4,
        [2, 4, 6, 8, 11, 13, 16, 18],
        [0, 1, 3, 10, 12, 14],
        [
          'mNLw8lYpKyg',
          'GTA 6 - South Leonida Real Estate (Meet Mia) - Full Walkthrough',
          'Trophy Tom',
          1403,
        ],
      ],
      m100: [
        2,
        [2, 10, 14, 15, 20, 24, 28, 37],
        [0, 1, 3, 4, 11, 17, 29, 31, 36],
        [
          'vLbFjvY-DMk',
          "Don't Mess Up The Cartel Heist! How To Get The Perfect Run in GTA 6",
          'Legacy Gaming',
          610,
        ],
      ],
      m101: [
        5,
        [2, 5, 6, 7, 8, 9],
        [0, 1, 3, 4],
        ['XmJlnfJGTVc', 'How to rob Lombank Bank in Ocean Beach (with Open Vault) ► GTA 6', 'ConCon', 283],
      ],
      m102: [
        1,
        [0, 1, 2, 3],
        [],
        [
          'hVeh42jnQfs',
          'GTA 6 Mission #65 - Another Life (Chapter 4) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          1481,
        ],
      ],
      m103: [
        6,
        [0, 2, 3, 4, 5, 6, 7, 8],
        [1],
        ['CcAuWAMLtnk', 'GTA 6 - Pool Day - Walkthrough Part 84', 'Trophygamers', 953],
      ],
      m104: [
        2,
        [2, 3, 4, 5, 6, 7],
        [0, 1, 8, 9],
        [
          'iiwkwxGGafY',
          'GTA 6 Mission #66 - Company Cars (Chapter 4) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          695,
        ],
      ],
      m105: [
        3,
        [2, 3],
        [0, 1],
        [
          '0EWzX-lGPek',
          'GTA 6 Mission #67 - Lawyer Up (Chapter 4) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          329,
        ],
      ],
      m106: [
        14,
        [4, 8, 12, 14, 15, 17, 20, 22],
        [0, 1, 2, 3, 6, 7],
        [
          'XrANUWt102c',
          'GTA 6 Heavy Lifting Walkthrough, Bring Raul The Hard Drive Guide, Tail Armored Car Crew Ph',
          'Kibbles Gaming',
          516,
        ],
      ],
      m107: [
        3,
        [2, 3],
        [0, 1],
        [
          'yNPJXsbKRW8',
          "How To COMPLETE IT'S A DATE in GTA 6 (Best Choices & Outcomes Explained)",
          'CHALLS',
          98,
        ],
      ],
      m108: [
        20,
        [2, 9, 13, 15, 16, 18, 20, 23],
        [0, 1, 3, 4, 5, 7, 8, 11, 24],
        ['ObiItOGpsK0', 'GTA 6 - Party Hard Mission | GTA 6 Walkthrough Gameplay 4K', 'GTA 6 Legacy', 1289],
      ],
      m109: [
        1,
        [0, 1],
        [],
        [
          'u8UbN4gpRNY',
          "Gta 6 - pay Abe's fee (FIX NO STORY MISSIONS After chapter 4) | Continue Main story",
          'GuidingLight',
          73,
        ],
      ],
      m110: [
        3,
        [2, 3, 4, 5, 6, 7, 8],
        [0, 1],
        [
          'IDCAvXSSBmQ',
          'Photo/Shoot Mission Walkthrough | GTA 6 (Grand Theft Auto VI)',
          'PerfectParadox',
          863,
        ],
      ],
      m111: [
        2,
        [2, 3, 4, 5],
        [0, 1],
        ['Ah321862Efs', 'GTA 6 - Bad Driver! (Find Felipe) - Full Walkthrough', 'Trophy Tom', 173],
      ],
      m112: [
        11,
        [2, 5, 6, 7, 8, 9, 10, 11],
        [0, 1, 3, 4],
        [
          'xctAbHbtnVQ',
          'GTA 6 - Eddie Acosta (Crypto Scammer) Quest - Attend Eddie Acosta’s Party',
          'PowerPyx',
          351,
        ],
      ],
      m113: [2, [2], [0, 1], ['dMATfSKBIwQ', "GTA 6 - DRE'QUAN'S GIFT", 'ESPRITGAME', 103]],
      m114: [
        3,
        [2, 3, 4, 5, 6, 8],
        [0, 1, 7, 9, 10],
        ['5O_diDhX8jg', 'GTA 6 - Making Gainz (Meet Raul Raul’s Plan) - Full Walkthrough', 'Trophy Tom', 977],
      ],
      m115: [
        3,
        [2, 3, 4, 5, 6],
        [0, 1],
        ['s3xAyeYx97g', 'GTA 6 - Blood Sweat and Gear (Work Out) - Full Walkthrough', 'Trophy Tom', 266],
      ],
      m116: [
        9,
        [3, 4, 5, 8, 9, 10, 11, 13],
        [0, 1, 2, 7],
        [
          'p_Yg69beJXU',
          'GTA 6 - Too Much Baggage (Scope Out the Airport) - Full Walkthrough',
          'Trophy Tom',
          810,
        ],
      ],
      m117: [
        7,
        [2, 5, 6, 7, 8, 10, 11],
        [0, 1, 3, 4, 9, 12, 13],
        [
          'XAcDV9baIQc',
          'GTA 6 Mission #77 - Watch It (Chapter 4) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          900,
        ],
      ],
      m118: [
        6,
        [2, 3, 5, 6],
        [0, 1, 4, 7, 8],
        ['CvXZkkGTyz0', 'GTA 6 - Amateur Hour (Workout) - Full Walkthrough', 'Trophy Tom', 552],
      ],
      m119: [
        0,
        [0],
        [],
        [
          '7Bo7xKoVsNk',
          'CALL NATE & SPEND TIME WITH NATE - CASH FLOW - GTA 6 Main Mission',
          'Fredericma45 Gaming',
          794,
        ],
      ],
      m120: [
        3,
        [2, 3, 5, 6, 7, 8, 9, 11],
        [0, 1, 4, 12, 13],
        [
          'Yc1xezhvuFk',
          'GTA 6 Mission #75 - Cash Injections (Chapter 4) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          780,
        ],
      ],
      m121: [
        5,
        [4, 5, 6, 8, 9],
        [0, 1, 2, 3, 7],
        [
          '-b4rHCDzGmA',
          'GTA 6 - Dirty Work - Poor Jason gets Submissive - Playthrough Part 105',
          'Trophygamers',
          940,
        ],
      ],
      m122: [
        0,
        [0],
        [],
        [
          'fm_QmmSobLQ',
          'Nate Will Be In Touch: Wait for a call Pt. 1 – Main Mission | GTA 6 PS5',
          'PanyapiN Gaming ปัญญพินจ์ เกมมิ่ง',
          400,
        ],
      ],
      m123: [
        8,
        [5, 8, 9, 15, 19, 20, 25, 28],
        [0, 1, 3, 4, 14, 18],
        [
          '19Iyipha87k',
          "Adventures in Babysitting: Follow Andrés' security – Main Mission | GTA 6 PS5",
          'PanyapiN Gaming ปัญญพินจ์ เกมมิ่ง',
          265,
        ],
      ],
      m124: [
        1,
        [0, 1],
        [],
        [
          '1UsMnascY9Q',
          "GTA 6 - How to UNLOCK Andres' Call | Rafa's Kidnapping - Child's Play (Skip the Call/Messa",
          'PikaStu',
          145,
        ],
      ],
      m125: [
        10,
        [3, 7, 10, 14, 15, 17, 20, 21],
        [0, 1, 4, 5, 6, 13],
        [
          'NtzZTMpAAR0',
          'How to Break into Dante\'s Mansion and do "Fresh Evidence" Mission ► GTA 6',
          'ConCon',
          407,
        ],
      ],
      m126: [
        12,
        [4, 7, 10, 12, 14, 17, 20, 24],
        [0, 1, 2, 3],
        ['yR4k9njpDr0', "How to RESCUE RAFA in GTA 6 (Child's Play Mission Guide)", 'Jay Dunna ', 407],
      ],
      m127: [
        2,
        [2, 5, 6, 7, 8, 9],
        [0, 1, 3, 4],
        [
          'VFRPwMJp71k',
          'GTA 6 - This is a Free Call From… - All Key Valuables - Full Stealth Walkthrough',
          'Trophy Tom',
          423,
        ],
      ],
      m128: [
        10,
        [2, 4, 5, 8, 10, 12, 15, 17],
        [0, 1, 6],
        ['lMX1LoJgKGY', 'GTA 6 - Power Play (Help Kordell’s Crew) - Full Walkthrough', 'Trophy Tom', 966],
      ],
      m129: [
        4,
        [2, 3, 4, 6, 7, 9, 10, 12],
        [0, 1, 13],
        [
          'I9dDbiuVLH4',
          'GTA 6 Mission #82 - Close Surveillance (Chapter 4) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          915,
        ],
      ],
      m130: [
        6,
        [3, 4, 5, 6, 7, 8, 9, 10],
        [0, 1, 2],
        ['1gqxJMKcVxI', 'GTA 6 - Delivery Method (Help Andrea) - Full Walkthrough', 'Trophy Tom', 397],
      ],
      m131: [
        3,
        [2, 3, 6, 7, 8, 9],
        [0, 1, 4, 5, 10, 11],
        ['uPNAgvdlW3A', 'GTA 6 - Team Building (Meet Kordell) - Full Walkthrough', 'Trophy Tom', 821],
      ],
      m132: [
        3,
        [2, 3, 4, 5, 8, 9],
        [0, 1, 6, 7],
        [
          'mXg3-ArfJIA',
          'Steal a Catering Truck Plane & Simple | Fully Catered VCIA Takedown GTA 6 Mission',
          'Gacha Chief',
          129,
        ],
      ],
      m133: [
        0,
        [0],
        [1],
        [
          'MVPfOyEM7-k',
          'GTA 6 Stuck On “Heist Plans In Place” – How To Start VCIA Takedown - Full Guide',
          'BOZ and 2 more',
          70,
        ],
      ],
      m134: [
        8,
        [4, 5, 8, 10, 11, 13, 15, 19],
        [0, 1, 3, 20],
        ['tM_5xAxJds4', 'Who Are the BEST VIP Guests in GTA 6? (Headliners)', 'Jay Dunna ', 150],
      ],
      m135: [
        22,
        [4, 7, 9, 15, 16, 21, 22, 26],
        [0, 1, 2, 12],
        ['cGpq5Tmg3_Q', 'GTA 6 -- VCIA TAKEDOWN 100% Guide (Airport Heist)', 'Jay Dunna ', 506],
      ],
      m136: [
        0,
        [0],
        [],
        [
          'jU6J2KfA054',
          'Gta 6 - How to tie up loose ends (Wait for a message) | WHAT TO DO BEFORE THE MISSION!',
          'GuidingLight',
          193,
        ],
      ],
      m137: [
        2,
        [2, 3, 4, 5, 6, 7, 8, 9],
        [0, 1],
        [
          'bImbGTtHphE',
          "GTA 6 That's Where the Money Is - How to Rob Vault - Security Van GTA 6 Bug Fix",
          'GosuNoob',
          491,
        ],
      ],
      m138: [
        0,
        [0],
        [],
        [
          'tQFUIIyYyRg',
          'Call Valentina back or wait GTA 6 - Grand Theft Auto VI should you call Valentina or wait',
          'Release-Fire',
          85,
        ],
      ],
      m139: [
        5,
        [2, 5, 6, 7, 8],
        [0, 1, 3, 4],
        [
          'FHoMcsHoBLk',
          'GTA 6 Mission #88 - Sunset (Chapter 4) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          1103,
        ],
      ],
      m140: [
        3,
        [1, 3, 4],
        [0, 2, 5, 6],
        ['J0NOyMAx_5M', '[BEST Choices] Starting from Zero | GTA 6 Guide', 'TroubleChute Basics', 106],
      ],
      m141: [
        16,
        [2, 5, 9, 16, 17, 22, 25, 28],
        [3, 4, 11, 13, 15, 19],
        ['zIpV6QwQl2Y', 'GTA 6 - Bird in the Hand - Full Walkthrough', 'Trophy Tom', 1147],
      ],
      m142: [
        1,
        [1],
        [0],
        [
          'fK6a8VYy2Tg',
          'GTA 6 Mission #91 - Taking Liberties (Chapter 5) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          429,
        ],
      ],
      m143: [
        1,
        [1, 2, 3, 4, 6, 7, 8, 10],
        [0, 9],
        ['4kyWKTmDxwk', 'GTA 6 - Mission #77 - Doggie Bag | 4K Ultra HD', 'StoryDriven', 635],
      ],
      m144: [
        1,
        [1, 2, 3, 4, 5, 8],
        [0, 6, 7],
        ['U4yn53msz1s', 'GTA 6 - Mission #76 - VC Baby | 4K Ultra HD', 'StoryDriven', 635],
      ],
      m145: [
        20,
        [0, 5, 10, 16, 20, 21, 27, 32],
        [1, 2, 11, 23],
        ['lXE1Jqtz9HQ', 'How to Complete OPERATION SAVAGE GLORY in GTA 6', 'Jay Dunna ', 844],
      ],
      m146: [
        0,
        [],
        [0, 1],
        [
          'VhUjdkpJmqg',
          'GTA 6 Mission #95 - Honest Abe (Chapter 5) [Full Walkthrough - PS5 4K]',
          'GTA Series Videos',
          590,
        ],
      ],
      m147: [
        0,
        [0, 1],
        [],
        ['_-_6LO0-gPo', 'How to Start Unfinished Business in GTA 6 (Full Guide)', 'MS Tech Tutorials', 74],
      ],
      m148: [
        0,
        [0, 1],
        [],
        [
          'u8UbN4gpRNY',
          "Gta 6 - pay Abe's fee (FIX NO STORY MISSIONS After chapter 4) | Continue Main story",
          'GuidingLight',
          73,
        ],
      ],
      m149: [
        2,
        [2, 7, 12, 14, 16, 18, 22, 24],
        [0, 1, 3, 4, 6, 8, 11, 20],
        ['BrzCLZwJs5g', 'EASY WAY TO SINK THE 8 BALL IN PROTECTIVE CUSTODY MISSION| GTA 6', 'RONSTECH', 187],
      ],
      m150: [
        14,
        [0, 1, 4, 6, 9, 10, 12, 14],
        [2, 15, 16],
        [
          'qHoSGF92Kvs',
          'GTA 6 - Last Mission: The End of the Road Walkthrough Gameplay (4K PS5 PRO)',
          'Boss Fight Database',
          1468,
        ],
      ],
      m151: [
        73,
        [2, 19, 32, 34, 58, 73, 77],
        [
          0, 1, 3, 5, 7, 9, 11, 12, 14, 16, 18, 20, 22, 24, 26, 27, 29, 31, 33, 35, 37, 39, 40, 42, 44, 46,
          48, 50, 52, 53, 55, 57, 59, 61, 63, 65, 66, 68, 70, 72, 74, 76, 78, 79, 81, 83, 85, 87,
        ],
        [
          'hO7UmSxKfOk',
          'GTA 6 - BOBCAT DIVE SITE (Treasure Locations) | Search the dive sites',
          'GuidingLight',
          229,
        ],
      ],
      m152: [
        2,
        [2],
        [0, 1],
        [
          's9loWYQt8k0',
          'Grand Theft Auto VI | CHECK IN WITH KENTON | GTA 6 Gameplay (Treasure Hunting Business)',
          'Gameplays8129',
          224,
        ],
      ],
      m153: [
        9,
        [2, 7, 9, 11, 12, 15, 16, 19],
        [0, 1, 3, 4],
        [
          'emorh6LJ6Gg',
          "GTA 6 - Maritime Dispute (Stop by Kenton's Shop) - Full Walkthrough",
          'Trophy Tom',
          878,
        ],
      ],
      m154: [
        9,
        [4, 5, 6, 7, 8, 9],
        [0, 1, 2, 3],
        ['-mxnrUN-q4Y', 'Catch A Bigger Fish Quest Guide in Car in GTA 6', 'Quick Tips', 110],
      ],
      m155: [
        2,
        [2, 3, 7, 8, 10, 12, 14, 16],
        [0, 1, 5, 6, 9, 11],
        [
          'oroc8RnCrfY',
          'GTA 6 - Search for the Skunk Ape (Skunk Apeology 101) - Full Walkthrough',
          'Trophy Tom',
          599,
        ],
      ],
      m156: [
        2,
        [2, 5, 8, 11],
        [0, 1, 3, 4, 6, 7, 9, 10],
        [
          'pd8HzDDcQc0',
          'GTA 6 - Search for Tree Effigies Locations Guide (Kirk Quest)',
          'HarryNinetyFour',
          100,
        ],
      ],
      m157: [
        2,
        [2, 3, 4, 6, 7, 8, 10, 12],
        [0, 1, 9],
        ['zOTvbffuUrk', 'GTA 6 - Help Kirk Find Mr. Mangrove - Full Walkthrough', 'Trophy Tom', 536],
      ],
      m158: [
        20,
        [2, 3, 6, 9, 12, 13, 17, 20],
        [0, 1, 4, 5, 8, 10, 11, 14, 15, 18, 19],
        [
          'd2jzljsgL4g',
          "GTA 6 - How to complete Gellhorn's Missing Tourists (Full Quest Walkthrough) | All Locatio",
          'GuidingLight',
          830,
        ],
      ],
      m159: [
        2,
        [2, 5, 6, 7],
        [0, 1, 3, 4, 8],
        ['9ghxq2sC1f0', "GTA 6: Gellhorn's Missing Tourists Walkthrough | Missing Person Guide", 'IGN', 1298],
      ],
      m160: [
        30,
        [7, 12, 21, 24, 29, 30, 35, 40],
        [0, 1, 2, 3, 4, 8, 9, 11, 15, 16, 17, 19, 20, 26, 27, 36, 37, 41],
        [
          'jHw8ENIRvL0',
          'Gta 6 - How to steal bf bandito (bf bandito location) | STEAL VEHICLES FOR MOSES',
          'GuidingLight',
          120,
        ],
      ],
      m161: [3, [2, 3], [0, 1], ['q-na6KIwRRM', "Collect Moses' Gift FULL QUEST GTA 6", 'ZaFrostPet', 71]],
      m162: [
        65,
        [1, 12, 15, 29, 44, 55, 65],
        [6, 7, 11, 16, 17, 22, 26, 30, 31, 35, 39, 43, 47, 48, 52, 53, 56, 57, 60, 61],
        [
          'fLnYD-Lxhfo',
          "GTA 6 - All Bret's Target Decks - All Animal Locations for Bret's Hunting Missions",
          'PowerPyx',
          1951,
        ],
      ],
      m163: [
        4,
        [2, 3, 4, 5, 8],
        [0, 1, 6, 7],
        ['_etN7zpD7rE', 'gta 6 - how to Steal the IMPALER (impaler location)', 'GuidingLight', 205],
      ],
      m164: [
        2,
        [2, 3, 4, 5, 6, 7, 8, 9],
        [0, 1],
        [
          'KctGPXZEI64',
          'GTA 6 - Mission: Hometown Heroes Walkthrough Gameplay (4K PS5 PRO)',
          'Boss Fight Database',
          1096,
        ],
      ],
      m165: [
        45,
        [5, 8, 15, 21, 30, 42, 45, 54],
        [
          0, 1, 3, 4, 6, 7, 10, 11, 13, 14, 16, 17, 19, 20, 22, 23, 25, 26, 28, 29, 31, 32, 34, 35, 37, 38,
          40, 41, 43, 44, 46, 47, 49, 50, 52, 53, 55, 56, 58, 59,
        ],
        [
          'EfrrYv7brSQ',
          'GTA 6 - Find Transgressors Locations Guide (Find Cars for Wyman)',
          'HarryNinetyFour',
          90,
        ],
      ],
      m166: [
        16,
        [2, 4, 5, 11, 12, 16, 22, 23],
        [0, 1, 6, 7, 9, 10, 14, 15, 17, 18, 20, 21],
        ['Tt6tgMKF-VM', 'GTA 6 - Climbing the Cellerichain - Walkthrough Part 60', 'Trophygamers', 1275],
      ],
      m167: [1, [0, 1], [], ['HQ0PA2vEnKc', 'Pay the Cellerica Fee FULL GUIDE GTA 6', 'ZaFrostPet', 74]],
      m168: [
        12,
        [2, 3, 4, 5, 7, 8, 11, 12],
        [0, 1, 9, 10],
        [
          'u0bOnF-wjp4',
          'GTA 6 - Peach! - Join the Cellerica Cult - Make Cellerica Girls Fight - Walkthrough Part 7',
          'Trophygamers',
          1058,
        ],
      ],
      m169: [
        5,
        [2, 5],
        [0, 1, 3, 4],
        [
          'yjWitzLdzpc',
          'GTA 6 Read the Label Walkthrough | Retrieve the Cellerica Van | PS5 Pro 4K',
          'ZeeRAJ Gaming ',
          255,
        ],
      ],
      m170: [
        2,
        [2, 3, 4, 5, 8, 9],
        [0, 1, 6, 7],
        [
          'L-xqhyOgToQ',
          'GTA 6 - Puff Puff Pass (Meet at the Warehouse) - Full Walkthrough',
          'Trophy Tom',
          690,
        ],
      ],
      m171: [
        13,
        [0, 3, 4, 5, 6, 9, 10, 13],
        [1, 2, 7, 8, 11, 12, 14, 15],
        ['C6gME8-vg_c', "GTA 6 - Yasmani's ATM Jobs - Full Walkthrough", 'Trophy Tom', 190],
      ],
      m172: [
        3,
        [2, 3, 4, 5, 6],
        [0, 1],
        ['aYKKW3SJ6Xs', 'GTA 6 – Yasmani’s Payday Loan Jobs | Mission Guide & Walkthrough', 'HorizoN.', 175],
      ],
      m173: [
        3,
        [3, 4, 6, 7, 9, 11, 12, 13],
        [0, 1, 2, 5, 8, 10, 14, 15],
        [
          'ytFonpTE0No',
          'GTA 6 Gold Blammer Location Guide, How to Steal The Gold Blammer For Yasmani Walkthrough',
          'Kibbles Gaming',
          274,
        ],
      ],
      m174: [
        3,
        [2, 3, 4, 6, 7],
        [0, 1, 5],
        ['KcY_Rg7FWKM', "GTA 6 ShoreFront Bank Ocean Beach - Yasmani's Bank Jobs", 'GosuNoob', 389],
      ],
      m175: [
        4,
        [2, 3, 4, 5, 6, 7, 8],
        [0, 1],
        ['DcG_Yd4t7t4', 'GTA 6 - Tail the Security Van | Yasmani Mission', 'Gacha Chief', 322],
      ],
      m176: [
        18,
        [7, 12, 13, 18, 30, 34, 40, 46],
        [
          0, 1, 2, 3, 5, 6, 10, 11, 16, 17, 19, 20, 22, 23, 25, 26, 28, 29, 31, 32, 35, 36, 38, 39, 41, 42,
          44, 45, 48, 49,
        ],
        [
          'FeZgt7pZ7NI',
          'GTA 6 – All Car Locations For RANDY’S WISH LIST (Quick Method No Police)',
          'LunarGaming',
          584,
        ],
      ],
      m177: [
        4,
        [2, 4, 5, 6],
        [0, 1, 3, 7, 8],
        ['WeiM9Ue7v5M', 'Dale Mamba Quest Guide in GTA 6', 'Quick Tips', 147],
      ],
      m178: [
        3,
        [3, 5, 6, 8, 11, 12],
        [0, 1, 2, 4, 7, 9, 10],
        [
          '4p4EjUHYdaE',
          'GTA 6 Mansion Thrax Guide: How to Steal the Truffade Thrax for Randy',
          'MetaForge',
          419,
        ],
      ],
      m179: [
        2,
        [2, 3, 4, 5],
        [0, 1],
        ['sMbxcjiQi5w', 'GTA 6 - Delivery Day (Meet Randy) - Full Walkthrough', 'Trophy Tom', 565],
      ],
      m180: [3, [2, 3], [0, 1], ['WdLy1DhWnVc', 'Collect the Tempesta QUEST GTA 6', 'ZaFrostPet', 62]],
      m181: [
        4,
        [4, 14, 16, 31, 39, 49, 53, 63],
        [
          0, 1, 2, 5, 6, 7, 10, 11, 12, 18, 19, 20, 23, 24, 25, 27, 28, 29, 32, 33, 34, 36, 37, 38, 41, 42,
          43, 46, 47, 48, 51, 52, 55, 56, 57, 60, 61, 62,
        ],
        [
          'cGWbzbiTIPI',
          'GTA 6 - All Kitty Litter Lab Locations Guide (Take Out Kitty Litter)',
          'HarryNinetyFour',
          858,
        ],
      ],
      m182: [
        8,
        [2, 5, 6, 7, 8, 9, 10, 12],
        [0, 1, 3, 4, 13],
        ['EfAUU8SyLTU', 'GTA 6 - Spin On This (Shut Down the Labs) - Full Walkthrough', 'Trophy Tom', 543],
      ],
      m183: [
        5,
        [2, 3, 4, 5],
        [0, 1],
        ['wm_eJPMLksM', 'GTA 6 - The Unknown Stuntman - Full Walkthrough', 'Trophy Tom', 232],
      ],
      m184: [
        7,
        [2, 3, 4, 5, 6, 7, 8, 9],
        [0, 1],
        [
          'IJpE3Q3l8us',
          'GTA 6 - Trial by Tire (Meet the AudaCity Engineer) - Full Walkthrough',
          'Trophy Tom',
          391,
        ],
      ],
      m185: [
        2,
        [2, 3, 5, 6, 7, 8, 9, 10],
        [0, 1, 4, 11, 12],
        ['tjb_62y45g8', 'GTA 6 - Quit Your Job, Sell Your House Mission Walkthrough', 'Levas', 690],
      ],
      m186: [
        31,
        [2, 6, 11, 20, 21, 25, 31, 33],
        [0, 1, 4, 5, 8, 9, 13, 14, 18, 19, 22, 23, 29, 30],
        ['MQM8ieHSySU', 'GTA 6 - AudaCity Stunts - Full Walkthrough', 'Trophy Tom', 527],
      ],
      m187: [
        2,
        [2, 5, 8, 10, 13, 20],
        [0, 1, 3, 4, 6, 7, 9, 11, 12, 14, 16, 17],
        ['iaxJ_0rYDMI', 'GTA 6: Catching a Whale Walkthrough', 'Gamerpillar', 926],
      ],
      m188: [
        9,
        [2, 3, 4, 6, 7, 8, 9, 11],
        [0, 1],
        [
          '4OBPiKVP5O8',
          'GTA 6 - The Audacity (Attend the Launch Party) - Full Walkthrough',
          'Trophy Tom',
          829,
        ],
      ],
      m189: [
        2,
        [2, 3, 4, 5, 6],
        [0, 1, 7, 8, 9],
        [
          'T8MHe2CI9XM',
          'GTA 6 - The Last Mile: Passing the Torch - Recover Pete’s Plane - Walkthrough Part 92',
          'Trophygamers',
          879,
        ],
      ],
      m190: [
        2,
        [2],
        [0, 1, 3, 4, 5],
        ['wPCC7mBrsrg', 'GTA 6 The Last Mile: Backseat Pilot Walkthrough', 'Neon City Guides', 595],
      ],
      m191: [
        4,
        [2, 4, 13],
        [0, 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16],
        [
          'Bl8ky-YWNCo',
          'GTA 6 - Pete’s Deliveries: Southpoint Airfield - Full Walkthrough',
          'Trophy Tom',
          545,
        ],
      ],
      m192: [
        4,
        [2, 4, 13],
        [0, 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16],
        ['VBn7AifulIw', 'GTA 6 - Pete’s Deliveries: Avery Allen & Co. - Full Walkthrough', 'Trophy Tom', 478],
      ],
      m193: [
        4,
        [2, 4, 13],
        [0, 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16],
        [
          'pxcscYqx6HU',
          'gta 6 - how to complete the last mile flying missions | Deliver packages to the buyers',
          'GuidingLight',
          134,
        ],
      ],
      m194: [
        2,
        [2, 6, 7, 11, 12, 13, 16, 17],
        [0, 1, 3, 4, 9, 10, 14],
        [
          'gAx3R2ViG64',
          'The Final Flush (Permanent Max Stamina Boost) | GTA 6 Guide',
          'TroubleChute Basics',
          278,
        ],
      ],
      m195: [
        6,
        [3, 4, 6, 9, 10, 11, 13, 15],
        [0, 1, 2, 8],
        ['ZhamzcK1Fzo', "GTA 6 - Retest Freddie's Defenses - Full Walkthrough", 'WoW Quests', 1004],
      ],
      m196: [
        2,
        [2, 5, 6, 7, 8, 9, 11],
        [0, 1, 3, 4, 10, 12, 13, 14],
        [
          'JJISFKBvBx8',
          'GTA 6 Story Mode - Bring Out The Chimp (Full Walkthrough) Strangers & Freaks',
          'Game Time Live',
          929,
        ],
      ],
      m197: [
        2,
        [2, 3, 6, 7, 9, 10, 11, 15],
        [0, 1, 4, 5, 13, 14],
        [
          'iuG7R82dsPc',
          'GTA 6 - Sisters of the Sea (Help Free the Orca) - Full Walkthrough',
          'Trophy Tom',
          1037,
        ],
      ],
      m198: [
        8,
        [2, 4, 5, 6, 7, 8, 9, 10],
        [0, 1, 3],
        ['EpXogSEL-4Y', 'GTA 6: Shut Down the Fracking Site (Twin Flames Walkthrough)', 'Gamerpillar', 703],
      ],
      m199: [
        6,
        [3, 6, 8, 12, 17, 21, 25, 27],
        [0, 1, 4, 5, 9, 10, 13, 14, 18, 19, 23, 24],
        [
          'wsijKPEFYoc',
          'GTA 6 - How to complete DoDo Rise (Full quest guide) | Strangers and freaks',
          'GuidingLight',
          327,
        ],
      ],
      m200: [
        3,
        [2, 3, 4],
        [0, 1],
        [
          '0d28uq6JYkM',
          'Grand Theft Auto 6 (GTA 6) | Mission 45 | Scarlet Sun | 4K No Commentary Walkthrough',
          'SourceSpy91',
          752,
        ],
      ],
    },
    z: {
      'mariana|': [-1506, 683],
      'mariana|key lento': [-2391, -5797],
      'mariana|southwind': [-6360, -6400],
      'vicedale|vice city': [-1344, -642],
      'kelly|starlet motel': [-5310, 3469],
      'kelly|port gellhorn': [-6451, 3783],
      'kelly|': [-1506, 683],
      'leonard|': [-1506, 683],
      'kelly|thrillbilly mud club': [-3988, 4844],
      'lummox|': [-1506, 683],
      'vicedale|crosstown': [-660, 1143],
      'vicedale|bayside': [-400, 1054],
      'vicedale|peacock bay': [-1227, -1848],
      'vicedale|salton': [-1434, -539],
      'vicedale|la perle': [-941, 1489],
      'kelly|mckittrick farm': [-3985, 4024],
      'vicedale|little cuba': [-1188, 123],
      'vicedale|waxman island': [448, -251],
      'vicedale|stockyard': [-343, 1816],
      'vicedale|ocean beach': [1713, 669],
      'vicedale|tequesta': [-914, -1040],
      'leonard|waning sands': [-14, 3785],
      'vicedale|hamlet': [-2643, -3274],
      'mariana|watson bay': [-4979, -3270],
      'vicedale|washington beach': [1842, 1885],
      'vicedale|downtown': [-684, -141],
      'vicedale|vcia': [-1626, -502],
      'lummox|millport': [-1106, 6469],
      'vicedale|starfish island': [776, 479],
      'vicedale|southside': [-1769, -2078],
      'vicedale|tequesta retreat': [-209, -980],
      'mariana|gambit bay': [-2779, -5237],
      'mariana|pelican valley': [-3749, -2711],
      'mariana|cottonmouth lake': [-3480, -3500],
      'kelly|ambrosia': [-2835, 4160],
      'leonard|belville': [-1379, 2871],
      'vicedale|balsero': [-2164, 534],
      'vicedale|leaf links': [708, 2422],
      'vicedale|dalton island': [1758, -1353],
      'lummox|grayson': [-5639, 6760],
      'leonard|sundown private airfield': [-734, 4360],
      'kelly|wild hog airfield': [-7238, 3420],
      'vicedale|catalan key': [-249, -1918],
      'kelly|emerald springs': [-4116, 2486],
    },
  };
  /* Edition 9 · missions: own art, real key moments, video and photographs over the map.
   * Third-party pictures stay linked to their author; nothing from them is stored here. */
  const real9 = (id) => A8.photos[id] || [],
    info9 = (id) => M9.m[id] || [0, [], [], 0],
    art9 = (id) => ({ m1: 'covers/lucia.webp', m2: 'covers/jason.webp' })[id] ?? 'arte/' + id + '.webp';
  const name9 = (x) => {
    const t = x.title.replace(/^\d+\.\s*/, '').replace(/^\[[^\]]*\]\s*/, ''),
      m = t.match(/^(.*?)\s*\((.*)\)\s*$/);
    return m ? [m[1], m[2]] : [t, ''];
  };
  const heist9 = (x) => (x.title.match(/\[([^\]]+)\]/) || [])[1] || '';
  const who9 = (x) => {
    const s = x.sub.split('·').pop();
    return /lucia/i.test(s) && /jason/i.test(s)
      ? renderLabel('Jason y Lucia')
      : /lucia/i.test(s)
        ? 'Lucia'
        : /jason/i.test(s)
          ? 'Jason'
          : '';
  };
  const icon9 = (x) =>
    x.type === 'm-secundaria'
      ? 'mission-stranger'
      : x.type === 'm-opcional'
        ? 'mission-optional'
        : 'mission-story';
  const credit9 = (u) => (u.includes('gtaboom') ? 'GTA BOOM' : u.includes('ytimg') ? 'YouTube' : 'PowerPyx');
  const small9 = (u) => (u.includes('powerpyx.com') ? u.replace(/(\.\w+)$/, '-768x432$1') : u);
  const mins9 = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function photo9(url, alt = '', big = false) {
    const i = el('img', 'photo9');
    i.alt = alt;
    i.referrerPolicy = 'no-referrer';
    i.loading = 'lazy';
    i.decoding = 'async';
    let step = big ? 1 : 0;
    const go = () => {
      i.src = step ? url : small9(url);
    };
    i.onload = () => i.classList.add('on9');
    i.onerror = () => {
      if (!step) {
        step = 1;
        go();
      } else {
        i.closest('.shot9')?.classList.add('off9');
        i.remove();
      }
    };
    go();
    return i;
  }
  function poster9(id, alt = '') {
    const i = el('img', 'art9');
    i.src = art9(id);
    i.alt = alt;
    i.loading = id === 'm1' ? 'eager' : 'lazy';
    i.decoding = 'async';
    i.width = i.height = 560;
    return i;
  }
  function shots9(id) {
    const [cover, pick] = info9(id),
      all = real9(id),
      l = pick.length ? pick : all.length ? [cover] : [];
    return l.map((i) => [i, all[i]]).filter((q) => q[1]);
  }
  /* A slow film made of the real key moments. It stops with reduced motion or when hidden. */
  function film9(id) {
    const box = el('div', 'film9'),
      l = shots9(id),
      cover = info9(id)[0];
    box.append(poster9(id));
    const tag = el('span', 'credit9', renderLabel('Ilustración propia'));
    box.append(tag);
    if (!l.length || !remote83()) return box;
    let k = Math.max(
        0,
        l.findIndex((q) => q[0] === cover),
      ),
      timer = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = () => {
      if (!box.isConnected) {
        clearTimeout(timer);
        return;
      }
      if (document.hidden) {
        timer = setTimeout(next, 2500);
        return;
      }
      const [i, u] = l[k],
        im = photo9(u, '', true);
      im.classList.add('pan' + (k % 4));
      im.loading = 'eager';
      const done = im.onload;
      im.onload = () => {
        done();
        for (const o of [...box.querySelectorAll('.photo9')])
          if (o !== im) setTimeout(() => o.remove(), 1300);
        tag.textContent = credit9(u) + renderLabel(' · foto ') + (i + 1);
      };
      box.append(im, tag);
      k = (k + 1) % l.length;
      if (!still && l.length > 1) timer = setTimeout(next, 5200);
    };
    requestAnimationFrame(next);
    return box;
  }
  function sheet9(x, a) {
    const id = x.id,
      [cover, pick, maps, video] = info9(id),
      [title, sub] = name9(x),
      r = current(id),
      host = el('div', 'sheet9'),
      all = real9(id);
    const viewer = gallery82(x),
      album = section(renderLabel('Todas las capturas · ') + all.length);
    album.className = 'album9';
    album.append(viewer);
    const open = (i) => {
      album.open = true;
      viewer.show9?.(i);
      requestAnimationFrame(() => album.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    };
    /* hero */
    const hero = el('section', 'hero9'),
      plate = el('div', 'plate9'),
      fig = el('figure', 'poster9');
    fig.append(poster9(id, renderLabel('Ilustración de ') + title));
    const mark = el('span', 'mark9');
    const im = el('img');
    im.src = 'iconos/' + icon9(x) + '.webp';
    im.alt = '';
    mark.append(im);
    const chips = el('div', 'chips9');
    for (const t of [chapter82(x), who9(x), zoneName(x.zone).split(' · ')[0], heist9(x)])
      if (t && !t.startsWith(renderLabel('Sin zona'))) chips.append(el('span', '', t));
    const n = a.steps.length,
      done = r.checked.length,
      bar = el('progress');
    bar.max = n;
    bar.value = done;
    bar.setAttribute('aria-label', renderLabel('Objetivos cumplidos'));
    plate.append(
      mark,
      el('p', 'num9', renderLabel('Misión ') + id.slice(1) + renderLabel(' de 200')),
      el('h3', '', title),
    );
    if (sub) plate.append(el('p', 'sub9', sub));
    plate.append(chips, bar);
    const acts = el('div', 'acts9'),
      xy = M9.z[x.zone];
    if (video) {
      const v = ref8(
        renderLabel('▶ Ver la misión en vídeo · ') + mins9(video[3]),
        'https://www.youtube.com/watch?v=' + video[0],
      );
      v.className = 'go9';
      acts.append(v);
    }
    if (xy) acts.append(button(renderLabel('Ver la zona en el mapa'), () => place9(xy)));
    plate.append(acts);
    hero.append(film9(id), el('div', 'veil9'), fig, plate);
    host.append(hero);
    const only = here9(x);
    if (only) host.append(only);
    /* key moments */
    const l = shots9(id);
    if (l.length && remote83()) {
      const sec = el('section', 'moments9'),
        head = el('div', 'head9');
      head.append(
        el('h3', '', renderLabel('Momentos clave')),
        el('small', '', renderLabel('Escenas reales en el orden de la misión · ') + credit9(l[0][1])),
      );
      sec.append(head);
      const grid = el('div', 'grid9 n' + Math.min(l.length, 8)),
        spot = l.findIndex((q) => q[0] === cover);
      l.forEach(([i, u], k) => {
        const b = button('', () => open(i), k === Math.max(0, spot) ? 'shot9 big9' : 'shot9');
        b.setAttribute('aria-label', renderLabel('Ampliar la captura ') + (i + 1));
        b.append(
          photo9(u, title + renderLabel(' · captura ') + (i + 1), k === spot),
          el(
            'span',
            '',
            l.length < 3
              ? String(k + 1)
              : k === 0
                ? renderLabel('1 · Inicio')
                : k === l.length - 1
                  ? k + 1 + renderLabel(' · Desenlace')
                  : String(k + 1),
          ),
        );
        grid.append(b);
      });
      sec.append(grid);
      host.append(sec);
    }
    /* video with its own frames */
    if (video && remote83()) {
      const card = el('section', 'video9'),
        link = ref8('', `https://www.youtube.com/watch?v=${video[0]}`),
        frames = el('div', 'frames9');
      link.replaceChildren();
      link.className = 'play9';
      link.setAttribute('aria-label', renderLabel('Ver en YouTube: ') + video[1]);
      link.append(
        photo9('https://i.ytimg.com/vi/' + video[0] + '/hq720.jpg', '', true),
        el('i', '', '▶'),
        el('b', '', mins9(video[3])),
      );
      for (const f of ['hq1', 'hq2', 'hq3'])
        frames.append(photo9('https://i.ytimg.com/vi/' + video[0] + '/' + f + '.jpg', '', true));
      const text = el('div', '');
      text.append(
        el('h3', '', renderLabel('La misión en vídeo')),
        el('p', '', video[1]),
        el('small', '', renderLabel('Canal ') + video[2] + renderLabel(' · se abre en YouTube')),
        frames,
      );
      card.append(link, text);
      host.append(card);
    }
    /* where it starts */
    if (maps.length && remote83()) {
      const sec = el('section', 'start9'),
        head = el('div', 'head9');
      head.append(
        el('h3', '', renderLabel('Dónde empieza')),
        el('small', '', renderLabel('El mapa del juego · ') + credit9(all[maps[0]])),
      );
      sec.append(head);
      const row = el('div', 'row9');
      for (const i of maps.slice(0, 3)) {
        const b = button('', () => open(i), 'shot9');
        b.setAttribute('aria-label', renderLabel('Ampliar el mapa ') + (i + 1));
        b.append(photo9(all[i], renderLabel('Punto de inicio de ') + title));
        row.append(b);
      }
      sec.append(row);
      host.append(sec);
    }
    if (all.length) host.append(album);
    return host;
  }
  function place9(xy) {
    atlas8('', '', '', false, { cx: xy[0], cy: xy[1], mag: 0.62, is3d: true, yaw: -24, pitch: 52 });
  }
  /* album by chapter */
  const parts9 = () => {
    const m = new Map();
    for (const x of mList81) {
      const k = chapter82(x);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(x);
    }
    return m;
  };
  function card9(x, eager = false) {
    const r = current(x.id),
      [t, s] = name9(x),
      b = button('', () => show(x.id), 'card9' + (r.status === 'done' ? ' done9' : '')),
      pic = el('div', 'pic9'),
      l = shots9(x.id),
      [cover] = info9(x.id),
      u = real9(x.id)[cover];
    pic.append(poster9(x.id));
    if (u && l.length && remote83()) {
      const real = el('span', 'real9i');
      real.append(photo9(u));
      pic.append(real);
    }
    pic.append(el('span', 'no9', x.id.slice(1)));
    if (r.status === 'done') pic.append(el('span', 'ok9', '✓'));
    const n = D.details[x.id].steps.length,
      cap = el('div', 'cap9');
    cap.append(el('strong', '', t), el('small', '', [who9(x), s].filter(Boolean).join(' · ')));
    const bar = el('progress');
    bar.max = n;
    bar.value = r.checked.length;
    bar.setAttribute('aria-label', r.checked.length + renderLabel(' de ') + n + objectiveUnit(n));
    cap.append(bar);
    b.append(pic, cap);
    return b;
  }
  function album9(pane, subset) {
    pane.replaceChildren();
    if (!subset.length) {
      pane.append(el('p', 'note', renderLabel('Prueba otro nombre o cambia el filtro.')));
      return;
    }
    const has = new Set(subset.map((x) => x.id));
    for (const [k, l] of parts9()) {
      const own = l.filter((x) => has.has(x.id));
      if (!own.length) continue;
      const n = l.filter((x) => current(x.id).status === 'done').length;
      const sec = el('section', 'part9'),
        h = el('div', 'partHead9');
      h.append(
        el('h3', '', k),
        el('small', '', n + renderLabel(' de ') + l.length + renderLabel(' completadas')),
      );
      const bar = el('progress');
      bar.max = l.length;
      bar.value = n;
      bar.setAttribute('aria-label', k + ': ' + n + renderLabel(' de ') + l.length);
      h.append(bar);
      const g = el('div', 'cards9');
      own.forEach((x) => g.append(card9(x)));
      sec.append(h, g);
      pane.append(sec);
    }
  }
  /* front page */
  // Chapter numbers are shared between locales. Localized labels are for display.
  const FACE9 = { 0: 'm1', 1: 'm11', 2: 'm54', 3: 'm100', 4: 'm139', 5: 'm150', side: 'm157' };
  function next9() {
    return (
      mList81.find(
        (x) =>
          current(x.id).status !== 'done' &&
          (current(x.id).checked.length || current(x.id).status === 'playing'),
      ) ||
      mList81.find((x) => current(x.id).status !== 'done') ||
      mList81[0]
    );
  }
  function home9() {
    const main = document.querySelector('main');
    if (!main || !$('trail82')) return;
    let box = $('home9');
    const x = next9(),
      r = current(x.id),
      n = D.details[x.id].steps.length,
      key =
        x.id +
        r.checked.join() +
        mList81.filter((y) => current(y.id).status === 'done').length +
        soonList9().length;
    if (box?.dataset.key === key) return;
    const fresh = el('section', 'home9');
    fresh.id = 'home9';
    fresh.dataset.key = key;
    fresh.setAttribute('aria-label', renderLabel('Mi aventura'));
    const go = el('article', 'next9'),
      plate = el('div', 'plate9'),
      [t, s] = name9(x),
      bar = el('progress');
    bar.max = n;
    bar.value = r.checked.length;
    bar.setAttribute('aria-label', renderLabel('Objetivos'));
    const todo = D.details[x.id].steps.find((_, i) => !r.checked.includes(i));
    plate.append(
      el(
        'p',
        'num9',
        (r.checked.length ? renderLabel('Sigue por aquí') : renderLabel('Tu próxima misión')) +
          ' · ' +
          chapter82(x),
      ),
      el('h2', '', t),
    );
    if (s) plate.append(el('p', 'sub9', s));
    if (todo) plate.append(el('p', 'todo9', todo));
    plate.append(bar);
    const acts = el('div', 'acts9');
    acts.append(
      button(renderLabel('Abrir misión ') + x.id.slice(1), () => show(x.id), 'go9'),
      button(renderLabel('Todas las misiones'), photoRoll83),
    );
    plate.append(acts);
    const fig = el('figure', 'poster9');
    const portrait = poster9(x.id);
    // Reserve the space but avoid a blank frame while the optional portrait loads.
    fig.style.visibility = 'hidden';
    const reveal = () => { if (portrait.naturalWidth) fig.style.visibility = ''; };
    portrait.addEventListener('load', reveal, { once: true });
    portrait.fetchPriority = window.innerWidth > 1100 ? 'high' : 'low';
    fig.append(portrait);
    if (portrait.complete) reveal();
    const cover = el('div', 'film9 key-art');
    const horizon = el('img', 'art9');
    horizon.src = 'covers/keys.webp';
    horizon.width = 1984;
    horizon.height = 793;
    horizon.fetchPriority = 'high';
    horizon.alt = english
      ? 'Jason and Lucia at a motel overlooking the Keys at sunset'
      : 'Jason y Lucía al atardecer en un motel frente a los Cayos';
    cover.append(horizon);
    go.classList.add('cover-edition');
    go.append(cover, el('div', 'veil9'), fig, plate);
    const dock = el('nav', 'dock9');
    dock.setAttribute('aria-label', renderLabel('Accesos'));
    for (const [name, sub, ic, id] of [
      [renderLabel('Única vez'), renderLabel('Perdibles y secretos'), 'easter-eggs', () => unicos9('ahora')],
      [renderLabel('Galería oficial'), renderLabel('307 capturas'), 'sights', () => gallery9()],
      [renderLabel('Mapa 3D'), number(A8.points.length) + ' ' + renderLabel('puntos'), 'base-jumps', 'map3d83'],
      [renderLabel('Misiones'), renderLabel('200 fichas visuales'), 'mission-story', 'roll83'],
      [renderLabel('Recorrido'), renderLabel('1.007 objetivos'), 'trophy', 'goStory8'],
      [renderLabel('Finales'), renderLabel('Decisiones · spoilers'), 'secret', 'goEnd8'],
      [renderLabel('Objetivo 100 %'), renderLabel('Requisitos'), 'mission-optional', 'goFull8'],
      [renderLabel('Sigilo'), renderLabel('Academia'), 'mission-stranger', 'train82'],
      [renderLabel('Mapa plano'), renderLabel('Calles y zonas'), 'sights', 'goMap8'],
      [renderLabel('Lista del mapa'), renderLabel('Todo por nombre'), 'hidden-packages', 'pins82'],
    ]) {
      const b = button('', () => (typeof id === 'function' ? id() : $(id).click())),
        i = el('img');
      const own = {
        'Única vez': 'unica',
        'Galería oficial': 'galeria',
        'Mapa 3D': 'mapa3d',
        Misiones: 'misiones',
        Recorrido: 'recorrido',
        Finales: 'finales',
        'Objetivo 100 %': 'cien',
        Sigilo: 'sigilo',
        'Mapa plano': 'plano',
        'Lista del mapa': 'lista',
      }[rawChoice(name)];
      i.src = own
        ? 'iconos/menu/' + own + '.webp'
        : 'iconos/' + (spot9.has(ic) || /^mission|^trophy|^secret/.test(ic) ? ic : 'easter-eggs') + '.webp';
      i.alt = '';
      i.width = i.height = 54;
      const w = el('span');
      w.append(el('b', '', name), el('small', '', sub));
      b.append(i, w);
      dock.append(b);
    }
    const row = el('div', 'chapters9');
    for (const [k, l] of parts9()) {
      const d = l.filter((y) => current(y.id).status === 'done').length,
        b = button(
          '',
          () => {
            roll9.pick = k;
            photoRoll83();
          },
          'chapter9',
        );
      b.append(
        poster9(FACE9[D.chapters[l[0].id] ?? 'side'] || l[0].id),
        el('span', 'ring9'),
        el('b', '', k === renderLabel('Secundaria') ? renderLabel('Secundarias') : k),
        el('small', '', d + ' / ' + l.length),
      );
      b.querySelector('.ring9').style.setProperty('--p', Math.round((d / l.length) * 100) + '%');
      row.append(b);
    }
    fresh.append(go);
    const soon = soon9();
    const stop = before9(x);
    if (stop) fresh.append(stop);
    if (soon) fresh.append(soon);
    const out9 = outingCard9(x);
    if (out9) fresh.append(out9);
    fresh.append(dock, row);
    if (box) box.replaceWith(fresh);
    else main.prepend(fresh);
    document.documentElement.classList.add('front9');
  }
  const roll9 = { pick: '' };
  /* photographs over the map, one bubble per zone */
  const spots9 = {
    map: null,
    values() {
      if (!this.map) {
        const m = (this.map = new Map());
        for (const x of mList81) {
          const xy = M9.z[x.zone];
          if (!xy) continue;
          const k = xy.join();
          if (!m.has(k)) m.set(k, { xy, l: [], zone: x.zone });
          m.get(k).l.push(x);
        }
      }
      return this.map.values();
    },
  };
  view9.missions = store9.get('misiones', true);
  function pins9(media, w, h, v) {
    let lay = media.querySelector(':scope>.pins9');
    if (!view9.missions) {
      lay?.remove();
      return;
    }
    if (!lay) {
      lay = el('div', 'pins9');
      for (const s of spots9.values()) {
        const b = button('', () => zone9(media, s), 'pin9'),
          lead = s.l.find((x) => current(x.id).status !== 'done') || s.l[0],
          u = real9(lead.id)[info9(lead.id)[0]],
          left = s.l.filter((x) => current(x.id).status !== 'done').length;
        b.append(poster9(lead.id));
        if (u && remote83()) b.append(photo9(u));
        b.append(el('i', '', String(s.l.length)));
        if (!left) b.classList.add('done9');
        b.title =
          zoneName(s.zone) +
          ' · ' +
          s.l.length +
          (s.l.length === 1 ? renderLabel(' misión') : renderLabel(' misiones'));
        b.setAttribute('aria-label', b.title);
        s.left = left;
        lay.append(b);
      }
      for (const e of ['pointerdown', 'wheel', 'dblclick'])
        lay.addEventListener(e, (q) => {
          if (e !== 'wheel') q.stopPropagation();
        });
      media.append(lay);
    }
    const q = Math.PI / 180,
      sn = Math.sin(v.yaw * q),
      cs = Math.cos(v.yaw * q),
      st = Math.sin(v.tilt * q),
      ct = Math.cos(v.tilt * q),
      f = Math.max(h * 1.6, w * 1.04),
      dist = f / v.unit,
      used = [];
    let k = 0;
    for (const s of spots9.values()) {
      const b = lay.children[k++],
        X = s.xy[0] - v.cx,
        Z = v.cy - s.xy[1],
        e = dist - (X * st * sn + Z * st * cs);
      let x = w / 2 + (f * (X * cs - Z * sn)) / e,
        y = h / 2 + (f * (X * sn + Z * cs) * ct) / e;
      const ok =
        e > 0 &&
        x > 26 &&
        x < w - 60 &&
        y > 60 &&
        y < h - 20 &&
        !used.some(([i, j]) => Math.abs(i - x) < 54 && Math.abs(j - y) < 62);
      b.hidden = !ok;
      if (ok) {
        used.push([x, y]);
        b.style.transform = `translate(${Math.round(x - 29)}px,${Math.round(y - 68)}px)`;
      }
    }
  }
  function zone9(media, s) {
    media.querySelector('.zone9')?.remove();
    const p = el('div', 'zone9'),
      h = el('div', 'head9');
    h.append(
      el('h3', '', zoneName(s.zone)),
      el('small', '', renderLabel('Situadas por la zona de la guía, no por el punto exacto')),
    );
    const x = button(renderLabel('Cerrar'), () => p.remove());
    h.append(x);
    const g = el('div', 'cards9');
    s.l.forEach((m) => g.append(card9(m)));
    p.append(h, g);
    for (const e of ['pointerdown', 'wheel', 'pointermove'])
      p.addEventListener(e, (q) => q.stopPropagation(), { passive: true });
    media.append(p);
    x.focus({ preventScroll: true });
  }

  const U9 = window.LeonidaOnce,
    GAL9 = window.LeonidaGallery;
  /* «Única vez»: everything that closes behind you, plus secrets, encounters, one-off guns and cars.
   * Written for this guide from the sources listed in U9.f. Marks live in the same backup as the rest of the progress. */
  const KIND9 = {
    guardado: [renderLabel('Copia de partida'), 'safehouses'],
    dinero: [renderLabel('Dinero'), 'banks'],
    arma: [renderLabel('Arma única'), 'unique-weapons'],
    ropa: [renderLabel('Ropa'), 'clothing-pickups'],
    coche: [renderLabel('Coche'), 'standout-vehicles'],
    mision: [renderLabel('Misión con plazo'), 'mission-stranger'],
    escena: [renderLabel('Escena'), 'secret'],
    objeto: [renderLabel('Objeto'), 'hidden-packages'],
    decision: [renderLabel('Decisión'), 'mission-optional'],
    lectura: [renderLabel('Lectura'), 'style-magazines'],
    mejora: [renderLabel('Mejora'), 'trophy'],
    secreto: [renderLabel('Secreto'), 'easter-eggs'],
    encuentro: [renderLabel('Encuentro'), 'random-events'],
  };
  const CAPS9 = [renderLabel('Prólogo'), renderLabel('Capítulo 1'), renderLabel('Capítulo 2'), renderLabel('Capítulo 3'), renderLabel('Capítulo 4'), renderLabel('Capítulo 5')],
    DOOR9 = ['m2', 'm33', 'm62', 'm100', 'm139', 'm149'];
  const artS9 = new Set([...U9.s.map((x) => x.id), 'x1', 'x2']);
  for (const p of A8.points)
    if (p[1] === 'random-events' && U9.e[p[4]]) {
      p.es9 = U9.e[p[4]];
      if (p.es9[0] !== p[4]) p[4] = p.es9[0] + ' · ' + p[4];
    }
  const isDone9 = (id) => current(id).status === 'done';
  const gotU9 = (id) => {
    const v = memory.extras8['finalUnico9' + id]?.value;
    return v ? !!v.o : false;
  };
  function chapterNow9() {
    const x = mList81.find((q) => (english ? /^Ch|^Pro/ : /^Cap|^Pró/).test(chapter82(q)) && !isDone9(q.id));
    return x ? Math.max(0, CAPS9.indexOf(chapter82(x))) : 5;
  }
  const order9 = (id) => (id ? +id.slice(1) : 999);
  function stateU9(x, cap = chapterNow9()) {
    return gotU9(x.id)
      ? 'hecho'
      : x.fin && isDone9(x.fin)
        ? 'cerrado'
        : x.cap > cap
          ? 'luego'
          : x.fin
            ? 'ahora'
            : 'abierto';
  }
  const missionName9 = (id) => (byId.has(id) ? name9(byId.get(id))[0] : '');
  function soonList9() {
    const cap = chapterNow9();
    return U9.u
      .filter((x) => stateU9(x, cap) === 'ahora')
      .sort((a, b) => order9(a.fin) - order9(b.fin) || order9(a.m) - order9(b.m));
  }
  function sign9u(t, p) {
    const k = KIND9[t][1],
      i = el('img'),
      n = p ? MARKS9.p[p] : undefined;
    if (n !== undefined) {
      i.src = tileSrc9(n);
      i.alt = '';
      i.width = i.height = 48;
      i.loading = 'lazy';
      i.className = 'ownTile9';
      return i;
    }
    i.src = 'iconos/' + (spot9.has(k) || /^mission|^trophy|^secret/.test(k) ? k : 'easter-eggs') + '.webp';
    i.alt = '';
    i.width = i.height = 34;
    i.loading = 'lazy';
    return i;
  }
  function pinGo9(id, label = renderLabel('Ver en el mapa')) {
    return button(label, () => atlas8('', id));
  }
  function cardU9(x, paint, bare) {
    const st = stateU9(x),
      c = el('article', 'u9c ' + st),
      pic = el('div', 'u9p'),
      src = artS9.has(x.id) ? x.id : x.m || x.fin;
    if (src && !bare) pic.append(poster9(src));
    else pic.classList.add('bare9');
    pic.append(sign9u(x.tipo, x.p));
    const b = el('div', 'u9b'),
      chips = el('div', 'u9k');
    chips.append(el('span', '', KIND9[x.tipo][0]));
    if (x.fin) {
      const n = missionName9(x.fin);
      chips.append(
        el(
          'span',
          'lim9',
          st === 'cerrado' ? renderLabel('Cerró con ') + n : x.fin === x.m ? renderLabel('Durante ') + n : renderLabel('Antes de terminar ') + n,
        ),
      );
    } else if (x.cap > 0)
      chips.append(el('span', '', x.cap > 1 ? renderLabel('Desde el capítulo ') + x.cap : renderLabel('Desde el principio')));
    if (x.f.length === 1 && x.tipo !== 'arma') chips.append(el('span', 'one9', renderLabel('Lo cuenta una sola guía')));
    b.append(chips, el('h4', '', x.t), el('p', '', x.como));
    if (x.da) {
      const g = el('p', 'u9g');
      g.append(el('b', '', renderLabel('Te llevas')), document.createTextNode(x.da));
      b.append(g);
    }
    const acts = el('div', 'u9a'),
      on = gotU9(x.id);
    const t = button(
      on ? renderLabel('✓ Conseguido') : renderLabel('Marcar'),
      () => {
        if (guardarExtra8('finalUnico9' + x.id, { o: !on }))
          paint ? paint() : c.replaceWith(cardU9(x, null, bare));
      },
      'grab9' + (on ? ' on' : ''),
    );
    setState(t, on);
    acts.append(t);
    if (x.p) acts.append(pinGo9(x.p));
    if (x.m) acts.append(button(renderLabel('Misión ') + x.m.slice(1), () => show(x.m)));
    b.append(acts);
    c.append(pic, b);
    return c;
  }
  function gridU9(l, paint, plain) {
    const g = el('div', 'u9grid'),
      seen = new Set();
    for (const x of l) {
      const k = artS9.has(x.id) ? x.id : x.m || x.fin;
      g.append(cardU9(x, paint, plain || seen.has(k)));
      seen.add(k);
    }
    return g;
  }
  const tabU9 = { now: 'ahora', text: '' };
  function unicos9(tab) {
    if (tab) tabU9.now = tab;
    const host = modal(renderLabel('Única vez'), 'unicos'),
      box = el('div', 'unico9');
    host.append(box);
    const paint = () => {
      const cap = chapterNow9(),
        all = [...U9.u, ...U9.s, ...U9.a],
        got = all.filter((x) => gotU9(x.id)).length,
        y = host.closest('dialog')?.scrollTop || 0;
      box.replaceChildren();
      const hero = el('section', 'u9hero'),
        img = poster9('x1'),
        w = el('div');
      img.loading = 'eager';
      const soon = soonList9(),
        door = missionName9(DOOR9[cap]);
      w.append(
        el('p', 'num9', CAPS9[cap] + renderLabel(' · lo que se cierra detrás de ti')),
        el(
          'h3',
          '',
          soon.length
            ? (soon.length === 1
                ? renderLabel('Te queda 1 cosa antes de «')
                : renderLabel('Te quedan ') + soon.length + renderLabel(' cosas antes de «')) +
                door +
                renderLabel('»')
            : renderLabel('Nada urgente en este capítulo'),
        ),
        el(
          'p',
          '',
          renderLabel('No se pueden repetir misiones. Nada de esto es obligatorio para el 100 % ni para el platino, pero una vez pasas la puerta no vuelve.'),
        ),
      );
      const bar = el('progress');
      bar.max = all.length;
      bar.value = got;
      bar.setAttribute('aria-label', got + renderLabel(' de ') + all.length);
      w.append(bar, el('small', '', got + renderLabel(' de ') + all.length + renderLabel(' conseguidas')));
      hero.append(img, w);
      box.append(hero);
      const nav = el('nav', 'u9tabs');
      nav.setAttribute('aria-label', renderLabel('Secciones'));
      w.append(button(renderLabel('Verlo todo en el mapa'), () => atlas8('', '', 'once'), 'heroBtn9'));
      for (const [k, n] of [
        ['ahora', renderLabel('Ahora · ') + soon.length],
        ['capitulos', renderLabel('Por capítulo')],
        ['secretos', renderLabel('Secretos')],
        ['encuentros', renderLabel('Encuentros')],
        ['armas', renderLabel('Armas únicas')],
        ['coches', renderLabel('Coches únicos')],
      ]) {
        const b = button(n, () => {
          tabU9.now = k;
          paint();
        });
        setState(b, tabU9.now === k);
        nav.append(b);
      }
      box.append(nav);
      const pane = el('div', 'u9pane');
      box.append(pane);
      ({
        ahora() {
          if (soon.length)
            for (const f of [...new Set(soon.map((x) => x.fin))])
              pane.append(
                el('h3', 'u9h', renderLabel('Antes de terminar «') + missionName9(f) + renderLabel('»')),
                gridU9(
                  soon.filter((x) => x.fin === f),
                  paint,
                ),
              );
          else
            pane.append(
              el('p', 'note', renderLabel('Cuando empieces otro capítulo, aquí saldrá lo que se puede perder.')),
            );
          const shut = U9.u.filter((x) => stateU9(x, cap) === 'cerrado');
          if (shut.length) {
            const s = section(renderLabel('Ventanas ya cerradas · ') + shut.length);
            s.append(el('p', 'sub8', renderLabel('Si alguna la conseguiste, márcala.')), gridU9(shut, paint));
            pane.append(s);
          }
        },
        capitulos() {
          CAPS9.forEach((n, k) => {
            const l = U9.u.filter((x) => x.cap === k),
              s = section(
                n +
                  ' · ' +
                  l.filter((x) => gotU9(x.id)).length +
                  renderLabel(' de ') +
                  l.length +
                  (k > cap ? renderLabel(' · con spoilers') : ''),
                k === cap,
              );
            s.className = 'u9cap';
            const r = el('p', 'door9');
            r.append(
              el('b', '', renderLabel('Punto sin retorno: ')),
              document.createTextNode(missionName9(DOOR9[k])),
              ' ',
              button(renderLabel('Abrir misión'), () => show(DOOR9[k])),
            );
            s.append(r, gridU9(l, paint));
            pane.append(s);
          });
        },
        secretos() {
          pane.append(
            el(
              'p',
              'sub8',
              renderLabel('Escenas ocultas, guiños y misterios con premio. Se pueden hacer cuando quieras desde el capítulo que indica cada uno.'),
            ),
            gridU9(
              U9.s.filter((x) => x.tipo !== 'encuentro'),
              paint,
            ),
          );
        },
        encuentros() {
          pane.append(
            el(
              'p',
              'sub8',
              renderLabel('No salen en el mapa del juego. Escucha gritos o sirenas y usa la concentración (L3 + R3) para localizarlos.'),
            ),
            gridU9(
              U9.s.filter((x) => x.tipo === 'encuentro'),
              paint,
            ),
          );
          const by = new Map();
          for (const p of A8.points)
            if (p.es9) {
              const k = p.es9[0];
              if (!by.has(k)) by.set(k, []);
              by.get(k).push(p);
            }
          pane.append(
            el(
              'h3',
              'u9h',
              renderLabel('Los ') +
                by.size +
                renderLabel(' tipos de encuentro, con sus ') +
                [...by.values()].reduce((a, l) => a + l.length, 0) +
                renderLabel(' lugares'),
            ),
          );
          const g = el('div', 'enc9');
          for (const [n, l] of [...by].sort((a, b) => a[0].localeCompare(b[0], renderLabel('es')))) {
            const d = el('div'),
              t = el('div'),
              left = l.find((p) => !flag8(p).o) || l[0];
            t.append(
              el('b', '', n),
              el('span', '', l[0].es9[1]),
              el(
                'small',
                '',
                l.length === 1
                  ? l[0][5] || renderLabel('1 lugar')
                  : l.length + renderLabel(' lugares · ') + l.filter((p) => flag8(p).o).length + renderLabel(' vistos'),
              ),
            );
            d.append(t, pinGo9(left[0], l.length === 1 ? renderLabel('Ir') : renderLabel('Ir al siguiente')));
            g.append(d);
          }
          pane.append(g);
        },
        armas() {
          const h = el('div', 'u9arm'),
            i = poster9('x2');
          h.append(
            i,
            el(
              'p',
              '',
              renderLabel('Cada arma única se queda contigo aunque cambies de capítulo: después la sacas gratis de la taquilla de cualquier Ammu-Nation. El juego cuenta 130 variantes; aquí están las ') +
                U9.a.length +
                renderLabel(' que no se compran.'),
            ),
          );
          pane.append(h);
          for (const k of [1, 2, 3, 4, 5]) {
            const l = U9.a.filter((x) => x.cap === k);
            if (!l.length) continue;
            pane.append(el('h3', 'u9h', k === 1 ? renderLabel('Ya puedes ir a por ellas') : renderLabel('Desde el capítulo ') + k));
            const g = el('div', 'guns9');
            for (const x of l) {
              const on = gotU9(x.id),
                r = el('div', on ? 'on' : ''),
                t = el('div');
              t.append(el('b', '', x.t), el('span', '', x.como));
              if (x.da) t.append(el('small', '', x.da));
              const a = el('div', 'u9a');
              const m = button(
                on ? renderLabel('✓ La tengo') : renderLabel('Marcar'),
                () => {
                  if (guardarExtra8('finalUnico9' + x.id, { o: !on })) paint();
                },
                'grab9' + (on ? ' on' : ''),
              );
              setState(m, on);
              a.append(m);
              if (x.p) a.append(pinGo9(x.p, renderLabel('Mapa')));
              r.append(sign9u('arma', x.p), t, a);
              g.append(r);
            }
            pane.append(g);
          }
        },
        coches() {
          const l = A8.points.filter((p) => p[1] === 'standout-vehicles'),
            by = new Map();
          for (const p of l) {
            const k = (p[5] || renderLabel('Otros')).split(', ').pop();
            if (!by.has(k)) by.set(k, []);
            by.get(k).push(p);
          }
          pane.append(
            el(
              'p',
              'sub8',
              renderLabel('Coches, motos y barcos con pintura o preparación irrepetible. El juego los llama llamativos y cuenta 279; estos ') +
                l.length +
                renderLabel(' tienen sitio fijo conocido. Los de tu partida se marcan desde el mapa.'),
            ),
          );
          for (const [k, q] of [...by].sort((a, b) => b[1].length - a[1].length)) {
            const s = section(k + ' · ' + q.filter((p) => flag8(p).o).length + renderLabel(' de ') + q.length, true),
              g = el('div', 'cars9');
            for (const p of q) {
              const b = button('', () => atlas8('', p[0]), flag8(p).o ? 'on' : ''),
                i = sign9u('coche', p[0]),
                t = el('span');
              t.append(el('b', '', p[4]), el('small', '', p[5]));
              b.append(i, t, el('em', '', flag8(p).o ? '✓' : renderLabel('Mapa')));
              g.append(b);
            }
            s.append(g);
            pane.append(s);
          }
        },
      })[tabU9.now]();
      const src = el('p', 'u9src', renderLabel('Contrastado con '));
      Object.values(U9.f).forEach(([n, u], i) => {
        if (i) src.append(' · ');
        src.append(ref8(n, u));
      });
      box.append(src);
      requestAnimationFrame(() => {
        const d = host.closest('dialog');
        if (d) d.scrollTop = y;
      });
    };
    paint();
  }
  /* inside each mission: what can only be picked up here */
  function here9(x) {
    const l = U9.u.filter((u) => u.m === x.id || u.fin === x.id);
    if (!l.length) return null;
    const s = el('section', 'here9'),
      h = el('div', 'head9');
    h.append(
      el('h3', '', renderLabel('No te lo dejes aquí')),
      el(
        'small',
        '',
        l.some((u) => u.fin === x.id) ? renderLabel('Se cierra al terminar esta misión') : renderLabel('Solo durante un tiempo'),
      ),
    );
    s.append(h, gridU9(l, null, true));
    return s;
  }
  /* front page reminder */
  function soon9() {
    const l = soonList9();
    if (!l.length) return null;
    const b = button('', () => unicos9('ahora'), 'soon9'),
      pics = el('span', 'sp9'),
      w = el('span', 'sw9');
    for (const x of l.slice(0, 3)) {
      const k = artS9.has(x.id) ? x.id : x.m || x.fin;
      pics.append(poster9(k));
    }
    w.append(
      el('small', '', renderLabel('Única vez · ') + CAPS9[chapterNow9()]),
      el(
        'strong',
        '',
        l.length + (l.length === 1 ? renderLabel(' cosa que se pierde si sigues') : renderLabel(' cosas que se pierden si sigues')),
      ),
      el(
        'span',
        '',
        renderLabel('Lo primero: ') +
          l
            .slice(0, 2)
            .map((x) =>
              /^(El|La|Los|Las|Un|Una|The|An?)\s/.test(x.t)
                ? x.t.charAt(0).toLowerCase() + x.t.slice(1)
                : x.t,
            )
            .join(renderLabel(' y ')) +
          '.',
      ),
    );
    b.append(pics, w, el('em', '', renderLabel('Ver lista')));
    return b;
  }
  /* map card */
  function pointU9(host, p) {
    if (p.es9) {
      const d = el('div', 'pt9');
      d.append(el('b', '', p.es9[0]), el('p', '', p.es9[1]));
      host.append(d);
    }
    const x = [...U9.u, ...U9.s, ...U9.a].find((q) => q.p === p[0]);
    if (x) host.append(cardU9(x, null, !artS9.has(x.id)));
  }
  /* official stills, grouped by place and by person; they stay on their server */
  const galU9 = (n, big) =>
    'https://media.gtaboom.com/variants/' + (big ? 1600 : 640) + '/media/images/' + n + '.webp';
  function gallery9(pick = 'Vice City') {
    const host = modal(renderLabel('Galería oficial'), 'galeria'),
      nav = el('nav', 'u9tabs'),
      grid = el('div', 'gal9'),
      note = el('p', 'sub8', '');
    host.append(
      el(
        'p',
        'sub8',
        renderLabel('Capturas oficiales de Rockstar Games, enlazadas desde GTA BOOM. Toca una para verla grande; necesitan conexión.'),
      ),
      nav,
      note,
      grid,
    );
    const paint = () => {
      nav.replaceChildren();
      for (const [k, l] of GAL9) {
        const b = button(k + ' · ' + l.length, () => {
          pick = k;
          paint();
        });
        setState(b, k === pick);
        nav.append(b);
      }
      const l = GAL9.find((q) => q[0] === pick)[1];
      grid.replaceChildren();
      note.textContent = remote83() ? '' : renderLabel('Sin conexión: las capturas volverán cuando haya internet.');
      l.forEach((n, i) => {
        const b = button('', () => big9(l, i, pick), 'shot9');
        b.setAttribute('aria-label', pick + renderLabel(' · captura ') + (i + 1));
        const im = el('img', 'photo9');
        im.alt = '';
        im.loading = 'lazy';
        im.decoding = 'async';
        im.referrerPolicy = 'no-referrer';
        im.onload = () => im.classList.add('on9');
        im.onerror = () => b.classList.add('off9');
        im.src = galU9(n);
        b.append(im);
        grid.append(b);
      });
    };
    paint();
  }
  function big9(l, i, title) {
    const d = el('dialog', 'proof9 big9v'),
      t = el('p'),
      im = el('img'),
      bar = el('div', 'u9a');
    im.referrerPolicy = 'no-referrer';
    const go = (k) => {
      i = (k + l.length) % l.length;
      t.textContent = title + ' · ' + (i + 1) + renderLabel(' de ') + l.length + ' · Rockstar Games';
      im.alt = t.textContent;
      im.src = galU9(l[i], true);
    };
    bar.append(
      button(renderLabel('‹ Anterior'), () => go(i - 1)),
      button(renderLabel('Siguiente ›'), () => go(i + 1)),
      button(renderLabel('Cerrar'), () => d.close()),
    );
    d.append(t, im, bar);
    d.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') go(i - 1);
      if (e.key === 'ArrowRight') go(i + 1);
    });
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    });
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    go(i);
    d.showModal();
  }
  /* points that exist only once: one-time finds, secrets, unique weapons, cars and clothes */
  const once9 = new Set([...U9.u, ...U9.s, ...U9.a].map((x) => x.p).filter(Boolean));
  for (const p of A8.points)
    if (['standout-vehicles', 'unique-weapons', 'clothing-pickups'].includes(p[1])) once9.add(p[0]);
  // Heavy map layers are shared across the home preview and full map.
  const layerRequests = new Map();
  function atlas8(type = '', selected = '', preset = '', inline = false, at = null) {
    const host = inline
      ? $('frontMap83')
      : modal(renderLabel('Leonida · Mapa'), selected ? 'punto-' + selected : 'atlas8');
    const deck = el('div', 'field8');
    host.append(deck);
    const filters = el('div', 'filters8'),
      listEl = el('div', 'results8'),
      result = el('div', 'focus8');
    const sort = (a, b) => a.localeCompare(b, renderLabel('es'));
    const search = inputField(filters, renderLabel('Buscar en el mapa'), '', 'search', 140);
    search.placeholder = renderLabel('Libro, carta, lugar, distrito…');
    const family = pick(
      filters,
      renderLabel('Grupo'),
      [['', renderLabel('Todos los grupos')], ...Object.keys(group8).map((t) => [t, t])],
      type === 'cards' ? renderLabel('Cartas') : '',
    );
    const category = pick(filters, renderLabel('Icono'), [['', renderLabel('Todos los iconos')]], '');
    const mode = pick(
      filters,
      renderLabel('Estado'),
      [
        ['', renderLabel('Todos')],
        ['open', renderLabel('Por visitar')],
        ['done', renderLabel('Visitados')],
        ['got', renderLabel('Conseguidos')],
        ['want', renderLabel('Sin conseguir')],
        ['miss', renderLabel('Visitados sin conseguir')],
        ['memo', renderLabel('Con mis notas')],
        ['saved', renderLabel('Favoritos')],
        ['route', renderLabel('Mi recorrido')],
        ['photo', renderLabel('Con captura')],
        ['once', renderLabel('Únicos y perdibles')],
        ...(near9.ids.size ? [['near', renderLabel('Cerca de mi próxima misión')]] : []),
        ['code', renderLabel('Cajas fuertes con código')],
        ['enter', renderLabel('Edificios donde puedes entrar')],
        ['files', renderLabel('Datos del juego')],
      ],
      preset,
    );
    const sums = {},
      cat = A8.categories;
    for (const p of A8.points) sums[p[1]] = (sums[p[1]] || 0) + 1;
    function cats(value) {
      category.replaceChildren();
      option(category, '', renderLabel('Todos los iconos'));
      for (const [k, [n, g]] of Object.entries(cat)
        .filter(([, v]) => !family.value || v[1] === family.value)
        .sort((a, b) => sort(a[1][0], b[1][0])))
        option(category, k, n + ' · ' + sums[k]);
      category.value =
        Object.hasOwn(cat, value) && [...category.options].some((x) => x.value === value) ? value : '';
    }
    cats(type);
    const media = el('div', 'scene8'),
      canvas = el('canvas', 'canvas8'),
      scale = el('span', 'scale8'),
      count = el('p', 'count8');
    canvas.tabIndex = 0;
    canvas.setAttribute(
      'aria-label',
      renderLabel(
        'Mapa de Leonida. Desplázate con las flechas y usa más o menos para ampliar. La lista permite elegir cada lugar.',
      ),
    );
    const controls = el('div', 'zoom8'),
      shortcuts = el('div', 'short8');
    let streets = false,
      modern83 = true;
    const baseOnly = button(renderLabel('Solo calles'), () => {
      streets = !streets;
      paintSoon();
      baseOnly.textContent = streets ? renderLabel('Mostrar puntos') : renderLabel('Solo calles');
      setState(baseOnly, streets);
    });
    for (const [t, kind8, how] of [
      [renderLabel('Flamencos'), 'cocaine-flamingos'],
      [renderLabel('Cartas'), 'cards'],
      [renderLabel('Saltos'), 'stunt-jumps'],
      [renderLabel('Secretos'), 'easter-eggs'],
      [renderLabel('Fotos'), '', 'photo'],
      [renderLabel('Mi ruta'), '', 'route'],
      [renderLabel('Restablecer'), ''],
    ]) {
      shortcuts.append(
        button(t, () => {
          family.value = kind8 === 'cards' ? renderLabel('Cartas') : '';
          cats(kind8);
          mode.value = how || '';
          search.value = '';
          fit8();
          filter8();
        }),
      );
    }
    controls.append(
      button('−', () => zoom8(0.58)),
      button('+', () => zoom8(1.75)),
      button(renderLabel('Ajustar'), () => {
        fit8();
        paintSoon();
      }),
    );
    controls.children[0].setAttribute('aria-label', renderLabel('Alejar el mapa'));
    controls.children[1].setAttribute('aria-label', renderLabel('Acercar el mapa'));
    controls.append(baseOnly);
    shortcuts.append(
      button(renderLabel('Mis logros'), () => log81()),
      button(renderLabel('Pendientes'), () => {
        mode.value = 'want';
        filter8();
      }),
    );
    media.append(canvas, controls, scale, el('span', 'credit8', 'N ↑  ·  YANIS 18  /  GTADB'));
    dials9(media);
    const left = el('div', 'left8'),
      right = el('div', 'right8'),
      layout = el('div', 'layout8');
    left.append(media, count);
    right.append(result, listEl);
    layout.append(left, right);
    const skin83 = el('div', 'skin83'),
      modes83 = el('div', 'settings83');
    const recent83 = button(renderLabel('Diciembre'), () => setBase83(true)),
      classic83 = button(renderLabel('Clásico'), () => setBase83(false));
    const area83 = button('Vice City', () => {
      cx = -470;
      cy = 1540;
      mag = clamp(0.16 / basic(), 2.8, 16);
      paintSoon();
    });
    const stamp83 = el('small', '');
    function setBase83(use) {
      modern83 = use;
      if (!use) media.querySelector(':scope > .pins9')?.remove();
      setState(recent83, use);
      setState(classic83, !use);
      stamp83.textContent = use
        ? renderLabel('Calles y edificios · 16 dic 2026')
        : renderLabel('Reconstrucción previa al lanzamiento');
      credit82.textContent = use ? 'N ↑ · © OpenGTAMap contributors' : flatCredit82;
      hints82.textContent = use
        ? renderLabel(
            'Contornos comunitarios de edificios. Las alturas y el tráfico son ilustrativos. Activa Solo calles para despejar la vista.',
          )
        : renderLabel(
            'Volúmenes simbólicos en ubicaciones del atlas. No representan alturas, huellas de edificios ni relieve reales.',
          );
      floor82.hidden = use || !depth82;
      clusters = [];
      hitBoxes82 = [];
      paintSoon();
    }
    modes83.append(recent83, classic83, area83);
    skin83.append(modes83, stamp83);
    deck.append(
      filters,
      shortcuts,
      skin83,
      layout,
      licence83(),
      actions(
        ref8(renderLabel('Contrastar con GTA6Help'), 'https://gta6help.com/map/'),
        ref8(renderLabel('Comparar GTAVIMap'), 'https://jeanropke.github.io/GTAVIMap/'),
        ref8(renderLabel('Consultar GTADB'), 'https://gtadb.net/gta-6-map/interactive/'),
      ),
      licence8(),
    );
    const tiles = new Map(),
      touch = new Map();
    const featured83 = new Set([
      'cocaine-flamingos',
      'stunt-jumps',
      'easter-eggs',
      'hidden-packages',
      'luxury-watches',
      'kenton-relics',
      'drone-races',
      'tattoo-magazines',
      'base-jumps',
      'pawn-shops',
      'style-magazines',
      'illegal-operations',
      'jewelry-stores',
    ]);
    let highlights83 = inline;
    function chooseStyle83(some) {
      if (streets) baseOnly.click();
      highlights83 = some;
      setState($('best83'), some);
      setState($('all83'), !some);
      filter8();
    }
    function city83() {
      cx = -340;
      cy = 1580;
      mag = clamp(0.126 / (basic() || 0.02), 3.1, 18);
      paintSoon();
    }
    let currentP = map8by.get(selected),
      data = [],
      limit8 = 40,
      clusters = [],
      cx = -3740,
      cy = 700,
      mag = 1,
      paintId = 0,
      frame = 0,
      dragged = false,
      tip = '',
      t0 = 0;
    const basic = () => Math.min(canvas.clientWidth / 13900, canvas.clientHeight / 18500);
    const unit8 = () => basic() * mag;
    // The street model has more detail than the flat reference imagery.
    // Keep restored and interactive views within the same limits.
    const maxZoom = () => depth82 ? 420 : 140;
    const pos8 = (x, y) => [
      (x - cx) * unit8() + canvas.clientWidth / 2,
      (cy - y) * unit8() + canvas.clientHeight / 2,
    ];
    const clip8 = () => {
      cx = clamp(cx, -11000, 3700);
      cy = clamp(cy, -8600, 10200);
    };
    /* Leonida depth 82 */
    // The CC BY tile set remains on a flat reference plane. Only point markers
    // have height, in symbolic display units. Nothing here models terrain.
    let depth82 = false,
      yaw82 = -26,
      tilt82 = 54,
      structures82 = null,
      hitBoxes82 = [],
      selected82 = null,
      layer82 = true;
    let visible82 = new Set(),
      visits82 = 0,
      collected82 = 0;
    const floor82 = el('div', 'plane82'),
      tray82 = el('div', 'camera82'),
      credit82 = media.querySelector('.credit8');
    const flatCredit82 = credit82.textContent,
      flatLabel82 = canvas.getAttribute('aria-label');
    const display82 = el('div', 'dials82'),
      hints82 = el(
        'p',
        'hint82',
        renderLabel(
          'Volúmenes simbólicos en ubicaciones del atlas. No representan alturas, huellas de edificios ni relieve reales.',
        ),
      );
    floor82.setAttribute('aria-hidden', 'true');
    floor82.hidden = tray82.hidden = true;
    media.prepend(floor82);
    left.insertBefore(tray82, count);
    function dial82(title, min, max, step, fn) {
      const label = el('label', 'axis82'),
        val = el('span', '', ''),
        input = el('input', '');
      input.type = 'range';
      input.min = min;
      input.max = max;
      input.step = step;
      input.setAttribute('aria-label', title);
      input.oninput = () => {
        fn(Number(input.value));
        sync82();
        paintSoon();
      };
      label.append(el('span', '', title), val, input);
      display82.append(label);
      return (n) => {
        input.value = String(n);
        val.textContent = Math.round(n) + '°';
        input.setAttribute('aria-valuetext', Math.round(n) + renderLabel(' grados'));
      };
    }
    const direction82 = dial82(renderLabel('Giro'), -180, 180, 1, (v) => (yaw82 = v));
    const angle82 = dial82(renderLabel('Inclinación'), 20, 62, 1, (v) => (tilt82 = v));
    function wrap82(a) {
      return ((a + 540) % 360) - 180;
    }
    function sync82() {
      direction82(yaw82);
      angle82(tilt82);
    }
    const downtown82 = map8by.get('5cc9df3979cace7c');
    function skyline82() {
      if (!downtown82) return;
      cx = downtown82[2];
      cy = downtown82[3];
      mag = clamp(0.94 / basic(), 12, 65);
      yaw82 = -26;
      tilt82 = 54;
      sync82();
      paintSoon();
    }
    const home82 = button(renderLabel('Centro urbano'), skyline82),
      north82 = button(renderLabel('Norte'), () => {
        yaw82 = 0;
        sync82();
        paintSoon();
      });
    const buildings82 = button(renderLabel('Volúmenes'), () => {
      layer82 = !layer82;
      setState(buildings82, layer82);
      paintSoon();
    });
    setState(buildings82, true);
    const row82 = el('div', 'rowControls82');
    row82.append(home82, north82, buildings82);
    tray82.append(display82, row82, hints82);
    const perspective82 = button(
      '3D',
      () => {
        depth82 = !depth82;
        mag = Math.min(mag, maxZoom());
        setState(perspective82, depth82);
        perspective82.textContent = depth82 ? renderLabel('Plano') : '3D';
        perspective82.setAttribute(
          'aria-label',
          depth82 ? renderLabel('Volver al plano') : renderLabel('Vista 3D'),
        );
        media.classList.toggle('isDepth82', depth82);
        floor82.hidden = modern83 || !depth82;
        tray82.hidden = !depth82;
        if (depth82) {
          canvas.setAttribute(
            'aria-label',
            flatLabel82 + renderLabel(' Q y E giran la cámara. R y F cambian la inclinación.'),
          );
          if (!currentP && mag === 1 && data.length === A8.points.length) skyline82();
          else if (mag === 1) {
            yaw82 = 0;
            tilt82 = 38;
          }
          sync82();
        } else {
          floor82.replaceChildren();
          credit82.textContent = modern83 ? 'N ↑ · © OpenGTAMap contributors' : flatCredit82;
          canvas.setAttribute('aria-label', flatLabel82);
        }
        clusters = [];
        selected82 = null;
        hitBoxes82 = [];
        paintSoon();
      },
      'depthMode82',
    );
    perspective82.setAttribute('aria-label', renderLabel('Vista 3D'));
    setState(perspective82, false);
    controls.append(perspective82);
    function recalc82() {
      visible82 = new Set(data);
      visits82 = data.filter((p) => flag8(p).d).length;
      collected82 = data.filter(found81).length;
    }
    function camera82(w = canvas.clientWidth, h = canvas.clientHeight) {
      const r = Math.PI / 180,
        a = yaw82 * r,
        t = tilt82 * r,
        cs = Math.cos(a),
        sn = Math.sin(a),
        ct = Math.cos(t),
        st = Math.sin(t);
      const f = Math.max(h * 1.6, w * 1.04),
        unit = unit8() * (mag < 2 ? 0.74 + 0.26 * (mag - 1) : 1);
      function project(x, y, z = 0) {
        const u = x * cs - y * sn,
          v = x * sn + y * cs,
          den = f - v * st - z * ct;
        if (den <= f * 0.045) return [1e6, 1e6];
        const k = f / den;
        return [w / 2 + u * k, h / 2 + (v * ct - z * st) * k];
      }
      function pin(p, z = 0) {
        return project((p[2] - cx) * unit, (cy - p[3]) * unit, z);
      }
      function offset(x, y) {
        const v = (f * y) / (f * ct + y * st),
          u = x * (1 - (v * st) / f);
        return [(cs * u + sn * v) / unit, (sn * u - cs * v) / unit];
      }
      return { w, h, f, unit, st, ct, sn, cs, project, pin, offset };
    }
    function zoom82(factor, x, y) {
      const [dx, dy] = camera82().offset(x, y);
      mag = clamp(mag * factor, 1, maxZoom());
      const [tx, ty] = camera82().offset(x, y);
      cx += dx - tx;
      cy += dy - ty;
      clip8();
      paintSoon();
    }
    function drag82(at, prev, turn) {
      if (turn && at.length === 2) {
        yaw82 = wrap82(yaw82 + (at[0] - prev[0]) * 0.5);
        tilt82 = clamp(tilt82 - (at[1] - prev[1]) * 0.24, 20, 62);
        sync82();
        paintSoon();
        return;
      }
      const r = canvas.getBoundingClientRect(),
        cam = camera82(),
        x = at[0] - r.left - r.width / 2,
        y = at[1] - r.top - r.height / 2;
      const a = cam.offset(prev[0] - r.left - r.width / 2, prev[1] - r.top - r.height / 2),
        b = cam.offset(x, y);
      cx += a[0] - b[0];
      cy += a[1] - b[1];
      clip8();
      if (at.length > 2 && prev[2] > 3) zoom82(at[2] / prev[2], x, y);
      paintSoon();
    }
    function key82(e) {
      const key = e.key.toLowerCase(),
        move = { arrowup: [0, -70], arrowdown: [0, 70], arrowleft: [-70, 0], arrowright: [70, 0] }[key];
      if (e.altKey || e.metaKey || e.ctrlKey) return false;
      if (move) {
        const [x, y] = camera82().offset(...move);
        cx += x;
        cy += y;
        clip8();
      } else if (key === 'q' || key === 'e') yaw82 = wrap82(yaw82 + (key === 'q' ? -10 : 10));
      else if (key === 'r' || key === 'f') tilt82 = clamp(tilt82 + (key === 'r' ? 4 : -4), 20, 62);
      else return false;
      e.preventDefault();
      sync82();
      paintSoon();
      return true;
    }
    // Match the canvas camera with a CSS perspective projection. Cull the four-level
    // pyramid against the inverse viewport. No image or network dependency is added.
    function ground82(cam) {
      const { w, h, unit, f, offset } = cam;
      floor82.style.transform =
        'perspective(' + f + 'px) rotateX(' + tilt82 + 'deg) rotateZ(' + yaw82 + 'deg)';
      const box = [
        offset(-w / 2, -h / 2),
        offset(w / 2, -h / 2),
        offset(w / 2, h / 2),
        offset(-w / 2, h / 2),
      ];
      const xs = box.map((a) => a[0] + cx),
        ys = box.map((a) => a[1] + cy);
      const material = new Set();
      for (const z of [2, 3, 4, 5]) {
        if ((z === 3 && mag <= 3.2) || (z === 4 && mag <= 7) || (z === 5 && mag <= 14)) break;
        const side = 8192 / (1 << z);
        const minX = Math.max(0, Math.floor((Math.min(...xs) + 16384) / side)),
          maxX = Math.floor((Math.max(...xs) + 16384) / side);
        const minY = Math.max(0, Math.floor((16384 - Math.max(...ys)) / side)),
          maxY = Math.floor((16384 - Math.min(...ys)) / side);
        for (let row = minY; row <= maxY; row++)
          for (let col = minX; col <= maxX; col++) {
            const key = [z, row, col].join(','),
              raw = A8.tiles[key];
            if (!raw) continue;
            let img = tiles.get(key);
            if (!img) {
              img = new Image();
              tiles.set(key, img);
              img.onload = paintSoon;
              img.src = 'data:image/jpeg;base64,' + raw;
            }
            img.lastFrame = frame;
            material.add(img);
            const sidePx = side * unit + 0.75 + 'px';
            img.alt = '';
            img.draggable = false;
            img.style.cssText =
              'left:' +
              (col * side - 16384 - cx) * unit +
              'px;top:' +
              (cy - 16384 + row * side) * unit +
              'px;width:' +
              sidePx +
              ';height:' +
              sidePx +
              ';z-index:' +
              z;
            if (img.parentNode !== floor82) floor82.append(img);
          }
      }
      for (const img of [...floor82.children]) if (!material.has(img)) img.remove();
      for (const [key, img] of tiles) if (img.lastFrame < frame - 1 && tiles.size > 78) tiles.delete(key);
    }
    // Profile classes communicate function, never measured height. Exclude road,
    // water, mountain and district labels from architectural geometry.
    function shapes82() {
      if (structures82) return structures82;
      const set = new Map();
      for (const p of A8.points) {
        const k = p[1],
          n = p[4],
          isBuilding = k.startsWith('landmark-');
        let profile;
        if (
          isBuilding &&
          /\b(?:towers?|skyscraper|high[- ]?rise|condominiums?|financial cent(?:er|re))\b/i.test(n)
        )
          profile = 4;
        else if (isBuilding && /\b(?:hotels?|resort|residences|apartments|plaza|casino)\b/i.test(n))
          profile = 3;
        else if (['public-services', 'banks', 'parking-garages', 'train-stations'].includes(k)) profile = 2;
        else if (
          isBuilding &&
          /\b(?:buildings?|hospital|mall|office|theat(?:er|re)|cinema|museum|church|palace|warehouse|stadium|school|cathedral|library|university|motel|factory|garage)\b/i.test(
            n,
          )
        )
          profile = 1;
        else continue;
        const key = p[2] + '/' + p[3];
        if (!set.has(key) || set.get(key).profile < profile) set.set(key, { p, profile });
      }
      structures82 = Array.from(set.values());
      return structures82;
    }
    function volumes82(c, cam) {
      const { unit, project, w, h, sn, cs } = cam,
        prisms = [];
      const config = [
        null,
        [10, 8, 21, '#77aeb7', '#427a91', '#d0e3dc'],
        [15, 11, 40, '#d2a884', '#955f58', '#ffe2ae'],
        [16, 11, 67, '#e2af98', '#9e6673', '#ffdbc2'],
        [13, 12, 98, '#54bbc5', '#28617e', '#b8fff0'],
      ];
      hitBoxes82 = [];
      if (!layer82 || streets || mag < 3.3) return;
      for (const { p, profile } of shapes82()) {
        if (mag < 8 && profile < 3) continue;
        const dx = (p[2] - cx) * unit,
          dy = (cy - p[3]) * unit;
        if (Math.abs(dx) > 4 * (w + h) || Math.abs(dy) > 4 * (w + h)) continue;
        const [x, y] = project(dx, dy);
        if (x < -60 || x > w + 60 || y < -30 || y > h + 132) continue;
        const [sx, sy, height, front, side, roof] = config[profile];
        const u = Math.min(unit, 1.45),
          a = sx * u,
          b = sy * u,
          z = height * u;
        const corners = [
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ];
        const base = corners.map(([u, v]) => project(dx + u, dy + v));
        const top = corners.map(([u, v]) => project(dx + u, dy + v, z));
        const shadow = corners.map(([u, v]) => project(dx + u - z * 0.26, dy + v + z * 0.19));
        const distance = dx * sn + dy * cs;
        prisms.push({ base, top, shadow, front, side, roof, p, profile, distance, dx, dy, z, x, y });
      }
      function face(path, fill, line) {
        c.beginPath();
        for (const [x, y] of path) c.lineTo(x, y);
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        if (line) {
          c.strokeStyle = line;
          c.lineWidth = 0.7;
          c.stroke();
        }
      }
      prisms.sort((a, b) => a.distance - b.distance);
      c.save();
      for (const block of prisms) face(block.shadow, 'rgba(9,39,57,.23)');
      for (const box of prisms) {
        const { p, profile, base, top, front, side, roof, dx, dy, z } = box;
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4,
            l = base[i],
            r = base[j],
            a = top[i],
            b = top[j];
          if ((r[0] - l[0]) * (a[1] - l[1]) - (r[1] - l[1]) * (a[0] - l[0]) <= 0) continue;
          const fac = [l, r, b, a];
          face(fac, i % 2 ? side : front, '#123b5099');
          const bands = Math.min(10, Math.floor(Math.abs(l[1] - a[1]) / 10));
          if (bands > 1 && Math.abs(l[0] - r[0]) > 4) {
            c.strokeStyle = i % 2 ? '#d6faff57' : '#153e5e6e';
            c.lineWidth = 1.3;
            c.beginPath();
            for (let k = 1; k < bands; k++) {
              const f = k / bands;
              c.moveTo(l[0] + (a[0] - l[0]) * f, l[1] + (a[1] - l[1]) * f);
              c.lineTo(r[0] + (b[0] - r[0]) * f, r[1] + (b[1] - r[1]) * f);
            }
            c.stroke();
          }
        }
        face(top, roof, '#18485e99');
        if (profile >= 3 && z > 24) {
          const [x, y] = project(dx, dy, z);
          face(
            top.map(([u, v]) => [x + (u - x) * 0.57, y + (v - y) * 0.57]),
            profile === 4 ? '#509ba8' : '#c7826b',
          );
          c.strokeStyle = '#f5ffffab';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(...top[2]);
          c.lineTo(...top[3]);
          c.stroke();
        }
        if (visible82.has(p)) {
          const [x, y] = project(dx, dy, z);
          hitBoxes82.push({
            p,
            x,
            y,
            u: box.x,
            v: box.y,
            r: Math.max(6, Math.abs(top[2][0] - top[0][0]) * 0.36),
          });
        }
      }
      c.restore();
    }
    function pick82(x, y) {
      if (selected82 && Math.hypot(x - selected82.x, y - selected82.y) < 21) {
        choose8(selected82.p);
        return true;
      }
      if (clusters.some((b) => Math.hypot(b.x - x, b.y - y) <= 25)) return false;
      for (let i = hitBoxes82.length - 1; i >= 0; i--) {
        const b = hitBoxes82[i],
          u = b.u - b.x,
          v = b.v - b.y,
          t = clamp(((x - b.x) * u + (y - b.y) * v) / (u * u + v * v || 1), 0, 1);
        if (Math.hypot(b.x + t * u - x, b.y + t * v - y) < b.r) {
          choose8(b.p);
          return true;
        }
      }
      return false;
    }
    function paint82(c, w, h, badge) {
      const cam = camera82(w, h),
        { unit, pin } = cam;
      const live9 =
        modern83 &&
        world9(media, w, h, { cx, cy, unit, yaw: yaw82, tilt: tilt82, blocks: layer82 }, paintSoon);
      if (live9) names9(c, w, h, cx, cy, unit, cam.project);
      else if (modern83) land83(c, w, h, cx, cy, unit, cam, layer82 && !streets, streets);
      else {
        if (view9.owner === media && view9.canvas) view9.canvas.remove();
        ground82(cam);
      }
      if (!live9) {
        const fog = c.createLinearGradient(0, 0, 0, h);
        fog.addColorStop(0, 'rgba(37,78,104,.51)');
        fog.addColorStop(0.45, 'rgba(18,49,69,.21)');
        fog.addColorStop(1, 'rgba(20,55,68,.08)');
        c.fillStyle = fog;
        c.fillRect(0, 0, w, h);
      }
      const deg = (Math.atan2(cam.sn, cam.cs * cam.ct) * 180) / Math.PI;
      if (!credit82.querySelector('.needle82'))
        credit82.replaceChildren(
          'N ',
          el('span', 'needle82', '↑'),
          modern83 ? ' · © OpenGTAMap contributors' : ' · YANIS 18 / GTADB',
        );
      credit82.querySelector('.needle82').style.transform = 'rotate(' + deg + 'deg)';
      const step = [10, 25, 50, 100, 250, 500, 1000, 2000, 5000].find((n) => n * unit >= 43) || 5000;
      scale.style.width = 'auto';
      scale.textContent = '≈ ' + metres8(step) + ' · ' + mag.toFixed(1) + '×';
      const blocks = new Map(),
        s = mag > 58 ? 54 : mag > 16 ? 76 : mag > 6 ? 81 : 67;
      let onScreen = 0;
      for (const p of data) {
        const [x, y] = pin(p);
        if (x < 0 || x > w || y < 0 || y > h) continue;
        onScreen++;
        if (streets) continue;
        const key = Math.floor(x / s) * 4096 + Math.floor(y / s);
        let q = blocks.get(key);
        if (!q) {
          q = { items: [], sx: 0, sy: 0, u: 0, v: 0 };
          blocks.set(key, q);
        }
        q.sx += x;
        q.sy += y;
        q.u += p[2];
        q.v += p[3];
        q.items.push(p);
      }
      clusters = [];
      selected82 = null;
      function anchor(q) {
        const n = q.items.length;
        q.worldX = q.u / n;
        q.worldY = q.v / n;
        q.x = clamp(q.sx / n, 20, w - 20);
        q.y = clamp(q.sy / n - 21, 21, h - 43);
      }
      for (const q of blocks.values()) {
        anchor(q);
        const match = clusters.find((b) => Math.hypot(q.x - b.x, q.y - b.y) < 39);
        if (match) {
          match.sx += q.sx;
          match.sy += q.sy;
          match.u += q.u;
          match.v += q.v;
          match.items.push(...q.items);
          anchor(match);
        } else clusters.push(q);
      }
      if (!streets) {
        const route = Object.keys(memory.extras8)
          .filter((k) => k.startsWith('map') && memory.extras8[k].value.r)
          .map((k) => map8by.get(k.slice(3)))
          .filter(Boolean)
          .sort((a, b) => routeTime8(a).localeCompare(routeTime8(b)));
        if (route.length > 1) {
          c.save();
          c.beginPath();
          let previous = false;
          for (const p of route) {
            const [x, y] = pin(p);
            if (x === 1e6 || y === 1e6) {
              previous = false;
              continue;
            }
            if (previous) c.lineTo(x, y);
            else c.moveTo(x, y);
            previous = true;
          }
          c.lineWidth = 5;
          c.strokeStyle = '#13354b';
          c.stroke();
          c.setLineDash([9, 4]);
          c.lineWidth = 3;
          c.strokeStyle = '#ffe495';
          c.stroke();
          c.restore();
        }
      }
      if (modern83) hitBoxes82 = [];
      else volumes82(c, cam);
      function stem(p, x, y, a, b, n, selected, items) {
        c.save();
        c.strokeStyle = '#082335';
        c.lineWidth = selected ? 5 : 3;
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(x, y);
        c.stroke();
        c.strokeStyle = selected ? '#ff967d' : '#cff8e5';
        c.lineWidth = selected ? 2.5 : 1.4;
        c.stroke();
        c.beginPath();
        c.arc(a, b, selected ? 4 : 2.6, 0, Math.PI * 2);
        c.fillStyle = selected ? '#ffb783' : '#fff9dd';
        c.fill();
        c.strokeStyle = '#0a2c42';
        c.lineWidth = 1.3;
        c.stroke();
        c.restore();
        badge(p, x, y, n, selected, items);
      }
      if (!streets) {
        for (const q of clusters) {
          const n = q.items.length;
          if (n === 1 && q.items[0] === currentP) continue;
          stem(q.items[0], q.x, q.y, q.sx / n, q.sy / n, n, false, q.items);
        }
        if (currentP) {
          const [a, b] = pin(currentP);
          if (a >= 0 && a <= w && b >= 0 && b <= h) {
            const x = clamp(a, 25, w - 25),
              y = clamp(b - 43, 26, h - 45);
            stem(currentP, x, y, a, b, 1, true);
            selected82 = { p: currentP, x, y };
          }
        }
      }
      plates9draw(c);
      const quantity = (n, word) => {
        if (!english) return number(n) + ' ' + word + (n === 1 ? '' : 's');
        const label = { punto: n === 1 ? 'location' : 'locations', visitado: 'visited', conseguido: 'collected' };
        return number(n) + ' ' + label[word];
      };
      count.textContent =
        quantity(data.length, 'punto') +
        ' · ' +
        number(onScreen) +
        renderLabel(' a la vista · ') +
        quantity(visits82, 'visitado') +
        ' · ' +
        quantity(collected82, 'conseguido') +
        (currentP && !visible82.has(currentP) ? renderLabel(' · Selección fuera del filtro') : '');
    }

    function fit8() {
      cx = -3740;
      cy = 700;
      mag = 1;
      if (mode.value === 'near' && data.length > 3) {
        const q = (k, f) => {
            const v = data.map((p) => p[k]).sort((a, b) => a - b);
            return v[Math.floor((v.length - 1) * f)];
          },
          a = q(2, 0.04),
          b = q(2, 0.96),
          d = q(3, 0.04),
          e = q(3, 0.96);
        cx = (a + b) / 2;
        cy = (d + e) / 2;
        mag = clamp(Math.min(15040 / ((b - a) * 1.3), 20480 / ((e - d) * 1.3)), 1, 18);
      }
      if (depth82) {
        yaw82 = 0;
        tilt82 = 38;
        sync82();
      }
    }
    function zoom8(factor, x = 0, y = 0) {
      if (depth82) {
        zoom82(factor, x, y);
        return;
      }
      const u = unit8();
      mag = clamp(mag * factor, 1, maxZoom());
      cx += x / u - x / unit8();
      cy -= y / u - y / unit8();
      clip8();
      paintSoon();
    }
    function paintSoon() {
      if (paintId || !canvas.isConnected) return;
      paintId = requestAnimationFrame(() => {
        paintId = 0;
        if (canvas.isConnected) paint8();
      });
    }
    function tile8(ctx, z, w, h) {
      const side = 8192 / (1 << z),
        unit = unit8(),
        size = side * unit;
      const minx = Math.floor((cx - w / (2 * unit) + 16384) / side),
        maxx = Math.floor((cx + w / (2 * unit) + 16384) / side);
      const miny = Math.floor((16384 - cy - h / (2 * unit)) / side),
        maxy = Math.floor((16384 - cy + h / (2 * unit)) / side);
      for (let row = Math.max(0, miny); row <= maxy; row++)
        for (let col = Math.max(0, minx); col <= maxx; col++) {
          const key = [z, row, col].join(','),
            raw = A8.tiles[key];
          if (!raw) continue;
          const [x, y] = pos8(col * side - 16384, 16384 - row * side);
          let img = tiles.get(key);
          if (!img) {
            img = new Image();
            tiles.set(key, img);
            img.onload = paintSoon;
            img.src = 'data:image/jpeg;base64,' + raw;
          }
          img.lastFrame = frame;
          if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, x, y, size + 0.65, size + 0.65);
        }
    }
    // Rendering waits for the requested map, but the reader is usable immediately.
    let inView = !inline || !('IntersectionObserver' in window);
    let pendingLayer = '',
      failedLayer = '';
    if (!inView) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView) paintSoon();
        },
        { rootMargin: '220px' },
      );
      observer.observe(canvas);
    }
    const layerMessage = el('p', 'layer-message');
    layerMessage.setAttribute('role', 'status');
    layerMessage.hidden = true;
    deck.prepend(layerMessage);
    function layerReady() {
      const file = modern83 ? 'data/open-map.js' : 'data/classic.js';
      if (modern83 ? window.OGM83 : A8.tiles) {
        layerMessage.hidden = true;
        return true;
      }
      if (pendingLayer === file || failedLayer === file) return false;
      pendingLayer = file;
      layerMessage.hidden = false;
      layerMessage.textContent = english ? 'Loading the map…' : 'Cargando el mapa…';
      if (!layerRequests.has(file)) layerRequests.set(file, script9(file));
      layerRequests
        .get(file)
        .then(() => {
          if (pendingLayer === file) {
            pendingLayer = '';
            paintSoon();
          }
        })
        .catch(() => {
          layerRequests.delete(file);
          if (pendingLayer !== file) return;
          pendingLayer = '';
          failedLayer = file;
          layerMessage.textContent = english ? 'The map could not load. ' : 'No se pudo cargar el mapa. ';
          layerMessage.append(
            button(english ? 'Retry' : 'Reintentar', () => {
              failedLayer = '';
              paintSoon();
            }),
          );
        });
      return false;
    }
    function paint8() {
      if (!inView || !layerReady()) return;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (w < 5 || h < 5) return;
      const dp = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.floor(w * dp);
      canvas.height = Math.floor(h * dp);
      const c = canvas.getContext('2d');
      c.scale(dp, dp);
      frame++;
      if (depth82) {
        paint82(c, w, h, badge);
        return;
      }
      if (modern83) {
        if (world9(media, w, h, { cx, cy, unit: unit8(), yaw: 0, tilt: 0, blocks: true }, paintSoon))
          names9(c, w, h, cx, cy, unit8(), (x, y) => [x + w / 2, y + h / 2]);
        else land83(c, w, h, cx, cy, unit8(), null, false, true);
      } else {
        if (view9.owner === media && view9.canvas) view9.canvas.remove();
        c.fillStyle = '#2c65a0';
        c.fillRect(0, 0, w, h);
        const [start, top] = pos8(-11264, 11264),
          [end, bot] = pos8(3776, -9216);
        c.save();
        c.beginPath();
        c.rect(start, top, end - start, bot - top);
        c.clip();
        tile8(c, 2, w, h);
        if (mag > 3.2) tile8(c, 3, w, h);
        if (mag > 7) tile8(c, 4, w, h);
        if (mag > 14) tile8(c, 5, w, h);
        c.restore();
        for (const [key, img] of tiles) if (img.lastFrame < frame - 1 && tiles.size > 78) tiles.delete(key);
        c.fillStyle = 'rgba(0,23,39,.19)';
        c.fillRect(0, 0, w, h);
      }
      const step = [10, 25, 50, 100, 250, 500, 1000, 2000, 5000].find((x) => x * unit8() >= 43) || 5000;
      scale.textContent = metres8(step) + ' · ' + mag.toFixed(1) + '×';
      scale.style.width = Math.max(88, step * unit8() + 18) + 'px';
      const bins = new Map(),
        spacing = mag > 40 ? 33 : mag > 10 ? 41 : mag < 2 ? 66 : 52;
      for (const p of data) {
        const [x, y] = pos8(p[2], p[3]);
        if (x < 0 || y < 0 || x > w || y > h) continue;
        const code = Math.floor(x / spacing) + '/' + Math.floor(y / spacing);
        if (!bins.has(code)) bins.set(code, { x: 0, y: 0, items: [] });
        const b = bins.get(code);
        b.x += x;
        b.y += y;
        b.items.push(p);
      }
      clusters = [];
      for (const q of bins.values()) {
        const n = q.items.length,
          x = q.x / n,
          y = q.y / n;
        const prev = clusters.find((item) => Math.hypot(item.x - x, item.y - y) < (mag <= 2 ? 42 : 31));
        if (!prev) clusters.push({ ...q, x, y });
        else {
          const m = prev.items.length;
          prev.x = (prev.x * m + q.x) / (n + m);
          prev.y = (prev.y * m + q.y) / (n + m);
          prev.items.push(...q.items);
        }
      }
      const route = Object.keys(memory.extras8)
        .filter((k) => k.startsWith('map') && memory.extras8[k].value.r)
        .map((k) => map8by.get(k.slice(3)))
        .filter(Boolean)
        .sort((a, b) => routeTime8(a).localeCompare(routeTime8(b)));
      if (!streets && route.length >= 2) {
        c.beginPath();
        route.forEach((p, i) => {
          const [x, y] = pos8(p[2], p[3]);
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        });
        c.strokeStyle = '#0b263a';
        c.lineWidth = 5;
        c.stroke();
        c.strokeStyle = '#ffe29a';
        c.lineWidth = 3;
        c.setLineDash([7, 4]);
        c.stroke();
        c.setLineDash([]);
      }
      function badge(p, x, y, n, highlight, items) {
        if (mark9(c, p, x, y, n, highlight, mag, items)) return;
        const done = found81(p),
          r = highlight ? 18 : n > 99 ? 18 : 14;
        if (n > 1 && modern83) {
          const tone = hue8(p);
          c.save();
          c.translate(x, y);
          c.fillStyle = '#0a2434';
          c.shadowColor = '#071621bd';
          c.shadowBlur = 6;
          c.beginPath();
          c.arc(0, 0, r, 0, Math.PI * 2);
          c.fill();
          c.shadowBlur = 0;
          c.lineWidth = 2;
          c.strokeStyle = tone;
          c.stroke();
          c.fillStyle = '#fffbed';
          c.font = 'bold 11px system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(n), 0, 0);
          if (mag > 2 && n < 100) {
            c.translate(-r * 0.8, -r * 0.77);
            c.fillStyle = tone;
            c.beginPath();
            c.arc(0, 0, 9, 0, Math.PI * 2);
            c.fill();
            c.scale(0.49, 0.49);
            c.translate(-12, -12);
            c.strokeStyle = '#0b2132';
            c.lineWidth = 2.7;
            c.lineJoin = c.lineCap = 'round';
            c.stroke(icons81[p[1]]);
          }
          c.restore();
          return;
        }
        c.save();
        c.translate(x, y);
        c.fillStyle = n > 1 ? '#0b2538' : hue8(p);
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = highlight ? 4 : 1.6;
        c.strokeStyle = highlight ? '#ed554b' : n > 1 ? '#95ffe0' : '#102436';
        c.stroke();
        if (n > 1) {
          c.font = 'bold 12px system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillStyle = '#fffbed';
          c.fillText(String(n), 0, 0);
        } else {
          const u = r / 17;
          c.scale(u, u);
          c.translate(-12, -12);
          c.lineJoin = c.lineCap = 'round';
          c.lineWidth = 2.1;
          c.strokeStyle = '#102436';
          c.stroke(icons81[p[1]]);
          if (done || flag8(p).d) {
            c.beginPath();
            c.arc(24, 0, 7.5, 0, Math.PI * 2);
            c.fillStyle = done ? '#89ffd6' : '#fff4c8';
            c.fill();
            c.stroke();
            c.beginPath();
            if (done) {
              c.moveTo(20, 0);
              c.lineTo(23, 3);
              c.lineTo(28, -3);
            } else c.arc(24, 0, 1.5, 0, Math.PI * 2);
            c.stroke();
          }
        }
        c.restore();
      }
      if (!streets)
        for (const q of clusters) {
          const n = q.items.length;
          badge(q.items[0], q.x, q.y, n, false, q.items);
        }
      if (!streets && currentP) {
        const [x, y] = pos8(currentP[2], currentP[3]);
        badge(currentP, x, y, 1, true);
      }
      plates9draw(c);
      let visited = 0;
      let collected = 0;
      for (const point of data) {
        const flag = flag8(point);
        if (flag.d) visited++;
        if (flag.o) collected++;
      }
      count.textContent =
        number(data.length) +
        (data.length === 1 ? renderLabel(' punto · ') : renderLabel(' puntos · ')) +
        number(clusters.reduce((s, b) => s + b.items.length, 0)) +
        renderLabel(' a la vista · ') +
        number(visited) +
        (visited === 1 ? renderLabel(' visitado · ') : renderLabel(' visitados · ')) +
        number(collected) +
        (collected === 1 ? renderLabel(' conseguido') : renderLabel(' conseguidos')) +
        (currentP && !data.includes(currentP) ? renderLabel(' · Selección fuera del filtro') : '');
    }

    /* Map navigation, accessible list and route builder share the same selection. */
    function listRow(p, appendix = '') {
      const f = flag8(p),
        b = button('', (event) => choose8(p, true, event.detail === 0), 'row8');
      b.dataset.id8 = p[0];
      b.style.setProperty('--ico8', hue8(p));
      const sign = pointIcon9(p);
      const col = el('span', '');
      col.append(
        el('b', '', (f.o ? '✓ ' : f.d ? '◉ ' : '') + (f.s ? '★ ' : '') + pointName8(p)),
        el(
          'small',
          '',
          named8(p) +
            ' · ' +
            p[11] +
            (f.o ? renderLabel(' · Conseguido') : '') +
            (p[5] ? ' · ' + p[5] : '') +
            (p[9] ? renderLabel(' · Foto') : '') +
            appendix,
        ),
      );
      b.append(sign, col);
      return b;
    }
    function list8() {
      listEl.replaceChildren();
      if (!data.length) {
        listEl.append(
          el(
            'p',
            'note',
            renderLabel('Sin coincidencias en esta combinación. Prueba otro grupo o Restablecer.'),
          ),
        );
        return;
      }
      const results = data.slice(0, limit8);
      for (const p of results) listEl.append(listRow(p));
      if (data.length > limit8)
        listEl.append(
          button(renderLabel('Mostrar otros 40'), () => {
            limit8 += 40;
            list8();
          }),
        );
    }
    function filter8(keep = false) {
      const term = fold(search.value),
        key = category.value,
        group = family.value;
      if (!idx8 && term)
        idx8 = A8.points.map((p) =>
          fold(
            [
              p[4],
              p.source,
              OPEN9.s[p[0]] ? '' : OPEN9.d[p[0]],
              p[5],
              ...(G9.r[p[0]] || []).slice(0, 2),
              named8(p),
              p[1],
              p[11],
              p[10],
              shelfSearch8(p),
            ].join(' '),
          ),
        );
      data =
        window.LeonidaBlood?.select(
          A8.points,
          cat,
          featured83,
          highlights83,
          key,
          group,
          mode.value,
          memory.extras8,
          term,
        ) ??
        A8.points.filter((p, i) => {
          if (highlights83 && !featured83.has(p[1])) return false;
          if (
            (key && p[1] !== key) ||
            (group && cat[p[1]][1] !== group) ||
            (term &&
              !term.split(/\s+/).every((t) => idx8[i].includes(t) || fold(flag8(p).n || '').includes(t)))
          )
            return false;
          if (mode.value === '') return true;
          const f = flag8(p);
          return {
            open: !f.d,
            done: f.d,
            got: f.o,
            want: !f.o,
            miss: f.d && !f.o,
            memo: !!f.n?.trim(),
            saved: f.s,
            route: f.r,
            photo: p[9],
            once: once9.has(p[0]),
            near: near9.ids.has(p[0]),
            code: CODE9.has(p[0]),
            enter: enter9.has(p[0]),
            files: p[7] === 'game_files',
          }[mode.value];
        });
      if (mode.value === 'route') data.sort((a, b) => routeTime8(a).localeCompare(routeTime8(b)));
      if (!keep) {
        currentP = null;
        if (!inline) setHash('atlas8');
        result.replaceChildren();
        right.scrollTop = 0;
      }
      recalc82();
      limit8 = 40;
      if (!inline) list8();
      paintSoon();
    }
    function choose8(p, centre = true, focusDetail = false) {
      if (inline) {
        atlas8('', p[0]);
        return;
      }
      currentP = p;
      setHash('punto-' + p[0]);
      result.replaceChildren();
      right.scrollTop = 0;
      if (centre) {
        cx = p[2];
        cy = p[3];
        mag = Math.max(mag, 19);
      }
      const f = flag8(p);
      const title = el('div', 'eyebrow', named8(p) + ' · Ref. ' + p[11]);
      const controls = actions(),
        external = actions(ref8(renderLabel('Mapa en línea'), 'https://gta6help.com/map/?place=' + p[8]));
      function saveMark(field, value, redraw = true) {
        const nextFlag = { ...flag8(p), [field]: value };
        if (field === 'r' && value) nextFlag.routeAt = iso();
        const ok = field === 'o' ? sharedMark82(p, value) : guardarExtra8('map' + p[0], nextFlag);
        if (!ok) {
          result.prepend(
            el('p', 'note', renderLabel('No se guardó el cambio. Haz una copia de tu partida.')),
          );
          return;
        }
        if (redraw) {
          const focusAgain = controls.contains(document.activeElement);
          const top = right.scrollTop;
          filter8(true);
          choose8(p, false);
          right.scrollTop = top;
          if (focusAgain) result.querySelector('[data-mark="' + field + '"]')?.focus({ preventScroll: true });
        }
      }
      for (const [key, on, off] of [
        ['o', renderLabel('✓ Conseguido'), renderLabel('Marcar conseguido')],
        ['d', renderLabel('✓ Visitado'), renderLabel('Marcar visita')],
        ['s', renderLabel('★ Guardado'), renderLabel('☆ Guardar')],
        ['r', renderLabel('Quitar de ruta'), renderLabel('＋ Ruta')],
      ]) {
        const t = button(f[key] ? on : off, () => saveMark(key, !flag8(p)[key]));
        setState(t, !!f[key]);
        t.dataset.mark = key;
        if (key === 'o') t.classList.add('grab81');
        controls.append(t);
      }
      if (p[9])
        external.prepend(ref8(renderLabel('Ver captura'), 'https://gta6help.com/images/map/places/' + p[9]));
      const entry = p[10] || referenceEntries.get(p[0]);
      if (entry) external.append(button(renderLabel('Ficha relacionada'), () => show(entry)));
      const guide = shelfClues.get(shelfBooks.get(p[0])?.zone) || hint8(p[1]);
      const text = el('small', '', source8[p[6]] + ' · ' + provenance8[p[7]] + '.');
      result.append(
        line(pointIcon9(p), title),
        el('h3', '', pointName8(p)),
        el('p', 'sub8', (p[5] ? p[5] + ' · ' : '') + 'X ' + p[2] + '   Y ' + p[3] + ' m'),
        text,
        controls,
      );
      house9(result, p);
      open9(result, p);
      code9(result, p);
      pointU9(result, p);
      if (guide) result.append(el('p', 'sub8', guide));
      for (const v of crossClips8(p[1])) external.append(yt8(v));
      const refs = more8(p[1]);
      if (refs.length) {
        const related = section(renderLabel('Guías y vídeos · ') + refs.length);
        for (const r of refs) related.append(line(ref8(r.title, r.url)));
        external.append(related);
      }
      result.append(external);
      const note = inputField(result, renderLabel('Mi nota para este punto'), f.n || '', 'text', 380);
      note.oninput = () => saveMark('n', note.value, false);
      note.onchange = () => filter8(true);
      if (p[10]) trackPair81(result, p, p[10]);
      if (p[9]) controls.after(gallery82(null, p));
      tie82(result, p);
      const neighbors =
        window.LeonidaBlood?.nearest?.(data, p, flag8, distance8) ??
        data
          .filter((q) => q !== p && !flag8(q).o)
          .sort((a, b) => distance8(p, a) - distance8(p, b));
      if (neighbors.length) {
        const next = neighbors[0];
        result.append(
          button(
            renderLabel('Siguiente pendiente · ') + metres8(distance8(p, next)),
            () => choose8(next),
            'cta',
          ),
        );
        const nearby = section(renderLabel('Cerca · distancia en línea recta'));
        for (const other of neighbors.slice(0, 5))
          nearby.append(listRow(other, ' · ' + metres8(distance8(p, other))));
        result.append(nearby);
      }
      result.append(
        button(renderLabel('Volver a los resultados'), (event) => {
          currentP = null;
          result.replaceChildren();
          setHash('atlas8');
          paintSoon();
          if (event.detail === 0) {
            const target = listEl.querySelector('[data-id8="' + CSS.escape(p[0]) + '"]') ||
              listEl.querySelector('button') || search;
            target.focus({ preventScroll: true });
            target.scrollIntoView({ block: 'center' });
          }
        }),
      );
      paintSoon();
      if (focusDetail) {
        const first = controls.querySelector('button');
        first?.focus({ preventScroll: true });
        first?.scrollIntoView({ block: 'center' });
      } else if (centre && canvas.clientWidth < 620)
        requestAnimationFrame(() => {
          if (canvas.isConnected) media.scrollIntoView({ block: 'start' });
        });
    }
    function hit8(x, y) {
      if (streets) return;
      if (depth82 && pick82(x, y)) return;
      const b = clusters
        .filter((q) => Math.hypot(q.x - x, q.y - y) <= 25)
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!b) return;
      if (b.items.length === 1) return choose8(b.items[0]);
      if (depth82) {
        cx = b.worldX;
        cy = b.worldY;
        clip8();
      } else {
        cx += (b.x - canvas.clientWidth / 2) / unit8();
        cy -= (b.y - canvas.clientHeight / 2) / unit8();
      }
      zoom8(2.5);
      if (inline) {
        if (mag > 135) atlas8('', b.items[0][0]);
        return;
      }
      result.replaceChildren(el('p', 'eyebrow', b.items.length + renderLabel(' puntos en este grupo')));
      const clusterList = el('div', 'clusterList8');
      let shown = 0;
      const next = button(renderLabel('Ver más del grupo'), expand);
      function expand() {
        const end = Math.min(shown + 25, b.items.length);
        for (; shown < end; shown++) clusterList.append(listRow(b.items[shown]));
        next.hidden = shown >= b.items.length;
      }
      expand();
      result.append(clusterList, next);
      right.scrollTop = 0;
    }
    function center8() {
      const a = [...touch.values()];
      if (a.length === 1) return a[0];
      return [
        (a[0][0] + a[1][0]) / 2,
        (a[0][1] + a[1][1]) / 2,
        Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]),
      ];
    }
    let start8 = null;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      touch.set(e.pointerId, [e.clientX, e.clientY]);
      dragged = touch.size > 1;
      start8 = center8();
    };
    canvas.onpointermove = (e) => {
      if (!touch.has(e.pointerId)) return;
      const prev = center8();
      touch.set(e.pointerId, [e.clientX, e.clientY]);
      const at = center8();
      if (!dragged && Math.hypot(at[0] - start8[0], at[1] - start8[1]) < 5) return;
      if (depth82) {
        dragged = true;
        drag82(at, prev, e.shiftKey);
        return;
      }
      dragged = true;
      cx -= (at[0] - prev[0]) / unit8();
      cy += (at[1] - prev[1]) / unit8();
      clip8();
      const r = canvas.getBoundingClientRect();
      if (at.length > 2 && prev[2] > 3)
        zoom8(at[2] / prev[2], at[0] - r.left - r.width / 2, at[1] - r.top - r.height / 2);
      paintSoon();
    };
    canvas.onpointerup = (e) => {
      if (!touch.has(e.pointerId)) return;
      touch.delete(e.pointerId);
      const r = canvas.getBoundingClientRect();
      if (!dragged) hit8(e.clientX - r.left, e.clientY - r.top);
    };
    canvas.onpointercancel = canvas.onlostpointercapture = (e) => touch.delete(e.pointerId);
    canvas.onwheel = (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      zoom8(e.deltaY > 0 ? 0.8 : 1.25, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
    };
    canvas.onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (depth82 && key82(e)) return;
      if (['+', '=', '-'].includes(e.key)) {
        e.preventDefault();
        zoom8(e.key === '-' ? 0.65 : 1.5);
        return;
      }
      const v = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (v) {
        e.preventDefault();
        cx += (v[0] * 70) / unit8();
        cy += (v[1] * 70) / unit8();
        clip8();
        paintSoon();
      }
    };
    search.oninput = () => filter8();
    family.onchange = () => {
      cats('');
      filter8();
    };
    category.onchange = mode.onchange = () => filter8();
    const observer = new ResizeObserver(() => {
      if (!canvas.isConnected) observer.disconnect();
      else paintSoon();
    });
    observer.observe(canvas);
    let picked = currentP;
    const savedView = !inline && !at ? takeMapView() : null;
    if (savedView) {
      search.value = savedView.search;
      // Use the language-independent icon key instead of translated family names.
      family.value = Object.keys(group8).find((key) => group8[key][1] === savedView.group) || '';
      cats(savedView.category);
      mode.value = [...mode.options].some((o) => o.value === savedView.mode) ? savedView.mode : '';
    } else if (picked) {
      family.value = '';
      cats(picked[1]);
    }
    if (!inline) {
      readMapView = () => deck.isConnected && $('detail').open ? {
        search: search.value, group: group8[family.value]?.[1], category: category.value,
        mode: mode.value, streets, modern: modern83, cx, cy, zoom: mag,
        is3d: depth82, yaw: yaw82, pitch: tilt82,
      } : null;
    }
    if (inline) {
      // Share the same camera, marker identities, achievements, 3D and hit tests as the full atlas.
      // Do not render the second list, steal keyboard focus or rewrite a deep link on startup.
      deck.replaceChildren(left);
      deck.className = 'mounted83';
      count.className = 'frontCount83';
      perspective82.className = 'frontDepth83';
      // The visible label changes with the layer. Preserve it as the spoken name, too.
      baseOnly.title = renderLabel('Alternar puntos de portada');
      controls.children[2].title = renderLabel('Encuadrar estado en portada');
      $('best83').onclick = () => chooseStyle83(true);
      $('all83').onclick = () => chooseStyle83(false);
      $('worldHome83').onclick = () => {
        fit8();
        paintSoon();
      };
      $('cityHome83').onclick = city83;
      $('expand83').onclick = () =>
        atlas8('', '', '', false, { cx, cy, mag: unit8(), is3d: depth82, yaw: yaw82, pitch: tilt82 });
      $('detail').addEventListener('close', () => {
        recalc82();
        paintSoon();
      });
    }
    setBase83(savedView?.modern !== false);
    filter8();
    if (picked) choose8(picked);
    if (savedView) {
      if (savedView.streets === true) baseOnly.click();
      at = { ...savedView, mag: savedView.zoom * (basic() || 0.02) };
    }
    if (inline) city83();
    if (at) {
      if (at.is3d) perspective82.click();
      cx = at.cx;
      cy = at.cy;
      mag = clamp(at.mag / (basic() || 0.02), 1, maxZoom());
      if (at.is3d) {
        yaw82 = at.yaw;
        tilt82 = at.pitch;
        sync82();
      }
      paintSoon();
    }
  }

  /* Hand-curated editorial index. All video references resolve only on explicit navigation. */
  const clips8 = [
    ['historia', renderLabel('Historia completa · GTA Series Videos'), 'OlNeESSLbvs'],
    ['m2', renderLabel('Día de pesca · recorrido en español'), '5EnZRsEyUr8'],
    ['c2', renderLabel('Capítulo 2 · recorrido'), '2TuF8-CHF2Y'],
    ['c2', renderLabel('Capítulo 2 · opcionales perdibles'), '7ntQkk94so8'],
    ['c3', renderLabel('Capítulo 3 · historia y perdibles'), 'MfcSb8pM4oQ'],
    ['c4', renderLabel('Capítulo 4 · historia y perdibles'), 'V8Fft1g1KD4'],
    ['c5', renderLabel('Capítulo 5 · cierre y decisiones'), 'TXcI1fhn8rM'],
    ['final', renderLabel('Finales y variaciones · 16 escenas'), 'otimQ4G4KT4'],
    ['easter-eggs', renderLabel('Misiones secretas y easter eggs'), 'RNspX_YmRPc'],
    ['ufo', renderLabel('El encuentro con el OVNI'), 'za9Hw0me1q0'],
    ['cocaine-flamingos', renderLabel('125 flamencos'), 'qfjPGvB05Gc'],
    ['cards', renderLabel('Ruta de las 480 cartas'), 'foFgSKFttuM'],
    ['cards-flamingos', renderLabel('Las 24 cartas de Vice City Flamingos'), '8RzT1n9wcQ4'],
    ['basketball', renderLabel('100 canastas'), 'XWirPIPiDS4'],
    ['stunt-jumps', renderLabel('130 saltos acrobáticos'), 'oqw_OkUlTvE'],
    ['under-the-bridge', renderLabel('202 vuelos bajo puentes'), 'CY8t7eZpnno'],
    ['knife-flights', renderLabel('40 vuelos a cuchillo'), 'WVtMtZd5qZM'],
    ['base-jumps', renderLabel('25 saltos BASE'), 'c2qFV1H1K-4'],
    ['waink-scans', renderLabel('108 ubicaciones de WAiNK'), 'ged07TaMTHg'],
    ['underwater', renderLabel('33 hallazgos submarinos'), 'INfu6ZOGTu0'],
    ['kenton-relics', renderLabel('Los tesoros de Kenton'), 'KvveLVNrzqA'],
    ['drone-races', renderLabel('Contrarreloj de drones'), 'rm4hMPrkiGQ'],
    ['meditations', renderLabel('Lugares de meditación'), 'Q1ueTRIAWYA'],
    ['hidden-packages', renderLabel('Paquetes ocultos'), 'Fc8jUlGaObo'],
    ['luxury-watches', renderLabel('Relojes de lujo'), 'Dy1Br0RFk30'],
    ['retos', renderLabel('Desafíos extremos · español'), 'WWw_yuh_ulI'],
    ['logros', renderLabel('Camino al platino'), '8negiu-Ulwc'],
  ];
  const yt8 = (v) => ref8(v[1], 'https://www.youtube.com/watch?v=' + v[2]);
  const crossClips8 = (k) => clips8.filter((x) => x[0] === k || (k.startsWith('cards-') && x[0] === 'cards'));
  function more8(k) {
    const refs = A8.library.filter((r) => r.category === k || (k.startsWith('cards-') && r.category === 'cards'));
    if (k === 'book-swaps')
      refs.push({
        title: renderLabel('Las siete paradas · MapNinja'),
        url: 'https://www.mapninja.io/grand-theft-auto-vi/guides/book-swap-locations',
      });
    return refs;
  }
  function hint8(k) {
    if (k.startsWith('cards'))
      return renderLabel(
        'Comprueba el nombre y el color del borde. Una carta del mismo personaje en otro acabado es una entrada distinta. Marca la visita al verla en tu álbum.',
      );
    return (
      {
        meditations: renderLabel(
          'Hay 18 meditaciones en 10 lugares. En ocho de ellos puedes sumar una con Jason y otra con Lucía. Para el 100 % necesitas 15.',
        ),
        'cocaine-flamingos': renderLabel(
          'Revisa los dos lados de las vallas y el fondo de los patios. Confirma el avance en pantalla antes de marcarlo. Estos son objetos del mundo y las cartas de los Flamingos van en otra lista.',
        ),
        'knife-flights': renderLabel(
          'Localiza primero la abertura a velocidad de crucero. Haz una pasada de reconocimiento y entra con las alas ya orientadas. Anota desde qué lado te resultó más fácil.',
        ),
        'stunt-jumps': renderLabel(
          'Reconoce la zona de aterrizaje antes del intento. Usa la misma referencia de salida para ajustar la velocidad y confirma el mensaje de salto completado.',
        ),
        'under-the-bridge': renderLabel(
          'Mira la altura libre desde ambos lados. Traza la entrada y localiza una salida antes de bajar. Marca solo cuando el juego confirme el vuelo.',
        ),
        'base-jumps': renderLabel(
          'Revisa la altura del punto de salida y localiza la llegada antes de saltar. Anota en qué planta comienza si el marcador coincide con otros.',
        ),
        basketball: renderLabel(
          'Prueba una distancia corta con el aro de frente. Si fallas, cambia solo la distancia o el tiempo de lanzamiento y registra la canasta cuando confirme el reto.',
        ),
        'waink-scans': renderLabel(
          'Abre el escáner y busca el ángulo que reconoce el objeto. Si ves el lugar pero no funciona, cruza la calle para variar el encuadre.',
        ),
        'easter-eggs': renderLabel(
          'Guarda en otra ranura antes de activar el encuentro. Anota personaje, hora y capítulo para reproducir la escena. Las pistas comunitarias pueden depender de eventos previos.',
        ),
        underwater: renderLabel(
          'Comprueba el equipo de buceo y conserva una referencia de la costa. El punto indica la posición horizontal. La profundidad puede variar.',
        ),
        'drone-races': renderLabel(
          'Haz una primera pasada para memorizar el circuito. Optimiza primero los giros con más penalización y después las rectas.',
        ),
        'kenton-relics': renderLabel(
          'Comprueba el nombre de la colección antes del viaje. Una reliquia y el premio final de su colección pueden corresponder a puntos distintos.',
        ),
        safes: renderLabel(
          'Consulta la imagen si está disponible. Revisa la planta y el interior correctos antes de guardar una visita.',
        ),
        'random-events': renderLabel(
          'Un evento puede depender de la hora, del personaje y de la historia. Guarda una nota si no apareció y vuelve en otra sesión.',
        ),
      }[k] || ''
    );
  }
  function mission8(host, x, r, article) {
    if (x.type === 'propia') return;
    const box = el('div', 'guide8'),
      line8 = actions(),
      p = match8.get(x.id),
      k = A8.kinds[x.type] || '',
      chapter = D.chapters[x.id],
      isMain = x.layer === 'mision' || x.type === 'm-secundaria';
    if (isMain) {
      const todo = article.steps.findIndex((s, i) => !r.checked.includes(i));
      box.append(
        el(
          'p',
          'eyebrow',
          r.checked.length +
            ' / ' +
            article.steps.length +
            objectiveUnit(article.steps.length) +
            '  ·  ' +
            (chapter === 0
              ? renderLabel('Prólogo')
              : chapter
                ? renderLabel('Capítulo ') + chapter
                : renderLabel('Secundaria')),
        ),
      );
      const next = el(
        'p',
        '',
        todo < 0
          ? renderLabel('Objetivos marcados. Revisa las recompensas y el estado de la ficha.')
          : renderLabel('Siguiente · ') + article.steps[todo],
      );
      next.id = 'nextObjective8';
      box.append(next);
      line8.append(button(renderLabel('Recorrido'), () => walk8(chapter == null ? 'side' : 'c' + chapter)));
      if (chapter === 5) line8.append(button(renderLabel('Comparar finales'), () => finales8('finales')));
      const clip = clips8.find((v) => v[0] === x.id) || clips8.find((v) => v[0] === 'c' + chapter);
      if (clip) line8.append(yt8(clip));
      line8.append(yt8(clips8[0]));
      if (x.type === 'm-opcional')
        box.append(
          el(
            'small',
            '',
            renderLabel(
              'Si aparece el reloj de arena, prioriza esta misión antes del siguiente cambio de capítulo.',
            ),
          ),
        );
      if (article.steps.length > 1 && todo >= 0)
        box.append(
          el(
            'small',
            '',
            renderLabel(
              'Al marcar todos los pasos se completa esta ficha. La PS5 conserva su propio guardado.',
            ),
          ),
        );
      const pics = A8.photos?.[x.id] || [];
      if (pics.length) {
        const detail = section(renderLabel('Enlaces individuales · ') + pics.length);
        detail.append(
          el(
            'small',
            '',
            x.id === 'm78'
              ? renderLabel('Segundo pago a Lorena · capturas de GTA BOOM.')
              : renderLabel(
                  'Galería externa de PowerPyx en orden de publicación. Los enlaces abren la imagen en línea.',
                ),
          ),
        );
        const links = actions();
        pics.forEach((url, i) => links.append(ref8(renderLabel('Imagen ') + (i + 1), url)));
        detail.append(links);
        box.append(detail);
      }
    } else if (k) {
      if (p) line8.append(button(renderLabel('Ubicar por nombre'), () => atlas8('', p[0]), 'cta'));
      for (const pin of referencePins.get(x.id) || []) {
        const place = pin[1] === 'book-swaps' ? pin[5] : pin[4];
        line8.append(button(renderLabel('Mapa') + ' · ' + place, () => atlas8('', pin[0]), 'cta'));
      }
      line8.append(
        button(k === 'cards' ? renderLabel('Mapa de cartas') : renderLabel('Mapa de esta categoría'), () =>
          atlas8(k),
        ),
      );
      if (p)
        box.append(
          el(
            'small',
            '',
            renderLabel(
              'Coincidencia única de nombre y categoría. Al completar una de las dos se actualiza su pareja.',
            ),
          ),
        );
      const tip = (x.type === 'intercambio' && shelfClues.get(x.zone)) || hint8(k);
      if (tip) box.append(el('p', '', tip));
      for (const v of crossClips8(k)) line8.append(yt8(v));
      if (x.id.includes('ufo')) line8.append(yt8(clips8.find((v) => v[0] === 'ufo')));
      if (x.id.includes('freddie'))
        line8.append(
          ref8(
            renderLabel('Búnker presidencial · recorrido'),
            'https://www.windowscentral.com/gaming/how-to-start-and-complete-the-gta-6-presidential-bunker-and-brainwashing-secret-mission-to-get-a-permanent-max-focus-boost',
          ),
        );
    }
    if (line8.children.length) box.append(line8);
    const related8 = more8(x.type.startsWith('fauna-') && x.type !== 'fauna-peces' ? 'rare-animals' : k);
    if (related8.length) {
      const rel = section(renderLabel('Lecturas y recursos · ') + related8.length);
      for (const r of related8) rel.append(line(ref8(r.title, r.url)));
      box.append(rel);
    }
    if (p) trackPair81(box, p, x.id);
    if (box.children.length) host.append(box);
  }
  function showAreaTours(requested = '') {
    window.showLeonidaTours({
      english, el, button, link, modal, setHash, zones: D.zones,
      back: () => {
        walk8();
        $('openTours')?.focus();
      },
    }, requested);
  }
  function walk8(start = '') {
    const host = modal(renderLabel('Recorrido · con spoilers'), 'recorrido'),
      panel = el('div', 'walk8'),
      filters = el('div', 'filters8'),
      items = el('div', 'walklist8');
    const books = all.filter(
      (x) => ['mision', 'secreto', 'easter'].includes(x.layer) || x.type === 'm-secundaria',
    );
    const seek = inputField(filters, renderLabel('Buscar escena o misión'), '', 'search', 110);
    seek.placeholder = renderLabel('Nombre, pista, personaje…');
    const stage = pick(
      filters,
      renderLabel('Índice'),
      [
        ['', renderLabel('Todo el recorrido')],
        ['allM', renderLabel('Misiones y preparativos')],
        ['c0', renderLabel('Prólogo')],
        ...[1, 2, 3, 4, 5].map((x) => ['c' + x, renderLabel('Capítulo ') + x]),
        ['side', renderLabel('Secundarias')],
        ['optional', renderLabel('Opcionales')],
        ['secret', renderLabel('Secretos')],
        ['egg', renderLabel('Curiosidades')],
      ],
      start,
    );
    const status = pick(
      filters,
      renderLabel('Mostrar'),
      [
        ['', renderLabel('Todas las fichas')],
        ['pending', renderLabel('Pendientes')],
        ['playing', renderLabel('En curso')],
        ['done', renderLabel('Completadas')],
        ['star', renderLabel('Favoritas')],
        ['branches', renderLabel('Con decisiones')],
        ['work', renderLabel('Empezadas')],
      ],
      '',
    );
    const top = el('div', 'quick8'),
      count = el('p', 'eyebrow'),
      media = section(renderLabel('Vídeos de referencia · ') + clips8.length);
    top.append(
      el(
        'p',
        '',
        renderLabel(
          'Conserva una ranura de guardado por capítulo. Atiende los encargos con reloj de arena y guarda aparte antes de decidir el desenlace. Los números siguen el orden de tu guía e incluyen preparativos y tareas opcionales.',
        ),
      ),
    );
    const guide = actions(
      ref8(renderLabel('Guía por misión'), 'https://www.powerpyx.com/gta-6-full-walkthrough-all-missions/'),
      ref8('GameFAQs · PS5', 'https://gamefaqs.gamespot.com/ps5/375801-grand-theft-auto-vi'),
      ref8(
        renderLabel('Índice de PC Gamer'),
        'https://www.pcgamer.com/games/grand-theft-auto/gta-6-mission-list/',
      ),
      ref8('Rockstar', 'https://www.rockstargames.com/VI/out-now'),
    );
    media.append(
      el(
        'small',
        '',
        renderLabel(
          'Los enlaces llevan a YouTube. Cada canal agrupa las misiones a su manera. Las fichas y el mapa se pueden usar sin conexión.',
        ),
      ),
    );
    for (const clip of clips8) media.append(line(yt8(clip)));
    const bar = el('div', 'short8');
    bar.append(
      button(renderLabel('Ver fotos'), photoRoll83),
      button(renderLabel('Decisiones'), () => log81('choices')),
      button(renderLabel('Por capítulo'), () => log81('missions')),
      button(renderLabel('Mapa de secretos'), () => atlas8('easter-eggs')),
      button(renderLabel('Finales'), () => finales8()),
      button(renderLabel('Objetivo 100 %'), () => finales8('100')),
    );
    const library = section(
      renderLabel('Biblioteca por tema · ') + A8.library.length + renderLabel(' enlaces'),
    );
    for (const entry of A8.library) library.append(line(ref8(entry.title, entry.url)));
    bar.append(
      button(renderLabel('Abrir biblioteca'), () => {
        library.open = true;
        library.scrollIntoView({ block: 'start' });
      }),
    );
    panel.append(top, bar, filters, count, items, media, library, guide);
    host.append(panel);
    const openVideos = button(renderLabel('Ver vídeos'), () => {
      media.open = true;
      media.scrollIntoView({ block: 'center' });
    });
    bar.prepend(openVideos);
    if (window.showLeonidaTours) {
      const tours = button(english ? 'Area videos' : 'Vídeos por zona', () => showAreaTours());
      tours.id = 'openTours';
      bar.prepend(tours);
    }
    let pageSize = 34;
    function paint() {
      items.replaceChildren();
      const list = books.filter((x) => {
        const r = current(x.id),
          mode = stage.value;
        if (mode === 'allM' && x.layer !== 'mision' && x.type !== 'm-secundaria') return false;
        if (mode.startsWith('c') && mode !== 'c' + D.chapters[x.id]) return false;
        if (
          (mode === 'side' && x.type !== 'm-secundaria') ||
          (mode === 'optional' && x.type !== 'm-opcional') ||
          (mode === 'secret' && x.layer !== 'secreto') ||
          (mode === 'egg' && x.layer !== 'easter')
        )
          return false;
        return (
          (!status.value ||
            (status.value === 'pending'
              ? r.status !== 'done'
              : status.value === 'star'
                ? r.favorite
                : status.value === 'branches'
                  ? choices81.has(x.id)
                  : status.value === 'work'
                    ? r.checked.length > 0 && r.status !== 'done'
                    : r.status === status.value)) &&
          fold(seek.value)
            .split(/\s+/)
            .every((q) => x.terms.includes(q))
        );
      });
      const objectiveCount = list.reduce((n, x) => n + (D.details[x.id]?.steps.length || 0), 0);
      count.textContent =
        list.length +
        entryUnit(list.length) +
        ' · ' +
        objectiveCount +
        objectiveUnit(objectiveCount);
      if (!list.length)
        items.append(el('p', 'note', renderLabel('Prueba otra palabra o cambia el filtro de progreso.')));
      for (const x of list.slice(0, pageSize)) {
        const r = current(x.id),
          a = D.details[x.id],
          b = button('', () => show(x.id), 'row8'),
          text = el('span');
        if (stories82[x.id]) b.append(preview83(x));
        b.append(
          el(
            'span',
            'dot8',
            r.status === 'done'
              ? '✓'
              : x.id.startsWith('m')
                ? x.id.slice(1)
                : x.layer === 'easter'
                  ? '?'
                  : '✦',
          ),
          text,
        );
        text.append(
          el('b', '', x.title.replace(/^\d+\.\s*/, '')),
          el(
            'small',
            '',
            x.sub +
              (a?.steps.length ? ' · ' + r.checked.length + '/' + a.steps.length : '') +
              ' · ' +
              statuses[r.status],
          ),
        );
        items.append(b);
      }
      if (pageSize < list.length)
        items.append(
          button(renderLabel('Más fichas'), () => {
            pageSize += 35;
            paint();
          }),
        );
    }
    seek.oninput =
      stage.onchange =
      status.onchange =
        () => {
          pageSize = 34;
          paint();
        };
    paint();
  }

  /* Guide 8 • 2026-12-28 • Local, manual notes. This module shares the guide's IIFE.
   Only stable counters and user selections are saved. Revealing spoilers is transient. */
  function finales8(tab = 'finales') {
    const isList = ['100', 'finales100', 'requisitos'].includes(String(tab));
    const host = modal(
      isList ? renderLabel('Objetivos del 100 %') : renderLabel('Finales de la historia'),
      isList ? 'finales100' : 'finales',
    );
    const node = (tag, cl = '', txt = '') => el(tag, cl ? 'final8' + cl : '', txt);
    const wrap = (cl, ...kids) => {
      const x = node('div', cl);
      x.append(...kids);
      return x;
    };
    const p = (t) => node('p', 'text', t),
      small = (t) => node('p', 'muted', t),
      title = (t) => node('h3', 'title', t),
      tag = (t) => node('p', 'tag', t);
    const btn = (t, fn, cl = 'btn') => button(t, fn, 'final8' + cl);
    const pressed = (b, yes) => {
      b.setAttribute('aria-pressed', String(yes));
      return b;
    };
    const addCard = (...kids) => wrap('card', ...kids);
    const live = () => {
      const s = node('p', 'live');
      s.setAttribute('role', 'status');
      return s;
    };
    const links = {
      endings: [renderLabel('PowerPyx · finales'), 'https://www.powerpyx.com/gta-6-all-endings-guide/'],
      options: [renderLabel('GTA Boom · decisiones'), 'https://www.gtaboom.com/gta-6-endings-guide-f0c7'],
      prep: [
        renderLabel('GTA Boom · partida de PS5'),
        'https://www.gtaboom.com/how-to-set-up-the-best-gta-6-ending-before-protective-custody-e3d8',
      ],
      profiles: [
        renderLabel('PowerPyx · perfil'),
        'https://www.powerpyx.com/gta-6-criminal-profile-explained/',
      ],
      risk: [
        renderLabel('GamesRadar+ · consecuencias'),
        'https://www.gamesradar.com/games/grand-theft-auto/gta-6-criminal-profiles/',
      ],
      checklist: [
        renderLabel('PowerPyx · requisitos'),
        'https://www.powerpyx.com/gta-6-100-completion-checklist-guide/',
      ],
      compare: [renderLabel('GTA Addict · cotejo'), 'https://gtaaddict.com/gta-6/100-percent/'],
      movie: ['GTA Series Videos · PS5', 'https://www.youtube.com/watch?v=otimQ4G4KT4'],
    };
    function ref(label, url) {
      const a = node('a', 'ref', label + ' ↗');
      a.href = url;
      a.referrerPolicy = 'no-referrer';
      a.rel = 'noopener noreferrer';
      return a;
    }
    const refs = (...ids) => wrap('sources', ...ids.map((id) => ref(...links[id])));
    const video = (label, time) =>
      ref(
        label + ' · ' + time,
        links.movie[1] + '&t=' + time.split(':').reduce((n, s) => 60 * n + Number(s), 0) + 's',
      );
    const main = wrap('main'),
      body = wrap('body');
    const top = wrap(
      'tabs',
      pressed(
        btn(renderLabel('Finales'), () => finales8()),
        !isList,
      ),
      pressed(
        btn(renderLabel('100 % del juego'), () => finales8('100')),
        isList,
      ),
    );
    main.append(top, body);
    host.append(main);
    const notice = live();
    function save(key, value) {
      try {
        if (guardarExtra8(key, value) === false) throw Error();
        notice.textContent = '';
        return true;
      } catch {
        notice.textContent = renderLabel(
          'No se pudo guardar. Revisa el espacio disponible y vuelve a intentarlo.',
        );
        return false;
      }
    }
    function disclosure(label, ...children) {
      const d = node('details', 'details');
      d.append(node('summary', 'summary', label), ...children);
      return d;
    }
    function banner(over, heading, copy) {
      return wrap('hero', tag(over), title(heading), p(copy));
    }
    function gate() {
      body.replaceChildren(
        banner(
          renderLabel('PS5  /  Capítulo 5'),
          renderLabel('¿Quieres conocer los finales?'),
          renderLabel(
            'La siguiente sección revela decisiones, escenas y destinos de los protagonistas. Puedes comprobar el 100 % sin descubrirlos.',
          ),
        ),
        btn(renderLabel('Mostrar decisiones y spoilers'), story, 'primary'),
        small(renderLabel('Las marcas son tuyas. La guía no lee la consola ni modifica las partidas.')),
      );
    }
    function story() {
      const seen = {};
      const steps = [
        [
          'guardado',
          renderLabel('Reserva dos ranuras'),
          renderLabel(
            'Guarda antes de Unfinished Business. Conserva otra copia justo antes de firmar con Abe en Protective Custody. Repetir las últimas misiones no arregla una preparación anterior.',
          ),
        ],
        [
          'efectivo',
          renderLabel('Protege el efectivo'),
          renderLabel(
            'Antes de Unfinished Business, ingresa en el banco el efectivo que lleven encima. Comprueba los dos personajes.',
          ),
        ],
        [
          'rel',
          renderLabel('Relación en Hot Together · 4/4'),
          renderLabel(
            'Mantén derecha en la cruceta para ver el corazón. Completa actividades en pareja, responde llamadas y mensajes y concierta citas. Es el objetivo prudente, no un mínimo demostrado.',
          ),
        ],
        [
          'perfilJ',
          renderLabel('Jason en Professional'),
          renderLabel('Abre la pausa, entra en Jason & Lucia y revisa las estadísticas de Jason.'),
        ],
        [
          'perfilL',
          renderLabel('Lucía en Professional'),
          renderLabel(
            'Comprueba el perfil de Lucía por separado. La conducta de uno no certifica el perfil del otro.',
          ),
        ],
        [
          'ahorro',
          renderLabel('BuckMe · Family Savings de $2.000.000'),
          renderLabel(
            'Mira el saldo familiar en BuckMe. El dinero de Checking no cuenta. Las transferencias a la cuenta familiar son de ida, así que reserva primero los honorarios.',
          ),
        ],
        [
          'abe',
          renderLabel('Honorarios de Abe cubiertos'),
          renderLabel(
            'Deja $150.000 en Checking para Pay Abe’s Fee y confirma el pago a Lucretia Law Group. Si partes de cero en ambas cuentas, presupuesta $2.150.000 para los dos objetivos.',
          ),
        ],
      ];
      const meter = live(),
        prep = addCard(
          tag(renderLabel('01  /  Preparación')),
          title(renderLabel('Antes de firmar con Abe')),
          meter,
        );
      const has = (k) =>
        leerExtra8('finalRuta' + k, !!(D.legacyFinal[k] && memory.book['legacy-' + k]?.checked)) === true;
      function summary() {
        const gaps = steps.filter(([k]) => !has(k));
        meter.textContent =
          7 -
          gaps.length +
          renderLabel(' de 7 revisiones marcadas. ') +
          (gaps.length
            ? renderLabel('Siguiente pendiente · ') + gaps[0][1]
            : renderLabel('Preparación anotada. Comprueba los avisos en pantalla.'));
      }
      for (const [id, name, text] of steps) {
        const box = node('input', 'check');
        box.type = 'checkbox';
        box.checked = has(id);
        box.onchange = () => {
          if (!save('finalRuta' + id, box.checked)) box.checked = has(id);
          summary();
        };
        const label = node('label', 'label');
        label.append(box, wrap('line', node('strong', 'name', name), small(text)));
        prep.append(label);
      }
      summary();
      prep.append(
        small(
          renderLabel(
            'Las marcas previas del cuaderno aparecen como punto de partida. Confirma cada detalle en tu partida. Aquí se guardan por separado.',
          ),
        ),
        refs('prep', 'endings'),
      );
      const tip = disclosure(
        renderLabel('Cómo conservar o recuperar Professional'),
        p(
          renderLabel(
            'El perfil criminal refleja la conducta de cada personaje. Perder las estrellas de búsqueda no lo reinicia. Consulta ambos en el menú de pausa después de cada trabajo.',
          ),
        ),
        p(
          renderLabel(
            'Para mantenerlo, evita herir a civiles y animales, no remates a enemigos caídos y aprovecha el sigilo, el diálogo y las reducciones no letales. Ante la calavera agrietada, detente y revisa tu perfil.',
          ),
        ),
        p(
          renderLabel(
            'Si ves Hardened, Violent o Psycho, encadena encargos limpios con ese personaje y vuelve a mirar sus estadísticas. No hay una cantidad garantizada. Con Irredeemable, recupera una partida anterior si quieres cambiar esa trayectoria.',
          ),
        ),
        refs('profiles', 'risk', 'prep'),
      );
      const picks = addCard(
        tag(renderLabel('02  /  En el mando')),
        title(renderLabel('La ruta del reencuentro')),
        p(
          renderLabel(
            'Sigue esta secuencia cuando se muestre cada opción. No pulses dos veces seguidas por anticipado.',
          ),
        ),
      );
      for (const [key, where, how] of [
        [
          'R2',
          renderLabel('Camión · Protective Custody'),
          renderLabel(
            'Cuando Méndez se rinda, elige Shoot para rechazar el trato. Si ya discutieron sobre separarse, la torre podría sustituir el recorrido al puente.',
          ),
        ],
        [
          '△',
          renderLabel('Puente · The End of the Road'),
          renderLabel('En el bloqueo, elige Swim For It. Espera mientras hablan.'),
        ],
        [
          '△',
          renderLabel('Segundo aviso · Exit'),
          renderLabel(
            'Pulsa otra vez al aparecer Exit, antes de que venza. Deben salir con las manos arriba. En la barandilla deja que continúe la escena.',
          ),
        ],
      ])
        picks.append(
          wrap('step', node('b', 'pad', key), wrap('line', node('strong', 'name', where), p(how))),
        );
      picks.append(
        small(
          renderLabel(
            'Si Jason pide que no saquen armas, vas por la salida pacífica. Deja correr los créditos para comprobar el epílogo.',
          ),
        ),
        refs('prep', 'options'),
      );
      // IDs identify narrative outcomes. Several chapter numbers share a scene in the source video.
      const cards = [
        [
          'familia',
          renderLabel('Puente'),
          renderLabel('Se reúnen los tres'),
          renderLabel(
            'Con el vínculo alto, ambos perfiles en Professional y el ahorro familiar preparado, elige Shoot, Swim For It y después Exit sin armas.',
          ),
          renderLabel(
            'Lucía escapa del puente y Jason se entrega. Dos años después vuelve con Lucía y Tomás.',
          ),
          [[renderLabel('9 · Salida pacífica con ahorro'), '2:05:29']],
        ],
        [
          'visita',
          renderLabel('Puente'),
          renderLabel('Ambos viven, Jason sigue preso'),
          renderLabel(
            'Mantén la salida pacífica del puente. Si el ahorro familiar no alcanza para el desenlace anterior, comprueba esta variante.',
          ),
          renderLabel(
            'Lucía y Tomás visitan a Jason en prisión. Sobrevivir los dos y reunirse en libertad son objetivos distintos.',
          ),
          [[renderLabel('10 · Salida pacífica con poco ahorro'), '2:19:06']],
        ],
        [
          'rocco',
          renderLabel('Separación'),
          renderLabel('Jason se marcha con Rocco'),
          renderLabel(
            'Busca la conversación de ruptura al comenzar Protective Custody. Prueba Shoot con los dos perfiles en Professional. Si no sale, recarga antes de Abe y prueba Take Deal. No hay un umbral fiable ni un botón que lo garantice.',
          ),
          renderLabel(
            'Jason se fuga con Rocco y Lucía se entrega. Sus vidas siguen por separado. Los capítulos de Shoot permiten comparar el recorrido de ruptura.',
          ),
          [
            [renderLabel('3 · Shoot con ahorro'), '1:36:40'],
            [renderLabel('4 · Shoot con poco ahorro'), '1:42:22'],
          ],
        ],
        [
          'trato',
          renderLabel('Camión'),
          renderLabel('La traición de Méndez'),
          renderLabel(
            'Si continúan juntos, espera a que se habilite Take Deal y pulsa ✕. Sigue el encargo de recuperar los archivos de Gallo.',
          ),
          renderLabel(
            'Méndez los entrega. La última imagen en el pantano sugiere que ninguno sobrevive, sin mostrarlo directamente.',
          ),
          [
            [renderLabel('1 · Trato con ahorro'), '1:06:05'],
            [renderLabel('2 · Trato con poco ahorro'), '1:11:40'],
          ],
        ],
        [
          'quieta',
          renderLabel('Torre'),
          renderLabel('Lucía acepta el acuerdo'),
          renderLabel(
            'Si Jason cae herido fuera de la torre de Gallo, elige □ Stay Down. Esta opción no aparece en el puente.',
          ),
          renderLabel('Jason muere. Lucía consigue la libertad al aceptar el acuerdo de la fiscalía.'),
          [
            [renderLabel('5 · Stay Down con ahorro'), '1:46:42'],
            [renderLabel('6 · Stay Down con poco ahorro'), '1:51:26'],
          ],
        ],
        [
          'defensa',
          renderLabel('Torre'),
          renderLabel('Lucía defiende a Jason'),
          renderLabel(
            'Cuando hieran a Jason a la salida de la torre, elige R2 Defend Jason en lugar de quedarte en el suelo.',
          ),
          renderLabel('Lucía trata de protegerlo y ambos mueren allí.'),
          [
            [renderLabel('7 · Defend Jason con ahorro'), '1:55:44'],
            [renderLabel('8 · Defend Jason con poco ahorro'), '2:00:46'],
          ],
        ],
        [
          'coche',
          renderLabel('Puente'),
          renderLabel('Última resistencia en el coche'),
          renderLabel('Durante el bloqueo, elige R2 No Surrender en el primer aviso.'),
          renderLabel(
            'Los dos mueren. La familia de Lucía cuida de Tomás. Sus circunstancias pueden variar según el ahorro.',
          ),
          [
            [renderLabel('11 y 13 · No Surrender con ahorro'), '2:26:20'],
            [renderLabel('12 y 14 · No Surrender con poco ahorro'), '2:33:02'],
          ],
        ],
        [
          'armas',
          renderLabel('Puente'),
          renderLabel('La salida armada'),
          renderLabel(
            'Si al elegir Swim For It salen armados, comprueba ambos perfiles y si dejaste caducar Exit. Volver a pulsar más rápido no corrige por sí solo un perfil violento.',
          ),
          renderLabel('La policía acaba con los dos antes de que puedan escapar.'),
          [
            [renderLabel('15 · Perfiles violentos con ahorro'), '2:39:27'],
            [renderLabel('16 · Perfiles violentos con poco ahorro'), '2:45:48'],
          ],
        ],
      ];
      for (const [key] of cards) seen[key] = leerExtra8('finalVistos' + key, false) === true;
      const seenCount = live(),
        grid = wrap('cards'),
        chips = wrap('filters');
      function tally() {
        seenCount.textContent =
          cards.filter(([id]) => seen[id] === true).length +
          renderLabel(' de 8 desenlaces marcados como vistos.');
      }
      function filter(which) {
        grid.replaceChildren();
        for (const b of chips.children) pressed(b, b.textContent === which);
        cards.forEach(([id, part, name, action, ending, chapters], i) => {
          if (which !== renderLabel('Todos') && which !== part) return;
          const seenButton = btn('', () => {
            const v = seen[id] !== true;
            if (save('finalVistos' + id, v)) {
              seen[id] = v;
              mark();
              tally();
            }
          });
          function mark() {
            seenButton.textContent =
              seen[id] === true ? renderLabel('Visto · desmarcar') : renderLabel('Marcar como visto');
            pressed(seenButton, seen[id] === true);
          }
          mark();
          const d = disclosure(
            name,
            p(action),
            wrap('result', tag(renderLabel('Resultado')), p(ending)),
            wrap('sources', ...chapters.map(([label, t]) => video(label, t))),
            seenButton,
          );
          d.dataset.outcome = id;
          grid.append(wrap('outcome', tag('0' + (i + 1) + '  /  ' + part), d));
        });
      }
      for (const name of [
        renderLabel('Todos'),
        renderLabel('Camión'),
        renderLabel('Torre'),
        renderLabel('Separación'),
        renderLabel('Puente'),
      ])
        chips.append(btn(name, () => filter(name)));
      filter(renderLabel('Todos'));
      tally();
      const outcomes = addCard(
        tag(renderLabel('03  /  Rutas alternativas')),
        title(renderLabel('Ocho desenlaces')),
        small(
          renderLabel(
            'Filtra por la escena en la que estás y abre una ficha. El juego decide qué opciones aparecen según tu partida.',
          ),
        ),
        chips,
        seenCount,
        grid,
        p(
          renderLabel(
            'Las 16 variantes numeradas por GTA Series Videos distinguen también los ahorros y las escenas familiares. El vídeo agrupa 11 con 13 y 12 con 14. Aquí se cuentan los ocho destinos principales que diferencia GTA Boom.',
          ),
        ),
        refs('options', 'endings', 'movie'),
        wrap(
          'sources',
          video(renderLabel('Comparar vínculos'), '0:47'),
          video('Protective Custody', '7:30'),
          video(renderLabel('Aceptar el trato'), '46:54'),
          video(renderLabel('Rechazar el trato'), '1:16:06'),
        ),
      );
      body.replaceChildren(
        banner(
          renderLabel('Spoilers  /  PS5'),
          renderLabel('Cómo mantenerlos a ambos'),
          renderLabel(
            'Para que Jason, Lucía y Tomás vuelvan a estar juntos, prepara la partida antes de firmar y sal del coche sin armas. Los valores siguientes son una ruta documentada en PS5. Pueden existir otros mínimos.',
          ),
        ),
        wrap(
          'filters',
          btn(renderLabel('Ir a los desenlaces'), () => {
            chips.firstChild.focus();
            outcomes.scrollIntoView({ block: 'start' });
          }),
          btn(renderLabel('Ocultar spoilers'), () => {
            gate();
            $('detail').scrollTop = 0;
            body.querySelector('button').focus();
          }),
        ),
        notice,
        prep,
        tip,
        picks,
        outcomes,
      );
    }
    function checklist() {
      // A target may be lower than the number available. Never truncate legitimate over-completion.
      const groups = [
        renderLabel('Historia y trabajos'),
        renderLabel('Exploración y actividades'),
        renderLabel('Descubrimientos'),
      ];
      const rows = [
        [
          'historia',
          0,
          renderLabel('Completar la historia'),
          1,
          1,
          renderLabel('Termina la campaña y revisa el apartado de estadísticas. Basta con un desenlace.'),
        ],
        [
          'opcionales',
          0,
          renderLabel('Tareas opcionales'),
          100,
          0,
          renderLabel(
            'Aprovecha los encargos temporales. También cuentan las entregas de Moses y Randy y meditar con ambos personajes en un mismo punto suma dos tareas.',
          ),
        ],
        [
          'bandas',
          0,
          renderLabel('Operaciones de bandas'),
          39,
          39,
          renderLabel('Cierra la operación de cada lugar y comprueba que figura como despejada.'),
        ],
        [
          'bancos',
          0,
          renderLabel('Trabajos en bancos'),
          22,
          22,
          renderLabel(
            'Completa cada local al máximo. Si queda un objeto de valor, revisa el lugar cuando vuelva a estar disponible.',
          ),
        ],
        [
          'prestamos',
          0,
          renderLabel('Casas de préstamos'),
          7,
          7,
          renderLabel('Cuenta solo los encargos que figuren totalmente completados.'),
        ],
        [
          'escaparates',
          0,
          'Smash ’n’ Grabs',
          34,
          35,
          renderLabel('Revisa el botín de cada golpe. Puedes dejar un local fuera.'),
        ],
        [
          'atracos',
          0,
          renderLabel('Atracos menores · Stick Ups'),
          50,
          91,
          renderLabel('Usa el contador de locales completados. No hace falta cubrir los 91.'),
        ],
        [
          'sustancias',
          0,
          renderLabel('Narcóticos vendidos'),
          100000,
          0,
          renderLabel('Anota el importe acumulado por ventas de esta categoría, no el inventario.'),
          1,
        ],
        [
          'joyas',
          0,
          renderLabel('Joyas vendidas'),
          100000,
          0,
          renderLabel('Revisa el importe de joyería ya vendido en estadísticas.'),
          1,
        ],
        [
          'billetes',
          0,
          renderLabel('Billetes marcados vendidos'),
          250000,
          0,
          renderLabel('Copia la cantidad reconocida en este apartado, sin sumar el saldo familiar.'),
          1,
        ],
        [
          'camaras',
          0,
          renderLabel('Cámaras acorazadas'),
          8,
          8,
          renderLabel('Comprueba que cada cámara se haya registrado una vez.'),
        ],
        [
          'vehiculos',
          0,
          renderLabel('Vehículos vendidos'),
          200000,
          0,
          renderLabel('Anota la suma de ventas reconocida. Escanear un coche pertenece a otro requisito.'),
          1,
        ],
        [
          'kenton',
          1,
          renderLabel('Series Kenton'),
          5,
          7,
          renderLabel('Cuenta series terminadas, en lugar de piezas individuales.'),
        ],
        [
          'cartas',
          1,
          renderLabel('Colecciones de cartas'),
          15,
          18,
          renderLabel('Prioriza las colecciones con menos cartas pendientes.'),
        ],
        [
          'waink',
          1,
          renderLabel('Lugares escaneados con WAiNK'),
          100,
          0,
          renderLabel('Escanea lugares distintos y comprueba el registro de la aplicación.'),
        ],
        [
          'submarino',
          1,
          renderLabel('Hallazgos submarinos'),
          33,
          33,
          renderLabel('Comprueba que cada descubrimiento quede registrado antes de cambiar de zona.'),
        ],
        [
          'lectura',
          1,
          renderLabel('Revistas, libros y cómics'),
          30,
          34,
          renderLabel('Suma los hallazgos de 27 revistas y 7 intercambios de libros.'),
        ],
        [
          'meditacion',
          1,
          renderLabel('Meditaciones completadas'),
          15,
          18,
          renderLabel(
            'Copia el contador de meditaciones del juego. En un mismo lugar pueden contar tanto Jason como Lucía.',
          ),
        ],
        [
          'flamencos',
          1,
          renderLabel('Flamencos destruidos'),
          100,
          125,
          renderLabel('Completa cien figuras distintas y conserva los demás para la exploración libre.'),
        ],
        [
          'playlists',
          1,
          renderLabel('Listas de reproducción únicas'),
          2,
          2,
          renderLabel('Completa las dos listas. Repetir una de ellas no sustituye a la otra.'),
        ],
        [
          'estilos',
          1,
          renderLabel('Estilos descubiertos'),
          70,
          79,
          renderLabel('Combina estilos de revistas de Jason y Lucía, tatuajes y relojes de lujo.'),
        ],
        [
          'carreras',
          1,
          renderLabel('Carreras diferentes ganadas'),
          30,
          40,
          renderLabel('Busca victorias en recorridos distintos. El oro de desafíos se cuenta aparte.'),
        ],
        [
          'orocarreras',
          1,
          renderLabel('Oros en desafíos de carreras'),
          10,
          13,
          renderLabel('Mejora primero los desafíos en los que tengas plata.'),
        ],
        [
          'tiro',
          1,
          renderLabel('Oros en el campo de tiro'),
          42,
          42,
          renderLabel('Revisa cada prueba y repite las que tengan bronce o plata.'),
        ],
        [
          'videojuegos',
          1,
          renderLabel('Videojuegos probados'),
          4,
          4,
          renderLabel('Juega una partida en cada uno de los cuatro títulos.'),
        ],
        [
          'billar',
          1,
          renderLabel('Rivales de billar derrotados'),
          5,
          7,
          renderLabel('Gana contra cinco contrincantes diferentes.'),
        ],
        [
          'minigolf',
          1,
          renderLabel('Campos de minigolf jugados'),
          2,
          3,
          renderLabel('Juega en dos ubicaciones distintas.'),
        ],
        [
          'canastas',
          1,
          renderLabel('Canastas de baloncesto'),
          90,
          100,
          renderLabel('Marca cada aro distinto que reconozca el contador.'),
        ],
        [
          'dron',
          1,
          renderLabel('Contrarrelojes de dron'),
          42,
          42,
          renderLabel('Completa el tiempo exigido en cada recorrido.'),
        ],
        [
          'acrobacias',
          1,
          renderLabel('Acrobacias combinadas'),
          300,
          397,
          renderLabel(
            'Combina 130 saltos, 202 pasos bajo puentes, 40 vuelos a cuchillo y 25 saltos BASE como prefieras.',
          ),
        ],
        [
          'retos',
          1,
          renderLabel('Desafíos completados'),
          70,
          80,
          renderLabel('Escoge los setenta que mejor encajen con tu forma de jugar.'),
        ],
        [
          'bret',
          1,
          renderLabel('Series de blancos de Bret'),
          15,
          15,
          renderLabel('Termina cada serie de blancos y verifica el registro de Bret.'),
        ],
        [
          'modelo',
          2,
          renderLabel('Modelos base de vehículos escaneados'),
          200,
          277,
          renderLabel('Escanea modelos nuevos. Las variantes de un mismo vehículo no suman modelos base.'),
        ],
        [
          'armas',
          2,
          renderLabel('Armas estándar encontradas'),
          50,
          66,
          renderLabel('Combina armas de fuego, cuerpo a cuerpo y explosivos de la lista estándar.'),
        ],
        [
          'fauna',
          2,
          renderLabel('Animales estudiados'),
          100,
          255,
          renderLabel('Estudia especies nuevas con prismáticos. No necesitas cazarlas para este objetivo.'),
        ],
      ];
      const values = {},
        items = [],
        stat = live(),
        filtered = live(),
        list = wrap('list'),
        meter = node('progress', 'progress');
      meter.max = rows.length;
      meter.setAttribute('aria-label', renderLabel('Requisitos alcanzados'));
      const field = node('input', 'search');
      field.type = 'search';
      field.placeholder = renderLabel('Buscar, por ejemplo, carreras');
      field.setAttribute('aria-label', renderLabel('Buscar un requisito'));
      const category = node('select', 'select');
      category.setAttribute('aria-label', renderLabel('Categoría'));
      [renderLabel('Todas las categorías'), ...groups].forEach((label, i) => {
        const o = el('option', '', label);
        o.value = String(i - 1);
        category.append(o);
      });
      const statuses = wrap('filters');
      let mode = 0;
      const formats = (n, cash) => (cash ? '$' : '') + number(n);
      const done = (row) => values[row[0]] >= row[3];
      function update() {
        const completed = rows.filter(done).length;
        stat.textContent =
          completed +
          renderLabel(' de ') +
          rows.length +
          renderLabel(' requisitos marcados') +
          (completed === 35
            ? renderLabel(' · Confirma el 100 % en el juego.')
            : ' · ' + (rows.length - completed) + renderLabel(' pendientes'));
        meter.value = completed;
        for (let i = 0; i < category.options.length; i++) {
          const set = rows.filter((r) => r[1] === i - 1);
          if (i)
            category.options[i].textContent =
              groups[i - 1] + ' · ' + set.filter(done).length + '/' + set.length;
        }
        const q = fold(field.value);
        let visible = 0;
        for (const { row, card } of items) {
          const match =
            (!q || fold(row[2] + ' ' + row[5]).includes(q)) &&
            (category.value === '-1' || row[1] === Number(category.value)) &&
            (!mode || (mode === 1 ? !done(row) : done(row)));
          card.hidden = !match;
          if (match) visible++;
        }
        filtered.textContent =
          visible === 0
            ? renderLabel('Sin coincidencias. Cambia los filtros o borra la búsqueda.')
            : visible + renderLabel(' de 35 en esta vista.');
      }
      for (const [i, name] of [
        renderLabel('Todos'),
        renderLabel('Pendientes'),
        renderLabel('Logrados'),
      ].entries()) {
        const choose = btn(name, () => {
          mode = i;
          for (const b of statuses.children) pressed(b, b === choose);
          update();
        });
        statuses.append(pressed(choose, !i));
      }
      field.oninput = category.onchange = update;
      rows.forEach((row, i) => {
        const [key, group, name, target, max, tip, cash] = row,
          unit = cash ? 1000 : 1;
        const saved = leerExtra8('final100' + key, 0);
        const valid = (v) => Number.isSafeInteger(v) && v >= 0 && (!max || v <= max);
        const linked82 = goalCount82(key);
        values[key] = Math.max(linked82, valid(saved) ? saved : 0);
        const label = node('label', 'labelNum', renderLabel('Tu cifra') + (cash ? renderLabel(' en $') : '')),
          input = node('input', 'number');
        input.type = 'number';
        input.min = 0;
        input.inputMode = 'numeric';
        input.step = 1;
        if (max) input.max = max;
        input.setAttribute('aria-label', label.textContent + ' · ' + name);
        label.append(input);
        const sub = btn(cash ? '−' + number(unit) : '−', () => set(values[key] - unit), 'counter'),
          inc = btn(cash ? '+' + number(unit) : '+', () => set(values[key] + unit), 'counter');
        sub.setAttribute('aria-label', renderLabel('Restar ') + number(unit) + ' · ' + name);
        inc.setAttribute('aria-label', renderLabel('Sumar ') + number(unit) + ' · ' + name);
        const goal = btn(renderLabel('Marcar objetivo'), () => set(target), 'goal');
        goal.setAttribute('aria-label', renderLabel('Marcar objetivo · ') + name);
        const status = node('p', 'gap'),
          error = node('p', 'error');
        error.setAttribute('role', 'alert');
        const card = wrap(
          'item',
          tag(String(i + 1).padStart(2, '0') + '  /  ' + groups[group]),
          title(name),
          status,
          small(tip),
          wrap('controls', sub, label, inc),
          goal,
          error,
        );
        card.dataset.key = key;
        function draw() {
          const v = values[key],
            enough = v >= target;
          input.value = String(v);
          sub.disabled = v < unit;
          inc.disabled = !!max && v >= max;
          goal.disabled = enough;
          status.textContent =
            formats(v, cash) +
            ' / ' +
            formats(target, cash) +
            (max > target ? renderLabel(' de ') + number(max) + renderLabel(' disponibles') : '') +
            (enough ? renderLabel(' · Logrado') : renderLabel(' · Faltan ') + formats(target - v, cash));
          card.dataset.done = String(enough);
          goal.textContent = enough
            ? renderLabel('Objetivo alcanzado')
            : renderLabel('Marcar ') + formats(target, cash);
        }
        function set(v) {
          if (!valid(v)) {
            error.textContent =
              renderLabel('Usa un entero ') +
              (max ? renderLabel('entre 0 y ') + number(max) : renderLabel('igual o mayor que cero')) +
              renderLabel('. Se conserva la última cifra.');
            draw();
            return;
          }
          error.textContent = '';
          if (save('final100' + key, v)) {
            values[key] = Math.max(v, linked82);
            if (v < linked82)
              error.textContent =
                renderLabel('El mapa ya tiene ') +
                linked82 +
                renderLabel(' iconos marcados. Puedes desmarcarlos en Ver lista.');
          } else {
            error.textContent = renderLabel('Cambio sin guardar. Se conserva la última cifra.');
          }
          const wasVisible = !card.hidden;
          draw();
          update();
          if (wasVisible && card.hidden) {
            const next = items.slice(i + 1).find((e) => !e.card.hidden) || items.find((e) => !e.card.hidden);
            (next ? next.card.querySelector('input') : field).focus();
          }
        }
        input.onchange = () => set(input.valueAsNumber);
        input.onkeydown = (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            input.blur();
          }
        };
        goal82(card, key);
        draw();
        items.push({ row, card });
        list.append(card);
      });
      const reset = btn(renderLabel('Quitar filtros'), () => {
        field.value = '';
        category.value = '-1';
        statuses.firstChild.click();
        field.focus();
      });
      body.append(
        banner(
          'PS5  /  A Long Road',
          renderLabel('El 100 % del juego'),
          renderLabel(
            'Al acabar la historia, abre Progress → Stats → 100% Completion. Lo que avanzaste antes ya cuenta. Copia aquí las cifras para saber qué te falta.',
          ),
        ),
        addCard(
          stat,
          meter,
          small(
            renderLabel(
              'Los iconos conseguidos alimentan 8 de los 35 requisitos. Las demás cifras se anotan a mano. Cada requisito puede pesar distinto. Solo el juego confirma el porcentaje y el trofeo.',
            ),
          ),
          disclosure(
            renderLabel('Cómo usar esta lista'),
            p(
              renderLabel(
                'Introduce una cifra y pulsa Intro o sal del campo. Puedes corregirla, sumar o restar. Las ventas se ajustan de mil en mil con los botones o por importe exacto en el campo.',
              ),
            ),
            p(
              renderLabel(
                'Las guías indican que estos requisitos se pueden terminar después de la campaña. Algunas tareas opcionales caducan, pero hay alternativas suficientes. El platino tiene criterios adicionales.',
              ),
            ),
            refs('checklist', 'compare'),
          ),
        ),
        wrap('tools', field, category, statuses, wrap('filters', filtered, reset)),
        notice,
        list,
        refs('checklist', 'compare'),
      );
      update();
    }
    if (isList) checklist();
    else story();
  }

  /* Leonida · field marks, 8.1 · 2026-12-28
   * Hand-drawn on 24 x 24. Single round stroke, 2.1 units, no fill.
   * Each family has its own light range for the dark map ink. */
  const art81 = {
    // Activities · citrus and leaf greens.
    arcade: [
      '#b1ef76',
      'M3 14H21L23 21H1ZM10 14L8 9M11 6A3.5 3.5 0 1 1 4 6A3.5 3.5 0 1 1 11 6M16 11H19M6 17.5H7',
    ],
    basketball: [
      '#d5ed68',
      'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM2 12H22M12 2V22M5 5Q13 12 5 19M19 5Q11 12 19 19',
    ],
    'car-meets': [
      '#83e891',
      'M1 18V13L4 8H10V18H1ZM14 18V8H20L23 13V18ZM1 13H10M14 13H23M4 18V21M20 18V21M8 2L10 4M16 2L14 4',
    ],
    'easter-eggs': [
      '#cdef8d',
      'M12 2C8 2 4 10 4 15C4 24.5 20 24.5 20 15C20 10 16 2 12 2ZM5 11L9 14L12 11L15 14L19 11M11 18H13',
    ],
    fishing: ['#7df3b0', 'M2 12Q9 2 17 10L22 6V18L17 14Q9 22 2 12ZM12 7.7Q8 12 12 16.3M6.5 12H7'],
    golf: [
      '#acf09a',
      'M5 2L11 17L18 16Q22 16 21 20L19 22H12Q10 22 9 20L7 15M7 19A2.5 2.5 0 1 1 2 19A2.5 2.5 0 1 1 7 19',
    ],
    gyms: ['#91e867', 'M5 5H9V19H5ZM15 5H19V19H15ZM9 12H15M2 9V15M22 9V15'],
    'mini-golf': ['#d0f776', 'M10 17V2L21 6L10 10M6 15C-1 17 3 22 11 22C18 22 22 18 15 15M21 12H22'],
    pool: [
      '#9fe2a8',
      'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM12 12C6 12 9 6 12 6C16 6 17 12 12 12C5 12 8 18 12 18C16 18 19 12 12 12Z',
    ],
    'random-events': [
      '#c1eb92',
      'M8 2L21 7Q23 8 22 10L17 21Q16 23 14 22L3 17Q1 16 2 14L6 3Q6.5 1.5 8 2ZM10 6.5L10.4 6.7M12 12L12.4 12.2M14 17.5L14.4 17.7',
    ],
    'rare-animals': [
      '#a3f6b4',
      'M5 16L9 11Q12 8 15 11L19 16C22 20 18 23 15 21Q12 19 9 21C6 23 2 20 5 16ZM3 8L4 10M8 3L9 6M16 3L15 6M21 8L20 10',
    ],
    'shooting-ranges': [
      '#c1ee61',
      'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12ZM12 1V7M12 17V23M1 12H7M17 12H23M11.5 12H12.5',
    ],
    'unique-weapons': [
      '#8deaa3',
      'M3 3L8 4L19 17L17 19L4 8ZM14 21L21 14M18 18L22 22M9 14L5 17L7 19L11 15M15 11L20 8L21 3L16 4L12 9M3 14L10 21M6 18L2 22',
    ],

    // Vehicles and transport · sea glass, turquoise and jade.
    'bus-stops': [
      '#84eddf',
      'M4 17V6Q4 3 7 3H17Q20 3 20 6V17Q20 19 18 19H6Q4 19 4 17ZM4 12H20M4 7H20M7 15.5H8M16 15.5H17M7 19V22M17 19V22',
    ],
    'car-washes': [
      '#63e5e5',
      'M12 2Q6 9 6 12A6 6 0 0 0 18 12Q18 9 12 2ZM10 12Q10 14 12 14M2 20Q4 18 7 20T12 20T17 20T22 20',
    ],
    'contact-cars': [
      '#9df5db',
      'M3 18V13L7 9H14L18 13L22 14V18H19M14 18H9M4 18H3M9 18A2.5 2.5 0 1 1 4 18A2.5 2.5 0 1 1 9 18M19 18A2.5 2.5 0 1 1 14 18A2.5 2.5 0 1 1 19 18M7 5Q12 1 17 5',
    ],
    'ev-chargers': ['#76f2b4', 'M8 2V7M16 2V7M5 7H19V12Q19 18 12 18Q5 18 5 12ZM12 18V22M13 9L10 12H14L11 15'],
    'ferry-terminals': [
      '#67dcd6',
      'M3 13L12 10L21 13L18 18M3 13L6 18M6 12V6H18V12M10 6V2H14V6M12 10V16M2 20Q4.5 18 7 20T12 20T17 20T22 20',
    ],
    garages: ['#8df0d1', 'M2 10L12 3L22 10M4 9V21H20V9M8 21V12H16V21M8 16H16'],
    'gas-stations': [
      '#79e8be',
      'M2 22H15M4 22V3H14V22M4 10H14M14 13C20 11 14 20 20 19Q22 19 22 16V8L18 4M22 10H19V6',
    ],
    helipads: ['#83f5f4', 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM8 7V17M16 7V17M8 12H16'],
    'mod-shops': [
      '#85e8c9',
      'M14 3Q9 5 10 10L3 17C0 20 4 24 7 21L14 14Q22 15 22 7L18 10L14 6L17 2ZM5 19L5.4 18.6',
    ],
    'parking-garages': [
      '#91eee6',
      'M6 2H18Q22 2 22 6V18Q22 22 18 22H6Q2 22 2 18V6Q2 2 6 2ZM9 18V6H13C19 6 19 13 13 13H9',
    ],
    'pay-n-spray': [
      '#76ebde',
      'M3 10H14V21H3ZM5 10V6H12V10M8.5 6V3H12M18 6H22M17 3L20 1.5M17 9L21 11M4 15H13',
    ],
    'standout-vehicles': [
      '#a5f4c1',
      'M2 19V14L6 9H15L19 14H22V19ZM2 14H19M5 17H7M16 17H18M5 19V21M19 19V21M19 1V9M15 5H23',
    ],
    'train-stations': [
      '#72e1c6',
      'M8 2H16Q20 2 20 6V13Q20 17 16 17H8Q4 17 4 13V6Q4 2 8 2ZM4 10H20M12 2V10M8 13.5H9M15 13.5H16M8 17L4 22M16 17L20 22M6 20H18',
    ],
    'vehicle-rentals': ['#99f1c9', 'M13 9A5.5 5.5 0 1 0 9 13L18 22L22 18L20 16L18 18L16 16L18 14ZM6 6L7 7'],

    // Clothing · bougainvillea and soft pink.
    'casual-street': [
      '#f9a6cd',
      'M7 8L3 11V21H21V11L17 8C18 0 6 0 7 8ZM7 8L12 12L17 8M8 21L10 16H14L16 21M7 12V14M17 12V14',
    ],
    footwear: ['#ffb6e6', 'M2 6H7C9 10 11 7 12 6L16 12L21 14Q23 15 22 19H2ZM3 16H22M11 9L9 11M14 11L12 13'],
    formal: ['#fab9c4', 'M2 6L8 2H16L22 6L20 21H4ZM8 2L12 8L16 2M12 8L9 16L12 20L15 16ZM3 6L7 11M21 6L17 11'],
    'souvenir-swimwear': ['#ffa4d8', 'M5 4H19L22 19L15 21L12 14L9 21L2 19ZM5 8H19M8 12L12 8L16 12'],
    sportswear: ['#efa5df', 'M5 3H9Q12 9 15 3H19Q18 9 21 10L19 21H5L3 10Q6 9 5 3ZM9 11H15L11 18'],
    thrift: ['#ffcadb', 'M3 3H13L22 12L12 22L3 13ZM7 7L7.5 7.5M11 15L15 11'],
    // Card suits have separate cuts for Vice City, Liberty City, Los Santos and stage sets.
    'cards-amhero': [
      '#ffb292',
      'M4 5L7 2H20V19L17 22H4ZM12 6L13.5 10L17 10.5L14 13.5L15 17L12 15L9 17L10 13.5L7 10.5L10.5 10Z',
    ],
    'cards-bywrestling': ['#ff9ba5', 'M4 5L7 2H20V19L17 22H4ZM7.5 7L9.5 17L12 12L14.5 17L16.5 7'],
    'cards-clubfutbol': [
      '#ffb9ad',
      'M4 2H16L20 6V22H8L4 18ZM12 7L17 11L15 17H9L7 11ZM12 7V4.5M9 17L7.5 19M15 17L16.5 19',
    ],
    'cards-corkers': ['#fea8a2', 'M4 5Q4 2 7 2H17Q20 2 20 5V19Q20 22 17 22H7Q4 22 4 19ZM16 8C6 1 6 23 16 16'],
    'cards-delights': ['#ffafb9', 'M4 8Q4 2 12 2Q20 2 20 8V22H4ZM9 7V17H11Q16 17 16 12Q16 7 11 7Z'],
    'cards-eduni': ['#ffb69f', 'M4 5L7 2H20V19L17 22H4ZM15 7H9V17H15M9 12H14'],
    'cards-flamingos': ['#ff9dbd', 'M4 2H16L20 6V22H8L4 18ZM9 17V7H16M9 12H14'],
    'cards-hooker': ['#ffbfba', 'M4 5L7 2H20V19L17 22H4ZM11 7H16M14 7V14C14 19 8 19 8 14L10 15'],
    'cards-jack-of-hearts': [
      '#ff98a0',
      'M4 8Q4 2 12 2Q20 2 20 8V22H4ZM12 17C3 11 8 5 12 9C16 5 21 11 12 17Z',
    ],
    'cards-manatees': ['#f5acbe', 'M4 2H16L20 6V22H8L4 18ZM8 17V7L12 13L16 7V17'],
    'cards-narcos': ['#ffa999', 'M4 2H16L20 6V22H8L4 18ZM8.5 17V7L15.5 17V7'],
    'cards-nine1nine': [
      '#ffb6b5',
      'M4 8Q4 2 12 2Q20 2 20 8V22H4ZM15 10A3.3 3.3 0 1 1 8.4 10A3.3 3.3 0 1 1 15 10Q15 15 10 18',
    ],
    'cards-panic': [
      '#ffab85',
      'M4 5Q4 2 7 2H17Q20 2 20 5V19Q20 22 17 22H7Q4 22 4 19ZM12 6V13M12 17V17.5M8 9L8.5 10M16 9L15.5 10',
    ],
    'cards-penetrators': ['#f7a4a9', 'M4 2H20V17L12 22L4 17ZM9 18V7H12.5C17.5 7 17.5 13 12.5 13H9'],
    'cards-pounders': [
      '#ffb78f',
      'M4 5Q4 2 7 2H17Q20 2 20 5V19Q20 22 17 22H7Q4 22 4 19ZM8 7H16V11H8ZM12 11V18M10 18H14',
    ],
    'cards-ratface': ['#efb7c6', 'M4 5L7 2H20V19L17 22H4ZM9 17V7H12Q16 7 16 10Q16 13 9 13M12 13L16 17'],
    'cards-swingers': ['#fba1b5', 'M4 2H20V17L12 22L4 17ZM15.5 8C10 4 5 11 12 12C19 13 14 20 8.5 16'],
    'cards-wrath': ['#ffbd9e', 'M4 2H20V17L12 22L4 17ZM14 6L8 13H12L10 18L16 11H12Z'],

    // Collectibles · golds and warm sand.
    'ahol-street-art': [
      '#ffda6e',
      'M2 12Q12 -1 22 12Q12 25 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M6 16V20M17 17V22',
    ],
    'book-swaps': [
      '#fbd59d',
      'M3 11V4H13L17 7V11ZM3 7H8M21 14V21H11L7 18V14ZM21 18H16M20 3L22 6L20 9M4 15L2 18L4 21',
    ],
    'clothing-pickups': ['#ffd99c', 'M9 7C9 2 15 2 15 6Q15 9 12 9V12L2 18Q1 20 4 20H20Q23 20 22 18L12 12'],
    'cocaine-flamingos': [
      '#ffbc77',
      'M21 6L19 3C15 0 11 5 15 10C20 16 8 19 2 12Q7 9 14 12M11 16V22M11 18L6 20L9 22M19 3L17 6L21 6',
    ],
    doubloons: ['#fbe268', 'M19 10A8 8 0 1 1 3 10A8 8 0 1 1 19 10ZM11 6L14 10L11 14L8 10ZM7 21Q19 25 22 12'],
    'hidden-packages': ['#f8c987', 'M2 7L12 2L22 7V17L12 22L2 17ZM2 7L12 12L22 7M12 12V22M7 4.5L17 9.5V14'],
    'kenton-relics': [
      '#f9d4a0',
      'M8 2H16L14 7Q21 13 15 19V22H9V19Q3 13 10 7ZM8 10C1 5 1 16 7 16M16 10C23 5 23 16 17 16M9 13H15',
    ],
    'kenton-treasures': [
      '#ffd16c',
      'M3 10V8Q3 4 7 4H17Q21 4 21 8V20H3ZM3 10H21M7 4V10M17 4V10M10 10V15H14V10',
    ],
    'kirk-effigies': ['#ffd7a5', 'M8 4L12 2L16 4L15 9L12 11L9 9ZM12 11V21M4 11L12 15L20 11M7 22L12 17L17 22'],
    'kitty-litter-labs': [
      '#ffed99',
      'M8 2H16M10 2V9L3 19Q2 22 5 22H19Q22 22 21 19L14 9V2M7 14H17M10 18H10.4M15 17L15.4 17.4',
    ],
    'luxury-watches': [
      '#f9c674',
      'M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12ZM8 6L9 2H15L16 6M8 18L9 22H15L16 18M12 8V12L15 14M21 10V13',
    ],
    meditations: [
      '#ffe7af',
      'M12 18Q3 12 12 3Q21 12 12 18ZM12 20C4 20 2 14 2 10Q6 10 8 13M12 20C20 20 22 14 22 10Q18 10 16 13',
    ],
    'messages-in-bottles': ['#ffcf97', 'M14 3L20 9M16 5L12 9H8L2 15L9 22L15 16V12L18 7M6 14L10 18M19 3L20 4'],
    meteorites: [
      '#ffdf87',
      'M14 16A6 6 0 1 1 2 16A6 6 0 1 1 14 16ZM5 11L13 3M13 19L21 11M13 11L22 2M6 15H6.5M10 18H10.5',
    ],
    murals: ['#ffda95', 'M3 3H17V10H3ZM17 6H22V13L11 15V22H8V15L11 15M3 13V17'],
    playlists: ['#f8e477', 'M2 5H11M2 10H9M2 15H7M16 17V4L22 6V10L16 8M16 17C16 22 8 23 9 19Q9 16 16 17Z'],
    reading: ['#fbe4ab', 'M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20ZM12 6V21M5 9H8M5 13H8'],
    'scoop-containers': ['#ffcc72', 'M3 6H21L19 19H5ZM2 6L6 3H18L22 6M9 10V15M15 10V15M7 19V22M17 19V22'],
    'style-magazines': ['#ffd4b2', 'M4 2H20V22H4ZM8 6H16M10 10L12 12L14 10L13 14L16 18H8L11 14Z'],
    'tattoo-magazines': ['#ffc797', 'M4 2H20V22H4ZM8 6H16M12 18C4 13 9 8 12 12C15 8 20 13 12 18Z'],
    underwater: [
      '#ffea92',
      'M3 7H17Q19 7 19 10V14Q19 16 17 16H14L11 13L8 16H5Q3 16 3 14ZM22 3V16Q22 21 17 21H13M7 11H8',
    ],
    'waink-scans': [
      '#ffe4ae',
      'M3 8V3H8M16 3H21V8M21 16V21H16M8 21H3V16M1 12H23M8 7V9M12 7V9M16 7V9M8 15V17M16 15V17',
    ],
    'yellow-loot-boxes': ['#ffe359', 'M3 6H21V20H3ZM3 10H21M6 4H18M8 13L12 17L16 13'],
    // Heists and valuables · vermilion and ember.
    banks: ['#ff9a7e', 'M2 8L12 2L22 8ZM5 8V18M12 8V18M19 8V18M3 18H21M1 22H23'],
    contacts: [
      '#ffac93',
      'M7 2H20V22H7Q4 22 4 19V5Q4 2 7 2ZM2 7H6M2 12H6M2 17H6M15 9A2.5 2.5 0 1 1 10 9A2.5 2.5 0 1 1 15 9M8.5 17C8.5 12 16.5 12 16.5 17',
    ],
    'criminal-compounds': ['#ff8275', 'M3 21V4H7V8H10V4H14V8H17V4H21V21ZM9 21V16A3 3 0 0 1 15 16V21M3 11H21'],
    'illegal-operations': [
      '#ff9284',
      'M2 8Q7 5 12 9Q17 5 22 8C22 20 15 19 12 14C9 19 2 20 2 8ZM6 11L9 12M18 11L15 12',
    ],
    'jewelry-stores': ['#ffa486', 'M2 9L7 3H17L22 9L12 22ZM2 9H22M12 3L8 9L12 22L16 9Z'],
    'pawn-shops': [
      '#ffa176',
      'M12 2V13M2 7H22M6 7V14M18 7V14M9 17A3 3 0 1 1 3 17A3 3 0 1 1 9 17M21 17A3 3 0 1 1 15 17A3 3 0 1 1 21 17M14 11A2 2 0 1 1 10 11A2 2 0 1 1 14 11',
    ],
    'payday-loans': ['#ff9675', 'M5 3H19V22L15.5 19L12 22L8.5 19L5 22ZM9 15L15 7M9 8H9.4M15 14H15.4'],
    safes: [
      '#fc8e82',
      'M3 3H21V20H3ZM16 11.5A4 4 0 1 1 8 11.5A4 4 0 1 1 16 11.5M12 6V9M12 14V17M6.5 11.5H9M15 11.5H17.5M6 20V22M18 20V22',
    ],
    'towable-atms': [
      '#ffa273',
      'M3 3H16V16H3ZM7 7H12M8 11H11M2 16H21V13M9 19A3 3 0 1 1 3 19A3 3 0 1 1 9 19M17 19A3 3 0 1 1 11 19A3 3 0 1 1 17 19',
    ],

    // Food and drink · papaya and mango.
    'bars-clubs': ['#ffa458', 'M3 5H21L12 14ZM12 14V21M7 21H17M16 9L22 2M7 9H17'],
    cafes: [
      '#ffc187',
      'M3 8H17V12Q17 18 11 18H9Q3 18 3 12ZM17 9H19C24 9 23 15 17 15M2 22H20M7 5L6 2M12 5L11 2',
    ],
    'fast-food': [
      '#ffb14d',
      'M3 10C3 1 21 1 21 10ZM2 14H8L11 17L14 14H22M3 17Q3 21 7 21H17Q21 21 21 17M9 7H9.4M15 7H15.4',
    ],
    'street-food': [
      '#ffb869',
      'M2 10L12 2L22 10ZM12 10V14M3 14H20V19H10M3 19H2V14M20 14L22 12M9 19A3 3 0 1 1 3 19A3 3 0 1 1 9 19M18 19V22',
    ],

    // Landmarks · cloud blue and periwinkle.
    airports: [
      '#a9d6ff',
      'M12 2Q14 2 14 9L22 14V16L14 14V18L17 21L12 20L7 21L10 18V14L2 16V14L10 9Q10 2 12 2Z',
    ],
    'landmark-named': ['#bbc9ff', 'M2 21H22M4 21V7L14 3V21M14 11H20V21M8 10H10M8 14H10M8 18H10'],
    'landmark-real': ['#a9e4fa', 'M2 20V4Q12 7 22 4V20Q12 17 2 20ZM12 5.5V18.5M5 11L8 14L18 8'],
    'landmark-unnamed': [
      '#c2cbf1',
      'M12 22Q4 15 4 10A8 8 0 1 1 20 10Q20 15 12 22ZM9 8Q9 6 12 6C16 6 16 10 12 11V12M12 15V15.3',
    ],
    marinas: [
      '#99d6ff',
      'M15 5A3 3 0 1 1 9 5A3 3 0 1 1 15 5M12 8V22M6 11H18M2 15Q4 21 12 22Q20 21 22 15M2 15L6 16M22 15L18 16',
    ],
    'public-services': ['#b5dcf8', 'M12 2Q17 5 21 5V10Q21 17 12 22Q3 17 3 10V5Q7 5 12 2ZM8 11H16M12 7V15'],
    safehouses: ['#c3dcff', 'M2 11L12 2L22 11M5 9V21H19V9M9 21V13H15V21'],
    sights: [
      '#bcb7ff',
      'M2 14L6 5H10V14M14 14V5H18L22 14M10 15A4 4 0 1 1 2 15A4 4 0 1 1 10 15M22 15A4 4 0 1 1 14 15A4 4 0 1 1 22 15M10 10H14',
    ],

    // Shops and services · jacaranda.
    atms: ['#ceaaff', 'M3 4H21V20H3ZM7 8H17M8 8V16H16V8M12 11V13'],
    barbers: [
      '#dfaefc',
      'M9 18A3.5 3.5 0 1 1 2 18A3.5 3.5 0 1 1 9 18M22 18A3.5 3.5 0 1 1 15 18A3.5 3.5 0 1 1 22 18M8 15L19 3M16 15L5 3',
    ],
    'convenience-stores': [
      '#c0b4ff',
      'M5 3H19L22 10Q20 15 15 11Q12 15 9 11Q4 15 2 10ZM4 12V21H20V12M9 11L10 3M15 11L14 3M10 21V16H14V21',
    ],
    electronics: ['#bda3ff', 'M2 4H22V17H2ZM12 17V21M7 21H17M12 7L9 11H15L12 14'],
    'gun-stores': ['#d4afe7', 'M2 5H22V10H13L11 14H8L7 20H3L5 10H2ZM8 14L9 10H13M17 5V10'],
    'liquor-stores': ['#d1b5ff', 'M9 2H15V8Q19 10 19 14V22H5V14Q5 10 9 8ZM9 5H15M5 13H19M5 18H19'],
    tattoos: [
      '#dda5ef',
      'M4 5L8 9M6 2L11 7M10 3L13 6M6 12L15 3L21 9L12 18ZM9 15L5 19M3 21L2 22M11 8L16 13M18 12Q22 14 21 20',
    ],

    // Stunts and racing · tropical blues.
    'base-jumps': [
      '#8ae5ff',
      'M2 11A10 9 0 0 1 22 11Q18 8 15 11Q12 8 9 11Q6 8 2 11ZM2 11L12 19L22 11M9 11L12 19L15 11M12 19V22',
    ],
    'drone-races': [
      '#62caff',
      'M9 6A3.5 3.5 0 1 1 2 6A3.5 3.5 0 1 1 9 6M22 6A3.5 3.5 0 1 1 15 6A3.5 3.5 0 1 1 22 6M9 18A3.5 3.5 0 1 1 2 18A3.5 3.5 0 1 1 9 18M22 18A3.5 3.5 0 1 1 15 18A3.5 3.5 0 1 1 22 18M8 8L16 16M16 8L8 16M10 12H14',
    ],
    'knife-flights': ['#8bdbfc', 'M3 18L17 4Q22 0 20 6L7 20ZM11 10L3 5L1 7L8 13M14 13L19 21L17 23L11 16'],
    'race-challenges': [
      '#73e2ff',
      'M20 14A8 8 0 1 1 4 14A8 8 0 1 1 20 14ZM9 2H15M12 2V6M18 8L21 5M12 14L16 10M12 19V18',
    ],
    races: ['#79c2fc', 'M4 22V3C10 0 14 7 21 3V15C14 19 10 12 4 15M4 9C10 6 14 13 21 9M10 3V15M16 4V16'],
    'stunt-jumps': ['#75daf8', 'M2 21L16 12V21ZM3 13Q10 4 21 5L16 2M21 5L18 10'],
    'under-the-bridge': ['#89caff', 'M2 6H22M4 19V4M20 4V19M4 17C4 7 20 7 20 17M7 19H17M13 15L17 19L13 23'],
  };

  /* One row per decision, with a stable key for notes and merge across devices.
   The recommendation favors a complete story, two Professional profiles and the family route. */
  const docs81 = {
    f: ['GoLeonida', 'https://goleonida.com/blog/gta-6-choices-consequences'],
    p: ['Palm Underworld', 'https://www.gtavl.com/news/gta-6-choices/'],
    a: ['GTAMaster', 'https://gtamaster.com/gta-6/100-percent-walkthrough/story-choices/'],
    t: ['TechWiser', 'https://techwiser.com/gta-6-all-choices-consequences/'],
    w: ['Who Finished', 'https://whofinished.com/en/guides/gta-6-choices'],
    v: [
      'VGC',
      'https://www.videogameschronicle.com/guide/gta-6-headliners-best-vip-guests-to-choose-and-how-to-maximise-your-earnings/',
    ],
    c: ['GamesRadar+', 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-cartel-heist-perfect-run/'],
    g: ['PC Gamer', 'https://www.pcgamer.com/games/grand-theft-auto/gta-6-perfect-cartel-heist/'],
    k: ['Vice Atlas', 'https://www.vice-atlas.com/briefings/gta6-kirk-skunk-ape-walkthrough/'],
    e: [renderLabel('Guía de finales'), 'https://www.powerpyx.com/gta-6-all-endings-guide/'],
    b: ['GTA Boom', 'https://www.gtaboom.com/gta-6-endings-guide-f0c7'],
  };
  // ID, mission, scene, preferred first, alternatives, practical consequence, references.
  const forks81 = [
    [
      'mandy',
      7,
      renderLabel('La conversación con Mandy'),
      [
        renderLabel('Bajar la tensión'),
        renderLabel('Seguirle el juego'),
        renderLabel('Cortar la conversación'),
      ],
      renderLabel(
        'Elige el tono que te guste. No abre un romance. Al salir busca la caja lanzada a la calle.',
      ),
      'at',
    ],
    [
      'arnold',
      10,
      renderLabel('La suerte de Arnold'),
      [renderLabel('Perdonarlo'), renderLabel('Matarlo'), renderLabel('Dejar pasar el tiempo')],
      renderLabel(
        'Dejarlo ir encaja con una partida contenida. Las guías discrepan sobre un posible pago posterior. No cuentes con él para financiar la campaña.',
      ),
      'fpw',
    ],
    [
      'dobbs',
      11,
      renderLabel('El tiburón en el pecio'),
      [renderLabel('Salvar a Dobbs'), renderLabel('Dejar que el tiburón lo alcance')],
      renderLabel(
        'Usa el arpón al aparecer el tiburón si quieres que Dobbs salga vivo. En la otra escena lo pierdes.',
      ),
      'f',
    ],
    [
      'casa',
      12,
      renderLabel('Antes del reencuentro'),
      [renderLabel('Arreglar la casa'), renderLabel('Omitir los arreglos')],
      renderLabel(
        'Prioriza la casa y los encargos de acogida. El color de las paredes es una elección estética.',
      ),
      'pt',
    ],
    [
      'collar',
      15,
      renderLabel('El regalo de Lucía'),
      [renderLabel('Comprar el collar'), renderLabel('Dejarlo pasar')],
      renderLabel(
        'Abre un detalle en el motel y añade un accesorio. Guarda dinero para recuperarlo más adelante.',
      ),
      'fp',
    ],
    [
      'ropa',
      17,
      renderLabel('La ropa de Lucía'),
      [renderLabel('Recogerla'), renderLabel('Ir sin ella')],
      renderLabel(
        'Haz la parada antes de la recogida. El reencuentro cambia según los preparativos que dejes hechos.',
      ),
      'pt',
    ],
    [
      'baile',
      18,
      renderLabel('La invitación de Lucía'),
      [renderLabel('Bailar con ella'), renderLabel('Rechazar la invitación')],
      renderLabel(
        'El baile aporta una escena. Las guías discrepan sobre cuánto afecta rechazarla a la relación.',
      ),
      'pt',
    ],
    [
      'banco',
      20,
      renderLabel('La respuesta en el banco'),
      ['Saved Cash', 'Say Nothing'],
      renderLabel(
        'Cuéntale que tenías ahorros. La respuesta del banco es la misma, pero la conversación con Lucía puede afectar al vínculo.',
      ),
      'wpt',
    ],
    [
      'perfil',
      21,
      renderLabel('Cómo resolver el encuentro'),
      [renderLabel('Incapacitar si el juego lo permite'), renderLabel('Usar fuerza letal')],
      renderLabel(
        'Para favorecer el perfil Professional, evita bajas opcionales. No confundas una baja obligatoria de la historia con una elección.',
      ),
      'w',
    ],
    [
      'recoger',
      26,
      renderLabel('La llamada al terminar el turno'),
      [renderLabel('Recogerla a tiempo'), renderLabel('Declinar'), renderLabel('Llegar tarde')],
      renderLabel(
        'Si aceptas, vigila la hora del juego y llega antes de las 16:00. Evita desvíos hasta recoger a Lucía.',
      ),
      'w',
    ],
    [
      'retiro',
      29,
      renderLabel('El plan de Brian'),
      [renderLabel('Hablarlo con Lucía'), renderLabel('Reservárselo')],
      renderLabel('Comparte la noticia. El silencio puede pesar en una conversación posterior.'),
      'pt',
    ],
    [
      'motel',
      38,
      renderLabel('El collar en recepción'),
      [
        renderLabel('Recuperarlo antes de irte'),
        renderLabel('Dejarlo en garantía'),
        renderLabel('No había collar'),
      ],
      renderLabel(
        'Si lo entregaste, salda la cuenta del motel antes de mudarte. Esperar durante la primera conversación no evita la garantía.',
      ),
      'pt',
    ],
    [
      'kolts',
      40,
      renderLabel('Los Kolts'),
      [renderLabel('Defuse dos veces'), renderLabel('Provocar')],
      renderLabel(
        'La primera respuesta calma el encuentro y evita el tiroteo. La segunda abre una pelea que puedes ahorrarte.',
      ),
      'ft',
    ],
    [
      'van',
      50,
      renderLabel('La furgoneta de Kyle'),
      [renderLabel('Pagar si tienes margen'), renderLabel('Llevártela sin pagar')],
      renderLabel('Pagar evita la persecución. La alternativa ahorra dinero, pero complica la entrega.'),
      'ft',
    ],
    [
      'club',
      61,
      renderLabel('El camerino de Mario'),
      [renderLabel('Aceptar el baile'), renderLabel('Rechazar el baile')],
      renderLabel(
        'Acepta para ver las escenas de Jason en el escenario y el rescate. Las dos ramas acaban en la caja fuerte.',
      ),
      'fa',
    ],
    [
      'verse',
      64,
      renderLabel('La estrofa de las Real Dimez'),
      [renderLabel('Primera estrofa'), renderLabel('Segunda estrofa')],
      renderLabel(
        'Escucha ambas si guardaste antes. La variante elegida se oye después en la radio. El orden aquí no indica una ventaja.',
      ),
      'pt',
    ],
    [
      'deal',
      64,
      renderLabel('La mercancía de la misión'),
      ['Pure', 'Cut'],
      renderLabel(
        'La primera opción simplifica la entrega de esta misión. La segunda deriva en una negociación con más respuestas.',
      ),
      'fp',
    ],
    [
      'halifax',
      65,
      renderLabel('El trato de Halifax'),
      [renderLabel('Aceptar la garantía'), renderLabel('Rechazar el trato')],
      renderLabel(
        'Aceptar habilita la trama del reloj Crowex. Si no llama, regresa a la tienda. Rechazarlo puede limitar esa secuencia.',
      ),
      'apt',
    ],
    [
      'halifax2',
      65,
      renderLabel('Al recuperar la estatua'),
      [renderLabel('Dejar vivo a Halifax'), renderLabel('Matarlo')],
      renderLabel(
        'Puedes recuperar la estatua por ambas vías. Perdonarlo es coherente con el perfil que buscas.',
      ),
      'p',
    ],
    [
      'kyle',
      73,
      renderLabel('El granero de Kyle'),
      [renderLabel('Esconderse y hablar con Kyle'), renderLabel('Ayudar a los agentes')],
      renderLabel(
        'Escondido verás la despedida de Kyle y el destino de los agentes. Al ayudarlos, Kyle muere y la rama ofrece una recompensa. Guarda antes para ver ambas.',
      ),
      'f',
    ],
    [
      'crates',
      91,
      renderLabel('Estado de las cajas'),
      [renderLabel('Las seis intactas'), renderLabel('Perdí alguna')],
      renderLabel(
        'La carga afecta al tiempo del atraco. Si buscas el recorrido limpio, repite desde aquí en cuanto pierdas una caja.',
      ),
      'cg',
    ],
    [
      'piscina',
      92,
      renderLabel('La oferta junto a la piscina'),
      [renderLabel('Rechazar el papel'), renderLabel('Participar')],
      renderLabel('Rechazar favorece la relación. Para ver el rodaje alternativo usa un guardado distinto.'),
      'p',
    ],
    [
      'monty',
      93,
      renderLabel('El interrogatorio de Monty'),
      [
        renderLabel('Esperar y dejarlo vivo'),
        renderLabel('Matarlo al final'),
        renderLabel('Interrumpir antes de tiempo'),
      ],
      renderLabel(
        'Deja que termine la escena. Cortarla pronto perjudica el golpe. Perdonar al final favorece Professional.',
      ),
      'pc',
    ],
    [
      'yago',
      95,
      renderLabel('Después del accidente'),
      [renderLabel('Intentar salvar a Yago'), renderLabel('Abandonarlo')],
      renderLabel(
        'La escena cambia y Yago muere en las dos ramas. Hazlo por la historia, no para buscar un rescate imposible.',
      ),
      'f',
    ],
    [
      'golpe',
      100,
      renderLabel('Resultado del golpe'),
      [
        renderLabel('Tres torres y salida rápida'),
        renderLabel('Menos tiempo con refuerzos'),
        renderLabel('Huida larga'),
      ],
      renderLabel(
        'Revisa las seis cajas del preparativo. Con las tres torres dispones de más margen. Prioriza los fajos para aprovechar la cámara. Si algo falla, conserva la rama larga para ver su persecución.',
      ),
      'cg',
    ],
    [
      'felipe',
      111,
      renderLabel('La última oportunidad de Felipe'),
      [
        renderLabel('Perdonarlo y recoger su regalo'),
        renderLabel('Cobrar la recompensa de Andrea'),
        renderLabel('La misión no apareció'),
      ],
      renderLabel(
        'Si está disponible, hazlo antes de Power Play. Perdonar desbloquea su regalo. La otra vía paga 20.000 $. Revisa primero cómo terminó el atraco.',
      ),
      'fp',
    ],
    [
      'eddie',
      112,
      renderLabel('La inversión de Eddie'),
      [renderLabel('Negarse y salir'), renderLabel('Pagar 50.000 $'), renderLabel('Enfrentar a Eddie')],
      renderLabel(
        'Rechaza la oferta para proteger el ahorro. El NFT no compensa el pago y puedes escapar sin comprarlo.',
      ),
      'f',
    ],
    [
      'nate',
      114,
      renderLabel('El entrenamiento con Nate'),
      [renderLabel('Rechazar'), renderLabel('Aceptar')],
      renderLabel(
        'Decide antes del entrenamiento. La oferta puede facilitar los ejercicios y cambia la apariencia de Lucía. Si quieres conservar su aspecto, recházala.',
      ),
      'fap',
    ],
    [
      'gustavo',
      126,
      renderLabel('El destino de Gustavo'),
      [renderLabel('No intervenir'), renderLabel('Intervenir')],
      renderLabel(
        'Aunque algunas guías presentan dos respuestas, no documentan que puedas salvarlo. No sacrifiques una partida por perseguir otra recompensa.',
      ),
      'p',
    ],
    [
      'vip',
      134,
      renderLabel('Las tres mesas VIP'),
      [
        renderLabel('Donatello, desarrollador y KD'),
        renderLabel('Donatello, desarrollador y Jimmy'),
        renderLabel('Otra combinación personal'),
      ],
      renderLabel(
        'La primera combinación busca difusión y dinero. Cambia a KD por Jimmy para ver su aparición. Anota tu trío y la recaudación si pruebas otras mezclas.',
      ),
      'vf',
    ],
    [
      'omar',
      135,
      renderLabel('La decisión sobre Omar'),
      [renderLabel('Dejarlo vivo'), renderLabel('Matarlo')],
      renderLabel(
        'Dejarlo vivo favorece Professional. La alternativa endurece el perfil. Comprueba ambos protagonistas al salir del aeropuerto.',
      ),
      'fp',
    ],
    [
      'llamada',
      138,
      renderLabel('La devolución de llamada'),
      [renderLabel('Llamar a Valentina'), renderLabel('Esperar')],
      renderLabel(
        'Llámala para avanzar antes. Esperar alarga la transición sin ofrecer otro desenlace conocido.',
      ),
      'p',
    ],
    [
      'pareja',
      140,
      renderLabel('El futuro de la pareja'),
      [renderLabel('Seguir juntos'), renderLabel('Separarse'), renderLabel('No apareció la elección')],
      renderLabel(
        'Si aparece la conversación de ruptura, prioriza seguir juntos para buscar la ruta familiar. Un vínculo bajo puede llevar la historia a la torre.',
      ),
      'pb',
    ],
    [
      'mattia',
      144,
      renderLabel('La petición de Mattia'),
      [renderLabel('Ayudar'), renderLabel('Negarse')],
      renderLabel(
        'Aceptar abre la conducción al hospital. Elige el coche del garaje antes de perder tiempo y vigila el reloj. Rechazar acorta la misión.',
      ),
      'fp',
    ],
    [
      'mendez',
      149,
      renderLabel('El trato de Méndez'),
      ['Shoot', 'Take Deal'],
      renderLabel(
        'Para la reunión familiar, rechaza el trato con Shoot. Si aceptas, sigue la entrega de archivos y la traición del pantano. Con una ruptura previa también puede cambiar la localización final.',
      ),
      'eb',
    ],
    [
      'puente',
      150,
      renderLabel('El bloqueo del puente'),
      ['Swim For It', 'No Surrender', renderLabel('Apareció la torre')],
      renderLabel(
        'Para sobrevivir, elige Swim For It. No Surrender lleva a la muerte de ambos. Si la escena transcurre en la torre, revisa la decisión de pareja en la misión 140.',
      ),
      'eb',
    ],
    [
      'salida',
      150,
      renderLabel('Tras elegir Swim For It'),
      [renderLabel('Exit sin armas'), renderLabel('Salir armados'), renderLabel('No llegué al puente')],
      renderLabel(
        'Espera la indicación y sal sin armas. Si salen armados, revisa los dos perfiles. Para la reunión con Tomás prepara antes el vínculo, los perfiles y el ahorro familiar.',
      ),
      'eb',
    ],
    [
      'torre',
      150,
      renderLabel('Si acabaste en la torre'),
      ['Stay Down', 'Defend Jason', renderLabel('Fui por otra rama')],
      renderLabel(
        'Esta rama decide el destino de Lucía. Quedarse abajo es la vía para conservarla con vida. Defender a Jason arriesga a ambos. La reunión familiar requiere volver a un guardado anterior.',
      ),
      'eb',
    ],
    [
      'kirk',
      157,
      renderLabel('El encargo de Kirk'),
      [renderLabel('Disparar a Mr. Mangrove'), renderLabel('Disparar a Kirk'), renderLabel('No disparar')],
      renderLabel(
        'El primer resultado es la ruta de los 10.000 $. Para estudiar los otros desenlaces, guarda antes de la salida nocturna y conserva al mismo protagonista.',
      ),
      'k',
    ],
  ];

  /* Edition 8.1 · all progress is personal input. A visit is never interpreted as proof of acquisition. */
  const choices81 = new Map(),
    icons81 = {};
  for (const row of forks81) {
    const key = 'm' + row[1];
    if (!choices81.has(key)) choices81.set(key, []);
    choices81.get(key).push(row);
  }
  // The three categories added with the player reports borrow the colour and line drawing of their closest relative.
  for (const [k, q] of [
    ['wildlife', 'rare-animals'],
    ['weapon-pickups', 'unique-weapons'],
    ['vehicle-spawns', 'standout-vehicles'],
  ])
    art81[k] ??= art81[q];
  for (const [key, [, path]] of Object.entries(art81)) icons81[key] = new Path2D(path);
  const mList81 = all.filter((x) => x.layer === 'mision' || x.type === 'm-secundaria');
  const cat81 = new Map();
  for (const p of A8.points) {
    if (!cat81.has(p[1])) cat81.set(p[1], []);
    cat81.get(p[1]).push(p);
  }
  const found81 = (p) => !!flag8(p).o;
  const picked81 = (id) => renderLabel(leerExtra8('finalChoice81' + id, ''));
  function icon81(key) {
    if (spot9.has(key)) return sign9(key);
    const [color, d] = art81[key],
      s = el('span', 'sign81');
    const ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg'),
      p = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', d);
    svg.append(p);
    s.style.setProperty('--h81', color);
    s.append(svg);
    return s;
  }
  function refList81(code) {
    return actions(...[...code].map((k) => ref8(...docs81[k])));
  }
  function lead81(id) {
    const a = D.details[id];
    const priority = a?.text.find((t) =>
      /Antes de seguir|elección recomendada|Before you continue|recommended choice/i.test(t),
    );
    if (priority) return priority.slice(priority.indexOf(':') + 1).trim();
    const tips = a?.text.find(
      (t) =>
        /^(?:Perdibles y premios|Sigilo y sin muertes|Missables and rewards|Stealth and non-lethal tactics):/.test(
          t,
        ) && t.length > 64,
    );
    return tips ? tips.slice(tips.indexOf(':') + 1).trim() : a?.steps?.at(-1) || '';
  }
  function forkCard81(item, fromLog = false) {
    const [id, num, question, options, why, refs] = item,
      host = el('article', 'fork81');
    if (fromLog) host.append(button(byId.get('m' + num).title, () => show('m' + num), 'back81'));
    host.append(el('p', 'eyebrow', question), el('h4', '', options[0]), el('p', '', why));
    const label = el('small', 'live81');
    label.setAttribute('role', 'status');
    const row = el('div', 'opt81');
    let controls = [];
    const choose = (v) => {
      if (!guardarExtra8('finalChoice81' + id, rawChoice(v))) {
        label.textContent = renderLabel('No se pudo guardar. Haz una copia de esta sesión.');
        return;
      }
      mark();
      refresh81();
      if (fromLog) counts81();
    };
    const mark = () => {
      const value = picked81(id);
      for (const [btn, v] of controls) setState(btn, value === v);
      label.textContent = options.includes(value)
        ? renderLabel('Mi elección · ') + value
        : renderLabel('Sin decisión registrada');
    };
    for (const v of options) {
      const b = button(v, () => choose(picked81(id) === v ? '' : v));
      row.append(b);
      controls.push([b, v]);
    }
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', renderLabel('Mi elección en ') + question);
    const sources = section(renderLabel('Contrastar la decisión'));
    sources.append(refList81(refs));
    host.append(row, label, sources);
    mark();
    return host;
  }
  function review81(host, x, steps) {
    const deck = el('div', 'brief81'),
      choices = choices81.get(x.id) || [],
      advice = lead81(x.id);
    const tools = actions();
    const stepsBtn = button(
      renderLabel('Ver objetivos'),
      () => {
        steps.open = true;
        steps.scrollIntoView({ block: 'center' });
        steps.querySelector('input:not(:checked)')?.focus({ preventScroll: true });
      },
      'cta',
    );
    tools.append(stepsBtn);
    if (choices.length)
      tools.append(
        button(renderLabel('Mis decisiones · ') + choices.length, () => {
          sec.open = true;
          sec.scrollIntoView({ block: 'start' });
        }),
      );
    const order = mList81.indexOf(x),
      next = mList81
        .slice(order + 1)
        .find(
          (y) =>
            current(y.id).status !== 'done' &&
            (x.type === 'm-secundaria' ? y.type === 'm-secundaria' : y.layer === 'mision'),
        );
    if (next) tools.append(button(renderLabel('Siguiente ficha · ') + next.id.slice(1), () => show(next.id)));
    deck.append(tools);
    const sec = section(renderLabel('Decisiones · ') + choices.length, choices.length > 0);
    sec.classList.add('branch81');
    if (choices.length) {
      sec.append(
        el(
          'small',
          '',
          renderLabel(
            'Recomendaciones para ver la historia y favorecer la ruta familiar. Pulsa tu opción para registrarla y repite para desmarcarla.',
          ),
        ),
      );
      for (const choice of choices) sec.append(forkCard81(choice));
      sec.append(button(renderLabel('Todas mis decisiones'), () => log81('choices')));
      deck.append(sec);
    }
    if (advice) {
      const extra = section(
        choices.length ? renderLabel('Consejo de la ficha') : renderLabel('Antes de avanzar'),
        true,
      );
      extra.append(el('p', '', advice));
      deck.append(extra);
    }
    if (!choices.length)
      deck.append(
        el(
          'small',
          '',
          renderLabel(
            'No se ha documentado aquí otra rama de esta misión. Puedes anotar una alternativa en la ficha.',
          ),
        ),
      );
    const clues = all.filter((y) => y.layer === 'easter' && y.anchor === '#' + x.id);
    if (clues.length) {
      const secret = section(renderLabel('Detalles y guiños de la misión · ') + clues.length, true);
      for (const other of clues) secret.append(line(button(other.title, () => show(other.id))));
      deck.append(secret);
    }
    const guide = host.querySelector('.guide8');
    if (guide) guide.querySelector('#nextObjective8').after(deck);
    else host.prepend(deck);
  }
  function trackPair81(box, p, id) {
    // This mapping is a candidate. Only a user confirmation can update the record on the other side.
    if (!p || !id || p[10] !== id || !byId.has(id)) return;
    const x = byId.get(id),
      source = el('div', 'pair81');
    source.append(
      el(
        'small',
        '',
        renderLabel(
          'Coincidencia única de nombre y categoría. Al marcar «Conseguido» se actualiza también esta ficha. Comprueba la zona.',
        ),
      ),
    );
    if (box.classList.contains('focus8')) {
      const label = el('small', 'live81');
      label.setAttribute('role', 'status');
      if (current(id).status !== 'done') {
        const b = button(renderLabel('Completar también la ficha'), () => {
          const durable = patch(id, { status: 'done' }, false);
          if (durable && !locked && current(id).status === 'done') {
            b.disabled = true;
            label.textContent = renderLabel('Ficha marcada. Puedes cambiar su estado desde la ficha.');
            refresh81();
          } else label.textContent = renderLabel('Revisa la ficha y la copia de progreso.');
        });
        source.append(el('p', '', x.title), b, label);
      } else source.append(el('p', '', renderLabel('✓ Ficha completada · ') + x.title));
    } else {
      const b = button('', () => {
        if (sharedMark82(p, !found81(p))) {
          render();
          refresh81();
          const target = $('body').querySelector('select[aria-label="' + renderLabel('Estado de la ficha') + '"]');
          if (target) target.value = current(id).status;
        } else source.append(el('small', '', renderLabel('No se guardó el cambio.')));
      });
      const render = () => {
        b.textContent =
          (found81(p)
            ? renderLabel('✓ Conseguido en el mapa')
            : renderLabel('Marcar conseguido en el mapa')) +
          ' · Ref. ' +
          p[11];
        setState(b, found81(p));
      };
      render();
      source.append(line(b));
    }
    box.append(source);
  }
  function counts81() {
    const el81 = $('howMany81');
    if (el81)
      el81.textContent =
        forks81.filter((r) => r[3].includes(picked81(r[0]))).length +
        renderLabel(' de ') +
        forks81.length +
        renderLabel(' decisiones registradas');
  }
  function refresh81() {
    home9();
    const count = $('logCount81');
    if (!count) return;
    const n = mList81.filter((x) => current(x.id).status === 'done').length;
    const points = Object.entries(memory.extras8).filter(([k, v]) => k.startsWith('map') && v.value.o).length;
    count.textContent =
      number(points) +
      (points === 1 ? renderLabel(' conseguido') : renderLabel(' conseguidos')) +
      renderLabel(' en el mapa · ') +
      n +
      renderLabel('/200 fichas de misión');
    const input = $('last81');
    if (input) {
      const latest = Object.entries(memory.extras8)
        .filter(([k]) => k.startsWith('map') && map8by.has(k.slice(3)))
        .sort(([, a], [, b]) => b.updated.localeCompare(a.updated))[0];
      input.hidden = !latest;
      if (latest) {
        const p = map8by.get(latest[0].slice(3));
        input.textContent = renderLabel('Último cambio · ') + p[4];
        input.onclick = () => atlas8('', p[0]);
      }
    }
  }
  function log81(tab = 'pins') {
    const host = modal(
      renderLabel('Mi aventura'),
      tab === 'choices' ? 'decisiones' : tab === 'missions' ? 'capitulos' : 'aventura',
    );
    const parent = el('div', 'log81'),
      nav = el('div', 'nav81');
    for (const [k, t] of [
      ['pins', renderLabel('En el mapa')],
      ['choices', renderLabel('Decisiones')],
      ['missions', renderLabel('Misiones')],
    ]) {
      const b = button(t, () => log81(k));
      setState(b, k === tab);
      nav.append(b);
    }
    host.append(nav, parent);
    if (tab === 'choices') {
      const n = el('p', 'eyebrow');
      n.id = 'howMany81';
      parent.append(n);
      counts81();
      parent.append(
        el(
          'p',
          '',
          renderLabel(
            'La opción destacada explica cómo favorecer la reunión familiar, ver una escena o buscar una recompensa. Guarda por separado antes de probar una alternativa. Cada elección se registra solo aquí.',
          ),
        ),
        actions(
          button(renderLabel('Comparar desenlaces'), () => finales8()),
          button(renderLabel('Preparación del 100 %'), () => finales8('100')),
        ),
      );
      const search = el('div', 'filters81'),
        field = inputField(search, renderLabel('Buscar decisión'), '', 'search'),
        state = pick(
          search,
          renderLabel('Registro'),
          [
            ['', renderLabel('Todas')],
            ['todo', renderLabel('Por decidir')],
            ['done', renderLabel('Elegidas')],
          ],
          '',
        );
      const list = el('div', 'grid81');
      parent.append(search, list);
      const drawList = () => {
        list.replaceChildren();
        for (const r of forks81) {
          if (state.value && (state.value === 'done') !== r[3].includes(picked81(r[0]))) continue;
          const x = byId.get('m' + r[1]);
          if (!fold(x.title + ' ' + r.slice(2, 5).flat().join(' ')).includes(fold(field.value))) continue;
          list.append(forkCard81(r, true));
        }
        if (!list.children.length)
          list.append(el('p', 'note', renderLabel('No hay coincidencias con este filtro.')));
      };
      field.oninput = state.onchange = drawList;
      drawList();
      return;
    }
    if (tab === 'missions') {
      parent.append(
        el('p', 'eyebrow', renderLabel('200 fichas · 1.007 objetivos')),
        el(
          'p',
          '',
          renderLabel(
            'Se cuentan por separado las fichas completadas y sus objetivos. Termina las tareas que te faltan y confirma el estado de cada misión. Los preparativos y las actividades opcionales también están incluidos.',
          ),
        ),
      );
      for (const [k, n] of [
        ['c0', renderLabel('Prólogo')],
        ...Array.from({ length: 5 }, (_, i) => ['c' + (i + 1), renderLabel('Capítulo ') + (i + 1)]),
        ['side', renderLabel('Secundarias')],
        ['optional', renderLabel('Opcionales de la historia')],
      ]) {
        const list = mList81.filter((x) =>
          k === 'side'
            ? x.type === 'm-secundaria'
            : k === 'optional'
              ? x.type === 'm-opcional'
              : k === 'c' + D.chapters[x.id],
        );
        const a = list.filter((x) => current(x.id).status === 'done').length,
          b = list.reduce((sum, x) => sum + current(x.id).checked.length, 0),
          t = list.reduce((sum, x) => sum + D.details[x.id].steps.length, 0);
        const b1 = button('', () => walk8(k), 'mission81');
        b1.append(
          el('b', '', n),
          el(
            'small',
            '',
            a + '/' + list.length + entryUnit(list.length) + ' · ' + b + '/' + t + objectiveUnit(t),
          ),
        );
        const meter = el('progress');
        meter.max = t;
        meter.value = b;
        meter.setAttribute('aria-label', n + renderLabel(' · objetivos'));
        b1.append(meter);
        parent.append(b1);
      }
      parent.append(
        el('small', '', renderLabel('La vista de opcionales también se incluye en cada capítulo.')),
      );
      const active = mList81.filter(
        (x) =>
          current(x.id).status !== 'done' &&
          (current(x.id).status === 'playing' || current(x.id).checked.length),
      );
      if (active.length) parent.append(el('h3', '', renderLabel('En marcha')));
      for (const x of active) parent.append(line(button(x.title, () => show(x.id))));
      return;
    }
    const pts = A8.points,
      done = pts.filter(found81),
      touched = pts.filter((p) => flag8(p).d);
    parent.append(
      el(
        'p',
        'eyebrow',
        number(done.length) +
          renderLabel(' conseguidos · ') +
          number(touched.length) +
          renderLabel(' visitados'),
      ),
      el(
        'p',
        '',
        renderLabel(
          '«Visitado» recuerda dónde estuviste. «Conseguido» guarda lo que recogiste, completaste o descubriste. Las dos marcas se pueden modificar por separado. Para ver qué pide el juego, abre Objetivo 100 %.',
        ),
      ),
    );
    parent.append(
      actions(
        button(renderLabel('Mis hallazgos'), () => atlas8('', '', 'got')),
        button(renderLabel('Visité y me falta'), () => atlas8('', '', 'miss')),
        button(renderLabel('Con notas'), () => atlas8('', '', 'memo')),
        button(renderLabel('Mapa de pendientes'), () => atlas8('', '', 'want')),
      ),
    );
    const query = el('div', 'filters81'),
      seek = inputField(query, renderLabel('Buscar entre los 112 iconos'), '', 'search'),
      pickGroup = pick(
        query,
        renderLabel('Ver categorías'),
        [
          ['', renderLabel('Todas')],
          ['started', renderLabel('Empezadas')],
          ['complete', renderLabel('Completadas')],
          ['rest', renderLabel('Con pendientes')],
        ],
        '',
      );
    const list = el('div', 'collection81');
    parent.append(query, list);
    const paint = () => {
      list.replaceChildren();
      for (const group of Object.keys(group8)) {
        const box = el('section', 'set81'),
          inside = el('div', 'grid81');
        const keys = [...cat81.keys()]
          .filter((k) => A8.categories[k][1] === group)
          .sort((a, b) => A8.categories[a][0].localeCompare(A8.categories[b][0], renderLabel('es')));
        for (const k of keys) {
          const items = cat81.get(k),
            v = items.filter((p) => flag8(p).d).length,
            n = items.filter(found81).length,
            label = A8.categories[k][0];
          if (!fold(group + ' ' + label + ' ' + k).includes(fold(seek.value))) continue;
          if (
            (pickGroup.value === 'started' && !v && !n) ||
            (pickGroup.value === 'complete' && n !== items.length) ||
            (pickGroup.value === 'rest' && n === items.length)
          )
            continue;
          const a = button('', () => atlas8(k), 'key81');
          a.dataset.kind = k;
          const col = el('span'),
            meter = el('progress');
          meter.max = items.length;
          meter.value = n;
          meter.setAttribute('aria-label', label + renderLabel(' · conseguidos'));
          col.append(
            el('b', '', label),
            el('small', '', n + renderLabel(' de ') + items.length + ' · ' + v + renderLabel(' visitados')),
            meter,
          );
          a.append(icon81(k), col);
          inside.append(a);
        }
        if (inside.children.length) {
          box.append(el('h3', '', group), inside);
          list.append(box);
        }
      }
      if (!list.children.length)
        list.append(el('p', 'note', renderLabel('Todavía no hay categorías para este filtro.')));
    };
    seek.oninput = pickGroup.onchange = paint;
    paint();
  }

  /* Leonida 8.2 · Personal edition, December 2026. No media copied from the game. */
  /* Mission narratives are loaded for the selected language. */
  const chapter82 = (x) =>
    D.chapters[x.id] === 0
      ? renderLabel('Prólogo')
      : D.chapters[x.id]
        ? renderLabel('Capítulo ') + D.chapters[x.id]
        : renderLabel('Secundaria');
  const backgrounds82 = [
    renderLabel('Los canales'),
    renderLabel('La carretera'),
    renderLabel('Los manglares'),
    renderLabel('La avenida'),
    renderLabel('La pista'),
    renderLabel('El puente'),
  ];
  function scene82(x) {
    const q = fold(
      x.title +
        ' ' +
        x.sub +
        ' ' +
        (D.details[x.id]?.text.find((t) => t.startsWith(renderLabel('Lugar:'))) || ''),
    );
    for (const [id, re] of [
      [4, /avion|pista de aterrizaje|air(port|field|strip)|dodo|helicopter|cargo plane/],
      [2, /grassriver|pantano|mangrove|swamp|skunk ape|arbol|kirk/],
      [0, /key(s| west)|port|sea|boat|marina|dive|pesca|costa|papa|barco|ocean/],
      [3, /downtown|club|hotel|beach|strip|vice city/],
      [1, /motel|highway|rally|racing|garage|taller/],
      [5, /bridge|puente|river|cayo/],
    ])
      if (re.test(q)) return id;
    return (Number(x.id.slice(1)) || x.title.length) % 6;
  }
  function illustration82(x, mini = false) {
    const slot = typeof x === 'number' ? x : scene82(x);
    const art = el('span', 'art82 tile' + slot + (mini ? ' mini82' : ''));
    if (typeof x !== 'number' && /^m\d+$/.test(x.id)) art.append(poster9(x.id));
    if (mini) {
      art.setAttribute('aria-hidden', 'true');
      return art;
    }
    const mark = el(
      'span',
      'eyeline82',
      typeof x === 'number'
        ? renderLabel('LEONIDA   /   ARCHIVO DE VIAJE')
        : renderLabel('N.º ') +
            x.id.slice(1).padStart(3, '0') +
            '   /   ' +
            chapter82(x).toLocaleUpperCase(renderLabel('es')),
    );
    const foot = el('span', 'sign82', renderLabel('Arte original  ·  ') + backgrounds82[slot]);
    art.append(mark, foot);
    return art;
  }
  // One remote photograph at a time. Network failures leave the illustration,
  // the source and navigation usable. No image is copied into the save file.
  // Mission previews stay local until an image enters the visible list.
  // File-based offline previews can exit early. WebView connectivity is resolved by the native image client.
  const remote83 = () => allowPhotos && navigator.onLine !== false;
  const photos83 = (id) => A8.photos[id] || [];
  const entered83 = new WeakMap();
  const watch83 = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target;
        watch83.unobserve(node);
        if (node.isConnected) entered83.get(node)?.();
      }
    },
    { rootMargin: '22px' },
  );
  function preview83(x) {
    const frame = illustration82(x, true),
      url = photos83(x.id);
    frame.classList.add('cover83');
    if (frame.querySelector('.art9')) frame.classList.add('own83');
    const tag = el('span', 'tag83', renderLabel('Arte · ') + x.id.slice(1));
    frame.append(tag);
    if (!url.length) return frame;
    const load = () => {
      if (!frame.isConnected || !remote83() || frame.querySelector('img:not(.art9)')) return;
      const img = el('img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';
      let k = Math.min(url.length - 1, info9(x.id)[0]);
      img.onload = () => {
        if (img.isConnected) {
          img.classList.add('ok83');
          tag.textContent = url.length + ' ' + (url.length === 1 ? 'foto' : 'fotos');
        }
      };
      img.onerror = () => {
        if (k > 0 && frame.isConnected) {
          k = 0;
          img.src = url[k];
        } else img.remove();
      };
      frame.prepend(img);
      img.src = small9(url[k]);
    };
    entered83.set(frame, load);
    watch83.observe(frame);
    return frame;
  }
  addEventListener('online', () => {
    for (const box of document.querySelectorAll('.cover83')) watch83.observe(box);
    const retry = document.querySelector('#detail[open] .view82 .retry83');
    if (retry) retry.click();
  });
  function photoRoll83() {
    const host = modal(renderLabel('Misiones en imágenes'), 'fotos'),
      pane = el('div', 'album83'),
      tools = el('div', 'filters8');
    const q = inputField(tools, renderLabel('Buscar una misión'), '', 'search', 100);
    q.placeholder = renderLabel('Nombre, número, lugar…');
    const chap = pick(
      tools,
      renderLabel('Capítulo'),
      [['', renderLabel('Todos')], ...Array.from(new Set(mList81.map(chapter82)), (s) => [s, s])],
      '',
    );
    const status = pick(
      tools,
      renderLabel('Progreso'),
      [
        ['', renderLabel('Todas')],
        ['todo', renderLabel('Pendientes')],
        ['done', renderLabel('Completadas')],
        ['fav', renderLabel('Favoritas')],
      ],
      '',
    );
    const count = el('p', 'eyebrow'),
      hint = el(
        'p',
        'source83',
        renderLabel(
          'Escenas reales enlazadas a PowerPyx y GTA BOOM. La miniatura redonda es la ilustración propia de cada misión y se ve también sin conexión.',
        ),
      );
    host.append(tools, count, hint, pane);
    function showPhotos() {
      const terms = fold(q.value).split(/\s+/).filter(Boolean);
      const subset = mList81.filter((x) => {
        const r = current(x.id);
        return (
          (!chap.value || chap.value === chapter82(x)) &&
          (!status.value ||
            (status.value === 'fav'
              ? r.favorite
              : status.value === 'done'
                ? r.status === 'done'
                : r.status !== 'done')) &&
          terms.every((t) => (/^\d+$/.test(t) ? +x.id.slice(1) === +t : x.terms.includes(t)))
        );
      });
      count.textContent =
        subset.length +
        renderLabel(' de 200 fichas  ·  ') +
        subset.filter((x) => current(x.id).status === 'done').length +
        renderLabel(' completadas');
      album9(pane, subset);
      for (const x of []) {
        const r = current(x.id),
          b = button('', () => show(x.id), 'albumRow83');
        b.append(
          preview83(x),
          el('strong', '', x.title),
          el(
            'small',
            '',
            chapter82(x) +
              '  ·  ' +
              r.checked.length +
              '/' +
              D.details[x.id].steps.length +
              renderLabel(' objetivos') +
              (r.status === 'done' ? ' · ✓' : ''),
          ),
        );
        pane.append(b);
      }
    }
    if (roll9.pick) {
      chap.value = roll9.pick;
      roll9.pick = '';
    }
    q.oninput = chap.onchange = status.onchange = showPhotos;
    showPhotos();
  }
  function launch83() {
    $('roll83').onclick = photoRoll83;
    $('map3d83').onclick = () => {
      atlas8();
      $('body').querySelector('.depthMode82').click();
    };
    $('zones83').onclick = () => atlas8();

    atlas8('', '', '', true);
    $('scheme83').ontoggle = () => {
      if ($('scheme83').open) requestAnimationFrame(drawMap);
    };
  }

  function gallery82(x, p) {
    const related = x?.id === 'm78',
      urls = p ? ['https://gta6help.com/images/map/places/' + p[9]] : A8.photos[x.id] || [];
    const wrap = el('div', 'media82' + (p ? ' point82' : '')),
      page = el('div', 'projector82'),
      stage = el('div', 'view82'),
      line = el('div', 'cap82');
    const credit = p ? 'GTA6Help' : related ? 'GTA BOOM' : 'PowerPyx',
      count = el('span'),
      caption = el('span', 'wait82'),
      zoom = button(
        renderLabel('Ampliar'),
        () => {
          const big = page.classList.toggle('big82');
          zoom.textContent = big ? renderLabel('Reducir') : renderLabel('Ampliar');
          page.scrollIntoView({ block: 'nearest' });
        },
        'zoom82',
      );
    let idx = 0;
    const left = button('‹', () => draw(idx - 1)),
      right = button('›', () => draw(idx + 1));
    left.setAttribute('aria-label', renderLabel('Captura anterior'));
    right.setAttribute('aria-label', renderLabel('Captura siguiente'));
    count.setAttribute('aria-live', 'polite');
    if (!urls.length) return wrap;
    const film = el('div', 'strip83');
    if (!p && urls.length > 1) {
      film.setAttribute('aria-label', renderLabel('Miniaturas de la misión'));
      const redraw = () => {
        const restore = film.contains(document.activeElement);
        film.replaceChildren();
        const off = Math.max(0, Math.min(idx - 2, urls.length - 5));
        for (let k = off; k < Math.min(off + 5, urls.length); k++) {
          const box = button('', () => draw(k), 'slide83');
          box.setAttribute('aria-label', renderLabel('Ver foto ') + (k + 1));
          setState(box, k === idx);
          box.append(el('span', '', String(k + 1)));
          if (remote83()) {
            const img = el('img');
            img.alt = '';
            img.referrerPolicy = 'no-referrer';
            img.loading = 'lazy';
            img.decoding = 'async';
            img.onload = () => img.classList.add('ok83');
            img.onerror = () => img.remove();
            img.src = urls[k];
            box.prepend(img);
          }
          film.append(box);
        }
        if (restore) film.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      };
      film.paint83 = redraw;
    }
    const nav = el('div', 'framebar82'),
      go = el('select');
    go.setAttribute('aria-label', renderLabel('Elegir captura'));
    urls.forEach((_, j) => option(go, String(j), renderLabel('Foto ') + (j + 1) + ' / ' + urls.length));
    go.onchange = () => draw(Number(go.value));
    if (urls.length > 1) nav.append(left, go, right);
    nav.append(zoom);
    page.append(stage, line, nav);
    if (film.paint83) page.append(film);
    const note = el(
      'small',
      'sourcing82',
      related
        ? renderLabel('GTA BOOM · Segundo pago en BuckMe. El vídeo permite compararlo con el primer pago.')
        : p
          ? renderLabel('Captura del lugar · GTA6Help')
          : renderLabel('Capturas de la guía · PowerPyx'),
    );
    if (related)
      page.append(
        note,
        ref8(
          renderLabel('Fuente · GTA BOOM'),
          'https://www.gtaboom.com/gta-6-send-more-money-to-lorena-walkthrough-3feb',
        ),
        ref8(renderLabel('Ver los dos pagos en vídeo'), 'https://www.youtube.com/watch?v=MkRI_eLW9RI'),
      );
    else page.append(note);
    function draw(j) {
      idx = (j + urls.length) % urls.length;
      go.value = String(idx);
      film.paint83?.();
      const url = urls[idx],
        source = ref8(renderLabel('Abrir original'), url);
      count.textContent = credit + '  ·  ' + (idx + 1) + ' / ' + urls.length;
      line.replaceChildren(count, source);
      stage.replaceChildren();
      zoom.disabled = true;
      caption.textContent = renderLabel('Abriendo captura…');
      const retry = button(renderLabel('Reintentar'), () => draw(idx), 'retry83');
      if (x && !allowPhotos) retry.hidden = true;
      const failed = () => {
        caption.textContent = renderLabel(
          'Esta captura no ha cargado. Prueba otra foto o vuelve a intentarlo.',
        );
        stage.replaceChildren(caption, retry);
        wrap.classList.remove('ready83');
      };
      if (!remote83()) {
        failed();
        if (!allowPhotos)
          caption.textContent = english
            ? 'Choose Online photos in the header to load linked images.'
            : 'Activa Fotos en línea en la cabecera para cargar las imágenes enlazadas.';
        return;
      }
      const photo = el('img');
      photo.alt =
        (related ? renderLabel('Segundo pago en BuckMe') : p ? p[4] : x.title) +
        renderLabel(' · imagen ') +
        (idx + 1) +
        renderLabel(' de ') +
        urls.length +
        ' · ' +
        credit;
      photo.referrerPolicy = 'no-referrer';
      photo.decoding = 'async';
      photo.onload = () => {
        if (photo.parentNode === stage && photo.naturalWidth) {
          zoom.disabled = false;
          caption.remove();
          stage.classList.add('loaded82');
          wrap.classList.add('ready83');
        }
      };
      photo.onerror = () => {
        if (photo.parentNode === stage) failed();
      };
      stage.classList.remove('loaded82');
      stage.append(photo, caption);
      photo.src = url;
      photo.onclick = () => zoom.click();
    }
    let down;
    stage.onpointerdown = (e) => {
      down = [e.clientX, e.clientY];
    };
    stage.onpointerup = (e) => {
      if (!down || urls.length < 2) return;
      const dx = e.clientX - down[0],
        dy = e.clientY - down[1];
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        draw(idx + (dx < 0 ? 1 : -1));
      }
      down = null;
    };
    wrap.show9 = draw;
    draw(p ? 0 : Math.min(urls.length - 1, info9(x.id)[0]));
    wrap.append(page);
    return wrap;
  }
  function move82(node, where) {
    if (node) where.append(node);
  }
  const practiceLink82 = (s, n) => ref8(s, 'https://www.youtube.com/watch?v=0RT6qeGwP1g&t=' + n + 's');
  const guides82 = () =>
    actions(
      ref8(
        renderLabel('Controles · GTABase'),
        'https://www.gtabase.com/es/gta-6/articulos/guia-de-sigilo-en-combate-de-gta-6',
      ),
      ref8(
        renderLabel('Experiencias · Reddit'),
        'https://www.reddit.com/r/GTAVI/comments/1y60xw7/any_tips_for_stealth_in_gta_6/',
      ),
      ref8(renderLabel('30 consejos · YouTube'), 'https://www.youtube.com/watch?v=ycphR7kiG3M'),
    );
  const pro82 = [
    [
      renderLabel('Sigilo'),
      renderLabel(
        'Antes de cruzar una puerta, detente un ciclo de patrulla. En PS5, activa Focus con L3 + R3 para observar. Si puedes bordear al guardia, conserva la ruta despejada.',
      ),
      'Focus',
      581,
      renderLabel('Conos de visión'),
      120,
    ],
    [
      renderLabel('Trayecto'),
      renderLabel(
        'Marca tu salida antes de arrancar. Conduce un primer intento sin atajos y reserva el segundo para mejorar el tiempo. Si pierdes el control, levanta el acelerador y protege a los peatones.',
      ),
      renderLabel('Indicadores'),
      980,
      renderLabel('Sin alerta'),
      1264,
    ],
    [
      renderLabel('Exploración'),
      renderLabel(
        'Divide el recorrido por grupos de tres puntos cercanos. Marca «Visitado» cuando llegues. Usa «Conseguido» solo cuando el juego registre el hallazgo. Anota el último punto antes de salir.',
      ),
      renderLabel('Minimapa'),
      82,
      renderLabel('Ajustes'),
      207,
    ],
    [
      renderLabel('Bajo presión'),
      renderLabel(
        'Si el guion inicia la alerta, conserva la cobertura y comprueba si el siguiente marcador deja avanzar. Si el objetivo permite incapacitar, elige la opción no letal. Un arma silenciada todavía puede causar bajas.',
      ),
      renderLabel('Medidor de ruido'),
      82,
      renderLabel('Tras una alerta'),
      1593,
    ],
    [
      renderLabel('Conversación'),
      renderLabel(
        'Prueba una respuesta distinta en una ranura aparte. Guarda aquí la elección y su consecuencia antes de avanzar. No añadas un combate a una tarea que solo pide hablar, llamar o pagar.',
      ),
      renderLabel('Ajustes'),
      207,
      renderLabel('Detección'),
      45,
    ],
    [
      renderLabel('Plan discreto'),
      renderLabel(
        'Observa desde fuera del marcador. Reduce el ruido, vigila la señal de detección del minimapa y espera antes de cambiar de cobertura. Si el juego ofrece «noquear», comprueba el aviso antes de pulsar.',
      ),
      renderLabel('Detección'),
      45,
      renderLabel('Interacciones'),
      250,
    ],
    [
      renderLabel('Ruta con acompañante'),
      renderLabel(
        'Espera a que tu compañero termine de moverse. Si se adelanta y activa una alerta, registra por separado la detección y las bajas. Repite desde el control anterior para comprobar si hay otra ruta.',
      ),
      renderLabel('Cómo se propaga una alerta'),
      166,
      renderLabel('Conservar Focus'),
      616,
    ],
  ];
  function professional82(x, a) {
    const text = fold(a.steps.join(' ')),
      real = a.text.find((t) => t.startsWith(renderLabel('Sigilo y sin muertes:'))),
      risk = a.text.find((t) => /forzadas o letales:|Forced or lethal encounters:/i.test(t)),
      id = x.id;
    let idx =
      /stealth|unseen|hide|sneak|guard|undetected|sigilo|infiltr|sin ser visto|escond|detect|sigil|guardia|oculta/.test(
        text,
      )
        ? 0
        : /gunman|shoot|defend|confront|kill |enemies|shotgun|eliminate|pistolero|incapacita|tiroteo|dispar|defiend|enfrent|matar |enemigo|escopeta|elimina/.test(
              text,
            )
          ? 3
          : /dive|search|fish|find |gather|relic|locate|photo|collect|clues|bucea|investiga|registrar|pesc|encuentra las|reunir|reliquia|localiza|foto|colecc|pistas/.test(
                text,
              )
            ? 2
            : /drive|vehicle|car |race|land the|fly|pilot|truck|conduc|auto|coche|vehiculo|carrera|aterriza|vuela|pilota|camion/.test(
                  text,
                )
              ? 1
              : /talk|call|speak|pay |send |meet |visit|habla|llama|convers|pagar|enviar|encuentro|visita/.test(
                    text,
                  )
                ? 4
                : /escort|partner|companion|protect|accompany|acompana|pareja|companer|protege/.test(text)
                  ? 6
                  : 5;
    const custom = {
      m1: [
        4,
        renderLabel(
          'El arresto forma parte del prólogo. Perfecciona el trayecto sin atropellos. Reiniciar para evitar el arresto solo repite el guion.',
        ),
      ],
      m21: [
        3,
        renderLabel(
          'Aquí hay enfrentamiento obligatorio. La ficha permite incapacitar para avanzar. Revisa al terminar si tu intento conservó las cero bajas.',
        ),
      ],
      m78: [
        4,
        renderLabel(
          'Espera la segunda petición de Lorena. Comprueba primero que aparece en el registro para no repetir el primer envío.',
        ),
      ],
      m108: [
        3,
        renderLabel(
          'La escalera y el pasillo conducen a combate. Que el objetivo diga «eliminar» no demuestra por sí solo que exista una alternativa sin bajas.',
        ),
      ],
      m159: [
        3,
        renderLabel(
          'El desenlace de esta secundaria exige matar a Alvan. Si estás intentando una partida sin bajas, conserva otra ranura y deja esta misión pendiente.',
        ),
      ],
      m177: [
        0,
        renderLabel(
          'Ensaya el trayecto hasta el Mamba una vez sin interactuar con los guardias. Si entras sin que te vean, evita prolongar el encuentro.',
        ),
      ],
    };
    if (custom[id]) idx = custom[id][0];
    const [name, blurb, v1, t1, v2, t2] = pro82[idx],
      card = el('div', 'coach82');
    card.append(
      el('span', 'eyebrow', renderLabel('GUÍA  /  PS5  ·  ') + name.toUpperCase()),
      el('h3', '', renderLabel('Tu ruta de mínimo impacto')),
    );
    if (custom[id]) card.append(el('p', 'only82', custom[id][1]));
    if (real) card.append(el('p', '', real.slice(real.indexOf(':') + 1).trim()));
    if (risk) card.append(el('p', 'risk82', risk.slice(risk.indexOf(':') + 1).trim()));
    card.append(
      el('p', 'drill82', blurb),
      actions(
        practiceLink82(v1, t1),
        practiceLink82(v2, t2),
        button(renderLabel('Entrenar sigilo'), () => gym82(id)),
      ),
    );
    return card;
  }
  function gym82(back = '') {
    const body = modal(renderLabel('Academia de sigilo'), 'sigilo'),
      banner = illustration82(2);
    body.append(
      banner,
      el('p', 'eyebrow', 'PS5   /   LIRIOTH TELTANION'),
      el('h3', '', renderLabel('Un intento limpio, a tu ritmo')),
      el(
        'p',
        '',
        renderLabel(
          'Elige una misión y guarda el primer intento sin perseguir la velocidad. En el segundo cambia una sola cosa. Compara detección, bajas y tiempo en «Mis intentos». Las bajas y las alertas se registran por separado.',
        ),
      ),
    );
    if (back) body.append(button(renderLabel('Volver a mi misión'), () => show(back), 'cta'));
    body.append(
      actions(
        button(renderLabel('Practicar con el Mamba'), () => show('m177')),
        button(renderLabel('Comparar con la misión 21'), () => show('m21')),
        button(renderLabel('Ver misiones'), () => walk8('allM')),
      ),
    );
    const measured = tries82(),
      clean = measured.filter((t) => t.loss === 0),
      silent = clean.filter((t) => t.alert === 'quiet');
    body.append(
      el(
        'p',
        'score82',
        measured.length +
          (measured.length === 1 ? renderLabel(' intento  ·  ') : renderLabel(' intentos  ·  ')) +
          clean.length +
          renderLabel(' sin bajas  ·  ') +
          silent.length +
          renderLabel(' también sin alerta'),
      ),
    );
    for (const [title, text, a, t, b, u] of pro82) {
      const row = el('div', 'coach82');
      row.append(el('h3', '', title), el('p', '', text), actions(practiceLink82(a, t), practiceLink82(b, u)));
      body.append(row);
    }
    body.append(
      el(
        'p',
        'note',
        renderLabel(
          'En la comunidad hay resultados distintos al intentar incapacitar disparando. Para tu reto, prioriza pasar de largo. Un silenciador reduce el ruido y no garantiza una acción no letal. Los vídeos se abren en el capítulo indicado.',
        ),
      ),
      guides82(),
    );
    if (measured.length) {
      body.append(el('h3', '', renderLabel('Mis últimas partidas')));
      for (const t of measured.slice(0, 20))
        body.append(button(byId.get(t.id).title + ' · ' + summary82(t), () => show(t.id)));
    }
  }
  function tries82(id = '') {
    return Object.entries(memory.extras8)
      .filter(([k]) => k.startsWith('finalTry82'))
      .map(([, v]) => v.value)
      .filter(
        (t) =>
          obj(t) &&
          typeof t.id === 'string' &&
          stories82[t.id] &&
          byId.has(t.id) &&
          (!id || id === t.id) &&
          Array.isArray(t.checked) &&
          str(t.at) &&
          str(t.name) &&
          str(t.note) &&
          Array.isArray(t.decisions) &&
          t.decisions.every(str),
      )
      .sort((a, b) => b.at.localeCompare(a.at));
  }
  function summary82(t) {
    return (
      (t.loss === null
        ? renderLabel('Bajas sin registrar')
        : t.loss + (t.loss === 1 ? renderLabel(' baja') : renderLabel(' bajas'))) +
      ' · ' +
      (t.alert === 'quiet'
        ? renderLabel('Sin alerta')
        : t.alert === 'scene'
          ? renderLabel('Alerta de guion')
          : t.alert === 'seen'
            ? renderLabel('Detectado')
            : renderLabel('Alerta sin registrar')) +
      (t.minutes ? ' · ' + t.minutes + ' min' : '')
    );
  }
  function attempts82(x, a) {
    const base = el('div', 'try82'),
      fields = el('div', 'fields82'),
      stack = el('div', 'stack82'),
      result = el('small', '');
    base.id = 'versions82';
    result.setAttribute('role', 'status');
    const name = inputField(fields, renderLabel('Nombre de la ruta'), '', 'text', 56);
    name.placeholder = renderLabel('Por el muelle');
    const loss = inputField(fields, renderLabel('Bajas'), '', 'number', 4);
    loss.min = '0';
    loss.max = '9999';
    loss.placeholder = renderLabel('Sin confirmar');
    const alert = pick(
      fields,
      renderLabel('Detección'),
      [
        ['unknown', renderLabel('Sin confirmar')],
        ['quiet', renderLabel('Sin alerta')],
        ['seen', renderLabel('Detectado')],
        ['scene', renderLabel('Alerta de guion')],
      ],
      'unknown',
    );
    alert.setAttribute('aria-label', renderLabel('Detección'));
    const minutes = inputField(fields, renderLabel('Minutos'), '', 'number', 4);
    minutes.min = '0';
    minutes.max = '9999';
    minutes.placeholder = renderLabel('Opcional');
    const note = inputField(base, renderLabel('Qué probaré en la próxima vuelta'), '', 'text', 510);
    const save = button(
      renderLabel('Guardar intento'),
      () => {
        if (
          !loss.checkValidity() ||
          !minutes.checkValidity() ||
          [loss, minutes].some((i) => i.value && !Number.isSafeInteger(i.valueAsNumber))
        ) {
          result.textContent = renderLabel('Usa cantidades enteras entre 0 y 9.999.');
          return;
        }
        const r = current(x.id),
          decisions = (choices81.get(x.id) || [])
            .map((t) => picked81(t[0]))
            .filter((s) => str(s) && s.length);
        const t = {
          id: x.id,
          name: name.value.trim() || renderLabel('Intento ') + (tries82(x.id).length + 1),
          loss: loss.value === '' ? null : loss.valueAsNumber,
          minutes: minutes.value === '' ? null : minutes.valueAsNumber,
          alert: alert.value,
          note: note.value.trim(),
          at: iso(),
          checked: [...r.checked],
          status: r.status,
          decisions,
        };
        if (Object.keys(memory.extras8).length >= 23999 || !guardarExtra8('finalTry82' + uid(), t)) {
          result.textContent = renderLabel('No se pudo guardar. Haz una copia en Mi copia.');
          return;
        }
        result.textContent = renderLabel('Intento guardado. Tu progreso actual se conserva.');
        paint();
        name.value = note.value = loss.value = minutes.value = '';
        alert.value = 'unknown';
      },
      'cta',
    );
    function paint() {
      const runs = tries82(x.id);
      stack.replaceChildren();
      for (const t of runs) {
        const entry = section(t.name + ' · ' + summary82(t), true);
        entry.append(
          el(
            'small',
            '',
            new Date(t.at).toLocaleString(renderLabel('es')) +
              ' · ' +
              t.checked.length +
              '/' +
              a.steps.length +
              objectiveUnit(a.steps.length),
          ),
          el('p', '', t.decisions.map(renderLabel).join(' · ')),
          el('p', '', t.note),
        );
        const steps = el('ul');
        for (const i of t.checked)
          if (Number.isSafeInteger(i) && a.steps[i]) steps.append(el('li', '', a.steps[i]));
        entry.append(steps);
        stack.append(entry);
      }
    }
    base.prepend(
      el('h3', '', renderLabel('Mis intentos')),
      el(
        'small',
        '',
        renderLabel(
          'Guarda una versión con las casillas y decisiones actuales. Cada intento se añade al anterior.',
        ),
      ),
      fields,
    );
    base.append(save, result, stack);
    paint();
    return base;
  }

  /* One checkpoint per pin and one pin per step, on this device. The link itself
   * never means that the player finished a mission or visited a landmark. */
  let selecting82 = null;
  function bindings82() {
    const ret = [],
      pins = new Set(),
      steps = new Set();
    for (const [k, { value: t }] of Object.entries(memory.extras8)
      .filter(([k]) => k.startsWith('finalBind82'))
      .sort(([, a], [, b]) => b.updated.localeCompare(a.updated))) {
      if (
        !obj(t) ||
        !str(t.id) ||
        !/^m\d+$/.test(t.id) ||
        !Number.isInteger(t.i) ||
        !D.details[t.id]?.steps[t.i] ||
        !map8by.has(t.pin) ||
        k !== 'finalBind82' + t.pin ||
        pins.has(t.pin) ||
        steps.has(t.id + '_' + t.i)
      )
        continue;
      ret.push(t);
      pins.add(t.pin);
      steps.add(t.id + '_' + t.i);
    }
    return ret;
  }
  function setFlag82(p, o) {
    memory.extras8['map' + p[0]] = { value: { ...flag8(p), o }, updated: iso() };
  }
  function reflect82(id, delta) {
    // Update known links only after an explicit action. Old saves are never mass-marked.
    const q = match8.get(id);
    if (q && Object.hasOwn(delta, 'status')) setFlag82(q, delta.status === 'done');
    if (delta.checked)
      for (const t of bindings82())
        if (t.id === id && t.i >= 0) {
          const p = map8by.get(t.pin),
            v = delta.checked.includes(t.i);
          if (found81(p) !== v) setFlag82(p, v);
        }
  }
  function updateStep82(t, yes) {
    const before = current(t.id),
      set = new Set(before.checked);
    if (yes) set.add(t.i);
    else set.delete(t.i);
    const change = { checked: [...set].sort((a, b) => a - b) };
    if (set.size === D.details[t.id].steps.length) change.status = 'done';
    else if (before.status === 'done' || (yes && before.status === 'planned')) change.status = 'playing';
    return patch(t.id, change, false);
  }
  function sharedMark82(p, value) {
    const t = bindings82().find((t) => t.pin === p[0]),
      before = memory.extras8['map' + p[0]],
      key = 'map' + p[0];
    if (!before && Object.keys(memory.extras8).length >= 23999) return false;
    setFlag82(p, value);
    let ok;
    if (t && current(t.id).checked.includes(t.i) !== value) ok = updateStep82(t, value);
    else if (p[10] && byId.has(p[10]) && (current(p[10]).status === 'done') !== value)
      ok = patch(p[10], { status: value ? 'done' : 'planned' }, false);
    else ok = save();
    if (!ok) {
      if (before) memory.extras8[key] = before;
      else delete memory.extras8[key];
      return false;
    }
    dirty = true;
    refresh81();
    return true;
  }
  function tie82(host, p) {
    const linked = bindings82().find((t) => t.pin === p[0]);
    if (selecting82) {
      const t = selecting82,
        lab = el('div', 'tie82');
      lab.append(el('small', '', byId.get(t.id).title), el('b', '', D.details[t.id].steps[t.i]));
      if (linked || p[10])
        lab.append(
          el(
            'p',
            '',
            renderLabel(
              'Este icono ya se relaciona con una ficha. Elige otro para mantener independientes ambos avances.',
            ),
          ),
        );
      else
        lab.append(
          button(
            renderLabel('Vincular aquí este objetivo'),
            () => {
              const bind = { id: t.id, i: t.i, pin: p[0] },
                done = found81(p) || current(t.id).checked.includes(t.i);
              if (guardarExtra8('finalBind82' + p[0], bind) && sharedMark82(p, done)) {
                selecting82 = null;
                show(t.id);
                $('tasks82')?.scrollIntoView({ block: 'center' });
              } else lab.append(el('p', 'note', renderLabel('No se pudo guardar. Revisa Mi copia.')));
            },
            'cta',
          ),
        );
      lab.append(
        button(renderLabel('Volver sin vincular'), () => {
          selecting82 = null;
          show(t.id);
        }),
      );
      host.prepend(lab);
    }
    if (linked)
      host.append(
        button(renderLabel('Objetivo ') + (linked.i + 1) + ' · ' + byId.get(linked.id).title, () =>
          show(linked.id),
        ),
      );
    const refs = Object.entries(places82).filter(([, r]) => r.some((t) => t.pin === p[0]));
    if (refs.length)
      host.append(
        actions(...refs.map(([id]) => button(renderLabel('Escena · ') + byId.get(id).title, () => show(id)))),
      );
  }
  function stepLink82(steps, x) {
    const attached = bindings82().filter((t) => t.id === x.id);
    const caption = el(
      'small',
      'tiehelp82',
      renderLabel(
        'Vincula un paso al icono que tú elijas. Al marcarlo en cualquiera de los dos sitios se actualizarán ambos. Un lugar de referencia por sí solo no cuenta como objetivo.',
      ),
    );
    steps.firstChild.after(caption);
    for (const [i, task] of [...steps.querySelectorAll('label.task')].entries()) {
      const t = attached.find((b) => b.i === i),
        nav = el('div', 'stepnav82');
      if (t) {
        const p = map8by.get(t.pin),
          jump = button('', () => atlas8('', p[0]));
        jump.append(pointIcon9(p), el('span', '', p[4]));
        nav.append(
          jump,
          button(renderLabel('Desvincular'), () => {
            if (guardarExtra8('finalBind82' + t.pin, false)) {
              show(x.id);
              $('tasks82')?.scrollIntoView({ block: 'center' });
            }
          }),
        );
      } else {
        const bind = button(renderLabel('＋ Vincular al mapa'), () => {
          selecting82 = { id: x.id, i };
          atlas8();
        });
        bind.dataset.step = String(i);
        bind.setAttribute(
          'aria-label',
          renderLabel('Vincular objetivo ') + (i + 1) + renderLabel(' al mapa'),
        );
        nav.append(bind);
      }
      task.after(nav);
    }
  }
  const kindGoals82 = {
    flamencos: ['cocaine-flamingos'],
    submarino: ['underwater'],
    meditacion: ['meditations'],
    waink: ['waink-scans'],
    dron: ['drone-races'],
    canastas: ['basketball'],
    acrobacias: ['stunt-jumps', 'under-the-bridge', 'knife-flights', 'base-jumps'],
    minigolf: ['mini-golf'],
  };
  const family82 = {
    m151: ['kenton-relics', 'kenton-treasures'],
    m152: ['kenton-treasures'],
    m154: ['fishing'],
    m156: ['kirk-effigies'],
    m157: ['kirk-effigies'],
    m171: ['towable-atms'],
    m172: ['payday-loans'],
    m174: ['banks'],
    m181: ['kitty-litter-labs'],
    m186: ['stunt-jumps'],
  };
  function shortlist82(who = [], back = '', host = null) {
    const keys = new Set(who),
      points = A8.points.filter((p) => keys.has(p[1]));
    if (!host) host = modal(renderLabel('Lista de lugares'), 'lista');
    const caption = el('p', 'eyebrow'),
      field = el('div', 'fields82'),
      search = inputField(field, renderLabel('Buscar un punto'), '', 'search'),
      mode = pick(
        field,
        renderLabel('Mostrar iconos'),
        [
          ['', renderLabel('Todos')],
          ['missing', renderLabel('Pendientes')],
          ['done', renderLabel('Conseguidos')],
        ],
        '',
      );
    const rows = el('div', 'pins82');
    if (back) host.append(button(renderLabel('Volver a la misión'), () => show(back)));
    host.append(caption, field, rows);
    let limit = 12;
    function paint() {
      const q = fold(search.value);
      rows.replaceChildren();
      const list = points.filter(
        (p) =>
          (!q || fold([p[4], p[5], named8(p), shelfSearch8(p)].join(' ')).includes(q)) &&
          (!mode.value || found81(p) === (mode.value === 'done')),
      );
      caption.textContent =
        number(points.filter(found81).length) +
        ' / ' +
        number(points.length) +
        renderLabel(' conseguidos · ') +
        number(list.length) +
        renderLabel(' en esta vista');
      for (const p of list.slice(0, limit)) {
        const li = el('div', 'pin82'),
          mark = task(pointName8(p), found81(p), (yes) => {
            if (!sharedMark82(p, yes))
              caption.textContent = renderLabel('Revisa tu copia antes de continuar.');
            else paint();
          });
        mark.prepend(pointIcon9(p));
        li.append(
          mark,
          button(renderLabel('Mapa'), () => atlas8('', p[0])),
        );
        rows.append(li);
      }
      if (list.length > limit)
        rows.append(
          button(renderLabel('Ver 24 más'), () => {
            limit += 24;
            paint();
          }),
        );
    }
    search.oninput = mode.onchange = () => {
      limit = 12;
      paint();
    };
    paint();
  }
  function goal82(card, key) {
    const cats = kindGoals82[key];
    if (!cats) return;
    const points = A8.points.filter((p) => cats.includes(p[1]));
    const tally = key === 'meditacion'
      ? number(goalCount82(key)) + ' / ' + number(meditationLocations(points)) +
        renderLabel(' lugares marcados. Los dos inicios son alternativos y cuentan una sola vez. Si ya meditaste con ambos personajes, introduce el total del juego.')
      : number(points.filter(found81).length) + renderLabel(' de ') + number(points.length) +
        renderLabel(' en el mapa. Si el juego confirma otra cifra, introduce tu total. Se usa la mayor cifra sin sumar dos veces.');
    const tools = actions(
      button(renderLabel('Ver lista'), () => shortlist82(cats)),
      ...cats.map((kind) => {
        const b = button(A8.categories[kind][0], () => atlas8(kind));
        b.prepend(icon81(kind));
        return b;
      }),
    );
    card.append(el('small', '', tally), tools);
  }
  function meditationLocations(points) {
    // Jason's house and the later lesson are alternate ways to learn. Keep
    // both pins in the map journal, but give the first lesson just one vote.
    return new Set(points.map((p) => referenceEntries.get(p[0]) || p[0])).size;
  }
  function goalCount82(key) {
    const cats = kindGoals82[key];
    if (key === 'meditacion')
      return meditationLocations(A8.points.filter((p) => cats.includes(p[1]) && found81(p)));
    return cats ? A8.points.reduce((n, p) => n + Number(cats.includes(p[1]) && found81(p)), 0) : 0;
  }
  function ref82(id, host, story) {
    const refs = places82[id] || [],
      family = family82[id],
      pins = el('div', 'pins82');
    if (!family && !refs.length) return;
    const label = el('h3', '', renderLabel('Lugares relacionados')),
      card = el('div', 'coach82');
    card.append(
      label,
      el('small', '', renderLabel('Referencias de escena. Puedes asignar tu punto exacto en cada objetivo.')),
    );
    for (const t of refs) {
      const p = map8by.get(t.pin);
      if (!p) continue;
      const jump = button('', () => atlas8('', p[0]), 'loc82');
      jump.append(pointIcon9(p), el('span', '', t.label), el('b', '', found81(p) ? '✓' : '↗'));
      pins.append(jump);
    }
    card.append(pins);
    if (family)
      card.append(
        actions(
          button(renderLabel('Checklist en el mapa'), () => shortlist82(family, id)),
          ...family.map((k) => button(A8.categories[k][0], () => atlas8(k))),
        ),
      );
    host.append(card);
  }
  function mission82(x, a, host, steps, status, date) {
    const story = stories82[x.id];
    if (!story) return;
    const panel = el('div', 'story82'),
      num = x.id.slice(1),
      gallery = sheet9(x, a),
      nav = el('div', 'jump82');
    const intro = el('div', 'intro82'),
      title = el('span', 'eyebrow', renderLabel('CON SPOILERS   /   ') + chapter82(x).toUpperCase());
    const coach = professional82(x, a),
      versions = attempts82(x, a);
    const scroll = (target) => {
      if (target.tagName === 'DETAILS') target.open = true;
      const heading = target.querySelector('summary, h3') || target;
      if (heading.tagName !== 'SUMMARY') heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    };
    const counter = el('div', 'tally82'),
      memo = el('b'),
      meter = el('progress');
    meter.max = a.steps.length;
    meter.setAttribute('aria-label', renderLabel('Objetivos cumplidos'));
    counter.append(memo, meter);
    const go = button(renderLabel('Ver objetivos'), () => scroll(steps), 'cta');
    nav.append(
      go,
      button(renderLabel('Sigilo'), () => scroll(coach)),
      button(renderLabel('Intentos'), () => scroll(versions)),
    );
    const flow = el('div', 'flow82');
    if (+num > 1) flow.append(button(renderLabel('‹ Anterior'), () => show('m' + (+num - 1))));
    flow.append(button(renderLabel('Índice'), () => walk8('allM')));
    if (+num < 200) flow.append(button(renderLabel('Siguiente ›'), () => show('m' + (+num + 1))));
    const gauge = () => {
      const r = current(x.id);
      memo.textContent = r.checked.length + ' / ' + a.steps.length + '   ·   ' + statuses[r.status];
      meter.value = r.checked.length;
      status.value = r.status;
      date.value = r.date || '';
    };
    steps.id = 'tasks82';
    steps.open = true;
    const local = host.querySelector('.brief81');
    local?.querySelector('button.cta')?.remove();
    const baseline = host.querySelector('.guide8'),
      lead = baseline?.querySelector('#nextObjective8');
    intro.append(title, el('p', 'lead82', story.intro));
    for (const t of story.tips) intro.append(el('p', 'tip82', t));
    const article = [...host.children].find(
      (n) => n.tagName === 'DETAILS' && n.firstChild.textContent.includes(renderLabel('Resumen, decisiones')),
    );
    if (article) article.open = true;
    const chips = el('div', 'related82'),
      ids = [
        ...new Set([
          ...(story.related || []),
          ...all.filter((y) => y.layer === 'easter' && y.anchor === '#' + x.id).map((y) => y.id),
        ]),
      ].filter((id) => byId.has(id));
    const matches = ids.filter((id) => current(id).status === 'done');
    if (ids.length) {
      const top = el(
        'h3',
        '',
        renderLabel('Secretos, guiños y hallazgos · ') + matches.length + '/' + ids.length,
      );
      chips.append(top);
      let batch = 0;
      const more = button(renderLabel('Ver más hallazgos'), add);
      function add() {
        const next = ids.slice(batch, batch + 6);
        more.remove();
        batch += next.length;
        for (const id of next) {
          const hit = byId.get(id),
            line = el('div', 'pin82'),
            check = task(hit.title, current(id).status === 'done', (yes) => {
              patch(id, { status: yes ? 'done' : 'planned' }, false);
              top.textContent =
                renderLabel('Secretos, guiños y hallazgos · ') +
                ids.filter((k) => current(k).status === 'done').length +
                '/' +
                ids.length;
              refresh81();
            });
          const pin = match8.get(id);
          if (pin) check.prepend(pointIcon9(pin));
          line.append(
            check,
            button(renderLabel('Leer'), () => show(id)),
          );
          if (pin) line.append(button(renderLabel('Mapa'), () => atlas8('', pin[0])));
          chips.append(line);
        }
        if (batch < ids.length) chips.append(more);
      }
      add();
      nav.append(button(renderLabel('Hallazgos'), () => scroll(chips)));
    }
    if (local?.querySelector('.branch81')) nav.append(button(renderLabel('Decisiones'), () => scroll(local)));
    if (article) nav.append(button(renderLabel('Desenlace'), () => scroll(article)));
    panel.append(gallery, counter, nav);
    if (lead) {
      const over = lead.previousElementSibling,
        call = el('div', 'now82');
      if (over) call.append(over);
      call.append(lead);
      panel.append(call);
    }
    panel.append(intro, steps);
    stepLink82(steps, x);
    const quick = actions(
      button(renderLabel('Completar todos los pasos'), () => {
        patch(x.id, { checked: a.steps.map((_, i) => i), status: 'done' }, false);
        show(x.id);
        $('tasks82')?.scrollIntoView({ block: 'center' });
      }),
    );
    steps.append(quick);
    panel.append(coach);
    if (local) panel.append(local);
    ref82(x.id, panel, story);
    if (ids.length) panel.append(chips);
    if (article) panel.append(article);
    panel.append(versions, flow);
    if (/^https:\/\//.test(story.url))
      panel.append(ref8(renderLabel('Consultar guía de la misión'), story.url));
    host.prepend(panel);
    gauge();
    steps.addEventListener('change', gauge);
    status.addEventListener('change', gauge);
  }
  function home82() {
    $('train82').onclick = () => gym82();
    $('pins82').onclick = () => shortlist82(Object.keys(A8.categories));
    $('detail').addEventListener('close', () => {
      selecting82 = null;
    });
    $('trail82').onclick = () =>
      show(
        mList81.find(
          (x) =>
            current(x.id).status !== 'done' &&
            (current(x.id).checked.length || current(x.id).status === 'playing'),
        )?.id ||
          mList81.find((x) => current(x.id).status !== 'done')?.id ||
          'm1',
      );
  }

  function navigate() {
    if (location.hash === '#fotos') {
      photoRoll83();
      return;
    }
    if (location.hash === '#unicos') {
      unicos9();
      return;
    }
    if (location.hash === '#galeria') {
      gallery9();
      return;
    }
    if (location.hash === '#3d') {
      atlas8();
      $('body').querySelector('.depthMode82').click();
      return;
    }
    if (location.hash === '#sigilo') {
      gym82();
      return;
    }
    if (location.hash === '#lista') {
      shortlist82(Object.keys(A8.categories));
      return;
    }
    let id = '';
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {}
    if (id.startsWith('s-')) id = 's:' + id.slice(2);
    if (byId.has(id)) {
      show(id);
      return;
    }
    if (id === 'mapa') atlas8();
    if (id === 'sesiones') journal();
    if (id === 'agenda') journal(true);
    if (id === 'historial') timeline();
    if (id === 'partida') breakdown();
    if (id === 'fuentes') sources();
    if (id === 'finales' || id === 'finales100') finales8(id === 'finales' ? 'finales' : '100');
    if (id === 'recorrido') walk8();
    if ((id === 'paseos' || id.startsWith('paseos:')) && window.showLeonidaTours) {
      showAreaTours(id.slice('paseos:'.length));
    }
    if (id === 'aventura' || id === 'decisiones' || id === 'capitulos')
      log81(id === 'aventura' ? 'pins' : id === 'decisiones' ? 'choices' : 'missions');
    if (id === 'atlas8') atlas8();
    if (id.startsWith('punto-') && map8by.has(id.slice(6))) atlas8('', id.slice(6));
    if (id === 'cuaderno') notebook();
    if (id === 'copia') backup();
    if (id === 'ruta') $('route').click();
    if (['secretos', 'misiones', 'f51-missions'].includes(id)) {
      layer = id === 'secretos' ? 'secreto' : 'mision';
      draw();
    }
  }
  setup();
  wire8();
  home82();
  launch83();
  draw();
  navigate();
  window.addEventListener('hashchange', navigate);
})();
