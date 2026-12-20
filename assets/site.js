[Reading 345 lines from start (total: 345 lines, 0 remaining)]

(() => {
  'use strict';

  const catalog = NOVAFLIX_CATALOG;
  const works = new Map(catalog.map(work => [work.id, work]));
  const get = id => document.getElementById(id);
  const catalogEl = get('catalog');
  const search = get('search');
  const genreSelect = get('genreSelect');
  const listButton = get('myListBtn');
  const details = get('details');
  const detailContent = get('detailContent');
  const player = get('playerDialog');
  const playerViewport = get('playerFrameWrap');
  const playerStatus = get('playerStatus');
  const fullscreenButton = get('fullscreen');
  const categoryButtons = [...document.querySelectorAll('[data-filter], [data-category]')];
  const plural = { Filme: 'Filmes', Série: 'Séries', Anime: 'Animes' };
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
  const searchIndex = new Map(catalog.map(work => [work.id, [work.title, ...work.aliases].map(normalize)]));
  const storageKey = 'novaflix-list';
  let category = 'Todos';
  let onlySaved = false;
  let detailOpener;
  let activeId;
  let hasEntry = false;
  let saved = new Set();

  function readSaved() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(stored)) saved = new Set(stored.filter(id => works.has(id)));
    } catch {
      return;
    }
  }

  function artwork(work, card = false) {
    return `<span class="poster" aria-hidden="true"><span class="poster-fallback">${escapeHTML(work.title)}</span><img src="${escapeHTML(work.posterUrl || (`assets/posters/${work.id}.${work.posterExt || "webp"}`))}" data-fallback="${work.posterUrl ? `assets/posters/${work.id}.svg` : ""}" alt="" width="400" height="600" loading="${card ? 'lazy' : 'eager'}" decoding="async">${card ? `<span class="poster-cta">${icon('info')}</span>` : ''}${work.id === 'doomsday' && card ? '<span class="poster-badge">Em destaque</span>' : ''}</span>`;
  }

  document.addEventListener('error', event => {
    if (!(event.target instanceof HTMLImageElement)) return;
    if (event.target.matches('.poster img')) {
      const fallback = event.target.dataset.fallback;
      if (fallback && !event.target.dataset.fallbackAttempted) {
        event.target.dataset.fallbackAttempted = '1';
        event.target.src = fallback;
      } else {
        event.target.remove();
      }
    } else if (event.target.matches('.hero-art')) {
      event.target.remove();
    }
  }, true);
  const heroArt = get('heroArt');
  if (heroArt.complete && !heroArt.naturalWidth) heroArt.remove();

  function render() {
    const query = normalize(search.value);
    const genre = genreSelect.value;
    const matches = catalog.filter(work => (
      (category === 'Todos' || category === work.type) &&
      (!genre || work.genres.includes(genre)) &&
      (!onlySaved || saved.has(work.id)) &&
      (!query || searchIndex.get(work.id).some(title => title.includes(query)))
    ));

    for (const button of categoryButtons) {
      const selected = (button.dataset.category || button.dataset.filter) === category && (!onlySaved || Boolean(button.dataset.category));
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    listButton.classList.toggle('active', onlySaved);
    listButton.setAttribute('aria-pressed', String(onlySaved));

    get('sectionTitle').textContent = onlySaved ? 'Minha lista' : query ? 'Resultados da busca' : (plural[category] || 'Explore o catálogo');
    get('sectionSubtitle').textContent = onlySaved ? 'Seus títulos salvos neste navegador.' : query ? `Busca por “${search.value.trim()}”.` : 'Filmes, séries e animes para sua próxima maratona.';
    get('resultCount').textContent = `${matches.length} ${matches.length === 1 ? 'título' : 'títulos'}`;

    if (!matches.length) {
      const blankList = onlySaved && !saved.size;
      catalogEl.innerHTML = `<div class="empty"><strong>${blankList ? 'Sua lista está vazia.' : 'Nenhum título encontrado.'}</strong><span>${blankList ? 'Abra os detalhes de um título e adicione-o à sua lista.' : 'Tente outro título ou ajuste os filtros.'}</span><button class="secondary" id="clearFilters">${blankList ? 'Explorar catálogo' : 'Limpar filtros'} ${icon('arrow')}</button></div>`;
      return;
    }

    catalogEl.innerHTML = matches.map(work => `<button class="card" data-id="${work.id}" type="button" aria-haspopup="dialog" aria-label="Ver detalhes de ${escapeHTML(work.title)}">
      ${artwork(work, true)}<span class="card-title">${escapeHTML(work.title)}</span><span class="card-sub">${work.type} · ${work.year}${saved.has(work.id) ? `<span class="saved-tag" title="Na minha lista">${icon('list')}</span>` : ''}</span></button>`).join('');
  }

  function scrollToCatalog() {
    get('catalogArea').scrollIntoView({ block: 'start' });
  }

  function selectCategory(next, fromNav) {
    category = next;
    if (fromNav) {
      onlySaved = false;
      search.value = '';
      genreSelect.value = '';
    }
    render();
    if (fromNav && next === 'Todos') window.scrollTo({ top: 0 });
    else if (fromNav) scrollToCatalog();
  }

  for (const button of categoryButtons) button.addEventListener('click', () => selectCategory(button.dataset.filter || button.dataset.category, Boolean(button.dataset.filter)));
  for (const genre of [...new Set(catalog.flatMap(work => work.genres))].sort((left, right) => left.localeCompare(right, 'pt-BR'))) {
    genreSelect.add(new Option(genre, genre));
  }
  genreSelect.addEventListener('change', render);
  search.addEventListener('input', () => {
    render();
    if (normalize(search.value) && get('catalogArea').getBoundingClientRect().top > window.innerHeight / 2) scrollToCatalog();
  });
  get('searchForm').addEventListener('submit', event => { event.preventDefault(); scrollToCatalog(); });
  listButton.addEventListener('click', () => {
    onlySaved = !onlySaved;
    category = 'Todos';
    genreSelect.value = '';
    search.value = '';
    render();
    scrollToCatalog();
  });
  catalogEl.addEventListener('click', event => {
    const card = event.target.closest('.card');
    if (card) openDetails(card.dataset.id, card);
    if (event.target.closest('#clearFilters')) {
      if (!saved.size) onlySaved = false;
      category = 'Todos';
      genreSelect.value = '';
      search.value = '';
      render();
      catalogEl.querySelector('.card')?.focus();
    }
  });

  function saveLabel(id) {
    const isSaved = saved.has(id);
    return `${icon(isSaved ? 'check' : 'plus')}${isSaved ? 'Na minha lista' : 'Minha lista'}`;
  }

  function toggleSaved(id) {
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    let message = saved.has(id) ? 'Adicionado à sua lista.' : 'Removido da sua lista.';
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
    catch { message = 'Alteração disponível só nesta visita. O navegador não permitiu salvá-la.'; }
    get('detailStatus').textContent = message;
    refreshSaved();
  }

  function refreshSaved() {
    const saveButton = get('saveDetail');
    if (saveButton && activeId) {
      saveButton.setAttribute('aria-pressed', String(saved.has(activeId)));
      saveButton.innerHTML = saveLabel(activeId);
    }
    render();
  }

  function episodeLabel(season, episode) {
    return `T${season} · E${String(episode[0]).padStart(2, '0')} — ${episode[1]}`;
  }

  function showDetails(work) {
    activeId = work.id;
    const seasons = work.seasons || [];
    const count = seasons.length;
    const length = count ? `${count} ${count === 1 ? 'temporada' : 'temporadas'}` : work.duration;
    detailContent.innerHTML = `<div class="detail-banner">${artwork(work)}
      <div class="detail-banner-content"><div class="eyebrow">${work.type} / NOVAFLIX</div><h2 class="detail-title" id="detailTitle">${escapeHTML(work.title)}</h2>
      <div class="detail-meta"><span>${work.year}</span><span>${escapeHTML(work.genres[0])}</span>${length ? `<span>${escapeHTML(length)}</span>` : ''}</div></div>
      <button class="icon-button close-detail" id="closeDetail" aria-label="Fechar detalhes" autofocus>${icon('close')}</button></div>
      <div class="detail-body"><p class="detail-desc">${escapeHTML(work.description)}</p><div class="detail-actions">
      <button class="primary" id="playMain">${icon('play')}${count ? 'Assistir primeiro episódio da temporada' : 'Assistir filme'}</button>
      <button class="secondary" id="saveDetail" aria-pressed="${saved.has(work.id)}">${saveLabel(work.id)}</button></div>
      <p class="detail-status" id="detailStatus" role="status"></p>
      ${count ? `<div class="episodes-head"><h3>Episódios</h3><select id="seasonSelect" aria-label="Selecionar temporada">${seasons.map(season => `<option value="${season.number}">Temporada ${season.number}${season.label ? ` · ${escapeHTML(season.label)}` : ''}</option>`).join('')}</select></div><p class="episode-count" id="episodeCount" role="status"></p><ol class="episode-list" id="episodeList"></ol>` : ''}</div>`;

    get('closeDetail').addEventListener('click', closeDetails);
    get('saveDetail').addEventListener('click', () => toggleSaved(work.id));
    const select = get('seasonSelect');
    const currentSeason = () => seasons.find(season => season.number === Number(select?.value));
    get('playMain').addEventListener('click', () => {
      const season = currentSeason();
      openPlayer(work, season ? episodeLabel(season.number, season.episodes[0]) : '');
    });
    if (select) {
      function fillEpisodes() {
        const { number, episodes } = currentSeason();
        get('episodeCount').textContent = `${episodes.length} ${episodes.length === 1 ? 'episódio' : 'episódios'}`;
        get('episodeList').innerHTML = episodes.map(episode => {
          const [ordinal, name, summary, runtime] = episode;
          return `<li class="episode"><span class="episode-num" aria-hidden="true">${String(ordinal).padStart(2, '0')}</span><div><h4 class="episode-name">${escapeHTML(name)}</h4>${runtime ? `<span class="episode-duration">${runtime} min</span>` : ''}<p class="episode-desc">${escapeHTML(summary)}</p></div><button class="episode-play" data-episode="${ordinal}" aria-label="Assistir episódio ${ordinal}: ${escapeHTML(name)}">${icon('play')}<span>Assistir</span></button></li>`;
        }).join('');
      }
      select.addEventListener('change', fillEpisodes);
      get('episodeList').addEventListener('click', event => {
        const button = event.target.closest('[data-episode]');
        if (!button) return;
        const season = currentSeason();
        const episode = season.episodes.find(entry => entry[0] === Number(button.dataset.episode));
        if (episode) openPlayer(work, episodeLabel(season.number, episode));
      });
      fillEpisodes();
    }
    if (!details.open) details.showModal();
    details.scrollTop = 0;
    get('closeDetail').focus();
  }

  function openDetails(id, opener) {
    const work = works.get(id);
    if (!work) return;
    const url = new URL(location.href);
    if (url.searchParams.get('titulo') !== id) {
      url.searchParams.set('titulo', id);
      history.pushState({ ...history.state, novaflixDetails: true }, '', url);
    }
    detailOpener = opener;
    hasEntry = Boolean(history.state?.novaflixDetails);
    showDetails(work);
  }

  function closeDetails() {
    if (!details.open) return;
    if (hasEntry) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.delete('titulo');
    history.replaceState(history.state, '', url);
    details.close();
  }

  function syncDetails() {
    const id = new URLSearchParams(location.search).get('titulo');
    hasEntry = Boolean(history.state?.novaflixDetails);
    if (works.has(id) && id !== activeId) showDetails(works.get(id));
    else if (!works.has(id) && details.open) details.close();
  }

  details.addEventListener('cancel', event => { event.preventDefault(); closeDetails(); });
  details.addEventListener('click', event => { if (event.target === details) closeDetails(); });
  details.addEventListener('close', () => {
    if (details.open) return;
    const opener = detailOpener?.isConnected ? detailOpener : catalogEl.querySelector(`[data-id="${activeId}"]`);
    activeId = null;
    detailOpener = null;
    (opener || (onlySaved ? listButton : catalogEl.querySelector('.card')) || search).focus({ preventScroll: true });
  });
  get('heroFeatured').addEventListener('click', event => openDetails('doomsday', event.currentTarget));

  let youtubeRequest;
  let session;
  function loadYouTube() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!youtubeRequest) {
      const pending = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const timeout = window.setTimeout(() => fail(), 9000);
        function fail() {
          clearTimeout(timeout);
          script.remove();
          reject(new Error('API indisponível'));
        }
        window.onYouTubeIframeAPIReady = () => {
          clearTimeout(timeout);
          resolve(window.YT);
        };
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.addEventListener('error', fail, { once: true });
        document.head.append(script);
      });
      youtubeRequest = pending.catch(error => { youtubeRequest = null; throw error; });
    }
    return youtubeRequest;
  }

  function showPlayerStatus(message) {
    playerStatus.textContent = message;
    playerStatus.hidden = !message;
  }

  function openPlayer(work, episode) {
    const watchUrl = new URL("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    watchUrl.searchParams.set("t", "0s");
    const newTab = window.open(watchUrl.href, "_blank");
    if (newTab) {
      newTab.opener = null;
    } else {
      window.location.assign(watchUrl.href);
    }
  }

  function syncFullscreen() {
    const expanded = document.fullscreenElement === player || player.classList.contains('theater');
    const label = expanded ? 'Sair da tela cheia' : 'Tela cheia';
    fullscreenButton.setAttribute('aria-pressed', String(expanded));
    fullscreenButton.setAttribute('aria-label', label);
    fullscreenButton.title = label;
  }

  fullscreenButton.addEventListener('click', async () => {
    if (document.fullscreenElement === player) {
      await document.exitFullscreen().catch(() => {});
    } else if (player.classList.contains('theater')) {
      player.classList.remove('theater');
    } else {
      try { await player.requestFullscreen(); }
      catch { if (player.open) player.classList.add('theater'); }
    }
    syncFullscreen();
  });
  document.addEventListener('fullscreenchange', syncFullscreen);

  function closePlayer() {
    if (!player.open) return;
    const current = session;
    session = null;
    window.clearTimeout(current?.timeout);
    current?.controller?.destroy();
    playerViewport.replaceChildren();
    if (document.fullscreenElement === player) document.exitFullscreen().catch(() => {});
    player.classList.remove('theater');
    syncFullscreen();
    player.close();
  }

  get('closePlayer').addEventListener('click', closePlayer);
  player.addEventListener('cancel', event => { event.preventDefault(); closePlayer(); });
  player.addEventListener('click', event => { if (event.target === player) closePlayer(); });
  get('heroPlay').addEventListener('click', () => openPlayer(works.get('doomsday')));
  window.addEventListener('popstate', () => { closePlayer(); syncDetails(); });
  window.addEventListener('storage', event => { if (event.key === storageKey || event.key === null) { readSaved(); refreshSaved(); } });

  readSaved();
  render();
  syncDetails();
})();

[executed on device: DESKTOP-I50RQFB (9023eb08-02d0-45ac-835a-3c5d0150d14a)]