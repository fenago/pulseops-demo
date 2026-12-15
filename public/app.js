const state = {
  accounts: [],
  incidents: [],
  selectedId: null,
};

const els = {
  runtimeBadge: document.getElementById('runtimeBadge'),
  kpiActive: document.getElementById('kpiActive'),
  kpiTotal: document.getElementById('kpiTotal'),
  kpiP1: document.getElementById('kpiP1'),
  kpiBreached: document.getElementById('kpiBreached'),
  kpiAtRisk: document.getElementById('kpiAtRisk'),
  kpiCompliance: document.getElementById('kpiCompliance'),
  kpiResolved: document.getElementById('kpiResolved'),
  searchInput: document.getElementById('searchInput'),
  severityFilter: document.getElementById('severityFilter'),
  statusFilter: document.getElementById('statusFilter'),
  slaFilter: document.getElementById('slaFilter'),
  accountFilter: document.getElementById('accountFilter'),
  queueCount: document.getElementById('queueCount'),
  tableBody: document.getElementById('incidentTableBody'),
  detailTitle: document.getElementById('detailTitle'),
  detailId: document.getElementById('detailId'),
  detailEmpty: document.getElementById('detailEmpty'),
  detailContent: document.getElementById('detailContent'),
  detailSeverity: document.getElementById('detailSeverity'),
  detailStatus: document.getElementById('detailStatus'),
  detailSla: document.getElementById('detailSla'),
  detailAccount: document.getElementById('detailAccount'),
  detailSummary: document.getElementById('detailSummary'),
  updateForm: document.getElementById('updateForm'),
  editStatus: document.getElementById('editStatus'),
  editSeverity: document.getElementById('editSeverity'),
  editOwner: document.getElementById('editOwner'),
  editNote: document.getElementById('editNote'),
  updateFeedback: document.getElementById('updateFeedback'),
  auditList: document.getElementById('auditList'),
  openCreateBtn: document.getElementById('openCreateBtn'),
  createModal: document.getElementById('createModal'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  createForm: document.getElementById('createForm'),
  newAccount: document.getElementById('newAccount'),
  newTitle: document.getElementById('newTitle'),
  newSummary: document.getElementById('newSummary'),
  newSeverity: document.getElementById('newSeverity'),
  newChannel: document.getElementById('newChannel'),
  newOwner: document.getElementById('newOwner'),
  createError: document.getElementById('createError'),
};

async function apiFetch(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function formatSlaLabel(inc) {
  if (inc.sla_state === 'breached') {
    return `BREACHED (+${Math.abs(inc.remaining_minutes)}m)`;
  }
  if (inc.sla_state === 'met') {
    return `MET (${inc.elapsed_minutes}m / ${inc.sla_target_minutes}m)`;
  }
  if (inc.sla_state === 'at_risk') {
    return `AT RISK (${inc.remaining_minutes}m left)`;
  }
  return `ON TRACK (${inc.remaining_minutes}m left)`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function loadHealthAndAccounts() {
  const [health, accData] = await Promise.all([
    apiFetch('/health'),
    apiFetch('/accounts'),
  ]);

  els.runtimeBadge.textContent =
    health.runtime === 'netlify-functions'
      ? 'Netlify Functions · SQLite'
      : 'Local / Codespaces · SQLite';

  state.accounts = accData.accounts;
  els.accountFilter.innerHTML =
    '<option value="all">All Accounts</option>' +
    state.accounts
      .map((a) => `<option value="${a.id}">${escapeHtml(a.name)} (${a.tier})</option>`)
      .join('');

  els.newAccount.innerHTML = state.accounts
    .map((a) => `<option value="${a.id}">${escapeHtml(a.name)} — ${a.tier}</option>`)
    .join('');
}

async function loadSummaryAndIncidents() {
  const params = new URLSearchParams();
  if (els.searchInput.value.trim()) params.set('q', els.searchInput.value.trim());
  if (els.severityFilter.value !== 'all') params.set('severity', els.severityFilter.value);
  if (els.statusFilter.value !== 'all') params.set('status', els.statusFilter.value);
  if (els.slaFilter.value !== 'all') params.set('sla', els.slaFilter.value);
  if (els.accountFilter.value !== 'all') params.set('account_id', els.accountFilter.value);

  const [summary, listData] = await Promise.all([
    apiFetch('/summary'),
    apiFetch(`/incidents?${params.toString()}`),
  ]);

  els.kpiActive.textContent = summary.active_incidents;
  els.kpiTotal.textContent = `Total tracked: ${summary.total_incidents} across ${summary.accounts_count} accounts`;
  els.kpiP1.textContent = summary.p1_active;
  els.kpiBreached.textContent = summary.sla_breached_active;
  els.kpiAtRisk.textContent = `At risk: ${summary.sla_at_risk_active}`;
  els.kpiCompliance.textContent = `${summary.sla_compliance_pct}%`;
  els.kpiResolved.textContent = `Resolved: ${summary.resolved_count}`;

  state.incidents = listData.incidents;
  els.queueCount.textContent = `${listData.count} incident${listData.count === 1 ? '' : 's'}`;
  renderTable();

  if (state.selectedId) {
    const stillVisible = state.incidents.some((i) => i.id === state.selectedId);
    if (stillVisible) {
      await loadIncidentDetail(state.selectedId);
    }
  } else if (state.incidents.length > 0) {
    await loadIncidentDetail(state.incidents[0].id);
  }
}

function renderTable() {
  if (state.incidents.length === 0) {
    els.tableBody.innerHTML =
      '<tr><td colspan="6" class="empty-row">No incidents match the active filters.</td></tr>';
    return;
  }

  els.tableBody.innerHTML = state.incidents
    .map(
      (inc) => `
      <tr data-id="${inc.id}" class="${inc.id === state.selectedId ? 'selected' : ''}">
        <td>
          <div class="inc-id">${escapeHtml(inc.id)}</div>
          <div class="inc-title">${escapeHtml(inc.title)}</div>
          <div class="inc-channel">${escapeHtml(inc.channel)}</div>
        </td>
        <td>
          <div>${escapeHtml(inc.account_name)}</div>
          <div class="tier-tag">${escapeHtml(inc.account_tier)} · ${escapeHtml(inc.account_region)}</div>
        </td>
        <td><span class="pill sev-${inc.severity}">${inc.severity}</span></td>
        <td><span class="pill st-${inc.status}">${inc.status}</span></td>
        <td><span class="pill sla-${inc.sla_state}">${escapeHtml(formatSlaLabel(inc))}</span></td>
        <td>${escapeHtml(inc.owner)}</td>
      </tr>
    `
    )
    .join('');

  els.tableBody.querySelectorAll('tr[data-id]').forEach((row) => {
    row.addEventListener('click', () => loadIncidentDetail(row.dataset.id));
  });
}

async function loadIncidentDetail(id) {
  state.selectedId = id;
  renderTable();

  const { incident } = await apiFetch(`/incidents/${id}`);
  els.detailEmpty.classList.add('hidden');
  els.detailContent.classList.remove('hidden');

  els.detailTitle.textContent = incident.title;
  els.detailId.textContent = incident.id;
  els.detailSeverity.className = `pill sev-${incident.severity}`;
  els.detailSeverity.textContent = incident.severity;
  els.detailStatus.className = `pill st-${incident.status}`;
  els.detailStatus.textContent = incident.status;
  els.detailSla.className = `pill sla-${incident.sla_state}`;
  els.detailSla.textContent = formatSlaLabel(incident);
  els.detailAccount.textContent = `${incident.account_name} (${incident.account_tier} · ${incident.account_industry} · ${incident.channel})`;
  els.detailSummary.textContent = incident.summary;

  els.editStatus.value = incident.status;
  els.editSeverity.value = incident.severity;
  els.editOwner.value = incident.owner;
  els.editNote.value = '';
  els.updateFeedback.textContent = '';

  els.auditList.innerHTML = incident.audit_events
    .map(
      (ev) => `
      <li class="audit-item">
        <div class="audit-item-top">
          <span>${escapeHtml(ev.action)} · ${escapeHtml(ev.actor)}</span>
          <span class="muted">${new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div>${escapeHtml(ev.detail)}</div>
      </li>
    `
    )
    .join('');
}

els.updateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.selectedId) return;
  els.updateFeedback.textContent = '';

  try {
    await apiFetch(`/incidents/${state.selectedId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: els.editStatus.value,
        severity: els.editSeverity.value,
        owner: els.editOwner.value,
        note: els.editNote.value,
        actor: els.editOwner.value || 'Operator',
      }),
    });
    els.updateFeedback.textContent = 'Saved to SQLite & audited.';
    await loadSummaryAndIncidents();
  } catch (err) {
    els.updateFeedback.style.color = '#dc2626';
    els.updateFeedback.textContent = err.message;
  }
});

els.openCreateBtn.addEventListener('click', () => {
  els.createError.textContent = '';
  els.createModal.showModal();
});
els.closeModalBtn.addEventListener('click', () => els.createModal.close());
els.cancelModalBtn.addEventListener('click', () => els.createModal.close());

els.createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.createError.textContent = '';
  try {
    const { incident } = await apiFetch('/incidents', {
      method: 'POST',
      body: JSON.stringify({
        account_id: els.newAccount.value,
        title: els.newTitle.value,
        summary: els.newSummary.value,
        severity: els.newSeverity.value,
        channel: els.newChannel.value,
        owner: els.newOwner.value,
        actor: els.newOwner.value,
      }),
    });
    els.createForm.reset();
    els.createModal.close();
    state.selectedId = incident.id;
    await loadSummaryAndIncidents();
  } catch (err) {
    els.createError.textContent = err.message;
  }
});

for (const ctrl of [
  els.searchInput,
  els.severityFilter,
  els.statusFilter,
  els.slaFilter,
  els.accountFilter,
]) {
  ctrl.addEventListener('input', () => loadSummaryAndIncidents());
  ctrl.addEventListener('change', () => loadSummaryAndIncidents());
}

(async function init() {
  await loadHealthAndAccounts();
  await loadSummaryAndIncidents();
})();
