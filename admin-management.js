// ========================================
// Shared administrator management functions
// ========================================

function managementElement(id) {
    return document.getElementById(id);
}

function managementLabel(value) {
    return String(value ?? '')
        .replaceAll('_', ' ')
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function managementDate(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-GB', {
        timeZone: 'Africa/Cairo',
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}

function managementMessage(id, message, type = 'danger') {
    const element = managementElement(id);

    element.className = `alert alert-${type} mt-3`;
    element.textContent = message;
    element.hidden = false;
}

function managementClear(id) {
    const element = managementElement(id);

    element.hidden = true;
    element.textContent = '';
}

async function managementRequest(endpoint, method = 'GET', data = null) {
    const result = await apiRequest(endpoint, method, data);

    if (result.status === 401) {
        window.location.replace('login.html');
        throw new Error('Authentication required.');
    }

    if (!result.ok) {
        throw new Error(
            result.data.message || 'Unable to complete request.'
        );
    }

    return result.data;
}

function managementBadge(status) {
    const styles = {
        active: 'success',
        inactive: 'secondary',
        scheduled: 'primary',
        completed: 'success',
        cancelled: 'danger'
    };

    return `
        <span class="badge text-bg-${styles[status] || 'secondary'}">
            ${esc(managementLabel(status))}
        </span>
    `;
}

function managementButton(label, action, id, style = 'btn-outline-rose') {
    return `
        <button type="button"
                class="btn ${style}"
                data-action="${esc(action)}"
                data-id="${Number(id)}">
            ${esc(label)}
        </button>
    `;
}

function managementMetric(label, value) {
    return `
        <div class="admin-panel">
            <p class="metric-label">${esc(label)}</p>
            <div class="metric-value">${esc(value)}</div>
        </div>
    `;
}

function managementOptions(values) {
    return values.map(value => `
        <option value="${esc(value)}">
            ${esc(managementLabel(value))}
        </option>
    `).join('');
}

function managementImage(path) {
    const allowedImages = [
        'reformer pilates.jpeg',
        'mat pilates.jpeg',
        'yoga.jpeg',
        'nour.jpeg',
        'farida.jpeg',
        'placeholder.jpeg',
        'group session.jpeg',
        'private session.jpeg',
        'interior.jpeg'
    ].map(name => `assets/images/${name}`);

    return allowedImages.includes(path)
        ? path
        : 'assets/images/placeholder.jpeg';
}

function managementField(field) {
    const wrapper = document.createElement('div');

    if (field.full) {
        wrapper.className = 'management-field-full';
    }

    const label = document.createElement('label');

    label.className = 'form-label';
    label.htmlFor = `field-${field.name}`;
    label.textContent = field.label;

    let input;

    if (field.type === 'select') {
        input = document.createElement('select');
        input.className = 'form-select';

        for (const item of field.options) {
            const option = document.createElement('option');

            option.value = item.value;
            option.textContent = item.label;

            input.appendChild(option);
        }

    } else if (field.type === 'textarea') {
        input = document.createElement('textarea');
        input.className = 'form-control';

    } else {
        input = document.createElement('input');
        input.className = 'form-control';
        input.type = field.type || 'text';
    }

    input.id = `field-${field.name}`;
    input.name = field.name;
    input.required = Boolean(field.required);

    if (field.maxLength) input.maxLength = field.maxLength;
    if (field.minLength) input.minLength = field.minLength;
    if (field.min !== undefined) input.min = field.min;
    if (field.max !== undefined) input.max = field.max;
    if (field.step !== undefined) input.step = field.step;

    input.value = field.value ?? '';

    wrapper.append(label, input);

    return wrapper;
}

function managementSelectOptions(values) {
    return values.map(value => ({
        value,
        label: managementLabel(value)
    }));
}

function managementImageOptions() {
    return [
        { value: '', label: 'No image selected' },
        ...[
            'reformer pilates.jpeg',
            'mat pilates.jpeg',
            'yoga.jpeg',
            'nour.jpeg',
            'farida.jpeg',
            'placeholder.jpeg',
            'group session.jpeg',
            'private session.jpeg'
        ].map(name => ({
            value: `assets/images/${name}`,
            label: name
        }))
    ];
}

// ========================================
// Reusable management page
// ========================================

function startManagementPage(config) {

    const state = {
        records: [],
        editing: null,
        action: null,
        busy: false,
        loading: false,
        ready: false
    };

    let recordModal;
    let actionModal;

    function render() {
        const search = managementElement('managementSearch')
            .value.trim().toLowerCase();

        const status = managementElement('managementStatusFilter').value;
        const category = managementElement('managementCategoryFilter').value;

        const filtered = state.records.filter(record => {

            const matchesSearch = config.search(record)
                .toLowerCase().includes(search);

            const matchesStatus =
                status === 'all' ||
                config.status(record) === status;

            const matchesCategory =
                !config.categories ||
                category === 'all' ||
                record.category === category;

            return matchesSearch &&
                matchesStatus &&
                matchesCategory;
        });

        managementElement('managementMetrics').innerHTML =
            config.metrics(state.records)
                .map(metric => managementMetric(metric[0], metric[1]))
                .join('');

        managementElement('managementResultCount').textContent =
            `Showing ${filtered.length} of ${state.records.length} records`;

        if (!filtered.length) {
            managementElement('managementTable').innerHTML = `
                <div class="text-center py-5">
                    <h5>No matching records</h5>
                    <p class="text-muted">Try changing your filters.</p>
                </div>
            `;

            return;
        }

        managementElement('managementTable').innerHTML = `
            <div class="table-responsive">
                <table class="table studio-table align-middle">
                    <thead>
                        <tr>
                            ${config.headers.map(header =>
                                `<th>${esc(header)}</th>`
                            ).join('')}
                        </tr>
                    </thead>

                    <tbody>
                        ${filtered.map(record =>
                            `<tr>${config.row(record)}</tr>`
                        ).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    async function loadRecords() {

        if (state.loading) return false;

        state.loading = true;
        state.ready = false;

        managementElement('refreshRecordsButton').disabled = true;
        managementElement('createRecordButton').disabled = true;

        try {
            const result = await managementRequest(
                `${config.endpoint}/admin`
            );

            if (!Array.isArray(result.data)) {
                throw new Error('Invalid records response.');
            }

            state.records = result.data;

            render();

            state.ready = true;

            return true;

        } catch (error) {
            managementMessage('managementMessage', error.message);
            return false;

        } finally {
            state.loading = false;

            managementElement('refreshRecordsButton').disabled = false;
            managementElement('createRecordButton').disabled = !state.ready;
        }
    }

    async function openForm(record = null) {

        if (state.busy || state.loading || !state.ready) return;

        state.busy = true;

        try {
            state.editing = record;

            managementClear('recordFormMessage');

            managementElement('recordModalTitle').textContent =
                `${record ? 'Edit' : 'Add'} ${config.singular}`;

            const fields = await config.fields(record);

            const grid = document.createElement('div');
            grid.className = 'management-form-grid';

            fields.forEach(field => {
                grid.appendChild(managementField(field));
            });

            managementElement('recordFormFields')
                .replaceChildren(grid);

            if (config.afterForm) {
                config.afterForm(record);
            }

            recordModal.show();

        } catch (error) {
            managementMessage('managementMessage', error.message);

        } finally {
            state.busy = false;
        }
    }

    async function saveRecord(event) {

        event.preventDefault();

        if (state.busy) return;

        const button = managementElement('saveRecordButton');

        state.busy = true;
        button.disabled = true;
        button.textContent = 'Saving...';

        managementClear('recordFormMessage');

        try {
            const form = new FormData(event.currentTarget);

            const data = config.payload(form);

            const endpoint = state.editing
                ? `${config.endpoint}/${state.editing.id}`
                : config.endpoint;

            const result = await managementRequest(
                endpoint,
                state.editing ? 'PUT' : 'POST',
                data
            );

            state.busy = false;
            recordModal.hide();
            state.busy = true;

            const refreshed = await loadRecords();

            managementMessage(
                'managementMessage',
                refreshed
                    ? result.message
                    : `${result.message}. Refresh the records manually.`,
                refreshed ? 'success' : 'warning'
            );

        } catch (error) {
            managementMessage('recordFormMessage', error.message);

        } finally {
            state.busy = false;
            button.disabled = false;
            button.textContent = 'Save Record';
        }
    }

    function openAction(record, action) {

        const details = config.action(record, action);

        if (!details) return;

        state.action = details;

        managementClear('recordActionMessage');

        managementElement('recordActionTitle').textContent =
            details.title;

        managementElement('recordActionDescription').textContent =
            details.description;

        managementElement('confirmRecordAction').textContent =
            details.button || 'Confirm';

        actionModal.show();
    }

    async function confirmAction() {

        if (state.busy || !state.action) return;

        const button = managementElement('confirmRecordAction');

        state.busy = true;
        button.disabled = true;

        managementClear('recordActionMessage');

        try {
            const result = await managementRequest(
                state.action.endpoint,
                'PATCH',
                state.action.data ?? null
            );

            const message = state.action.resultMessage
                ? state.action.resultMessage(result)
                : result.message;

            state.busy = false;
            actionModal.hide();
            state.busy = true;

            const refreshed = await loadRecords();

            managementMessage(
                'managementMessage',
                refreshed ? message : `${message} Refresh manually.`,
                refreshed ? 'success' : 'warning'
            );

        } catch (error) {
            managementMessage('recordActionMessage', error.message);

        } finally {
            state.busy = false;
            button.disabled = false;
        }
    }

    document.addEventListener('DOMContentLoaded', async () => {

        try {
            const user = await initializeAdminPortal(config.page);

            if (!user) return;

            managementElement('managementTitle').textContent =
                config.title;

            managementElement('managementDescription').textContent =
                config.description;

            managementElement('managementTableTitle').textContent =
                config.title;

            managementElement('createRecordButton').textContent =
                `Add ${config.singular}`;

            managementElement('managementStatusFilter').innerHTML =
                '<option value="all">All statuses</option>' +
                managementOptions(config.statuses);

            if (config.categories) {
                const categoryFilter =
                    managementElement('managementCategoryFilter');

                categoryFilter.hidden = false;

                categoryFilter.innerHTML =
                    '<option value="all">All categories</option>' +
                    managementOptions(config.categories);
            }

            recordModal = new bootstrap.Modal(
                managementElement('recordModal')
            );

            actionModal = new bootstrap.Modal(
                managementElement('recordActionModal')
            );

            for (const id of ['recordModal', 'recordActionModal']) {
                managementElement(id).addEventListener(
                    'hide.bs.modal',
                    event => {
                        if (state.busy) event.preventDefault();
                    }
                );
            }

            managementElement('createRecordButton')
                .addEventListener('click', () => openForm());

            managementElement('refreshRecordsButton')
                .addEventListener('click', async () => {
                    managementClear('managementMessage');
                    await loadRecords();
                });

            managementElement('managementSearch')
                .addEventListener('input', render);

            managementElement('managementStatusFilter')
                .addEventListener('change', render);

            managementElement('managementCategoryFilter')
                .addEventListener('change', render);

            managementElement('recordForm')
                .addEventListener('submit', saveRecord);

            managementElement('confirmRecordAction')
                .addEventListener('click', confirmAction);

            managementElement('managementTable')
                .addEventListener('click', event => {

                    if (state.busy || state.loading || !state.ready) return;

                    const button = event.target.closest('[data-action]');

                    if (!button) return;

                    const record = state.records.find(item =>
                        Number(item.id) === Number(button.dataset.id)
                    );

                    if (!record) return;

                    if (button.dataset.action === 'edit') {
                        openForm(record);
                    } else {
                        openAction(record, button.dataset.action);
                    }
                });

                managementElement('adminPortal').hidden = false;
                managementElement('adminPortalMessage').hidden = true;

            await loadRecords();

            } catch (error) {
                managementElement('adminPortal').hidden = true;
                managementElement('adminPortalMessage').hidden = false;

                managementMessage('adminPortalMessage', error.message);
            }
    });
}