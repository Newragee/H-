/* Token */
const setToken = t  => localStorage.setItem('token', t);
const getToken = () => localStorage.getItem('token');
const rmToken  = () => localStorage.removeItem('token');
function logout() { rmToken(); location.href = '/login'; }
function requireAuth() { if (!getToken()) location.href = '/login'; }

/* API */
async function api(url, method='GET', body=null, token=getToken()) {
  const h = {'Content-Type':'application/json'};
  if (token) h['Authorization'] = 'Bearer ' + token;
  const r = await fetch(url, {method, headers:h, body:body?JSON.stringify(body):undefined});
  if (!r.ok) {
    let msg = 'HTTP ' + r.status;
    try { const d = await r.json(); msg = d.detail || JSON.stringify(d); } catch {}
    throw new Error(msg);
  }
  const t2 = await r.text();
  return t2 ? JSON.parse(t2) : null;
}

/* Toast */
function toast(msg, type='') {
  const w = document.getElementById('toasts');
  if (!w) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  w.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

/* Sidebar user info */
async function loadUser() {
  const token = getToken();
  if (!token) return;
  try {
    let username='', display='', role='member';
    try {
      const me = await api('/api/v1/auth/me','GET',null,token);
      username = me.username||''; display = me.display_name||''; role = me.role||'member';
    } catch {
      const p = JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      username = p.sub||'—';
    }
    const shown = display||username;
    const n = document.getElementById('sb-name');
    const a = document.getElementById('sb-av');
    const rl = document.getElementById('sb-role');
    const u = document.getElementById('sb-user');
    if (n) n.textContent = shown;
    if (a) a.textContent = shown.charAt(0).toUpperCase();
    if (rl) { rl.textContent = role==='head'?'Глава семьи':'Участник'; rl.className='role-pill'+(role==='head'?'':' member'); }
    if (u) u.style.display='block';
    return {username, display, role};
  } catch(e) { console.warn('loadUser:',e); }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('sb-user')) loadUser();
  const p = location.pathname;
  document.querySelectorAll('.nav-link[href]').forEach(a => {
    if (a.getAttribute('href')===p) a.classList.add('active');
  });
});