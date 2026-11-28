import {buildQueries, makeSearchPlan, selectBlend} from './engine.mjs';

// Search small pages for development-mode Spotify apps. Refill only when
// filtering and deduplication leave fewer songs than the user requested.
export async function searchCandidates(options, search, onExpand = () => {}) {
  const plan = makeSearchPlan(options);
  const pools = Object.fromEntries(plan.map(item => [item.genre, []]));
  const states = [];
  const maxRequests = 36;
  const maxPages = 6;
  let requests = 0;
  const addQuery = (genre, q) => {
    const state = {genre, q, page: 0, exhausted: false};
    states.push(state);
    return state;
  };
  for (const item of plan) for (const q of item.queries) addQuery(item.genre, q);
  const complete = () => {
    const selected = selectBlend(pools, {...options, random: () => 0.5});
    return selected.length >= options.count && plan.every(item => selected.filter(t => t._genre === item.genre).length >= item.count);
  };
  const fetchPage = async state => {
    if (state.exhausted || state.page >= maxPages || requests >= maxRequests) return false;
    requests++;
    const result = await search(state.q, state.page * 10);
    const batch = result.tracks?.items || [];
    pools[state.genre].push(...batch);
    state.page++;
    state.exhausted = batch.length < 10 || result.tracks?.next === null;
    return true;
  };

  // Keep the original spread of artists before deciding whether to refill.
  for (let page = 0; page < 2; page++) {
    for (const state of states) await fetchPage(state);
  }
  if (complete()) return {pools, requests, limited: false};
  onExpand();

  // Mixed styles previously searched only two or three guides per style.
  // Try the remaining guides before requesting deeper pages of the same artist.
  const extra = plan.map((item, index) => buildQueries({
    ...options, genre: item.genre, artists: index === 0 ? options.artists : ''
  }).filter(q => !item.queries.includes(q)).map(q => addQuery(item.genre, q)));
  for (let index = 0; extra.some(list => index < list.length); index++) {
    for (const list of extra) {
      if (list[index]) await fetchPage(list[index]);
      if (complete()) return {pools, requests, limited: false};
    }
  }
  while (requests < maxRequests) {
    let progressed = false;
    // Round-robin paging keeps one artist from consuming the whole budget.
    for (const state of states) {
      progressed = await fetchPage(state) || progressed;
      if (complete()) return {pools, requests, limited: false};
      if (requests >= maxRequests) break;
    }
    if (!progressed) break;
  }
  return {pools, requests, limited: requests >= maxRequests || states.some(s => !s.exhausted && s.page >= maxPages)};
}
