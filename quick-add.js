const SUPABASE_URL = 'https://pznpibrlcbjpcoxagxns.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6bnBpYnJsY2JqcGNveGFneG5zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY5NjEzMjUsImV4cCI6MjEwMjUzNzMyNX0.dvfKlGyI1U_E7G5POQJkLn28gky7cTyJbQqT3Mie_YU';
// No cross-tab browser lock for the login: on Android a frozen background page (e.g. the quick-add page)
// could keep holding it, and then every server call waited forever.
// Every server call gives up after 15s instead of hanging forever when the network swallows the request.
function sbFetchWithTimeout(url, opts){
  const ctrl = new AbortController();
  const t = setTimeout(()=>ctrl.abort(), 15000);
  if(opts && opts.signal){ if(opts.signal.aborted) ctrl.abort(); else opts.signal.addEventListener('abort', ()=>ctrl.abort()); }
  return fetch(url, Object.assign({}, opts, { signal: ctrl.signal })).finally(()=>clearTimeout(t));
}
const sbClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { lock: async (name, acquireTimeout, fn) => await fn() }, global: { fetch: sbFetchWithTimeout } }) : null;
const appEl = document.getElementById('app');

const KNOWN_ITEMS = ["עגבניות","מלפפונים","בצל","שום","גזר","פלפל","תפוחי אדמה","קישואים","חסה","כרוב","פטריות","תרד","בטטה","ברוקולי","אפונה קפואה","חציל","במיה","תירס","כרובית","סלרי","כוסברה","ביצים","עוף","בשר טחון","טונה","גבינה צהובה","גבינה לבנה","קוטג'","טופו","נקניקיות","מוצרלה","סלמון","שעועית לבנה","חומוס","עדשים","שעועית אדומה","חלב","יוגורט","חמאה","שמנת מתוקה","שמנת חמוצה","גבינת שמנת","פטה","חלב קוקוס","אורז","פסטה","לחם","קמח","קינואה","בורגול","פיתות","נודלס","שיבולת שועל","גריסים","שמן זית","מלח","פלפל שחור","סוכר","רוטב סויה","טחינה","חומץ","דבש","אבקת אפייה","חמאת בוטנים","קארי","כמון","פפריקה","חרדל","מיונז","תפוח","בננה","לימון","ענבים","תותים","אבוקדו","תפוז","שומשום","תימין","זעתר","קינמון","צנוברים","פירורי לחם","שמרים יבשים","חמוציות מיובשות","אגוזי מלך"];
let itemUsage = {};

function getSuggestions(query){
  const q = norm(query);
  if(!q) return [];
  const map = new Map();
  KNOWN_ITEMS.forEach(i=>{ if(!map.has(i)) map.set(i, 0); });
  Object.keys(itemUsage).forEach(i=> map.set(i, itemUsage[i]));
  return [...map.entries()]
    .filter(([name])=> name.startsWith(q) && name !== q)
    .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0],'he'))
    .slice(0,6)
    .map(([name])=>name);
}
async function loadItemUsage(user){
  try{
    const { data: rows } = await sbClient.from('user_data').select('*').eq('kind','app_state');
    const row = (rows||[]).find(r=>r.owner_id===user.id) || (rows||[])[0];
    if(row && row.payload && row.payload.itemUsage) itemUsage = row.payload.itemUsage;
  }catch(e){ /* suggestions just won't be personalized this session */ }
}

function myDisplayName(user){
  const meta = (user && user.user_metadata) || {};
  return (meta.display_name || ((user && user.email)||'').split('@')[0] || '').trim();
}
function norm(s){ return (s||'').trim().replace(/\s+/g,' '); }
function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function renderLogin(prefillStatus){
  appEl.innerHTML = `
    <h1>הוספה מהירה</h1>
    <p class="hint">כדי שהוספות כאן יגיעו ל«Buy the way», מתחברים פעם אחת עם אותו חשבון שכבר יש לכם שם — עם גוגל או עם אימייל וסיסמה.</p>
    <button type="button" class="google-btn" id="googleBtn"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span>כניסה עם חשבון Google</span></button>
    <div class="or-line"><span>או</span></div>
    <div class="login-box">
      <input type="email" id="email" placeholder="אימייל">
      <input type="password" id="password" placeholder="סיסמה">
      <div class="login-btns">
        <button id="loginBtn">התחברות</button>
      </div>
    </div>
    <div class="status" id="status">${esc(prefillStatus||'')}</div>
  `;
  document.getElementById('googleBtn').onclick = async ()=>{
    const status = document.getElementById('status');
    status.className = 'status';
    status.textContent = 'עוברים לגוגל...';
    const { error } = await sbClient.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } }
    });
    if(error){ status.className = 'status err'; status.textContent = 'שגיאה: ' + (error.message || 'הכניסה עם גוגל נכשלה'); }
  };
  document.getElementById('loginBtn').onclick = async ()=>{
    const email = norm(document.getElementById('email').value);
    const password = document.getElementById('password').value;
    const status = document.getElementById('status');
    status.className = 'status';
    status.textContent = 'מתחברים...';
    try{
      const { error } = await sbClient.auth.signInWithPassword({ email, password });
      if(error) throw error;
      await start();
    }catch(e){
      status.className = 'status err';
      status.textContent = 'שגיאה: ' + (e.message || 'התחברות נכשלה');
    }
  };
}

function pickTargetList(payload){
  const lists = (payload && Object.keys(payload).length) ? payload : { main: { name:'רשימה ראשית', items:[], bought:[] } };
  const key = lists.main ? 'main' : Object.keys(lists)[0];
  if(!lists[key].quantities) lists[key].quantities = {};
  return { lists, key };
}

async function renderAddScreen(user, row){
  const { lists, key } = pickTargetList(row.payload);
  appEl.innerHTML = `
    <h1>הוספה מהירה</h1>
    <div class="list-name">מוסיפים אל: ${esc(lists[key].name || 'רשימה ראשית')} (${esc(user.email)})</div>
    <div class="add-row">
      <input type="text" id="itemInput" placeholder="מה להוסיף?" autofocus>
      <input type="text" id="itemQtyInput" placeholder="כמות" style="flex:0 1 90px;">
      <button id="addBtn">הוספה</button>
    </div>
    <div class="recent" id="autocompleteRow" style="margin-top:10px;"></div>
    <div class="status" id="status"></div>
    <button type="button" class="shopping-mode-btn" id="shoppingModeBtn">🔆 מצב קניות</button>
    <div class="list-section">
      <div class="list-title">
        <span>הרשימה שלכם</span>
        <div class="list-title-actions">
          <span class="clear-bought-link" id="clearBoughtLink">מחקו מסומנים</span>
          <span class="list-count" id="listCount"></span>
        </div>
      </div>
      <div class="list-items" id="listItems"></div>
    </div>
    <div class="freq-section">
      <div class="freq-title">מוצרים בשימוש תדיר — לחצו להוספה מהירה</div>
      <div class="freq-grid" id="freqGrid"></div>
    </div>
    <a class="open-app" href="index.html">פתחו את Buy the way</a>
    <br>
    <span class="logout-link" id="logoutLink">התנתקות</span>
  `;
  const input = document.getElementById('itemInput');
  const status = document.getElementById('status');

  function renderListItems(listData){
    const el = document.getElementById('listItems');
    const items = listData.items || [];
    const bought = listData.bought || [];
    const quantities = listData.quantities || {};
    document.getElementById('listCount').textContent = items.length ? `${items.filter(i=>!bought.includes(i)).length}/${items.length}` : '';
    if(items.length === 0){
      el.innerHTML = '<div class="list-empty">הרשימה ריקה</div>';
      return;
    }
    const sorted = [...items].sort((a,b)=> (bought.includes(a)?1:0) - (bought.includes(b)?1:0));
    el.innerHTML = sorted.map(name=>{
      const isBought = bought.includes(name);
      const qty = quantities[name];
      return `
        <div class="list-row${isBought?' bought':''}" data-name="${esc(name)}">
          <button type="button" class="list-check" data-action="toggle" data-name="${esc(name)}">${isBought?'✓':''}</button>
          <span class="list-item-name" data-action="toggle" data-name="${esc(name)}">${esc(name)}${qty?` <span class="list-item-qty">(${esc(qty)})</span>`:''}</span>
          <button type="button" class="list-qty-btn" data-action="qty" data-name="${esc(name)}">${qty?'✎':'+כמות'}</button>
          <button type="button" class="list-del" data-action="del" data-name="${esc(name)}">×</button>
        </div>`;
    }).join('');
    el.querySelectorAll('[data-action="toggle"]').forEach(elm=>{
      elm.onclick = ()=> toggleBought(elm.dataset.name);
    });
    el.querySelectorAll('[data-action="del"]').forEach(elm=>{
      elm.onclick = ()=> deleteItem(elm.dataset.name);
    });
    el.querySelectorAll('[data-action="qty"]').forEach(btn=>{
      btn.onclick = ()=>{
        const name = btn.dataset.name;
        const row = btn.closest('.list-row');
        const current = quantities[name] || '';
        row.innerHTML = `
          <span class="list-item-name" style="flex:none; font-weight:600;">${esc(name)}</span>
          <input type="text" class="qty-inline-input" value="${esc(current)}" placeholder="כמות">
          <button type="button" class="list-qty-save">✓</button>
        `;
        const inp = row.querySelector('.qty-inline-input');
        inp.focus();
        const save = ()=> setQuantity(name, norm(inp.value));
        row.querySelector('.list-qty-save').onclick = save;
        inp.addEventListener('keydown', e=>{ if(e.key==='Enter') save(); });
      };
    });
  }
  renderListItems(lists[key]);

  let realtimeChannel = null;
  function subscribeRealtime(){
    if(realtimeChannel) sbClient.removeChannel(realtimeChannel);
    realtimeChannel = sbClient
      .channel('quickadd_row_' + row.id)
      .on('postgres_changes', { event:'UPDATE', schema:'public', table:'user_data', filter:`id=eq.${row.id}` }, (payload)=>{
        const newRow = payload.new;
        if(!newRow) return;
        row.payload = newRow.payload;
        const { lists: freshLists, key: freshKey } = pickTargetList(newRow.payload);
        renderListItems(freshLists[freshKey]);
        renderFrequentGrid(freshLists[freshKey].items);
      })
      .subscribe();
  }
  subscribeRealtime();

  function renderFrequentGrid(currentItems){
    const grid = document.getElementById('freqGrid');
    const map = new Map();
    KNOWN_ITEMS.forEach(i=>{ if(!map.has(i)) map.set(i, 0); });
    Object.keys(itemUsage).forEach(i=> map.set(i, itemUsage[i]));
    const pool = [...map.entries()]
      .filter(([name])=> !currentItems.includes(name))
      .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0],'he'))
      .slice(0,24)
      .map(([name])=>name);
    grid.innerHTML = pool.map(name=>`<button type="button" class="freq-chip" data-name="${esc(name)}">${esc(name)}</button>`).join('');
    grid.querySelectorAll('.freq-chip').forEach(chip=>{
      chip.onclick = ()=> addItem(chip.dataset.name, false);
    });
  }
  renderFrequentGrid(lists[key].items || []);

  function renderAutocomplete(){
    const ac = document.getElementById('autocompleteRow');
    const q = norm(input.value);
    if(!q){ ac.innerHTML=''; return; }
    const { lists: curLists, key: curKey } = pickTargetList(row.payload);
    const currentItems = curLists[curKey].items || [];
    const already = currentItems.filter(n=>n.startsWith(q)).sort((a,b)=>a.localeCompare(b,'he'));
    const alreadySet = new Set(already);
    const rest = getSuggestions(q).filter(n=>!alreadySet.has(n));
    const sugg = [...already.map(n=>({name:n, already:true})), ...rest.map(n=>({name:n, already:false}))].slice(0,8);
    ac.innerHTML = sugg.map(s=>`<button type="button" class="ac-chip${s.already?' ac-already':''}" data-name="${esc(s.name)}">${s.already?'✓ ':''}${esc(s.name)}</button>`).join('');
    ac.querySelectorAll('.ac-chip').forEach(chip=>{
      chip.onclick = ()=>{
        input.value = chip.dataset.name;
        document.getElementById('autocompleteRow').innerHTML = '';
        addItem(chip.dataset.name, true);
      };
    });
  }
  input.addEventListener('input', renderAutocomplete);

  // Fetches the current row fresh, lets `mutator` change freshLists[freshKey] in place, then saves.
  async function mutateAndSave(mutator, busyMsg, attempt){
    status.className = 'status';
    status.textContent = busyMsg;
    try{
      const { data: fresh, error: fetchErr } = await sbClient.from('user_data').select('*').eq('id', row.id).single();
      if(fetchErr) throw fetchErr;
      const { lists: freshLists, key: freshKey } = pickTargetList(fresh.payload);
      if(!freshLists[freshKey].items) freshLists[freshKey].items = [];
      if(!freshLists[freshKey].bought) freshLists[freshKey].bought = [];
      if(!freshLists[freshKey].quantities) freshLists[freshKey].quantities = {};
      mutator(freshLists, freshKey);
      // Write only if nobody saved in between (compare-and-swap on updated_at); otherwise retry on the newer copy.
      const stamp = new Date(Math.max(Date.now(), (Date.parse(fresh.updated_at||'')||0) + 1)).toISOString();
      let q = sbClient.from('user_data').update({ payload: freshLists, updated_at: stamp }).eq('id', row.id);
      q = fresh.updated_at ? q.eq('updated_at', fresh.updated_at) : q.is('updated_at', null);
      const { data: upd, error: updateErr } = await q.select('updated_at');
      if(updateErr) throw updateErr;
      if(!upd || !upd.length){
        const { data: again } = await sbClient.from('user_data').select('updated_at').eq('id', row.id).single();
        if(again && again.updated_at !== fresh.updated_at && (attempt||0) < 3) return mutateAndSave(mutator, busyMsg, (attempt||0) + 1);
        const r2 = await sbClient.from('user_data').update({ payload: freshLists, updated_at: stamp }).eq('id', row.id);
        if(r2.error) throw r2.error;
      }
      row.payload = freshLists;
      renderListItems(freshLists[freshKey]);
      renderFrequentGrid(freshLists[freshKey].items);
      return true;
    }catch(e){
      status.className = 'status err';
      status.textContent = 'שגיאה בשמירה — נסו שוב (' + (e.message||'') + ')';
      return false;
    }
  }

  async function addItem(rawVal, refocus){
    const val = norm(rawVal);
    if(!val) return;
    const qtyInput = document.getElementById('itemQtyInput');
    const qty = qtyInput ? norm(qtyInput.value) : '';
    input.disabled = true;
    const ok = await mutateAndSave((freshLists, freshKey)=>{
      if(!freshLists[freshKey].items.includes(val)){
        freshLists[freshKey].items.push(val);
        if(!freshLists[freshKey].addedBy) freshLists[freshKey].addedBy = {};
        freshLists[freshKey].addedBy[val] = { n: myDisplayName(user), e: user.email };
      }
      freshLists[freshKey].bought = freshLists[freshKey].bought.filter(i=>i!==val);
      if(qty) freshLists[freshKey].quantities[val] = qty; else delete freshLists[freshKey].quantities[val];
    }, 'שומרים...');
    if(ok){
      // tell the other people on this list (push notification) — fire and forget
      try{
        const target = pickTargetList(row.payload);
        sbClient.functions.invoke('notify-shopping', { body: { action: 'added', row_id: row.id, list_id: target.key, items: [val] } }).catch(()=>{});
      }catch(e){}
      status.textContent = `✓ "${val}" נוסף`;
      input.value = '';
      if(qtyInput) qtyInput.value = '';
      document.getElementById('autocompleteRow').innerHTML = '';
    }
    input.disabled = false;
    if(refocus) input.focus(); else input.blur();
    setTimeout(()=>{ if(!status.className.includes('err')) status.textContent=''; }, 2500);
  }

  async function toggleBought(name){
    await mutateAndSave((freshLists, freshKey)=>{
      if(freshLists[freshKey].bought.includes(name)){
        freshLists[freshKey].bought = freshLists[freshKey].bought.filter(i=>i!==name);
      } else {
        freshLists[freshKey].bought.push(name);
      }
    }, '');
    status.textContent = '';
  }

  async function deleteItem(name){
    await mutateAndSave((freshLists, freshKey)=>{
      freshLists[freshKey].items = freshLists[freshKey].items.filter(i=>i!==name);
      freshLists[freshKey].bought = freshLists[freshKey].bought.filter(i=>i!==name);
      delete freshLists[freshKey].quantities[name];
      if(freshLists[freshKey].notes) delete freshLists[freshKey].notes[name];
      if(freshLists[freshKey].addedBy) delete freshLists[freshKey].addedBy[name];
    }, '');
    status.textContent = '';
  }

  async function setQuantity(name, qty){
    await mutateAndSave((freshLists, freshKey)=>{
      if(!freshLists[freshKey].quantities) freshLists[freshKey].quantities = {};
      if(qty) freshLists[freshKey].quantities[name] = qty; else delete freshLists[freshKey].quantities[name];
    }, '');
    status.textContent = '';
  }

  async function clearBought(){
    await mutateAndSave((freshLists, freshKey)=>{
      const bought = freshLists[freshKey].bought || [];
      freshLists[freshKey].items = freshLists[freshKey].items.filter(i=>!bought.includes(i));
      freshLists[freshKey].bought = [];
      ['quantities','notes','addedBy'].forEach(m=>{ const o = freshLists[freshKey][m]; if(o) bought.forEach(i=>{ delete o[i]; }); });
    }, '');
    status.textContent = '';
  }
  document.getElementById('clearBoughtLink').onclick = clearBought;

  let wakeLockRef = null;
  async function acquireWakeLock(){
    try{ if('wakeLock' in navigator) wakeLockRef = await navigator.wakeLock.request('screen'); }catch(e){}
  }
  function releaseWakeLock(){
    if(wakeLockRef){ wakeLockRef.release().catch(()=>{}); wakeLockRef = null; }
  }
  const shoppingModeBtn = document.getElementById('shoppingModeBtn');
  shoppingModeBtn.onclick = ()=>{
    const active = document.body.classList.toggle('shopping-mode');
    shoppingModeBtn.classList.toggle('active', active);
    shoppingModeBtn.textContent = active ? '✕ יציאה ממצב קניות' : '🔆 מצב קניות';
    if(active) acquireWakeLock(); else releaseWakeLock();
  };
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState === 'visible' && document.body.classList.contains('shopping-mode')) acquireWakeLock();
  });
  document.addEventListener('visibilitychange', async ()=>{
    if(document.visibilityState !== 'visible') return;
    try{
      const { data: fresh } = await sbClient.from('user_data').select('*').eq('id', row.id).single();
      if(fresh){
        row.payload = fresh.payload;
        const { lists: freshLists, key: freshKey } = pickTargetList(fresh.payload);
        renderListItems(freshLists[freshKey]);
        renderFrequentGrid(freshLists[freshKey].items);
      }
    }catch(e){ /* offline — keep showing last known list */ }
  });

  document.getElementById('addBtn').onclick = ()=> addItem(input.value, true);
  input.addEventListener('keydown', e=>{ if(e.key==='Enter') addItem(input.value, true); });

  document.getElementById('logoutLink').onclick = async ()=>{
    await sbClient.auth.signOut();
    renderLogin();
  };
}

async function start(){
  appEl.textContent = 'טוענים...';
  // An error sent back by Google/Supabase after a failed Google sign-in
  const h = new URLSearchParams((location.hash || '').replace(/^#/, ''));
  const qs = new URLSearchParams(location.search);
  const oauthErr = h.get('error_description') || qs.get('error_description') || h.get('error') || qs.get('error');
  if(oauthErr) history.replaceState(null, '', location.pathname);
  // getSession() also finishes a Google sign-in from the address Google sent us back to
  const { data:{ session } } = await sbClient.auth.getSession();
  if(!session){ renderLogin(oauthErr ? 'הכניסה עם גוגל נכשלה: ' + String(oauthErr).replace(/\+/g,' ') : ''); return; }
  const user = session.user;
  try{
    const { data: rows, error } = await sbClient.from('user_data').select('*').eq('kind','shopping_lists');
    if(error) throw error;
    // Same choice as the main app: the list open there last, then (older setups) the household's list, then your own.
    let hid = null;
    try{
      const { data: mem, error: memErr } = await sbClient.from('household_members').select('household_id').eq('user_id', user.id).maybeSingle();
      if(!memErr && mem) hid = mem.household_id;
    }catch(e){ /* households not set up — personal mode */ }
    const all = rows || [];
    let storedRow = null;
    try{ storedRow = localStorage.getItem('active_shopping_row'); }catch(e){}
    // the list you last had open in the app first (it may be one that someone shared with you)
    let row = (storedRow && all.find(r=>r.id === storedRow))
      || (hid && all.find(r=>r.household_id === hid))
      || all.find(r=>r.owner_id===user.id && !r.household_id && r.payload && r.payload.main)
      || all.find(r=>r.owner_id===user.id && !r.household_id)
      || all.find(r=>r.owner_id===user.id)
      || all[0];
    if(!row){
      const { data: created, error: insErr } = await sbClient.from('user_data').insert({
        owner_id: user.id, owner_email: user.email, kind:'shopping_lists',
        payload: { main: { name:'רשימה ראשית', items:[], bought:[] } }
      }).select().single();
      if(insErr) throw insErr;
      row = created;
    }
    await loadItemUsage(user);
    await renderAddScreen(user, row);
  }catch(e){
    appEl.innerHTML = `<h1>הוספה מהירה</h1><div class="status err">שגיאה בטעינה: ${esc(e.message||'')}</div>`;
  }
}

// A newer published version takes over open pages, so this screen never runs stale code.
if('serviceWorker' in navigator){
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', ()=>{ if(hadController) location.reload(); });
  navigator.serviceWorker.getRegistration().then(reg=>{
    if(!reg) return;
    document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState === 'visible') reg.update().catch(()=>{}); });
  }).catch(()=>{});
}

if(!sbClient){
  appEl.innerHTML = '<h1>הוספה מהירה</h1><div class="status err">טעינת מודול ההתחברות נכשלה — בדקו חיבור לאינטרנט ורעננו.</div>';
} else {
  start();
}
