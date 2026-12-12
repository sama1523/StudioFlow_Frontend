// StudioFlow administrator package management

const packState = {
    records: [],
    selected: null,
    busy: false,
    modal: null
};

// Retrieve all packages

async function loadAdminPacks() {

    const result = await financeRequest('/api/packs/admin');

    packState.records = result.data;

    financeText('totalPacks', packState.records.length);

    financeText(
        'activePacks',
        packState.records.filter(pack => Number(pack.isActive)).length
    );

    financeText(
        'inactivePacks',
        packState.records.filter(pack => !Number(pack.isActive)).length
    );

    renderAdminPacks();
}

// Search and filter

function renderAdminPacks() {

    const search = financeElement('financeSearch')
        .value.trim().toLowerCase();

    const status = financeElement('financeStatus').value;

    const records = packState.records.filter(pack => {

        const searchable = [
            pack.name,
            pack.description
        ].join(' ').toLowerCase();

        const matchesSearch = searchable.includes(search);

        const packStatus = Number(pack.isActive)
            ? 'active'
            : 'inactive';

        return matchesSearch &&
            (status === 'all' || status === packStatus);
    });

    financeText(
        'financeRecordCount',
        `Showing ${records.length} of ${packState.records.length} packages`
    );

    financeElement('financeRecords').innerHTML = records.length
        ? records.map(pack => {

            const active = Number(pack.isActive) === 1;

            return `
                <tr>

                    <td class="finance-record-description">
                        <strong>${esc(pack.name)}</strong>

                        <small>
                            ${esc(pack.description || 'No description')}
                        </small>
                    </td>

                    <td>${esc(pack.credits)}</td>

                    <td>${financeMoney(pack.price)}</td>

                    <td>${esc(pack.validityDays)} days</td>

                    <td>
                        ${financeBadge(active ? 'active' : 'inactive')}
                    </td>

                    <td>
                        <div class="finance-actions">

                            <button class="btn btn-sm btn-outline-rose"
                                    data-action="edit"
                                    data-id="${Number(pack.id)}">
                                Edit
                            </button>

                            <button class="btn btn-sm
                                    ${active ? 'btn-outline-danger' : 'btn-outline-success'}"
                                    data-action="status"
                                    data-id="${Number(pack.id)}">

                                ${active ? 'Deactivate' : 'Activate'}

                            </button>

                        </div>
                    </td>

                </tr>
            `;

        }).join('')
        : `
            <tr>
                <td colspan="6" class="text-center py-4">
                    No matching packages found.
                </td>
            </tr>
        `;
}

// Create or edit modal

function openPackForm(pack = null) {

    if (packState.busy) return;

    packState.selected = pack;

    financeElement('packForm').reset();

    clearFinanceMessage('packFormMessage');

    financeText(
        'packModalTitle',
        pack ? 'Edit Package' : 'Add Package'
    );

    if (pack) {

        financeElement('packName').value = pack.name;
        financeElement('packCredits').value = pack.credits;
        financeElement('packPrice').value = pack.price;
        financeElement('packValidity').value = pack.validityDays;

        financeElement('packDescription').value =
            pack.description || '';
    }

    packState.modal.show();
}

// Create and update package

async function saveAdminPack(event) {

    event.preventDefault();

    if (packState.busy) return;

    clearFinanceMessage('packFormMessage');

    const payload = {

        name: financeElement('packName').value.trim(),

        description:
            financeElement('packDescription').value.trim() || null,

        credits: Number(financeElement('packCredits').value),

        price: Number(financeElement('packPrice').value),

        validityDays: Number(financeElement('packValidity').value)
    };

    if (payload.name.length < 2 ||
        payload.name.length > 150 ||
        !Number.isInteger(payload.credits) ||
        payload.credits < 1 ||
        payload.credits > 2147483647 ||
        !Number.isFinite(payload.price) ||
        payload.price <= 0 ||
        payload.price > 99999999.99 ||
        !/^\d+(\.\d{1,2})?$/.test(String(payload.price)) ||
        !Number.isInteger(payload.validityDays) ||
        payload.validityDays < 1 ||
        payload.validityDays > 3650) {

        financeMessage(
            'packFormMessage',
            'Please enter valid package details.'
        );

        return;
    }

    const selected = packState.selected;

    packState.busy = true;

    financeElement('savePackButton').disabled = true;

    let saved = false;

    try {

        const endpoint = selected
            ? `/api/packs/${selected.id}`
            : '/api/packs';

        const result = await financeRequest(
            endpoint,
            selected ? 'PUT' : 'POST',
            payload
        );

        saved = true;

        packState.busy = false;

        packState.modal.hide();

        await loadAdminPacks();

        financeMessage(
            'financeMessage',
            result.message,
            'success'
        );

    } catch (error) {

        financeMessage(
            saved ? 'financeMessage' : 'packFormMessage',
            saved
                ? 'Package saved, but refresh failed. Refresh the catalogue.'
                : error.message
        );

    } finally {

        packState.busy = false;

        financeElement('savePackButton').disabled = false;
    }
}

// Activate and deactivate packages

async function changePackStatus(pack) {

    if (packState.busy) return;

    packState.busy = true;

    const isActive = !Number(pack.isActive);

    const action = isActive ? 'Activate' : 'Deactivate';

    try {

        const confirmed = await financeConfirm(
            `${action} Package`,
            `${action} ${pack.name}? Existing customer purchases will be preserved.`,
            action
        );

        if (!confirmed) return;

        const result = await financeRequest(
            `/api/packs/${pack.id}/status`,
            'PATCH',
            { isActive }
        );

        financeMessage(
            'financeMessage',
            result.message,
            'success'
        );

        await loadAdminPacks();

    } catch (error) {

        financeMessage('financeMessage', error.message);

    } finally {

        packState.busy = false;
    }
}

// Initialize page

document.addEventListener('DOMContentLoaded', async () => {

    try {

        const user = await initializeFinancePortal('packs');

        if (!user) return;

        packState.modal = new bootstrap.Modal(
            financeElement('packModal')
        );

        financeElement('packModal').addEventListener(
            'hide.bs.modal',
            event => {

                if (packState.busy) event.preventDefault();
            }
        );

        financeElement('addPackButton').addEventListener(
            'click',
            () => openPackForm()
        );

        financeElement('packForm').addEventListener(
            'submit',
            saveAdminPack
        );

        financeElement('financeSearch').addEventListener(
            'input',
            renderAdminPacks
        );

        financeElement('financeStatus').addEventListener(
            'change',
            renderAdminPacks
        );

        financeElement('refreshFinance').addEventListener(
            'click',
            async () => {

                if (packState.busy) return;

                try {

                    await loadAdminPacks();

                } catch (error) {

                    financeMessage('financeMessage', error.message);
                }
            }
        );

        financeElement('financeRecords').addEventListener(
            'click',
            event => {

                const button = event.target.closest('[data-action]');

                if (!button || packState.busy) return;

                const pack = packState.records.find(
                    record => Number(record.id) === Number(button.dataset.id)
                );

                if (!pack) return;

                if (button.dataset.action === 'edit') {

                    openPackForm(pack);

                } else if (button.dataset.action === 'status') {

                    changePackStatus(pack);
                }
            }
        );

        await loadAdminPacks();

    } catch (error) {

        if (financeElement('financePortal').hidden) {

            financeText('financeLoading', error.message);

        } else {

            financeMessage('financeMessage', error.message);
        }
    }
});