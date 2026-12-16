/* Connexion à Supabase (base de données).
   Si js/config.js est vide, ou si la base est injoignable, l'app reste en mode démonstration. */
const GV = {
  cfg: window.GV_CONFIG || {}, tok: null, live: false, lignes: [], next: null,
  on() { return !!(this.cfg.url && this.cfg.key); },
  hdr() { const h = { apikey: this.cfg.key, 'Content-Type': 'application/json' }; if (this.tok) h.Authorization = 'Bearer ' + this.tok; return h; },
  async req(path, opt) {
    opt = opt || {};
    const r = await fetch(this.cfg.url + path, { method: opt.method || 'GET', headers: Object.assign(this.hdr(), opt.headers || {}), body: opt.body });
    const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) {
      const e = new Error((d && (d.message || d.msg || d.error_description || d.hint)) || ('Erreur ' + r.status));
      e.status = r.status;
      if (r.status === 401 && this.tok) { this.logout(); e.message = 'Session expirée : reconnecte-toi.'; }
      throw e;
    }
    return d;
  },
  get(q) { return this.req('/rest/v1/' + q); },
  post(t, b) { return this.req('/rest/v1/' + t, { method: 'POST', body: JSON.stringify(b), headers: { Prefer: 'return=minimal' } }); },
  patch(q, b) { return this.req('/rest/v1/' + q, { method: 'PATCH', body: JSON.stringify(b), headers: { Prefer: 'return=minimal' } }); },
  rpc(fn, a) { return this.req('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(a || {}) }); },
  async login(email, pw) {
    const d = await this.req('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: pw }) });
    this.tok = d.access_token; try { sessionStorage.setItem('gv_tok', this.tok); } catch (e) {}
  },
  logout() { this.tok = null; try { sessionStorage.removeItem('gv_tok'); } catch (e) {} }
};
try { GV.tok = sessionStorage.getItem('gv_tok') || null; } catch (e) {}

const PAY_LABEL = { wave: 'Wave', orange_money: 'Orange Money', guichet: 'Au chauffeur' };
const PAY_KEY = ['wave', 'orange_money', 'guichet'];
let mgrBookings = [], mgrWait = [];
const demoDeps = deps.slice();
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const todayISO = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const nowTxt = () => new Date().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

function mapDep(r) {
  const t = (r.heure_depart || '00:00:00').slice(0, 5), h = t.slice(0, 2) + 'h' + (t.slice(3) === '00' ? '' : t.slice(3));
  const d = { id: r.id, ligne_id: r.ligne_id, line: (r.lignes && r.lignes.nom) || '', dir: r.sens, date: r.date_depart, day: dayLabel(r.date_depart), time: h,
    price: r.prix, taken: [], special: r.special_daaka ? 'Daaka' : undefined, arrets: r.lignes && r.lignes.arrets, cancelled: r.statut === 'annule', statut: r.statut };
  d.pos = r.position_actuelle ? stops(d).indexOf(r.position_actuelle) : -1;
  d.posAt = r.position_maj ? new Date(r.position_maj).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ') : '';
  return d;
}
async function refreshDeps() {
  const rows = await GV.get('departs?select=id,ligne_id,sens,date_depart,heure_depart,prix,nb_places,statut,special_daaka,position_actuelle,position_maj,lignes(nom,arrets)&date_depart=gte.' + todayISO() + '&order=date_depart.asc,heure_depart.asc');
  const ids = rows.map(r => r.id); let seats = [];
  if (ids.length) seats = await GV.get('places_reservees?select=depart_id,numero_place&depart_id=in.(' + ids.join(',') + ')');
  const nd2 = rows.map(mapDep); nd2.forEach(d => { d.taken = seats.filter(s => s.depart_id === d.id).map(s => s.numero_place); });
  deps.length = 0; deps.push(...nd2);
  if (cur) { const c = deps.find(d => d.id === cur.id); if (c) { cur = c; [...sel].forEach(n => { if (c.taken.includes(n)) sel.delete(n); }); } }
  bookings.forEach(b => { const d = deps.find(x => x.id === b.dep.id); if (d) b.dep = d; });
  waitlist.forEach(w => { const d = deps.find(x => x.id === w.dep.id); if (d) w.dep = d; });
  if (trk) { const t = deps.find(d => d.id === trk.id); if (t) trk = t; }
}
function saveCodes() { ls.set('gv_codes', bookings.map(b => b.code)); }
function saveWait() { ls.set('gv_wait', waitlist.map(w => ({ dep: w.dep.id, id: w.id, tel: w.tel }))); }
async function syncMyBookings() {
  const out = [];
  for (const c of ls.get('gv_codes', [])) {
    try {
      const r = await GV.rpc('get_billet', { p_code: c }); if (!r) continue;
      const d = deps.find(x => x.id === r.depart_id); if (!d) continue;
      if (r.statut === 'annule' && !d.cancelled) continue;
      out.push({ code: r.code, dep: d, seats: r.places || [], total: r.montant, pay: PAY_LABEL[r.mode] || '', who: r.nom === 'Client' ? '' : r.nom, tel: '', at: '', used: r.statut === 'embarque', cancelled: d.cancelled || r.statut === 'annule' });
    } catch (e) {}
  }
  bookings = out;
}
async function loadMgr() {
  const rows = await GV.get('reservations?select=id,depart_id,nom_passager,telephone,code_billet,statut,montant,mode_paiement,places&order=created_at.desc');
  mgrWait = await GV.get('liste_attente?select=id,depart_id,nom_passager,telephone,nb_places_demandees&order=created_at.asc');
  mgrBookings = rows.map(r => ({ code: r.code_billet, dep: deps.find(d => d.id === r.depart_id), seats: r.places || [], total: r.montant, pay: PAY_LABEL[r.mode_paiement] || '', who: r.nom_passager === 'Client' ? '' : r.nom_passager, tel: r.telephone || '', at: '', used: r.statut === 'embarque', cancelled: r.statut === 'annule' })).filter(b => b.dep && !b.cancelled);
}
function withMgr(fn) { const saved = bookings; bookings = mgrBookings; try { return fn(); } finally { bookings = saved; } }
function softRender() {
  if (scr === 'home') renderHome(); else if (scr === 'seats' && cur) drawSeats(); else if (scr === 'trk' && trk) drawTrack();
}
function addWaitInfo() {
  const m = $('#mgr'); if (!m || !mgrWait.length) return;
  const cards = [...m.children];
  deps.forEach((d, i) => {
    const w = mgrWait.filter(x => x.depart_id === d.id); if (!w.length || !cards[i]) return;
    cards[i].insertAdjacentHTML('beforeend', `<div class="sub"><b>Liste d’attente (${w.length})</b></div>` + w.map(x => `<div class="kv"><span>${x.nom_passager}<br>${x.telephone}</span><a class="pill" style="text-decoration:none" href="https://wa.me/${String(x.telephone).replace(/[^0-9]/g, '')}" target="_blank" rel="noopener">Prévenir</a></div>`).join(''));
  });
}

/* ---------- Remplace les actions de démonstration par de vraies actions sur la base ---------- */
const _doReserve = doReserve, _cancelBooking = cancelBooking, _leaveWait = leaveWait, _renderBil = renderBil, _renderMgr = renderMgr, _doVerify = doVerify,
  _toggleBoard = toggleBoard, _cancelDepart = cancelDepart, _setPosition = setPosition, _createDepart = createDepart, _agentBook = agentBook;

doReserve = async function () {
  if (!GV.live) return _doReserve();
  if (12 - cur.taken.length === 0) {
    const tel = $('#tel').value.trim();
    if (!tel) { toast('Écris ton numéro de téléphone dans la case du bas pour être prévenu.'); return; }
    try {
      const id = await GV.rpc('rejoindre_attente', { p_depart: cur.id, p_nom: $('#who').value.trim() || 'Client', p_tel: tel, p_nb: 1 });
      waitlist.push({ dep: cur, id, tel }); saveWait();
      notice = 'Tu es sur la liste d’attente. Si une place se libère, tu seras prévenu.'; renderBil(); show('bil');
    } catch (e) { toast(e.message); }
    return;
  }
  const seats = [...sel].sort((a, b) => a - b);
  if (!seats.length) return;
  try {
    const r = await GV.rpc('reserver_places', { p_depart: cur.id, p_places: seats, p_nom: $('#who').value.trim() || 'Client', p_tel: $('#tel').value.trim() || null, p_mode: PAY_KEY[pay] });
    const bk = { code: r.code, dep: cur, seats: r.places || seats, total: r.montant, pay: PAYS[pay], who: $('#who').value.trim(), tel: $('#tel').value.trim(), at: nowTxt(), used: false };
    bookings.push(bk); saveCodes(); sel.clear();
    await refreshDeps().catch(() => {});
    showTicket(bk); burst();
  } catch (e) { toast(e.message); await refreshDeps().catch(() => {}); drawSeats(); }
};
cancelBooking = async function (k) {
  if (!GV.live) return _cancelBooking(k);
  const x = bookings[k];
  try {
    const r = await GV.rpc('annuler_reservation', { p_code: x.code });
    bookings.splice(k, 1); saveCodes(); await refreshDeps().catch(() => {});
    notice = 'Réservation annulée. ' + (r.remboursement === 'complet' ? 'Remboursement complet sur ton ' + x.pay + ', sous 24 à 48 h.' : r.remboursement === 'aucun' ? 'Annulation à moins de 6 h du départ : pas de remboursement.' : 'Tu n’avais rien payé à l’avance, donc rien à rembourser.');
    renderBil(); renderHome();
  } catch (e) { toast(e.message); }
};
leaveWait = async function (k) {
  if (!GV.live) return _leaveWait(k);
  const w = waitlist[k]; try { await GV.rpc('quitter_attente', { p_id: w.id, p_tel: w.tel || '' }); } catch (e) {}
  waitlist.splice(k, 1); saveWait(); renderBil();
};
renderBil = async function () {
  if (GV.live) { try { await syncMyBookings(); } catch (e) {} }
  _renderBil();
};
renderMgr = async function () {
  if (!GV.live) return _renderMgr();
  try { await loadMgr(); } catch (e) { toast(e.message); return; }
  withMgr(() => _renderMgr());
  addWaitInfo();
};
doVerify = async function () {
  if (!GV.live) return _doVerify();
  try { await loadMgr(); } catch (e) { toast(e.message); return; }
  withMgr(() => _doVerify());
};
toggleBoard = async function (code) {
  if (!GV.live) return _toggleBoard(code);
  const b = mgrBookings.find(x => x.code === code); if (!b) return;
  try { await GV.patch('reservations?code_billet=eq.' + encodeURIComponent(code), { statut: b.used ? 'valide' : 'embarque' }); await renderMgr(); if ($('#vcode').value.trim().toUpperCase() === code) await doVerify(); } catch (e) { toast(e.message); }
};
cancelDepart = async function (id) {
  if (!GV.live) return _cancelDepart(id);
  try { await GV.rpc('gerant_annuler_depart', { p_depart: id }); await refreshDeps(); await renderMgr(); renderHome(); toast('Départ annulé. Les billets sont annulés et remboursés.'); } catch (e) { toast(e.message); }
};
setPosition = async function (id, idx) {
  if (!GV.live) return _setPosition(id, idx);
  const d = deps.find(x => x.id === id), st = stops(d);
  try { await GV.rpc('gerant_position', { p_depart: id, p_arret: idx < 0 ? null : st[idx] }); await refreshDeps(); renderHome(); toast('Position mise à jour.'); } catch (e) { toast(e.message); }
};
createDepart = async function () {
  if (!GV.live) return _createDepart();
  const t = $('#ntime').value || '08:00', dt = $('#ndate').value;
  if (!dt) { $('#nmsg').textContent = 'Choisis la date du départ.'; return; }
  const line = $('#nline').value, lg = GV.lignes.find(l => l.nom === line);
  if (!lg) { $('#nmsg').textContent = 'Ligne introuvable dans la base.'; return; }
  const sens = $('#nsens').value === 'in' ? line + ' → Gounass' : 'Gounass → ' + line;
  try { await GV.post('departs', { ligne_id: lg.id, sens, date_depart: dt, heure_depart: t + ':00', prix: +$('#nprice').value || 5000, nb_places: 12, special_daaka: $('#nspec').checked }); $('#nmsg').textContent = 'Départ créé : ' + dayLabel(dt) + '.'; await refreshDeps(); await renderMgr(); renderHome(); } catch (e) { $('#nmsg').textContent = e.message; }
};
agentBook = async function () {
  if (!GV.live) return _agentBook();
  const id = +$('#adep').value, n = Math.max(1, Math.min(12, +$('#aseats').value || 1)), nom = $('#aname').value.trim() || 'Client';
  if (!id) return;
  try {
    const r = await GV.rpc('gerant_reserver_guichet', { p_depart: id, p_nb: n, p_nom: nom });
    await refreshDeps(); const d = deps.find(x => x.id === id);
    $('#amsg').textContent = ''; showTicket({ code: r.code, dep: d, seats: r.places, total: r.montant, pay: 'Au guichet', who: nom, tel: '', at: nowTxt(), used: false });
  } catch (e) { $('#amsg').textContent = e.message; }
};

/* ---------- Connexion du gérant ---------- */
gerantOk = function () { return !GV.live || !!GV.tok; };
showLogin = function (next) { GV.next = next || null; $('#lmsg').textContent = ''; show('login'); };
$('#lgo').onclick = async () => {
  try {
    $('#lmsg').textContent = 'Connexion…';
    await GV.login($('#lmail').value.trim(), $('#lpw').value);
    const me = await GV.get('personnel?select=role,nom');
    if (!me.length || me[0].role !== 'gerant') { GV.logout(); $('#lmsg').textContent = 'Ce compte n’est pas un compte gérant.'; return; }
    $('#lpw').value = ''; const n = GV.next; GV.next = null;
    if (n) n(); else { await renderMgr(); show('ver'); }
  } catch (e) { GV.logout(); $('#lmsg').textContent = e.status === 400 ? 'E-mail ou mot de passe incorrect.' : e.message; }
};
$('#lcancel').onclick = () => { renderHome(); show('home'); };
$('#lout').onclick = () => { GV.logout(); mgrBookings = []; renderHome(); show('home'); };
const _showOrig = show;
show = function (id) { _showOrig(id); $('#lout').style.display = (GV.live && GV.tok) ? 'block' : 'none'; };

/* ---------- Démarrage ---------- */
(async () => {
  if (!GV.on()) return;
  deps.length = 0;
  try {
    GV.lignes = await GV.get('lignes?select=id,nom');
    await refreshDeps();
    ls.get('gv_wait', []).forEach(w => { const d = deps.find(x => x.id === w.dep); if (d) waitlist.push({ dep: d, id: w.id, tel: w.tel }); });
    GV.live = true; renderHome();
    setInterval(async () => { if (!GV.live || document.hidden) return; try { await refreshDeps(); softRender(); } catch (e) {} }, 15000);
  } catch (e) {
    console.warn('Base injoignable :', e); deps.push(...demoDeps); renderHome();
    toast('Connexion à la base impossible : mode démonstration.');
  }
})();
