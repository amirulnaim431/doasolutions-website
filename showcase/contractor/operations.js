const sections = {
    projects: { singular: 'project', title: 'Project register', action: 'New project', summary: 'Scope, people and progress for every construction site.' },
    documents: { singular: 'document', title: 'Controlled documents', action: 'Register document', summary: 'Track drawings, instructions and submissions through revision and approval.' },
    diary: { singular: 'diary', title: 'Daily site records', action: 'Add site entry', summary: 'Capture work done, crew, conditions and photo evidence in one site record.' },
    variations: { singular: 'variation', title: 'Variations', action: 'New variation', summary: 'Review changes to scope and cost before they reach a claim.' },
};

const labels = {
    project: 'projects',
    document: 'documents',
    diary: 'diary',
    variation: 'variations',
};

const phases = ['Planning', 'Active', 'On hold', 'Completed'];
const kinds = ['Drawing', 'Method statement', 'Site instruction', 'Material submission', 'Inspection report', 'Other'];
const weatherChoices = ['Clear', 'Cloudy', 'Rain', 'Heavy rain'];
const idOf = value => String(value ?? '');
const sameId = (a, b) => idOf(a) === idOf(b);
const find = (items, id) => items.find(item => sameId(item.id, id));
const mytFormat = new Intl.DateTimeFormat('en-MY', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Kuala_Lumpur' });

function isoDate() {
    const parts = Object.fromEntries(mytFormat.formatToParts(new Date()).map(part => [part.type, part.value]));
    return [parts.year, parts.month, parts.day].join('-');
}

function makeId(prefix) {
    const nonce = globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);
    return prefix + '-' + nonce;
}

function statusKey(value) {
    return idOf(value).trim().toLowerCase().replace(/[_-]/g, ' ');
}

function statusTone(value) {
    const status = statusKey(value);
    if (['approved', 'completed', 'active', 'submitted', 'issued'].includes(status)) return 'success';
    if (['in review', 'pending review', 'pending', 'on hold', 'needs review', 'returned', 'rejected'].includes(status)) return 'warning';
    if (status === 'planning') return 'info';
    return 'muted';
}

function isReviewing(value) {
    return ['in review', 'pending review', 'pending', 'under review', 'needs review', 'submitted'].includes(statusKey(value));
}

function displayDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return value || '—';
    const parsed = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(parsed.getTime())) return value;
    return new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(parsed);
}

function projectName(data, id) {
    return find(data.projects, id)?.name ?? 'Project';
}

function rawProgress(value) {
    const amount = Number(value);
    return Number.isFinite(amount) ? Math.max(0, Math.min(100, amount)) : 0;
}

function progressCell(value) {
    const progress = rawProgress(value);
    return '<div class="record-meta">' + progress + '% <progress aria-label="Project progress" value="' + progress + '" max="100">' + progress + '%</progress></div>';
}

function tableRows(page, items, data, ui) {
    const { esc, money, pill } = ui;
    return items.map(item => {
        const recordType = sections[page].singular;
        const recordName = page === 'projects' ? item.name : item.title;
        const identity = '<button type="button" class="record-link" data-action="ops:open:' + recordType + ':' + esc(item.id) + '">' + esc(recordName) + '</button>';
        const site = '<span class="record-meta">' + esc(projectName(data, item.project)) + '</span>';
        const date = '<time datetime="' + esc(item.date) + '">' + esc(displayDate(item.date)) + '</time>';
        const status = value => pill(value || 'Draft', statusTone(value));
        switch (page) {
            case 'projects':
                return [
                    identity + '<div class="record-meta">' + esc(item.location) + '</div>',
                    status(item.phase),
                    progressCell(item.progress),
                    esc(item.owner || 'Unassigned'),
                    money(Number(item.budget) || 0),
                ];
            case 'documents':
                return [
                    identity + '<div class="record-meta">' + esc(item.kind || 'Document') + '</div>',
                    site,
                    esc(item.revision || '—'),
                    status(item.status),
                    date,
                ];
            case 'diary':
                return [
                    identity + '<div class="record-meta">' + esc(item.weather || 'Conditions not recorded') + '</div>',
                    site,
                    date,
                    esc(item.crew ?? '—'),
                    progressCell(item.progress),
                    status(item.status),
                ];
            case 'variations':
                return [identity, site, date, money(Number(item.amount) || 0), status(item.status)];
            default:
                return [];
        }
    });
}

const headers = {
    projects: ['Project / site', 'Phase', 'Progress', 'Lead', 'Budget'],
    documents: ['Document', 'Project', 'Revision', 'Status', 'Updated'],
    diary: ['Site entry', 'Project', 'Record date', 'Crew', 'Progress', 'Status'],
    variations: ['Change', 'Project', 'Raised', 'Value', 'Status'],
};

function filteredItems(page, data, scope, query) {
    const search = idOf(query?.search).trim().toLowerCase();
    const selectedStatus = statusKey(query?.status);
    return data[page].filter(item => {
        const siteId = page === 'projects' ? item.id : item.project;
        const status = page === 'projects' ? item.phase : item.status;
        if (scope && !sameId(siteId, scope)) return false;
        if (selectedStatus && selectedStatus !== 'all' && selectedStatus !== 'all statuses' && statusKey(status) !== selectedStatus) return false;
        const text = [item.id, item.name, item.title, item.location, item.owner, item.kind, item.revision, item.note, item.reason, status, projectName(data, siteId)].join(' ').toLowerCase();
        return !search || text.includes(search);
    });
}

export function renderOperations({ page, data, scope, query, ui }) {
    const section = sections[page];
    if (!section) return '';
    const items = filteredItems(page, data, scope, query);
    const suffix = items.length === 1 ? 'record' : 'records';
    const note = page === 'variations'
        ? '<p class="section-note">Approved variations stay in the register for reference when preparing a claim.</p>'
        : page === 'documents'
            ? '<p class="section-note">During review, the last approved revision remains available in the version history.</p>'
            : '';
    const records = items.length
        ? ui.table(headers[page], tableRows(page, items, data, ui))
        : ui.empty(query?.search || (query?.status && statusKey(query.status) !== 'all')
            ? 'No matching records. Try another search or status.'
            : 'No records in this view yet.');
    return '<section aria-label="' + ui.esc(section.title) + '">' +
        '<div class="section-heading"><div><h2>' + section.title + '</h2><p class="lead">' + section.summary +
        '</p></div>' + ui.button(section.action, 'ops:new:' + section.singular) + '</div>' +
        '<p class="record-meta">' + items.length + ' ' + suffix + '</p>' + records + note + '</section>';
}

function field(label, input, full = false) {
    return '<label' + (full ? ' class="wide"' : '') + '><span>' + label + '</span>' + input + '</label>';
}

function input(name, value, ui, props = '') {
    return '<input class="field" name="' + name + '" value="' + ui.esc(value ?? '') + '" ' + props + '>';
}

function textarea(name, value, ui, props) {
    return '<textarea class="field" name="' + name + '" rows="4" ' + props + '>' + ui.esc(value ?? '') + '</textarea>';
}

function choices(name, options, selected, ui) {
    return '<select class="field" name="' + name + '" required>' + options.map(({ value, text }) =>
        '<option value="' + ui.esc(value) + '"' + (sameId(value, selected) ? ' selected' : '') + '>' + ui.esc(text) + '</option>').join('') + '</select>';
}

function simpleChoices(name, options, selected, ui) {
    return choices(name, options.map(value => ({ value, text: value })), selected, ui);
}

function projectField(data, scope, ui, existing) {
    const project = find(data.projects, existing ?? scope);
    if (project) {
        return field('Project', '<span class="record-meta">' + ui.esc(project.name) + '</span>' + input('project', project.id, ui, 'type="hidden"'), true);
    }
    return field('Project', choices('project', [
        { value: '', text: 'Choose a project' },
        ...data.projects.map(entry => ({ value: entry.id, text: entry.name })),
    ], '', ui), true);
}

function value(form, key) {
    return String(form.get(key) ?? '').trim();
}

function required(form, key, label) {
    const text = value(form, key);
    if (!text) throw new Error('Enter ' + label + '.');
    return text;
}

function amount(form, key, label, max) {
    const text = required(form, key, label);
    const number = Number(text);
    if (!Number.isFinite(number) || number < 0 || number > max) throw new Error('Check ' + label + ' and try again.');
    return number;
}

function selectedProject(form, data) {
    const id = required(form, 'project', 'a project');
    if (!find(data.projects, id)) throw new Error('Choose an available project.');
    return id;
}

function saveProject(context, existing) {
    const { ui, open, update, navigate } = context;
    open(existing ? 'Edit project' : 'New project',
        '<div class="form-grid">' +
        field('Project name', input('name', existing?.name, ui, 'required maxlength="85"'), true) +
        field('Site location', input('location', existing?.location, ui, 'required maxlength="120"'), true) +
        field('Project lead', input('owner', existing?.owner, ui, 'required maxlength="70"')) +
        field('Phase', simpleChoices('phase', [...new Set([...phases, existing?.phase].filter(Boolean))], existing?.phase ?? 'Planning', ui)) +
        field('Approved budget (RM)', input('budget', existing?.budget, ui, 'type="number" min="0" max="1000000000" step="0.01" required')) +
        field('Progress (%)', input('progress', existing?.progress ?? 0, ui, 'type="number" min="0" max="100" step="1" required')) +
        '</div>', form => {
            const fields = {
                name: required(form, 'name', 'a project name'),
                location: required(form, 'location', 'a site location'),
                phase: required(form, 'phase', 'a phase'),
                progress: amount(form, 'progress', 'progress', 100),
                budget: amount(form, 'budget', 'the budget', 1000000000),
                owner: required(form, 'owner', 'a project lead'),
            };
            const id = existing?.id ?? makeId('PRJ');
            update(data => {
                if (existing) {
                    const target = find(data.projects, existing.id);
                    if (!target) throw new Error('This project is no longer available.');
                    Object.assign(target, fields);
                } else {
                    data.projects.unshift({ id, ...fields });
                }
            }, existing ? 'Project updated.' : 'Project added.');
            if (!existing) navigate('projects', id);
        });
}

function details(entries, ui) {
    return '<dl class="detail-list">' + entries.map(([label, text]) =>
        '<div><dt>' + ui.esc(label) + '</dt><dd>' + text + '</dd></div>').join('') + '</dl>';
}

function actionRow(actions) {
    return '<div class="form-actions">' + actions.join('') + '</div>';
}

function projectDetail(item, context) {
    const { data, scope, open, ui } = context;
    const { esc, money, button, pill } = ui;
    const links = [
        ['Documents', 'documents', data.documents],
        ['Site diary', 'diary', data.diary],
        ['Variations', 'variations', data.variations],
    ];
    open(item.name,
        details([
            ['Location', esc(item.location)],
            ['Phase', pill(item.phase, statusTone(item.phase))],
            ['Project lead', esc(item.owner || 'Unassigned')],
            ['Budget', money(Number(item.budget) || 0)],
            ['Progress', progressCell(item.progress)],
        ], ui) + actionRow([
            button('Edit project', 'ops:edit:project:' + esc(item.id), true),
            ...links.map(([label, page, list]) => {
                const count = list.filter(record => sameId(record.project, item.id)).length;
                const text = label + ' (' + count + ')';
                return button(text, 'ops:go:' + page + ':' + esc(item.id), true);
            }),
            button('Purchasing', 'ops:go:procurement:' + esc(item.id), true),
            ...(scope ? [button('All projects', 'ops:go:projects:', true)] : []),
        ]));
}

function saveDocument(context, existing, editDraft = false) {
    const { ui, data, scope, open, update } = context;
    const previousRevision = existing?.revision ?? '';
    const title = editDraft ? 'Edit draft revision' : existing ? 'Register new revision' : 'Register document';
    open(title,
        '<div class="form-grid">' + projectField(data, scope, ui, existing?.project) +
        field('Document title', input('title', existing?.title, ui, 'required maxlength="100"'), true) +
        field('Document type', simpleChoices('kind', [...new Set([...kinds, existing?.kind].filter(Boolean))], existing?.kind ?? 'Drawing', ui)) +
        field('Revision', input('revision', editDraft ? previousRevision : existing ? '' : 'A', ui, 'required maxlength="18" autocomplete="off"' + (editDraft ? ' readonly' : ''))) +
        field('Notes for the reviewer', textarea('note', editDraft ? existing.note : '', ui, 'required maxlength="700"'), true) +
        '</div>' + (existing && !editDraft ? '<p class="section-note">The previous revision stays in version history.</p>' : ''), form => {
            const fields = {
                project: selectedProject(form, data),
                title: required(form, 'title', 'a document title'),
                kind: required(form, 'kind', 'a document type'),
                revision: editDraft ? previousRevision : required(form, 'revision', 'a revision'),
                note: required(form, 'note', 'notes for the reviewer'),
                date: isoDate(),
                status: 'Draft',
            };
            update(state => {
                if (!existing) {
                    state.documents.unshift({ id: makeId('DOC'), ...fields, history: [] });
                    return;
                }
                const item = find(state.documents, existing.id);
                if (editDraft) {
                    if (!item || item.revision !== previousRevision || statusKey(item.status) !== 'draft') {
                        throw new Error('Open the latest draft to edit this revision.');
                    }
                    Object.assign(item, fields);
                    return;
                }
                if (!item || item.revision !== previousRevision || statusKey(item.status) !== 'approved') {
                    throw new Error('Open the latest approved document before adding a revision.');
                }
                const used = [item, ...(item.history ?? [])];
                if (used.some(version => statusKey(version.revision) === statusKey(fields.revision))) {
                    throw new Error('This revision is already on the document. Enter a different revision.');
                }
                item.history = [...(item.history ?? []), {
                    revision: item.revision,
                    title: item.title,
                    kind: item.kind,
                    date: item.date,
                    status: item.status,
                    note: item.note,
                }];
                Object.assign(item, fields);
                delete item.returnReason;
            }, editDraft ? 'Draft revision updated.' : existing ? 'New revision registered as a draft.' : 'Document registered as a draft.');
        });
}

function pictureMarkup() {
    return '<figure class="evidence-preview"><img src="./site.webp" alt="Illustrative photo of a fictional construction site" width="720" height="405" loading="lazy"><figcaption>Illustrative site photo</figcaption></figure>';
}

function documentDetail(item, context, versionIndex) {
    const { ui, open, data } = context;
    const { esc, pill, button } = ui;
    const history = item.history ?? [];
    const older = Number.isInteger(versionIndex) ? history[versionIndex] : null;
    const current = older ?? item;
    const displayTitle = current.title || item.title;
    const status = statusKey(item.status);
    const approved = status === 'approved' ? item : [...history].reverse().find(version => statusKey(version.status) === 'approved');
    const oldVersionLabel = older ? 'Earlier revision' : 'Latest revision';
    const historyItems = history.map((version, index) =>
        '<li>' + button('Open revision ' + version.revision, 'ops:version:document:' + esc(item.id) + ':' + index, true) +
        ' <span class="record-meta">' + esc(version.status || 'Archived') + ' · ' + esc(displayDate(version.date)) + '</span></li>').join('');
    const actions = [];
    if (older) {
        actions.push(button('Back to latest revision', 'ops:open:document:' + esc(item.id), true));
    } else if (status === 'draft') {
        actions.push(button('Submit for review', 'ops:submit:document:' + esc(item.id)));
        actions.push(button('Edit draft', 'ops:edit:document:' + esc(item.id), true));
    } else if (isReviewing(item.status)) {
        actions.push(button('Approve revision', 'ops:approve:document:' + esc(item.id)));
        actions.push(button('Return to draft', 'ops:return:document:' + esc(item.id), true));
    } else if (status === 'approved') {
        actions.push(button('Add revision', 'ops:revise:document:' + esc(item.id)));
    }
    open(older ? 'Revision ' + current.revision : item.title,
        '<article class="document-paper" aria-label="Demo document preview">' +
        '<p class="record-meta">Controlled document · ' + oldVersionLabel + '</p><h3>' + esc(displayTitle) + '</h3>' +
        details([
            ['Project', esc(projectName(data, item.project))],
            ['Reference', esc(item.id)],
            ['Type', esc(current.kind || item.kind)],
            ['Revision', esc(current.revision)],
            ['Status', pill(current.status || 'Archived', statusTone(current.status))],
            ['Date', esc(displayDate(current.date))],
        ], ui) +
        '<h4>Revision notes</h4><p>' + esc(current.note || 'No revision notes recorded.') + '</p></article>' +
        '<p class="section-note">' + (approved ? 'Current approved issue · revision ' + esc(approved.revision) : 'No revision has been approved.') + '</p>' +
        (!older && status === 'draft' && item.returnReason ? '<p class="section-note">Returned for revision · ' + esc(item.returnReason) + '</p>' : '') +
        (historyItems ? '<details><summary>Version history (' + history.length + ')</summary><ul class="version-list">' + historyItems + '</ul></details>' : '') +
        (actions.length ? actionRow(actions) : ''));
}

function saveDiary(context, existing) {
    const { ui, scope, data, open, update } = context;
    open(existing ? 'Edit site entry' : 'Add site entry',
        '<div class="form-grid">' + projectField(data, scope, ui, existing?.project) +
        field('Work summary', input('title', existing?.title, ui, 'required maxlength="100"'), true) +
        field('Record date', input('date', existing?.date || isoDate(), ui, 'type="date" max="' + isoDate() + '" required')) +
        field('Weather', simpleChoices('weather', [...new Set([...weatherChoices, existing?.weather].filter(Boolean))], existing?.weather || 'Clear', ui)) +
        field('Crew on site', input('crew', existing?.crew ?? 0, ui, 'type="number" min="0" max="10000" step="1" required')) +
        field('Progress (%)', input('progress', existing?.progress ?? 0, ui, 'type="number" min="0" max="100" step="1" required')) +
        field('Work completed or issues', textarea('note', existing?.note, ui, 'required maxlength="900"'), true) +
        '</div><label class="check-label"><input name="photo" type="checkbox"' + (existing?.photo ? ' checked' : '') + '> Include the sample site photo</label>', form => {
            const date = required(form, 'date', 'a record date');
            if (date > isoDate()) throw new Error('Choose today or an earlier date.');
            const fields = {
                project: selectedProject(form, data),
                title: required(form, 'title', 'a work summary'),
                date,
                weather: required(form, 'weather', 'weather conditions'),
                crew: amount(form, 'crew', 'the crew count', 10000),
                progress: amount(form, 'progress', 'progress', 100),
                note: required(form, 'note', 'work notes'),
                photo: form.has('photo'),
                status: 'Draft',
            };
            update(state => {
                if (existing) {
                    const item = find(state.diary, existing.id);
                    if (!item || statusKey(item.status) !== 'draft') throw new Error('Only a draft site entry can be edited.');
                    Object.assign(item, fields);
                } else {
                    state.diary.unshift({ id: makeId('LOG'), ...fields });
                }
            }, 'Site entry saved as a draft.');
        });
}

function diaryDetail(item, context) {
    const { ui, open, data } = context;
    const { esc, pill, button } = ui;
    open(item.title,
        details([
            ['Project', esc(projectName(data, item.project))],
            ['Date', esc(displayDate(item.date))],
            ['Status', pill(item.status || 'Draft', statusTone(item.status))],
            ['Weather', esc(item.weather)],
            ['Crew', esc(item.crew ?? '—')],
            ['Progress', progressCell(item.progress)],
        ], ui) +
        '<h3>Work completed or issues</h3><p>' + esc(item.note || 'No notes recorded.') + '</p>' +
        (item.photo ? pictureMarkup() : '') +
        (statusKey(item.status) === 'draft' ? actionRow([
            button('Submit site entry', 'ops:submit:diary:' + esc(item.id)),
            button('Edit draft', 'ops:edit:diary:' + esc(item.id), true),
        ]) : ''));
}

function saveVariation(context, existing) {
    const { ui, data, scope, open, update } = context;
    open(existing ? 'Edit variation' : 'New variation',
        '<div class="form-grid">' + projectField(data, scope, ui, existing?.project) +
        field('Change title', input('title', existing?.title, ui, 'required maxlength="100"'), true) +
        field('Raised date', input('date', existing?.date || isoDate(), ui, 'type="date" max="' + isoDate() + '" required')) +
        field('Proposed value (RM)', input('amount', existing?.amount, ui, 'type="number" min="0" max="1000000000" step="0.01" required')) +
        field('Reason for the change', textarea('reason', existing?.reason, ui, 'required maxlength="900"'), true) +
        '</div>', form => {
            const date = required(form, 'date', 'a raised date');
            if (date > isoDate()) throw new Error('Choose today or an earlier date.');
            const fields = {
                project: selectedProject(form, data),
                title: required(form, 'title', 'a change title'),
                date,
                amount: amount(form, 'amount', 'the proposed value', 1000000000),
                reason: required(form, 'reason', 'a reason'),
                status: 'Draft',
            };
            update(state => {
                if (existing) {
                    const item = find(state.variations, existing.id);
                    if (!item || statusKey(item.status) !== 'draft') throw new Error('Only a draft variation can be edited.');
                    Object.assign(item, fields);
                } else {
                    state.variations.unshift({ id: makeId('VO'), ...fields });
                }
            }, 'Variation saved as a draft.');
        });
}

function variationDetail(item, context) {
    const { ui, open, data } = context;
    const { esc, money, pill, button } = ui;
    const status = statusKey(item.status);
    let actions = [];
    if (status === 'draft') {
        actions = [button('Submit for review', 'ops:submit:variation:' + esc(item.id)), button('Edit draft', 'ops:edit:variation:' + esc(item.id), true)];
    } else if (isReviewing(item.status)) {
        actions = [button('Approve variation', 'ops:approve:variation:' + esc(item.id)), button('Return to draft', 'ops:return:variation:' + esc(item.id), true)];
    }
    open(item.title,
        details([
            ['Project', esc(projectName(data, item.project))],
            ['Raised', esc(displayDate(item.date))],
            ['Status', pill(item.status || 'Draft', statusTone(item.status))],
            [status === 'approved' ? 'Approved value' : 'Proposed value', money(Number(item.amount) || 0)],
        ], ui) +
        '<h3>Reason for the change</h3><p>' + esc(item.reason || 'No reason recorded.') + '</p>' +
        (status === 'draft' && item.returnReason ? '<p class="section-note">Returned for revision · ' + esc(item.returnReason) + '</p>' : '') +
        (actions.length ? actionRow(actions) : '') +
        (status === 'approved' ? '<p class="section-note">Use this approved change as supporting evidence when preparing a claim.</p>' : ''));
}

const editors = { project: saveProject, document: saveDocument, diary: saveDiary, variation: saveVariation };
const previews = { project: projectDetail, document: documentDetail, diary: diaryDetail, variation: variationDetail };

function statusForm(verb, type, item, context) {
    const { open, update, ui } = context;
    const titles = { submit: 'Submit for review', approve: 'Approve this record', return: 'Return to draft' };
    const display = { document: 'Document revision', diary: 'Site entry', variation: 'Variation' };
    const target = verb === 'submit'
        ? type === 'diary' ? 'Submitted' : 'In review'
        : verb === 'approve' ? 'Approved' : 'Draft';
    const title = type === 'diary' ? 'Submit site entry' : titles[verb];
    const revision = item.revision;
    const canSave = record => verb === 'submit' ? statusKey(record.status) === 'draft' : isReviewing(record.status);
    open(title, '<p>' + ui.esc(display[type] + ' · ' + item.title) + '</p>' +
        '<p class="record-meta">New status · ' + target + '</p>' +
        (verb === 'return' ? field('Reason for return', textarea('returnReason', '', ui, 'required maxlength="450"'), true) : ''), form => {
        const returnReason = verb === 'return' ? required(form, 'returnReason', 'a reason for returning this record') : null;
        update(data => {
            const record = find(data[labels[type]], item.id);
            if (!record || !canSave(record) || record.revision !== revision) throw new Error('This record changed. Reopen it to review the latest status.');
            record.status = target;
            if (type === 'document') record.date = isoDate();
            if (returnReason) record.returnReason = returnReason;
        }, display[type] + ' · ' + target + '.');
    });
}

export function handleOperations(action, context) {
    if (!idOf(action).startsWith('ops:')) return false;
    const [, verb, type, id, extra] = action.split(':');
    const { data, navigate } = context;
    if (verb === 'go') {
        navigate(type, id || '');
        return true;
    }
    if (verb === 'new' && editors[type]) {
        if (type !== 'project' && !data.projects.length) {
            context.open('Choose a project first', '<p>Create a project before adding its first record.</p>' +
                actionRow([context.ui.button('New project', 'ops:new:project')]));
        } else {
            editors[type](context);
        }
        return true;
    }
    const item = labels[type] ? find(data[labels[type]], id) : null;
    if (!item) return true;
    if (verb === 'open') previews[type](item, context);
    if (verb === 'edit' && (type === 'project' || statusKey(item.status) === 'draft')) editors[type](context, item, true);
    if (verb === 'revise' && type === 'document' && statusKey(item.status) === 'approved') saveDocument(context, item);
    if (verb === 'version' && type === 'document') documentDetail(item, context, Number(extra));
    if (type !== 'project' && ['submit', 'approve', 'return'].includes(verb)) statusForm(verb, type, item, context);
    return true;
}
