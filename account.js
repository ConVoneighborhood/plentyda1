/* Accounts for plentyda1, using Supabase.
   The key below is the publishable one and is meant to be public. Access is decided by the database rules. */
(() => {
  const URL_ = 'https://lblfthgsiwgffqblyugo.supabase.co';
  const KEY = 'sb_publishable_l_t5tCVZXmIXhyNQh0oj-A_EGyQwmHu';
  const ROLES = { owner: 'Owner', admin: 'CVN admin', collaborator: 'Collaborator', viewer: 'Viewer' };
  const $ = (id) => document.getElementById(id);
  const here = location.origin + location.pathname;
  const show = (id, on) => { $(id).hidden = !on; };
  const say = (text, bad = false) => { $('status').textContent = text; $('status').classList.toggle('bad', bad); };
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private browsing */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch { /* private browsing */ } },
  };

  // Keep the invitation while the person goes to Google and back, and take it out of the address bar.
  const invite = location.hash.match(/^#invite=([0-9a-f]{48})$/);
  if (invite) { store.set('invite', invite[1]); history.replaceState(null, '', location.pathname + location.search); }
  const failed = new URLSearchParams(location.search).get('error_description')
    || new URLSearchParams(location.hash.slice(1)).get('error_description');
  if (failed) history.replaceState(null, '', location.pathname);

  const db = window.supabase.createClient(URL_, KEY, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true } });
  let workspace = null;

  async function checkProviders() {
    let on = null;
    try {
      const r = await fetch(URL_ + '/auth/v1/settings', { headers: { apikey: KEY } });
      if (r.ok) on = (await r.json()).external;
    } catch { /* offline: leave the buttons on, and any error shows when tapped */ }
    if (!on) return;
    const off = ['google', 'apple'].filter((p) => !on[p]);
    off.forEach((p) => { $(p).disabled = true; });
    if (off.length) {
      $('provider-note').textContent = off.map((p) => (p === 'google' ? 'Google' : 'Apple')).join(' and ') + ' sign-in is not switched on yet.';
      show('provider-note', true);
    }
  }

  async function signedOut() {
    show('signed-in', false); show('signed-out', true);
    show('invite-note', !!store.get('invite'));
    await checkProviders();
  }

  async function signedIn(user) {
    show('signed-out', false);
    $('me-email').textContent = user.email || 'Signed in';
    let problem = '';
    const token = store.get('invite');
    if (token) {
      const { error } = await db.rpc('accept_invitation', { token });
      if (!error || error.code === 'P0001') store.del('invite');
      if (error) problem = error.code === 'P0001' ? error.message : 'We could not check your invitation. Reload the page to try again.';
    }
    const { data: member, error } = await db.from('members').select('role, workspace_id').eq('user_id', user.id).limit(1).maybeSingle();
    if (error) problem = 'We could not load your access. Reload the page to try again.';
    workspace = member ? member.workspace_id : null;
    $('me-role').textContent = member ? ROLES[member.role] : '';
    show('no-access', !member && !error);
    show('invite-form', !!member && member.role === 'owner');
    show('catalog', !!member);
    if (member) {
      const { data: songs, error: e } = await db.from('song_overview').select('id, title, project, rights_cleared, next_step').is('archived_at', null).order('title').limit(500);
      const rows = (songs || []).map((s) => {
        const li = document.createElement('li'); const t = document.createElement('strong'); const n = document.createElement('span');
        t.textContent = s.title; n.textContent = s.next_step || (s.rights_cleared ? 'Rights cleared' : 'Not cleared');
        li.append(t, n); return li;
      });
      if (!rows.length) { const li = document.createElement('li'); li.textContent = e ? 'Songs could not be loaded.' : 'No songs yet.'; rows.push(li); }
      $('songs').replaceChildren(...rows);
    }
    say(problem, !!problem);
    show('signed-in', true);
  }

  document.querySelectorAll('[data-provider]').forEach((b) => b.addEventListener('click', async () => {
    say('Opening ' + (b.dataset.provider === 'google' ? 'Google' : 'Apple') + '…');
    const options = { redirectTo: here };
    if (b.dataset.provider === 'google') options.queryParams = { prompt: 'select_account' }; // always let people choose which Google account
    const { error } = await db.auth.signInWithOAuth({ provider: b.dataset.provider, options });
    if (error) say(error.message, true);
  }));
  $('email-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = e.submitter || e.target.querySelector('button'); button.disabled = true;
    const { error } = await db.auth.signInWithOtp({ email: $('email').value.trim(), options: { emailRedirectTo: here } });
    button.disabled = false;
    say(error ? error.message : 'Check your email and open the link in this same browser.', !!error);
  });
  $('invite-form').addEventListener('submit', async (e) => {
    e.preventDefault(); show('invite-result', false);
    const { data, error } = await db.rpc('invite_member', { ws: workspace, invite_email: $('invite-email').value.trim(), invite_role: $('invite-role').value });
    if (error) { say(error.message, true); return; }
    say('Invitation created.'); $('invite-link').value = here + '#invite=' + data; show('invite-result', true);
  });
  $('copy').addEventListener('click', () => navigator.clipboard.writeText($('invite-link').value).then(() => say('Link copied.'), () => $('invite-link').select()));
  $('sign-out').addEventListener('click', async () => { await db.auth.signOut({ scope: 'local' }); say('You are signed out.'); });

  let last;
  const update = (session) => {
    const id = session ? session.user.id : null;
    if (id === last) return; last = id;
    if (session) signedIn(session.user); else { signedOut(); if (!failed && $('status').textContent === 'Loading…') say(''); }
  };
  db.auth.getSession().then(({ data, error }) => {
    if (failed || error) say(failed || error.message, true);
    update(data.session);
    // Supabase asks that its own calls are not made inside this callback, so they wait a moment.
    db.auth.onAuthStateChange((_event, session) => setTimeout(() => update(session), 0));
  });
})();
