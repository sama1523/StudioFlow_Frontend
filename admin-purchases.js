// StudioFlow purchase review and credit adjustment management

const purchaseState = {
    records: [],
    selected: null,
    busy: false,
    modal: null
};

// Retrieve purchases and calculate metrics

async function loadAdminPurchases() {

    const result = await financeRequest(
        '/api/wallet/admin/purchases'
    );

    purchaseState.records = result.data;

    const pending = result.data.filter(
        purchase => purchase.status === 'pending'
    );

    const approved = result.data.filter(
        purchase => purchase.status === 'approved'
    );

    const rejected = result.data.filter(
        purchase => purchase.status === 'rejected'
    );

    const revenue = approved.reduce(
        (total, purchase) =>
            total + Math.round(Number(purchase.purchasePrice) * 100),
        0
    ) / 100;

    financeText('pendingPurchases', pending.length);
    financeText('approvedPurchases', approved.length);
    financeText('rejectedPurchases', rejected.length);
    financeText('approvedRevenue', financeMoney(revenue));

    renderAdminPurchases();
}

// Render purchases with search and status filters

function renderAdminPurchases() {

    const search = financeElement('financeSearch')
        .value.trim().toLowerCase();

    const status = financeElement('financeStatus').value;

    const records = purchaseState.records.filter(purchase => {

        const searchable = [
            purchase.customerName,
            purchase.customerEmail,
            purchase.packName,
            purchase.id
        ].join(' ').toLowerCase();

        return searchable.includes(search) &&
            (status === 'all' || purchase.status === status);
    });

    financeText(
        'financeRecordCount',
        `Showing ${records.length} of ${purchaseState.records.length} purchases`
    );

    financeElement('financeRecords').innerHTML = records.length
        ? records.map(purchase => {

            const pending = purchase.status === 'pending';

            const adjustable =
                purchase.status === 'approved' &&
                !Number(purchase.isExpired) &&
                Boolean(purchase.expiresOn);

            return `
                <tr>

                    <td class="finance-record-description">

                        <strong>${esc(purchase.customerName)}</strong>

                        <small>${esc(purchase.customerEmail)}</small>

                        <small>Purchase #${esc(purchase.id)}</small>

                    </td>

                    <td class="finance-record-description">

                        <strong>${esc(purchase.packName)}</strong>

                        <small>
                            ${esc(purchase.validityDays)} days
                        </small>

                        <small>
                            Requested ${financeDate(purchase.requestedAt)}
                        </small>

                    </td>

                    <td>${financeMoney(purchase.purchasePrice)}</td>

                    <td>

                        <strong>${esc(purchase.remainingCredits)}</strong>

                        <small class="d-block finance-muted">
                            ${esc(purchase.totalCredits)} purchased
                        </small>

                        <small class="d-block finance-muted">
                            ${esc(purchase.availableCredits)} available
                        </small>

                    </td>

                    <td>

                        ${financeExpiry(purchase.expiresOn)}

                        ${Number(purchase.isExpired)
                            ? financeBadge('expired')
                            : ''}

                    </td>

                    <td>${financeBadge(purchase.status)}</td>

                    <td>

                        <div class="finance-actions">

                            ${pending ? `

                                <button class="btn btn-sm btn-outline-success"
                                        data-action="approve"
                                        data-id="${Number(purchase.id)}">
                                    Approve
                                </button>

                                <button class="btn btn-sm btn-outline-danger"
                                        data-action="reject"
                                        data-id="${Number(purchase.id)}">
                                    Reject
                                </button>

                            ` : ''}

                            ${adjustable ? `

                                <button class="btn btn-sm btn-outline-rose"
                                        data-action="adjust"
                                        data-id="${Number(purchase.id)}">
                                    Adjust Credits
                                </button>

                            ` : ''}

                            ${!pending && !adjustable
                                ? '<span class="finance-muted">No actions</span>'
                                : ''}

                        </div>

                    </td>

                </tr>
            `;

        }).join('')
        : `
            <tr>
                <td colspan="7" class="text-center py-4">
                    No matching purchases found.
                </td>
            </tr>
        `;
}

// Approve or reject a pending purchase

async function reviewAdminPurchase(purchase, action) {

    if (purchaseState.busy ||
        purchase.status !== 'pending') return;

    purchaseState.busy = true;

    const approving = action === 'approve';

    const message = approving
        ? `Confirm payment of ${financeMoney(purchase.purchasePrice)} for
           ${purchase.customerName}? Approval will allocate
           ${purchase.totalCredits} credits and activate the package.`
        : `Reject the ${purchase.packName} request from
           ${purchase.customerName}? No credits will be allocated.`;

    try {

        const confirmed = await financeConfirm(
            approving ? 'Approve Purchase' : 'Reject Purchase',
            message,
            approving ? 'Approve Purchase' : 'Reject Purchase'
        );

        if (!confirmed) return;

        const result = await financeRequest(
            `/api/wallet/admin/purchases/${purchase.id}/${action}`,
            'PATCH'
        );

        financeMessage(
            'financeMessage',
            result.message,
            'success'
        );

        await loadAdminPurchases();

    } catch (error) {

        financeMessage('financeMessage', error.message);

        if (error.status === 409) {

            try {
                await loadAdminPurchases();
            } catch (refreshError) {
                console.error(refreshError);
            }
        }

    } finally {

        purchaseState.busy = false;
    }
}

// Open credit adjustment form

function openAdjustmentForm(purchase) {

    if (purchaseState.busy ||
        purchase.status !== 'approved' ||
        Number(purchase.isExpired)) return;

    purchaseState.selected = purchase;

    financeElement('adjustmentForm').reset();

    clearFinanceMessage('adjustmentMessage');

    financeText(
        'adjustmentDetails',
        `${purchase.customerName} — ${purchase.packName}.
         Current balance: ${purchase.remainingCredits} credits.
         Purchase #${purchase.id}.`
    );

    financeText(
        'adjustmentPreview',
        purchase.remainingCredits
    );

    purchaseState.modal.show();
}

// Calculate prospective credit balance

function previewAdjustment() {

    const purchase = purchaseState.selected;

    if (!purchase) return;

    const amount = Number(
        financeElement('adjustmentAmount').value
    );

    const balance = Number(purchase.remainingCredits) + amount;

    const valid = Number.isInteger(amount) &&
        balance >= 0 &&
        balance <= 2147483647;

    financeText(
        'adjustmentPreview',
        valid ? `${balance} credits` : 'Invalid balance'
    );
}

// Submit adjustment

async function saveCreditAdjustment(event) {

    event.preventDefault();

    if (purchaseState.busy || !purchaseState.selected) return;

    clearFinanceMessage('adjustmentMessage');

    const purchase = purchaseState.selected;

    const amount = Number(
        financeElement('adjustmentAmount').value
    );

    const reason = financeElement('adjustmentReason').value.trim();

    const newBalance = Number(purchase.remainingCredits) + amount;

    if (!Number.isInteger(amount) ||
        amount === 0 ||
        Math.abs(amount) > 2147483647 ||
        !reason ||
        reason.length > 200 ||
        newBalance < 0 ||
        newBalance > 2147483647) {

        financeMessage(
            'adjustmentMessage',
            'Enter a valid non-zero adjustment and reason. The resulting balance must be valid.'
        );

        return;
    }

    purchaseState.busy = true;

    financeElement('saveAdjustmentButton').disabled = true;

    let saved = false;

    try {

        const result = await financeRequest(
            `/api/wallet/admin/packs/${purchase.id}/adjust`,
            'POST',
            { amount, reason }
        );

        saved = true;

        purchaseState.busy = false;

        purchaseState.modal.hide();

        await loadAdminPurchases();

        financeMessage(
            'financeMessage',
            `${result.message}. New package balance: ${result.remainingCredits} credits.`,
            'success'
        );

    } catch (error) {

        financeMessage(
            saved ? 'financeMessage' : 'adjustmentMessage',
            saved
                ? 'Adjustment saved, but refresh failed. Refresh the purchase list.'
                : error.message
        );

    } finally {

        purchaseState.busy = false;

        financeElement('saveAdjustmentButton').disabled = false;
    }
}

// Initialize page

document.addEventListener('DOMContentLoaded', async () => {

    try {

        const user = await initializeFinancePortal('purchases');

        if (!user) return;

        purchaseState.modal = new bootstrap.Modal(
            financeElement('adjustmentModal')
        );

        financeElement('adjustmentModal').addEventListener(
            'hide.bs.modal',
            event => {

                if (purchaseState.busy) event.preventDefault();
            }
        );

        financeElement('financeSearch').addEventListener(
            'input',
            renderAdminPurchases
        );

        financeElement('financeStatus').addEventListener(
            'change',
            renderAdminPurchases
        );

        financeElement('adjustmentAmount').addEventListener(
            'input',
            previewAdjustment
        );

        financeElement('adjustmentForm').addEventListener(
            'submit',
            saveCreditAdjustment
        );

        financeElement('refreshFinance').addEventListener(
            'click',
            async () => {

                if (purchaseState.busy) return;

                try {

                    await loadAdminPurchases();

                } catch (error) {

                    financeMessage('financeMessage', error.message);
                }
            }
        );

        financeElement('financeRecords').addEventListener(
            'click',
            event => {

                const button = event.target.closest('[data-action]');

                if (!button || purchaseState.busy) return;

                const purchase = purchaseState.records.find(
                    record => Number(record.id) === Number(button.dataset.id)
                );

                if (!purchase) return;

                const action = button.dataset.action;

                if (action === 'adjust') {

                    openAdjustmentForm(purchase);

                } else if (['approve', 'reject'].includes(action)) {

                    reviewAdminPurchase(purchase, action);
                }
            }
        );

        await loadAdminPurchases();

    } catch (error) {

        if (financeElement('financePortal').hidden) {

            financeText('financeLoading', error.message);

        } else {

            financeMessage('financeMessage', error.message);
        }
    }
});