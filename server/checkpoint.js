// Added to the server-backed edition only. Everything runs locally until the reader chooses Backup.
window.showCheckpoint = (host, source) => {
  const en = document.documentElement.lang === 'en',
    t = (a, b) => (en ? a : b);
  const section = document.createElement('section');
  section.className = 'checkpoint';
  const add = (tag, text, parent = section) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  add('h3', t('Mission backup', 'Copia de misiones'));
  add(
    'p',
    t(
      'Optional. Save mission numbers, completion and checked objectives to your account. Notes, maps and decisions stay in this browser. Use JSON below for a full copy.',
      'Opcional. Guarda en tu cuenta números de misión, misiones completadas y objetivos marcados. Las notas, el mapa y tus decisiones se quedan en este navegador. El JSON de abajo incluye todo.',
    ),
  );
  const msg = add('p', '');
  msg.setAttribute('role', 'status');
  const actions = add('div', '');
  actions.className = 'actions';
  host.prepend(section);
  function action(text, run) {
    const b = add('button', text, actions);
    b.type = 'button';
    b.addEventListener('click', run);
    return b;
  }
  function auth(text, url) {
    const a = add('a', text, actions);
    a.target = '_top';
    a.href = url + '?return_to=' + encodeURIComponent(location.pathname + '#copia');
  }
  function combine(...lists) {
    const set = new Map();
    for (const rows of lists)
      for (const [n, done, steps] of rows) {
        const old = set.get(n) || [n, false, []];
        set.set(n, [n, done || old[1], [...new Set([...steps, ...old[2]])].sort((a, b) => a - b)]);
      }
    return [...set.values()].sort((a, b) => a[0] - b[0]);
  }
  async function run(method = 'GET', body) {
    actions.replaceChildren();
    msg.textContent = t('Checking your account…', 'Consultando tu cuenta…');
    try {
      const resp = await fetch('/api/progress', {
        method,
        credentials: 'same-origin',
        cache: 'no-store',
        headers: body ? { 'Content-Type': 'application/json', 'X-Guide-Action': 'checkpoint' } : {},
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(12000),
      });
      if (resp.status === 401) {
        msg.textContent = t(
          'Keep using this guide locally or sign in for a backup.',
          'Puedes seguir con la guía local o iniciar sesión para guardar una copia.',
        );
        auth(t('Sign in with ChatGPT', 'Iniciar sesión con ChatGPT'), '/signin-with-chatgpt');
        return;
      }
      if (!resp.ok) throw new Error('' + resp.status);
      const snap = await resp.json();
      const remote = snap.missions;
      const time = snap.updated ? new Date(snap.updated).toLocaleString(en ? 'en' : 'es') : '';
      msg.textContent =
        (method === 'PUT'
          ? t('Saved. ', 'Guardado. ')
          : method === 'DELETE'
            ? t('Cloud copy deleted. ', 'Copia remota eliminada. ')
            : '') +
        (remote.length
          ? t('Missions with progress', 'Misiones con avances') + ' · ' + remote.length + ' / 200 · ' + time
          : t('No cloud backup yet.', 'Aún no hay copia en la nube.'));
      if (source.read().length)
        action(t('Save and combine', 'Guardar y combinar'), () => {
          run('PUT', { revision: snap.revision, missions: combine(remote, source.read()) });
        });
      if (remote.length) {
        action(t('Add to this browser', 'Añadir a este navegador'), () => {
          try {
            source.add(combine(source.read(), remote));
            msg.textContent = t(
              'Added without unchecking local steps.',
              'Se añadieron los avances sin desmarcar tus pasos locales.',
            );
          } catch {
            msg.textContent = t(
              'Could not restore. Check local storage and other open tabs.',
              'No se pudo restaurar. Revisa el espacio y las demás pestañas.',
            );
          }
        });
        action(t('Remove cloud copy', 'Borrar copia remota'), () => {
          if (
            confirm(
              t(
                'Delete this account’s cloud backup? Local progress stays on this device.',
                '¿Eliminar la copia de esta cuenta? Los datos locales seguirán en este dispositivo.',
              ),
            )
          )
            run('DELETE', { revision: snap.revision });
        });
      }
      auth(t('Sign out', 'Cerrar sesión'), '/signout-with-chatgpt');
    } catch (e) {
      msg.textContent =
        e.message === '409'
          ? t(
              'Another device changed the backup. Review the newest copy first.',
              'Otro dispositivo cambió la copia. Revisa la más reciente.',
            )
          : t(
              'Cloud backup unavailable. Your local copy is still here.',
              'La nube no está disponible. Tu copia local sigue aquí.',
            );
      action(t('Reload', 'Actualizar'), () => run());
    }
  }
  action(t('Check my backup', 'Consultar mi copia'), () => run());
};
