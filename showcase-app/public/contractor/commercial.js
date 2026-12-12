const demoNotice = 'Demo workspace. Documents, suppliers, and transactions are fictional.';
const qtyUnits = 1000;
const today = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
const asCents = value => Math.round(Number(value) * 100);
const asQty = value => Math.round(Number(value) * qtyUnits);
const received = order => order.receipts.reduce((sum, receipt) => sum + asQty(receipt.qty), 0);
const paid = claim => claim.payments.reduce((sum, payment) => sum + asCents(payment.amount), 0);
const nextId = prefix => prefix + '-' + crypto.randomUUID().slice(0, 8).toUpperCase();
const same = (a, b) => String(a) === String(b);
const ref = (prefix, id) => prefix + '-' + String(id).replace(/^(REQ|PR|PO|CL|CLM|INV)-/i, '');
const qtyText = quantity => (quantity / qtyUnits).toLocaleString('en-MY', { maximumFractionDigits: 3 });
const tone = status => ['Received', 'Paid'].includes(status) ? 'good'
    : ['Requested', 'Submitted', 'Part received', 'Part paid'].includes(status) ? 'warn' : 'info';

function projectName(data, project) {
    return data.projects.find(record => same(record.id, project))?.name || 'Archived project';
}

function matching(records, scope, query, getSearch) {
    const search = String(query?.search || '').trim().toLowerCase();
    const status = String(query?.status || '').toLowerCase();
    return records.filter(record => (!scope || same(record.project, scope))
        && (!status || status === 'all' || record.status.toLowerCase() === status)
        && (!search || getSearch(record).toLowerCase().includes(search)));
}

function rowName(record, project, meta, action, ui) {
    return '<p class="lead">' + ui.button(record.title, action, true) + '</p>'
        + '<p class="record-meta">' + ui.esc(project) + ' · ' + ui.esc(meta) + '</p>';
}

function figure(label, amount, ui) {
    return '<div><dt>' + ui.esc(label) + '</dt><dd><strong>' + ui.money(amount / 100) + '</strong></dd></div>';
}

function procurementView({ data, scope, query, ui }) {
    const records = matching(data.orders, scope, query,
        order => [order.id, ref('PO', order.id), order.title, order.vendor, order.item, projectName(data, order.project),
            ...order.receipts.map(receipt => receipt.ref)].join(' '));
    const ready = records.filter(order => order.status !== 'Requested' && order.status !== 'Approved');
    const commitment = ready.reduce((total, order) => total + Math.round(Number(order.qty) * asCents(order.rate)), 0);
    const open = ready.reduce((total, order) => total +
        Math.round((asQty(order.qty) - received(order)) / qtyUnits * asCents(order.rate)), 0);
    const rows = records.map(order => {
        const action = 'trade:open-order:' + order.id;
        const issued = !['Requested', 'Approved'].includes(order.status);
        return [
            rowName(order, projectName(data, order.project), issued ? ref('PO', order.id) : ref('REQ', order.id), action, ui),
            ui.esc(order.vendor),
            ui.esc(order.item) + '<p class="record-meta">' + ui.esc(qtyText(asQty(order.qty)) + ' ' + order.unit) + '</p>',
            issued
                ? ui.esc(qtyText(received(order)) + ' / ' + qtyText(asQty(order.qty))) + '<p class="record-meta">' +
                    ui.esc(qtyText(asQty(order.qty) - received(order)) + ' ' + order.unit + ' outstanding') + '</p>'
                : '—',
            ui.money(Math.round(Number(order.qty) * asCents(order.rate)) / 100),
            ui.pill(order.status, tone(order.status)),
        ];
    });
    return '<div class="form-actions"><span class="section-note">Approve a request, issue a PO and match it to a supplier delivery.</span>'
        + ui.button('New purchase request', 'trade:new-order') + '</div>'
        + '<dl class="detail-list">' + figure('Issued PO value', commitment, ui) + figure('Outstanding delivery value', open, ui) + '</dl>'
        + (rows.length ? ui.table(['Request / PO', 'Supplier', 'Item ordered', 'Accepted', 'Value', 'Status'], rows)
            : ui.empty('No purchase records match these filters.'));
}

function financeView({ data, scope, query, ui }) {
    const rows = matching(data.claims, scope, query,
        claim => [claim.id, ref('INV', claim.id), claim.title, projectName(data, claim.project),
            ...claim.payments.map(payment => payment.ref)].join(' '));
    const invoiced = rows.filter(claim => ['Invoiced', 'Part paid', 'Paid'].includes(claim.status));
    const invoiceTotal = invoiced.reduce((sum, claim) => sum + asCents(claim.amount), 0);
    const paymentTotal = invoiced.reduce((sum, claim) => sum + paid(claim), 0);
    const awaiting = rows.filter(claim => claim.status === 'Certified').reduce((sum, claim) => sum + asCents(claim.amount), 0);
    return '<div class="form-actions"><span class="section-note">Certify work, issue a sample invoice and record simulated payment.</span>'
        + ui.button('New progress claim', 'trade:new-claim') + '</div>'
        + '<dl class="detail-list">' + figure('Certified, not invoiced', awaiting, ui) + figure('Invoiced', invoiceTotal, ui)
        + figure('Recorded paid', paymentTotal, ui) + figure('Still due', invoiceTotal - paymentTotal, ui) + '</dl>'
        + (rows.length ? ui.table(['Claim / invoice', 'Date', 'Claim value', 'Recorded paid', 'Status'], rows.map(claim => [
            rowName(claim, projectName(data, claim.project), invoiced.includes(claim) ? ref('INV', claim.id) : ref('CLM', claim.id),
                'trade:open-claim:' + claim.id, ui),
            ui.esc(claim.date), ui.money(claim.amount), ui.money(paid(claim) / 100), ui.pill(claim.status, tone(claim.status)),
        ])) : ui.empty('No finance records match these filters.'));
}

export function renderCommercial(context) {
    return context.page === 'procurement' ? procurementView(context) : financeView(context);
}

function input(label, name, options = '') {
    return '<label class="field">' + label + '<input name="' + name + '" ' + options + '></label>';
}

function selectProject({ data, scope, ui }) {
    const options = data.projects.map(project => '<option value="' + ui.esc(project.id) + '"'
        + (scope && same(project.id, scope) ? ' selected' : '') + '>' + ui.esc(project.name) + '</option>');
    return '<label class="field">Project<select name="project" required><option value="">Choose project</option>'
        + options.join('') + '</select></label>';
}

function dateField(label = 'Date', name = 'date') {
    return input(label, name, 'type="date" required value="' + today() + '"');
}

function requireText(form, name, label) {
    const value = String(form.get(name) ?? '').trim();
    if (!value) throw new Error('Enter ' + label + '.');
    return value;
}

function decimal(form, name, label, max, zeroAllowed = false) {
    const raw = requireText(form, name, label);
    const value = Number(raw);
    if (!Number.isFinite(value) || (zeroAllowed ? value < 0 : value <= 0) || value > max) {
        throw new Error('Enter a valid ' + label + '.');
    }
    return value;
}

function requireProject(form, data) {
    const project = data.projects.find(item => same(item.id, form.get('project')));
    if (!project) throw new Error('Choose a project.');
    return project.id;
}

function createOrder(context) {
    const { data, open, update } = context;
    open('New purchase request', '<p class="section-note">' + demoNotice + '</p><div class="form-grid">' +
        selectProject(context) + input('Request title', 'title', 'required maxlength="100"') +
        input('Supplier name', 'vendor', 'required maxlength="90"') + dateField('Request date') +
        input('Item name', 'item', 'required maxlength="100"') + input('Unit', 'unit', 'required maxlength="20" placeholder="bags"') +
        input('Quantity', 'qty', 'type="number" min="0.001" max="999999" step="0.001" required') +
        input('Unit rate (RM)', 'rate', 'type="number" min="0.01" max="9999999" step="0.01" required') + '</div>',
    form => {
        const project = requireProject(form, data);
        const order = {
            id: nextId('REQ'), project, title: requireText(form, 'title', 'a request title'),
            vendor: requireText(form, 'vendor', 'a supplier name'), date: requireText(form, 'date', 'a request date'),
            item: requireText(form, 'item', 'an item name'), unit: requireText(form, 'unit', 'a unit'),
            qty: asQty(decimal(form, 'qty', 'quantity', 999999)) / qtyUnits,
            rate: asCents(decimal(form, 'rate', 'unit rate', 9999999)) / 100,
            status: 'Requested', receipts: [], history: [{ status: 'Requested', date: today() }],
        };
        update(state => state.orders.unshift(order), 'Purchase request saved.');
    });
}

function createClaim(context) {
    const { data, open, update } = context;
    open('New progress claim', '<p class="section-note">' + demoNotice + '</p><div class="form-grid">' +
        selectProject(context) + input('Claim title', 'title', 'required maxlength="100" placeholder="Progress claim 03"') +
        dateField('Claim date') + input('Claim amount (RM)', 'amount', 'type="number" min="0.01" max="999999999" step="0.01" required') +
        '</div>', form => {
        const claim = {
            id: nextId('CLM'), project: requireProject(form, data), title: requireText(form, 'title', 'a claim title'),
            date: requireText(form, 'date', 'a claim date'),
            amount: asCents(decimal(form, 'amount', 'claim amount', 999999999)) / 100,
            status: 'Draft', payments: [], history: [{ status: 'Draft', date: today() }],
        };
        update(state => state.claims.unshift(claim), 'Progress claim saved as a draft.');
    });
}

function pair(label, value, ui) {
    return '<div><dt>' + ui.esc(label) + '</dt><dd>' + ui.esc(value) + '</dd></div>';
}

function history(record, ui) {
    if (!record.history?.length) return '';
    return '<h3>Activity</h3><ul>' + record.history.map(entry =>
        '<li>' + ui.esc(entry.date) + ' · ' + ui.esc(entry.status) + '</li>').join('') + '</ul>';
}

function orderDetail(order, { data, ui, open }) {
    const ordered = !['Requested', 'Approved'].includes(order.status);
    const actions = [];
    if (order.status === 'Requested') actions.push(ui.button('Approve request', 'trade:approve:' + order.id));
    if (order.status === 'Approved') actions.push(ui.button('Issue demo PO', 'trade:issue-po:' + order.id));
    if (['Ordered', 'Part received'].includes(order.status)) actions.push(ui.button('Match supplier delivery', 'trade:receive:' + order.id));
    if (ordered) actions.push(ui.button('Preview purchase order', 'trade:preview-po:' + order.id, true));
    open(order.title, '<p class="record-meta">' + ui.esc(projectName(data, order.project)) + ' · '
        + ui.esc(ordered ? ref('PO', order.id) : ref('REQ', order.id)) + '</p>'
        + ui.pill(order.status, tone(order.status)) + '<dl class="detail-list">'
        + pair('Supplier', order.vendor, ui) + pair('Request date', order.date, ui) + pair('Item', order.item, ui)
        + pair('Ordered', qtyText(asQty(order.qty)) + ' ' + order.unit, ui)
        + pair('Accepted', qtyText(received(order)) + ' ' + order.unit, ui)
        + pair('Outstanding', qtyText(asQty(order.qty) - received(order)) + ' ' + order.unit, ui)
        + pair('Unit rate', ui.money(order.rate), ui) + '</dl>'
        + (actions.length ? '<div class="form-actions">' + actions.join('') + '</div>' : '')
        + '<h3>Delivery history</h3>'
        + (order.receipts.length ? ui.table(['Supplier DO', 'Date', 'Delivered', 'Accepted', 'Notes'], order.receipts.map(receipt => [
            ui.esc(receipt.ref), ui.esc(receipt.date), ui.esc(qtyText(asQty(receipt.deliveredQty ?? receipt.qty))),
            ui.esc(qtyText(asQty(receipt.qty))), ui.esc(receipt.note || '—'),
        ])) : '<p class="section-note">No delivery recorded.</p>') + history(order, ui));
}

function claimDetail(claim, { data, ui, open }) {
    const action = {
        Draft: ['Submit for certification', 'submit-claim'],
        Submitted: ['Certify claim', 'certify'],
        Certified: ['Issue demo invoice', 'invoice'],
        Invoiced: ['Record simulated payment', 'pay'],
        'Part paid': ['Record simulated payment', 'pay'],
    }[claim.status];
    const hasInvoice = ['Invoiced', 'Part paid', 'Paid'].includes(claim.status);
    open(claim.title, '<p class="record-meta">' + ui.esc(projectName(data, claim.project)) + ' · ' +
        ui.esc(hasInvoice ? ref('INV', claim.id) : ref('CLM', claim.id)) + '</p>'
        + ui.pill(claim.status, tone(claim.status)) + '<dl class="detail-list">' + pair('Claim date', claim.date, ui)
        + figure('Claim value', asCents(claim.amount), ui) + figure('Recorded paid', paid(claim), ui)
        + (hasInvoice ? figure('Still due', asCents(claim.amount) - paid(claim), ui) : '') + '</dl>'
        + '<div class="form-actions">' + (action ? ui.button(action[0], 'trade:' + action[1] + ':' + claim.id) : '')
        + (hasInvoice ? ui.button('Preview invoice', 'trade:preview-invoice:' + claim.id, true) : '') + '</div>'
        + '<h3>Payments</h3>' + (claim.payments.length ? ui.table(['Payment reference', 'Date', 'Amount'], claim.payments.map(payment =>
            [ui.esc(payment.ref), ui.esc(payment.date), ui.money(payment.amount)])) : '<p class="section-note">No payment recorded.</p>')
        + history(claim, ui));
}

function transition(record, transition, { open, update }, collection) {
    const [before, after, title, note] = transition;
    if (record.status !== before) return;
    open(title, '<p class="section-note">' + note + '</p>', () => {
        update(state => {
            const current = state[collection].find(item => same(item.id, record.id));
            if (!current || current.status !== before) throw new Error('This record has changed. Reopen it to review the current status.');
            current.status = after;
            current.history = [...(current.history || []), { status: after, date: today() }];
        }, after + ' saved.');
    });
}

function matchDelivery(order, { open, update, ui }) {
    if (!['Ordered', 'Part received'].includes(order.status)) return;
    const remaining = asQty(order.qty) - received(order);
    open('Match supplier delivery', '<p class="section-note">' + ui.esc(order.item) + ' · ' +
        ui.esc(qtyText(remaining) + ' ' + order.unit) + ' outstanding on ' + ui.esc(ref('PO', order.id)) + '.</p>'
        + '<div class="form-grid">' + input('Supplier delivery order reference', 'ref', 'maxlength="60" required placeholder="DO-0001"')
        + dateField('Delivery date') + input('Delivered quantity', 'delivered', 'type="number" min="0.001" max="999999" step="0.001" required')
        + input('Accepted quantity', 'accepted', 'type="number" min="0" max="' + remaining / qtyUnits + '" step="0.001" required') + '</div>'
        + '<label class="field">Discrepancy or receiving notes<textarea name="note" rows="3" maxlength="600"></textarea></label>',
    form => {
        const document = requireText(form, 'ref', 'a delivery order reference');
        const date = requireText(form, 'date', 'a delivery date');
        const deliveredQty = asQty(decimal(form, 'delivered', 'delivered quantity', 999999));
        const acceptedQty = asQty(decimal(form, 'accepted', 'accepted quantity', 999999, true));
        const note = String(form.get('note') ?? '').trim();
        if (acceptedQty > deliveredQty) throw new Error('Accepted quantity cannot exceed delivered quantity.');
        if (acceptedQty !== deliveredQty && !note) throw new Error('Explain why some of the delivery was not accepted.');
        update(state => {
            const current = state.orders.find(item => same(item.id, order.id));
            if (!current || !['Ordered', 'Part received'].includes(current.status)) throw new Error('This order no longer accepts deliveries.');
            const before = received(current);
            if (acceptedQty > asQty(current.qty) - before) throw new Error('Accepted quantity exceeds the outstanding order quantity.');
            if (current.receipts.some(receipt => receipt.ref.trim().toLowerCase() === document.toLowerCase())) {
                throw new Error('This delivery order is already recorded on the purchase order.');
            }
            current.receipts.push({ ref: document, date, qty: acceptedQty / qtyUnits, deliveredQty: deliveredQty / qtyUnits, note });
            current.status = before + acceptedQty === asQty(current.qty) ? 'Received'
                : before + acceptedQty > 0 ? 'Part received' : 'Ordered';
            current.history = [...(current.history || []), { status: 'Delivery matched · ' + document, date }];
        }, 'Delivery matched.');
    });
}

function recordPayment(claim, { ui, open, update }) {
    if (!['Invoiced', 'Part paid'].includes(claim.status)) return;
    const due = asCents(claim.amount) - paid(claim);
    open('Record simulated payment', '<p class="section-note">No money moves. ' + ui.money(due / 100) +
        ' remains due on ' + ui.esc(ref('INV', claim.id)) + '.</p><div class="form-grid">'
        + input('Demo payment reference', 'ref', 'required maxlength="60" placeholder="SIM-0001"')
        + dateField('Payment date') + input('Payment amount (RM)', 'amount', 'type="number" min="0.01" max="' +
            due / 100 + '" step="0.01" required value="' + (due / 100).toFixed(2) + '"') + '</div>',
    form => {
        const reference = requireText(form, 'ref', 'a demo payment reference');
        const date = requireText(form, 'date', 'a payment date');
        const amount = asCents(decimal(form, 'amount', 'payment amount', 999999999));
        update(state => {
            const current = state.claims.find(item => same(item.id, claim.id));
            if (!current || !['Invoiced', 'Part paid'].includes(current.status)) throw new Error('This invoice no longer accepts payments.');
            if (current.payments.some(payment => payment.ref.trim().toLowerCase() === reference.toLowerCase())) {
                throw new Error('This payment reference is already on the invoice.');
            }
            const balance = asCents(current.amount) - paid(current);
            if (amount > balance) throw new Error('Payment amount exceeds the balance due.');
            current.payments.push({ ref: reference, date, amount: amount / 100 });
            current.status = amount === balance ? 'Paid' : 'Part paid';
            current.history = [...(current.history || []), { status: 'Simulated payment · ' + reference, date }];
        }, 'Simulated payment recorded.');
    });
}

function documentPreview(record, type, { data, open, ui }) {
    const purchase = type === 'po';
    const doc = ref(purchase ? 'PO' : 'INV', record.id);
    const amount = purchase ? Math.round(Number(record.qty) * asCents(record.rate)) : asCents(record.amount);
    const contents = purchase ? ui.table(['Item', 'Quantity', 'Unit rate', 'Line total'], [[ui.esc(record.item),
        ui.esc(qtyText(asQty(record.qty)) + ' ' + record.unit), ui.money(record.rate), ui.money(amount / 100)]])
        : ui.table(['Description', 'Amount'], [[ui.esc(record.title), ui.money(amount / 100)]]);
    open(purchase ? 'Purchase order preview' : 'Invoice preview', '<article class="document-preview">'
        + '<p class="section-note">Fictional sample · ' + (purchase ? 'not sent to supplier' : 'no payment requested') + '</p>'
        + '<h3>' + ui.esc(doc) + '</h3><dl class="detail-list">' + pair('Project', projectName(data, record.project), ui)
        + pair(purchase ? 'Request date' : 'Claim date', record.date, ui)
        + (purchase ? pair('Supplier', record.vendor, ui) : '') + '</dl>' + contents +
        '<dl class="detail-list">' + figure('Total', amount, ui) + '</dl></article>'
        + '<div class="form-actions">' + ui.button(purchase ? 'Back to order' : 'Back to claim',
            'trade:' + (purchase ? 'open-order:' : 'open-claim:') + record.id, true) + '</div>');
}

const transitions = {
    approve: ['Requested', 'Approved', 'Approve purchase request', 'Move this request to Approved so it can be issued as a sample PO.'],
    'issue-po': ['Approved', 'Ordered', 'Issue demo purchase order', 'Create a purchase order in this workspace and enable delivery matching.'],
    'submit-claim': ['Draft', 'Submitted', 'Submit progress claim', 'Move this draft to the certification queue.'],
    certify: ['Submitted', 'Certified', 'Certify progress claim', 'Mark the sample claimed value as certified and ready to invoice.'],
    invoice: ['Certified', 'Invoiced', 'Issue demo invoice', 'Create a sample invoice in this workspace. No invoice will be sent.'],
};

export function handleCommercial(action, context) {
    if (!action.startsWith('trade:')) return false;
    const [, kind, ...parts] = action.split(':');
    if (kind === 'new-order') { createOrder(context); return true; }
    if (kind === 'new-claim') { createClaim(context); return true; }

    const orderActions = ['open-order', 'approve', 'issue-po', 'receive', 'preview-po'];
    const collection = orderActions.includes(kind) ? 'orders' : 'claims';
    const record = context.data[collection].find(item => same(item.id, parts.join(':')));
    if (!record || (context.scope && !same(record.project, context.scope))) return true;
    if (transitions[kind]) transition(record, transitions[kind], context, collection);
    else if (kind === 'open-order') orderDetail(record, context);
    else if (kind === 'open-claim') claimDetail(record, context);
    else if (kind === 'receive') matchDelivery(record, context);
    else if (kind === 'pay') recordPayment(record, context);
    else if (kind === 'preview-po' && !['Requested', 'Approved'].includes(record.status)) documentPreview(record, 'po', context);
    else if (kind === 'preview-invoice' && ['Invoiced', 'Part paid', 'Paid'].includes(record.status)) documentPreview(record, 'invoice', context);
    return true;
}
