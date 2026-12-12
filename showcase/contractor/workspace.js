import { seed } from './sample.js';
import { renderOperations, handleOperations } from './operations.js';
import { renderCommercial, handleCommercial } from './commercial.js';

const pages = {
  overview: ['Project overview', '⌂', 'Workspace'],
  projects: ['Projects', '▥', 'Project delivery', 'projects'],
  documents: ['Document control', '▤', 'Project delivery', 'documents'],
  diary: ['Site diary', '◫', 'Project delivery', 'diary'],
  procurement: ['Procurement', '⇄', 'Commercial', 'orders'],
  variations: ['Variations', '◇', 'Commercial', 'variations'],
  finance: ['Claims & payments', '≋', 'Commercial', 'claims'],
  website: ['Website preview', '↗', 'Presentation'],
  package: ['Proposed package', '⊞', 'Presentation']
};
const descriptions = {
  projects: 'Find the site, project lead and current stage. Open a project to follow its records.',
  documents: 'Review drawings and method statements by revision and issue status.',
  diary: 'Record work, crew, progress and site observations in a dated log.',
  procurement: 'Turn a request into a purchase order and match incoming deliveries.',
  variations: 'Track scope changes and the commercial decision behind each one.',
  finance: 'Certify progress claims, issue sample invoices and record simulated receipts.'
};
const main = document.querySelector('#main');
const navigation = document.querySelector('#navigation');
const dialog = document.querySelector('#dialog');
const form = document.querySelector('#dialog-form');
const error = document.querySelector('#dialog-error');
const toast = document.querySelector('#toast');
const key = 'doa.forgefield.contractor.v1';
const moneyFormat = new Intl.NumberFormat('en-MY', { style:'currency', currency:'MYR', minimumFractionDigits:2 });
const compactMoney = new Intl.NumberFormat('en-MY', { notation:'compact', maximumFractionDigits:1 });
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const money = (value) => moneyFormat.format(Number(value) || 0);
const pill = (label, tone = 'muted') => '<span class="status ' + esc(tone) + '">' + esc(label) + '</span>';
const button = (label, action, secondary = false) => '<button type="button" class="button' + (secondary ? ' secondary' : '') + '" data-action="' + esc(action) + '">' + esc(label) + '</button>';
const empty = message => '<div class="empty"><p>' + esc(message) + '</p></div>';
const table = (headers, rows) => '<div class="table-wrap"><table class="register" role="table"><thead role="rowgroup"><tr role="row">'
  + headers.map(label => '<th scope="col" role="columnheader">' + esc(label) + '</th>').join('')
  + '</tr></thead><tbody role="rowgroup">' + rows.map(cells => '<tr role="row">' + cells.map((cell, i) => '<td role="cell" data-label="' + esc(headers[i]) + '"><div class="cell-value">' + cell + '</div></td>').join('') + '</tr>').join('')
  + '</tbody></table></div>';

function load() {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored && Object.keys(seed).every(field => Array.isArray(stored[field]))) return stored;
  } catch {}
  return structuredClone(seed);
}
let data = load();
let savedValue = readSavedValue();
let page = 'overview';
let scope = '';
let query = {search:'', status:''};
let submit = null;
let returnFocus = null;
let toastTimer;
let menuOpener = null;

function notify(message) {
  if (!message) return;
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = window.setTimeout(() => { toast.hidden = true; }, 4200);
}
function context() {
  return {page, data, scope, query, ui:{esc,money,button,pill,table,empty}, open, update, navigate};
}
function readSavedValue() {
  try { return localStorage.getItem(key); } catch { return null; }
}
function update(mutation, message) {
  if (readSavedValue() !== savedValue) {
    throw new Error('The demo changed in another tab. Close this form and reopen the record.');
  }
  const before = structuredClone(data);
  try {
    mutation(data);
    const payload = JSON.stringify(data);
    localStorage.setItem(key, payload);
    savedValue = payload;
  } catch (failure) {
    data = before;
    throw failure;
  }
  renderRecords();
  if (page === 'overview' || page === 'website') render();
  notify(message);
}
function open(title, html, callback = null) {
  if (!dialog.open) returnFocus = document.activeElement;
  submit = callback;
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-content').innerHTML = html;
  document.querySelector('#dialog-actions').innerHTML = callback
    ? button('Cancel', 'close', true) + '<button class="button" type="submit">Save</button>'
    : button('Close', 'close', true);
  error.hidden = true;
  error.textContent = '';
  if (!dialog.open) dialog.showModal();
  const target = dialog.querySelector('input:not([type=hidden]), select, textarea') || dialog.querySelector('.icon-button');
  target?.focus();
}
function syncLocation(focus) {
  const [requested, project] = location.hash.slice(1).split('/');
  const nextPage = Object.hasOwn(pages, requested) ? requested : 'overview';
  const nextScope = project === 'all' ? '' : data.projects.some(item => item.id === project) ? project : (data.projects[0]?.id || '');
  if (page !== nextPage || scope !== nextScope) query = {search:'',status:''};
  page = nextPage;
  scope = nextScope;
  if (dialog.open) dialog.close();
  render();
  if (focus) {
    window.scrollTo({top:0, behavior:'instant'});
    main.focus({preventScroll:true});
  }
}
function navigate(nextPage, projectId = scope) {
  if (!Object.hasOwn(pages, nextPage)) return;
  toggleMenu(false);
  const target = nextPage + '/' + (projectId || 'all');
  if (location.hash.slice(1) === target) syncLocation(true);
  else location.hash = target;
}
function setScope(projectId) { navigate(page, projectId); }
function toggleMenu(visible) {
  const menu = document.querySelector('.menu-toggle');
  const shade = document.querySelector('.menu-shade');
  if (visible && shade.hidden) menuOpener = document.activeElement;
  const wasVisible = !shade.hidden;
  shade.hidden = !visible;
  document.querySelector('.sidebar').classList.toggle('opened', visible);
  menu.setAttribute('aria-expanded', String(visible));
  menu.setAttribute('aria-label', visible ? 'Close navigation' : 'Open navigation');
  if (visible) navigation.querySelector('[aria-current]')?.focus();
  else if (wasVisible) menuOpener?.focus();
}

function render() {
  const groups = [...new Set(Object.values(pages).map(item => item[2]))];
  navigation.innerHTML = groups.map(group => '<div class="nav-group"><p>' + group + '</p>' + Object.entries(pages)
    .filter(([,descriptor]) => descriptor[2] === group)
    .map(([id, [title, icon]]) => '<a href="#' + id + '/' + (scope || 'all') + '"' + (page === id ? ' aria-current="page"' : '')
      + '><span aria-hidden="true">' + icon + '</span>' + title + '</a>').join('') + '</div>').join('');
  document.querySelector('#breadcrumb').textContent = pages[page][0];
  if (page === 'overview') main.innerHTML = overview();
  else if (page === 'website') main.innerHTML = website();
  else if (page === 'package') main.innerHTML = proposal();
  else main.innerHTML = pageHeader(pages[page][0], descriptions[page]) + '<section id="records" aria-label="' + esc(pages[page][0]) + '"></section>';
  renderRecords();
}
function projectSelect() {
  return '<label class="project-select" for="project-select"><span>Project</span><select id="project-select"><option value="">All projects</option>'
    + data.projects.map(project => '<option value="' + esc(project.id) + '"' + (scope === project.id ? ' selected' : '') + '>' + esc(project.name) + '</option>').join('')
    + '</select></label>';
}
function pageHeader(title, description) {
  const field = pages[page][3];
  const statuses = field ? [...new Set(records(field).map(item => item.status || item.phase).filter(Boolean))].sort() : [];
  return '<div class="page-header"><div><h1>' + esc(title) + '</h1><p>' + esc(description) + '</p></div>' + projectSelect() + '</div>'
    + '<div class="filters"><label>Search<input id="record-search" type="search" maxlength="100" value="' + esc(query.search) + '" placeholder="Search records…"></label>'
    + '<label>Status<select id="record-status"><option value="">All statuses</option>'
    + statuses.map(status => '<option' + (query.status === status ? ' selected' : '') + '>' + esc(status) + '</option>').join('')
    + '</select></label></div>';
}
function records(field) {
  return data[field].filter(item => !scope || (field === 'projects' ? item.id : item.project) === scope);
}
function renderRecords() {
  const slot = document.querySelector('#records');
  if (!slot) return;
  const field = pages[page][3];
  if (field) {
    const statuses = [...new Set(records(field).map(item => item.status || item.phase).filter(Boolean))].sort();
    const control = document.querySelector('#record-status');
    if (query.status && !statuses.includes(query.status)) query.status = '';
    if (control) {
      control.replaceChildren(new Option('All statuses',''), ...statuses.map(status => new Option(status,status)));
      control.value = query.status;
    }
  }
  slot.innerHTML = ['procurement','finance'].includes(page) ? renderCommercial(context()) : renderOperations(context());
}

function attention() {
  const source = [
    ['documents', 'Drawing review', 'In review', 'documents', 'warning'],
    ['orders', 'Purchase request', 'Requested', 'procurement', 'info'],
    ['orders', 'Delivery outstanding', 'Part received', 'procurement', 'warning'],
    ['variations', 'Change approval', 'In review', 'variations', 'info'],
    ['claims', 'Claim certification', 'Submitted', 'finance', 'info']
  ];
  return source.flatMap(([field, label, status, target, tone]) => records(field).filter(item => item.status === status).map(item => {
    const contextLabel = field === 'orders' && status === 'Part received'
      ? (item.qty - item.receipts.reduce((sum, receipt) => sum + receipt.qty, 0)) + ' ' + item.unit + ' left to receive'
      : item.id + ' · ' + (data.projects.find(project => project.id === item.project)?.name || '');
    return {label,title:item.title,contextLabel,target,tone,item};
  }));
}
function overview() {
  const active = records('projects');
  const chosen = active.find(item => item.id === scope);
  const pending = attention();
  const paid = records('claims').flatMap(claim => claim.payments).reduce((sum,payment) => sum + payment.amount, 0);
  const committed = records('orders').filter(order => ['Ordered','Part received','Received'].includes(order.status))
    .reduce((sum,order) => sum + order.qty * order.rate, 0);
  const metrics = [
    ['Active projects', active.filter(project => project.phase === 'Active').length, active.length + ' in this view', 'projects'],
    ['Decisions & exceptions', pending.length, 'Open items in this view', null],
    ['PO commitments', 'RM ' + compactMoney.format(committed), 'Issued purchase orders', 'procurement'],
    ['Payments recorded', 'RM ' + compactMoney.format(paid), 'Simulated receipts against invoices', 'finance']
  ];
  const currentTitle = chosen?.name || 'Project portfolio';
  return '<div class="overview-head"><div><h1>Project overview</h1><p>Track site work, purchasing and payments in one place.</p></div>' + projectSelect() + '</div>'
    + '<section class="hero"><div class="hero-copy"><p class="hero-code"><i></i>' + esc(chosen ? chosen.id + ' / Project snapshot' : 'Portfolio / Project delivery') + '</p>'
    + '<h2>' + esc(currentTitle) + '</h2><p>' + esc(chosen ? chosen.location : 'All fictional Forgefield projects') + '</p>'
    + button('Open site diary →','nav:diary') + '</div><div class="hero-index" aria-hidden="true"><span>FORGEFIELD / FIELD RECORDS</span><span>MYT · UTC+08:00</span></div></section>'
    + '<div class="metrics">' + metrics.map(([label, amount, helper, destination]) => '<article class="metric"><span>' + label + '</span><strong>' + esc(amount)
      + '</strong><small>' + esc(helper) + '</small>' + (destination ? '<a href="#' + destination + '/' + (scope || 'all') + '" aria-label="' + esc('Open ' + label) + '">↗</a>' : '') + '</article>').join('') + '</div>'
    + '<div class="overview-grid"><section class="panel queue"><header class="panel-head"><div><h2>Needs attention</h2><p>Records with a decision or an open balance.</p></div>' + pill(pending.length + ' open','warning') + '</header>'
    + (pending.length ? pending.slice(0,6).map(item => '<button type="button" class="queue-row" data-action="queue:' + esc(item.target) + ':' + esc(item.item.id)
      + '"><span class="queue-icon ' + item.tone + '" aria-hidden="true">' + pages[item.target][1] + '</span><span><small>' + esc(item.label) + '</small><strong>'
      + esc(item.title) + '</strong><small>' + esc(item.contextLabel) + '</small></span><span aria-hidden="true">↗</span></button>').join('')
      : empty('No decisions or delivery balances need attention.')) + '</section>'
    + '<section class="panel progress-panel"><header class="panel-head"><div><h2>Site progress</h2><p>Latest recorded project position.</p></div>'
    + '<a href="#projects/' + (scope || 'all') + '">Project register ↗</a></header>'
    + (active.length ? active.map(project => {
      const percent = Math.max(0,Math.min(100,Number(project.progress) || 0));
      return '<button type="button" class="progress-row" data-action="nav:projects:' + esc(project.id) + '"><span><small>' + esc(project.id + ' · ' + project.phase) + '</small><strong>'
        + esc(project.name) + '</strong></span><b>' + percent + '%</b><progress aria-label="' + esc(project.name) + ' progress" max="100" value="' + percent + '"></progress></button>';
    }).join('') : empty('No projects in this view.'))
    + '<div class="panel-tail"><span>Walk through the sample purchasing flow</span>' + button('Open procurement →','nav:procurement',true) + '</div></section></div>';
}

function website() {
  const projects = data.projects.filter(item => seed.projects.some(project => project.id === item.id));
  return '<div class="public-site"><div class="public-nav"><strong>FORGEFIELD CONSTRUCTION</strong>' + pill('Fictional website preview','warning')
    + '<a href="#overview/' + esc(scope || 'all') + '">Back to workspace ↗</a></div><section class="public-hero"><div><p>Commercial & industrial construction</p>'
    + '<h1>From site preparation to handover.</h1><p>Explore how a contractor could present its work and let prospective customers scope a first conversation.</p>'
    + '<a class="button" href="#website-projects" data-action="website-projects">Explore sample projects</a> ' + button('Try a project enquiry','enquiry',true)
    + '</div></section><section class="public-projects" id="website-projects"><h2>Selected project examples</h2>'
    + projects.map(project => '<article><span>' + esc(project.id) + '</span><h3>' + esc(project.name) + '</h3><p>' + esc(project.location) + '</p></article>').join('')
    + '</section></div>';
}
function proposal() {
  return '<section class="proposal"><p class="hero-code"><i></i> DOA SOLUTIONS / PROPOSED PACKAGE</p><h1>Construction management system</h1>'
    + '<p>Project records, field reporting, procurement and finance in a single workspace, with a public contractor website.</p>'
    + '<div class="proposal-rates"><div><span>Proposed implementation</span><strong>RM50,000</strong></div>'
    + '<div><span>Proposed maintenance, service & support</span><strong>RM3,000 <small>/ month</small></strong></div></div>'
    + '<h2>Scope for discussion</h2><ul><li>Project register, site diaries, controlled documents and variation approvals</li>'
    + '<li>Purchase requests, purchase orders, delivery-order matching and goods receipts</li><li>Progress claims, invoicing, payment records and a contractor website</li></ul>'
    + '<p class="section-note">Proposed pricing for discussion. Final scope and support terms are subject to agreement.</p>'
    + button('Return to project overview','nav:overview') + '</section>';
}
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!submit) return;
  try {
    error.hidden = true;
    if (submit(new FormData(form)) !== false) dialog.close();
  } catch (failure) {
    error.textContent = failure instanceof Error ? failure.message : 'Could not save this change.';
    error.hidden = false;
  }
});
dialog.addEventListener('close', () => {
  submit = null;
  if (readSavedValue() !== savedValue) {
    savedValue = readSavedValue();
    data = load();
    render();
  }
  if (returnFocus?.isConnected) returnFocus.focus();
  else main.focus({preventScroll:true});
});
document.addEventListener('input', event => {
  if (event.target.id === 'record-search') {
    query.search = event.target.value;
    renderRecords();
  }
});
document.addEventListener('change', event => {
  if (event.target.id === 'project-select') setScope(event.target.value);
  if (event.target.id === 'record-status') {
    query.status = event.target.value;
    const filter = event.target;
    renderRecords();
    filter.focus();
  }
});
document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) {
    if (event.target.closest('#navigation a')) toggleMenu(false);
    return;
  }
  const action = control.dataset.action;
  const [kind, nextPage, subject] = action.split(':');
  if (kind === 'skip') {
    event.preventDefault();
    main.focus();
  } else if (kind === 'website-projects') {
    event.preventDefault();
    document.querySelector('#website-projects')?.scrollIntoView();
  } else if (kind === 'nav') navigate(nextPage, subject ?? scope);
  else if (kind === 'queue') {
    const item = attention().find(record => record.target === nextPage && record.item.id === subject);
    if (!item) return;
    navigate(nextPage, item.item.project);
    const selectRecord = () => {
      query.search = subject;
      const field = document.querySelector('#record-search');
      if (field) field.value = subject;
      renderRecords();
    };
    if (page === nextPage && scope === item.item.project) selectRecord();
    else window.addEventListener('hashchange', selectRecord, {once:true});
  } else if (kind === 'menu') toggleMenu(!document.querySelector('.sidebar').classList.contains('opened'));
  else if (kind === 'close') dialog.close();
  else if (kind === 'reset') open('Reset demo data', '<p>This restores the fictional starting records in this browser.</p>', () => {
    update(state => Object.assign(state, structuredClone(seed)), 'Demo records restored.');
    navigate('overview',seed.projects[0].id);
  });
  else if (kind === 'enquiry') open('Try a project enquiry', '<p>This preview shows how an enquiry would look. Use fictional details.</p><div class="form-grid"><label>Project name<input class="field" name="title" maxlength="100" required placeholder="Demo warehouse extension"></label><label>Work required<select class="field" name="type"><option>Commercial construction</option><option>Industrial fit-out</option><option>Site infrastructure</option></select></label><label class="wide">Brief description<textarea class="field" name="notes" required maxlength="500"></textarea></label></div>', () => {
    open('Demo enquiry preview complete','<p>Your fictional enquiry was validated in this browser. Nothing was submitted to a contractor.</p>');
    return false;
  });
  else {
    try {
      handleOperations(action, context()) || handleCommercial(action, context());
    } catch (failure) {
      if (dialog.open) {
        error.textContent = failure.message || 'Could not complete this action.';
        error.hidden = false;
      } else notify(failure.message || 'Could not complete this action.');
    }
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('.menu-shade').hidden) toggleMenu(false);
});
window.addEventListener('hashchange', () => syncLocation(true));
window.addEventListener('storage', event => {
  if (event.key === key && !dialog.open) { savedValue = readSavedValue(); data = load(); render(); }
});
syncLocation(false);
