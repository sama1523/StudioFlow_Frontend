// StudioFlow administrator credit adjustment management

const creditElement = id => document.getElementById(id);

const creditState = {
    records: [],
    selected: null,
    modal: null,
    busy: false
};

// Display text safely

function creditText(id, value) {

    creditElement(id).textContent = value;
}

// Display feedback

function showCreditMessage(id, message, type = 'danger') {

    const element = creditElement(id);

    element.className = `alert alert-${type}`;

    element.textContent = message;

    element.hidden = false;
}

function clearCreditMessage(id) {

    creditElement(id).hidden = true;

    creditElement(id).textContent = '';
}

// Determine whether a package is unexpired

function isUnexpiredCreditPack(pack) {

    return (
        pack.status === 'approved' &&
        !Number(pack.isExpired) &&
        Boolean(pack.expiresOn)
    );
}

// Retrieve approved customer packages

async function loadCreditRecords() {

    const result = await adminRequest(
        '/api/wallet/admin/purchases?status=approved'
    );

    if (!Array.isArray(result.data)) {

        throw new Error('Invalid customer package response.');
    }

    creditState.records = result.data;

    renderCreditMetrics();

    renderCreditRecords();
}

// Calculate credit overview

function renderCreditMetrics() {

    const records = creditState.records;

    const unexpired = records.filter(
        isUnexpiredCreditPack
    );

    const expired = records.filter(
        pack => Number(pack.isExpired)
    );

    const available = unexpired.reduce(

        (total, pack) =>
            total + Number(pack.availableCredits),

        0
    );

    creditText(
        'approvedCreditPacks',
        records.length
    );

    creditText(
        'activeCreditPacks',
        unexpired.length
    );

    creditText(
        'totalAvailableCredits',
        available
    );

    creditText(
        'expiredCreditPacks',
        expired.length
    );
}

// Search and filter customer packages

function renderCreditRecords() {

    const search = creditElement('creditSearch')
        .value.trim().toLowerCase();

    const filter = creditElement(
        'creditStatusFilter'
    ).value;

    const records = creditState.records.filter(pack => {

        const searchable = [

            pack.customerName,
            pack.customerEmail,
            pack.packName,
            pack.id

        ].join(' ').toLowerCase();

        if (!searchable.includes(search)) {

            return false;
        }

        if (filter === 'active') {

            return isUnexpiredCreditPack(pack);
        }

        if (filter === 'expired') {

            return Boolean(Number(pack.isExpired));
        }

        if (filter === 'empty') {

            return isUnexpiredCreditPack(pack) &&
                Number(pack.availableCredits) === 0;
        }

        return true;
    });

    creditText(

        'creditRecordCount',

        `Showing ${records.length} of ${creditState.records.length} approved packages`
    );

    const rows = records.map(pack => {

        const adjustable = isUnexpiredCreditPack(pack);

        const status = Number(pack.isExpired)

            ? financeBadge('expired')

            : adjustable

                ? financeBadge('active')

                : financeBadge('approved');

        return [

            `
                <div class="finance-record-description">

                    <strong>${esc(pack.customerName)}</strong>

                    <small>${esc(pack.customerEmail)}</small>

                </div>
            `,

            `
                <div class="finance-record-description">

                    <strong>${esc(pack.packName)}</strong>

                    <small>Package #${esc(pack.id)}</small>

                </div>
            `,

            esc(pack.totalCredits),

            esc(pack.remainingCredits),

            esc(pack.availableCredits),

            financeExpiry(pack.expiresOn),

            status,

            adjustable

                ? `
                    <button type="button"
                            class="btn btn-sm btn-outline-rose"
                            data-credit-id="${Number(pack.id)}">

                        Adjust Credits

                    </button>
                `

                : `
                    <span class="finance-muted">
                        Unavailable
                    </span>
                `
        ];
    });

    renderAdminTable(

        'creditRecords',

        [

            'Customer',
            'Class Pack',
            'Purchased',
            'Remaining',
            'Available',
            'Expiry Date',
            'Status',
            'Actions'

        ],

        rows,

        'No matching customer packages found.'
    );
}

// Open adjustment modal

function openCreditAdjustment(pack) {

    if (
        creditState.busy ||
        !isUnexpiredCreditPack(pack)
    ) {

        return;
    }

    creditState.selected = pack;

    creditElement('creditAdjustmentForm').reset();

    clearCreditMessage('creditAdjustmentMessage');

    creditText(
        'adjustmentCustomer',
        pack.customerName
    );

    creditText(
        'adjustmentPackage',
        pack.packName
    );

    creditText(
        'adjustmentReference',
        `Customer package #${pack.id}`
    );

    creditText(
        'currentCreditBalance',
        `${pack.remainingCredits} credits`
    );

    updateCreditPreview();

    creditState.modal.show();
}

// Retrieve signed adjustment amount

function getCreditAdjustmentAmount() {

    const amount = creditElement(
        'creditAdjustmentAmount'
    ).valueAsNumber;

    const type = creditElement(
        'creditAdjustmentType'
    ).value;

    if (
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        amount > 2147483647
    ) {

        return NaN;
    }

    return type === 'deduct'

        ? -amount

        : amount;
}

// Calculate prospective credit balance

function updateCreditPreview() {

    const pack = creditState.selected;

    if (!pack) return;

    const amount = getCreditAdjustmentAmount();

    const reason = creditElement(
        'creditAdjustmentReason'
    ).value;

    const newBalance =
        Number(pack.remainingCredits) + amount;

    const validBalance =

        Number.isSafeInteger(amount) &&

        newBalance >= 0 &&

        newBalance <= 2147483647;

    const validReason =

        reason.trim().length > 0 &&

        reason.trim().length <= 200;

    creditText(

        'creditReasonCount',

        `${reason.length} / 200`
    );

    creditText(

        'creditAdjustmentChange',

        Number.isFinite(amount)

            ? `${amount > 0 ? '+' : ''}${amount} credits`

            : '—'
    );

    creditText(

        'newCreditBalance',

        validBalance

            ? `${newBalance} credits`

            : Number.isFinite(amount)

                ? 'Invalid balance'

                : '—'
    );

    creditElement('saveCreditAdjustment').disabled =

        creditState.busy ||

        !validBalance ||

        !validReason;
}

// Disable controls while saving

function setCreditBusy(busy) {

    creditState.busy = busy;

    [

        'creditAdjustmentType',
        'creditAdjustmentAmount',
        'creditAdjustmentReason',
        'refreshCredits'

    ].forEach(id => {

        creditElement(id).disabled = busy;
    });

    creditElement('saveCreditAdjustment').textContent =

        busy

            ? 'Processing...'

            : 'Confirm Adjustment';

    updateCreditPreview();
}

// Submit credit adjustment

async function submitCreditAdjustment(event) {

    event.preventDefault();

    if (
        creditState.busy ||
        !creditState.selected
    ) {

        return;
    }

    clearCreditMessage('creditAdjustmentMessage');

    const pack = creditState.selected;

    const amount = getCreditAdjustmentAmount();

    const reason = creditElement(
        'creditAdjustmentReason'
    ).value.trim();

    const newBalance =
        Number(pack.remainingCredits) + amount;

    if (
        !Number.isSafeInteger(amount) ||
        amount === 0 ||
        Math.abs(amount) > 2147483647 ||
        !reason ||
        reason.length > 200 ||
        newBalance < 0 ||
        newBalance > 2147483647
    ) {

        showCreditMessage(

            'creditAdjustmentMessage',

            'Enter a valid adjustment amount and reason. The resulting balance must be valid.'
        );

        return;
    }

    setCreditBusy(true);

    let saved = false;

    try {

        const result = await adminRequest(

            `/api/wallet/admin/packs/${pack.id}/adjust`,

            'POST',

            {
                amount,
                reason
            }
        );

        saved = true;

        // Update the displayed balance immediately.

        pack.remainingCredits = result.remainingCredits;

        pack.availableCredits = result.remainingCredits;

        renderCreditMetrics();

        renderCreditRecords();

        // Allow the completed modal to close.

        creditState.busy = false;

        creditState.modal.hide();

        creditState.busy = true;

        await loadCreditRecords();

        showCreditMessage(

            'creditsMessage',

            `${result.message}. ${pack.customerName}'s new package balance is ${result.remainingCredits} credits.`,

            'success'
        );

    } catch (error) {

        if (saved) {

            showCreditMessage(

                'creditsMessage',

                'Adjustment saved successfully, but the records could not be refreshed. Use Refresh to retrieve the latest balances.',

                'warning'
            );

        } else {

            showCreditMessage(

                'creditAdjustmentMessage',

                error.message
            );

            // Refresh stale balances following a conflict.

            if (error.status === 409) {

                try {

                    await loadCreditRecords();

                    const latest = creditState.records.find(

                        record =>
                            Number(record.id) === Number(pack.id)
                    );

                    if (
                        latest &&
                        isUnexpiredCreditPack(latest)
                    ) {

                        creditState.selected = latest;

                        creditText(

                            'currentCreditBalance',

                            `${latest.remainingCredits} credits`
                        );

                    } else {

                        creditState.selected = null;

                        creditElement(
                            'saveCreditAdjustment'
                        ).disabled = true;
                    }

                } catch (refreshError) {

                    console.error(refreshError);
                }
            }
        }

    } finally {

        setCreditBusy(false);
    }
}

// Initialize administrator credit page

document.addEventListener('DOMContentLoaded', async () => {

    try {

        const user = await initializeAdminPortal(
            'credits'
        );

        if (!user) return;

        creditState.modal = new bootstrap.Modal(

            creditElement('creditAdjustmentModal')
        );

        creditElement('creditsLoading').hidden = true;

        creditElement('creditsPortal').hidden = false;

        creditElement('creditSearch').addEventListener(

            'input',

            renderCreditRecords
        );

        creditElement('creditStatusFilter').addEventListener(

            'change',

            renderCreditRecords
        );

        creditElement('creditAdjustmentForm').addEventListener(

            'input',

            updateCreditPreview
        );

        creditElement('creditAdjustmentType').addEventListener(

            'change',

            updateCreditPreview
        );

        creditElement('creditAdjustmentForm').addEventListener(

            'submit',

            submitCreditAdjustment
        );

        creditElement('creditAdjustmentModal').addEventListener(

            'hide.bs.modal',

            event => {

                if (creditState.busy) {

                    event.preventDefault();
                }
            }
        );

        creditElement('creditAdjustmentModal').addEventListener(

            'hidden.bs.modal',

            () => {

                creditState.selected = null;

                creditElement('creditAdjustmentForm').reset();

                creditElement(
                    'saveCreditAdjustment'
                ).disabled = true;
            }
        );

        creditElement('creditRecords').addEventListener(

            'click',

            event => {

                const button = event.target.closest(
                    '[data-credit-id]'
                );

                if (!button || creditState.busy) return;

                const pack = creditState.records.find(

                    record =>

                        Number(record.id) ===

                        Number(button.dataset.creditId)
                );

                if (pack) {

                    openCreditAdjustment(pack);
                }
            }
        );

        creditElement('refreshCredits').addEventListener(

            'click',

            async () => {

                if (creditState.busy) return;

                setCreditBusy(true);

                clearCreditMessage('creditsMessage');

                try {

                    await loadCreditRecords();

                } catch (error) {

                    showCreditMessage(

                        'creditsMessage',

                        error.message
                    );

                } finally {

                    setCreditBusy(false);
                }
            }
        );

        setCreditBusy(true);

        await loadCreditRecords();

    } catch (error) {

        if (creditElement('creditsPortal').hidden) {

            creditText(

                'creditsLoading',

                error.message
            );

        } else {

            showCreditMessage(

                'creditsMessage',

                error.message
            );
        }

    } finally {

        setCreditBusy(false);
    }
});