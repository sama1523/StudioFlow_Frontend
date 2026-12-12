// ========================================
// StudioFlow Customer Credit Wallet
// ========================================


// 1. Page state

const walletState = {
    user: null,
    wallet: null,
    packages: null,
    purchases: null,
    transactions: null,
    selectedPack: null,
    submitting: false,
    loading: false
};


// 2. Display helpers

function setWalletText(id, value) {
    document.getElementById(id).textContent = value;
}

function showWalletMessage(message, type = 'danger') {

    const element = document.getElementById('walletMessage');

    element.className = `alert alert-${type} mt-4`;
    element.textContent = message;
    element.hidden = false;
}

function showPurchaseMessage(message, type = 'danger') {

    const element = document.getElementById(
        'purchaseModalMessage'
    );

    element.className = `alert alert-${type} mt-3`;
    element.textContent = message;
    element.hidden = false;
}

function clearPurchaseMessage() {

    document.getElementById(
        'purchaseModalMessage'
    ).hidden = true;
}


// 3. Formatting

function formatWalletPrice(value) {

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return 'Unavailable';
    }

    return new Intl.NumberFormat('en-EG', {
        style: 'currency',
        currency: 'EGP',
        minimumFractionDigits: 2
    }).format(amount);
}

function formatWalletDate(value) {

    if (!value) {
        return '—';
    }

    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {
        return 'Unavailable';
    }

    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
    }).format(date);
}

function walletStatusBadge(status) {

    const allowed = [
        'approved',
        'pending',
        'rejected',
        'active',
        'expired',
        'depleted'
    ];

    const safeStatus = allowed.includes(status)
        ? status
        : 'unknown';

    return `
        <span class="booking-status wallet-status-${safeStatus}">
            ${esc(customerLabel(safeStatus))}
        </span>
    `;
}

function walletEmptyState(message) {

    return `
        <div class="col-12">
            <div class="dashboard-card text-center py-5">
                <p class="dashboard-muted mb-0">
                    ${esc(message)}
                </p>
            </div>
        </div>
    `;
}


// 4. Retrieve wallet

async function loadWallet() {

    const result = await customerRequest('/api/wallet');

    if (
        !Array.isArray(result.data) ||
        !Number.isFinite(Number(result.availableCredits)) ||
        !Number.isFinite(Number(result.activePacks))
    ) {
        throw new Error('Invalid wallet response.');
    }

    walletState.wallet = result;
}


// 5. Retrieve available packages

async function loadWalletPackages() {

    const result = await customerRequest('/api/packs');

    if (!Array.isArray(result.data)) {
        throw new Error('Invalid package response.');
    }

    walletState.packages = result.data;
}


// 6. Retrieve purchase history

async function loadWalletPurchases() {

    const result = await customerRequest(
        '/api/wallet/purchases'
    );

    if (!Array.isArray(result.data)) {
        throw new Error('Invalid purchase history.');
    }

    walletState.purchases = result.data;
}


// 7. Retrieve credit transactions

async function loadWalletTransactions() {

    const result = await customerRequest(
        '/api/wallet/transactions'
    );

    if (!Array.isArray(result.data)) {
        throw new Error('Invalid transaction history.');
    }

    walletState.transactions = result.data;
}


// 8. Render wallet overview

function renderWalletOverview() {

    const wallet = walletState.wallet;

    setWalletText(
        'walletAvailableCredits',
        wallet?.availableCredits ?? '—'
    );

    setWalletText(
        'walletActivePacks',
        wallet?.activePacks ?? '—'
    );

    const pending = walletState.purchases?.filter(
        purchase => purchase.status === 'pending'
    );

    setWalletText(
        'walletPendingCount',
        pending?.length ?? '—'
    );

    const activePacks = wallet?.data.filter(pack =>
        !Number(pack.isExpired) &&
        Number(pack.availableCredits) > 0 &&
        pack.expiresOn
    ) || [];

    const expiryDates = activePacks
        .map(pack => pack.expiresOn)
        .sort();

    setWalletText(
        'walletNextExpiry',
        !wallet
            ? 'Unavailable'
            : expiryDates.length
                ? formatWalletDate(expiryDates[0])
                : 'No active packs'
    );
}


// 9. Determine owned package status

function getOwnedPackStatus(pack) {

    if (Number(pack.isExpired)) {
        return 'expired';
    }

    if (Number(pack.availableCredits) <= 0) {
        return 'depleted';
    }

    return 'active';
}


// 10. Create owned package card

function createOwnedPackCard(pack) {

    const column = document.createElement('div');

    column.className = 'col-12 col-md-6 col-xl-4';

    const total = Number(pack.totalCredits);
    const remaining = Number(pack.remainingCredits);

    const percentage = total > 0
        ? Math.min(100, Math.max(0, remaining / total * 100))
        : 0;

    column.innerHTML = `

        <article class="wallet-pack-card">

            <div class="d-flex justify-content-between
                        align-items-center gap-2 mb-3">

                <span class="booking-reference">
                    Pack #${esc(pack.id)}
                </span>

                ${walletStatusBadge(getOwnedPackStatus(pack))}

            </div>

            <h3 class="wallet-pack-title">
                ${esc(pack.packName)}
            </h3>

            <div class="wallet-pack-balance">
                ${esc(pack.availableCredits)}
            </div>

            <p class="dashboard-muted">
                Available credits
            </p>

            <div class="wallet-credit-track"
                 role="progressbar"
                 aria-label="Remaining package credit proportion"
                 aria-valuemin="0"
                 aria-valuemax="100"
                 aria-valuenow="${Math.round(percentage)}">

                <div class="wallet-credit-fill"></div>

            </div>

            <p class="dashboard-muted">
                ${esc(pack.remainingCredits)} remaining /
                ${esc(pack.totalCredits)} originally purchased
            </p>

            <div class="wallet-pack-details">

                <div>
                    <span>Purchase Price</span>
                    <strong>
                        ${esc(formatWalletPrice(pack.purchasePrice))}
                    </strong>
                </div>

                <div>
                    <span>Validity</span>
                    <strong>
                        ${esc(pack.validityDays)} days
                    </strong>
                </div>

                <div>
                    <span>Activated</span>
                    <strong>
                        ${esc(pack.activatedAt
                            ? formatDateTime(pack.activatedAt)
                            : '—')}
                    </strong>
                </div>

                <div>
                    <span>Expires On</span>
                    <strong>
                        ${esc(formatWalletDate(pack.expiresOn))}
                    </strong>
                </div>

            </div>

        </article>
    `;

    column.querySelector('.wallet-credit-fill').style.width =
        `${percentage}%`;

    return column;
}


// 11. Render owned packages

function renderOwnedPacks() {

    const container = document.getElementById(
        'ownedPacksContainer'
    );

    container.replaceChildren();

    if (!walletState.wallet) {

        container.innerHTML = walletEmptyState(
            'Your credit packs are temporarily unavailable.'
        );

        return;
    }

    const packs = walletState.wallet.data;

    if (packs.length === 0) {

        container.innerHTML = walletEmptyState(
            'You do not have any approved class packs yet.'
        );

        return;
    }

    packs.forEach(pack => {

        container.appendChild(createOwnedPackCard(pack));

    });
}


// 12. Check for pending purchase

function hasPendingPurchase(packId) {

    return walletState.purchases?.some(purchase =>

        Number(purchase.packId) === Number(packId) &&
        purchase.status === 'pending'

    ) || false;
}


// 13. Create available package card

function createAvailablePackCard(pack) {

    const column = document.createElement('div');

    column.className = 'col-12 col-md-6 col-xl-4';

    const featured = Number(pack.credits) === 10;

    const pending = hasPendingPurchase(pack.id);

    column.innerHTML = `

        <article class="wallet-offer-card
                        ${featured ? 'featured' : ''}">

            <p class="section-label">
                ${featured ? 'Build Your Routine' : 'Your Wellness Journey'}
            </p>

            <h3 class="wallet-pack-title">
                ${esc(pack.name)}
            </h3>

            <div class="wallet-offer-credits">
                ${esc(pack.credits)}
            </div>

            <span class="dashboard-muted">
                Class Credits
            </span>

            <div class="wallet-offer-price">
                ${esc(formatWalletPrice(pack.price))}
            </div>

            <p class="wallet-offer-description">
                ${esc(pack.description)}
            </p>

            <div class="wallet-pack-details">

                <div>
                    <span>Validity</span>
                    <strong>
                        ${esc(pack.validityDays)} days
                    </strong>
                </div>

                <div>
                    <span>Activation</span>
                    <strong>After approval</strong>
                </div>

            </div>

            <button type="button"
                    class="btn btn-rose purchase-pack-button">

                Request Purchase

            </button>

        </article>
    `;

    const button = column.querySelector(
        '.purchase-pack-button'
    );

    if (!walletState.purchases) {

        button.disabled = true;
        button.textContent = 'Purchase Status Unavailable';

    } else if (pending) {

        button.disabled = true;
        button.textContent = 'Request Pending';

    } else {

        button.addEventListener('click', () => {

            openPurchaseModal(pack.id);

        });
    }

    return column;
}


// 14. Render available packages

function renderAvailablePacks() {

    const container = document.getElementById(
        'availablePacksContainer'
    );

    container.replaceChildren();

    if (!walletState.packages) {

        container.innerHTML = walletEmptyState(
            'Available packages could not be retrieved.'
        );

        return;
    }

    if (walletState.packages.length === 0) {

        container.innerHTML = walletEmptyState(
            'No packages are currently available.'
        );

        return;
    }

    walletState.packages.forEach(pack => {

        container.appendChild(
            createAvailablePackCard(pack)
        );

    });
}


// 15. Render purchase history

function renderPurchaseHistory() {

    const body = document.getElementById(
        'purchaseHistoryBody'
    );

    body.replaceChildren();

    if (!walletState.purchases) {

        body.innerHTML = `
            <tr>
                <td colspan="6">
                    Purchase history unavailable.
                </td>
            </tr>
        `;

        setWalletText('purchaseResultCount', 'Unavailable');

        return;
    }

    const status = document.getElementById(
        'purchaseStatusFilter'
    ).value;

    const purchases = walletState.purchases.filter(
        purchase => !status || purchase.status === status
    );

    setWalletText(
        'purchaseResultCount',
        `Showing ${purchases.length} of
         ${walletState.purchases.length} records`
    );

    if (purchases.length === 0) {

        body.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4">
                    No matching purchase requests.
                </td>
            </tr>
        `;

        return;
    }

    purchases.forEach(purchase => {

        const row = document.createElement('tr');

        row.innerHTML = `

            <td>#${esc(purchase.id)}</td>

            <td>
                <strong>${esc(purchase.packName)}</strong>
                <br>
                <small>
                    ${esc(purchase.totalCredits)} credits
                </small>
            </td>

            <td>
                ${esc(formatWalletPrice(purchase.purchasePrice))}
            </td>

            <td>
                ${esc(formatDateTime(purchase.requestedAt))}
            </td>

            <td>
                ${esc(formatWalletDate(purchase.expiresOn))}
            </td>

            <td>
                ${walletStatusBadge(purchase.status)}
            </td>

        `;

        body.appendChild(row);

    });
}


// 16. Render transaction history

function renderTransactionHistory() {

    const body = document.getElementById(
        'transactionHistoryBody'
    );

    body.replaceChildren();

    if (!walletState.transactions) {

        body.innerHTML = `
            <tr>
                <td colspan="7">
                    Transaction history unavailable.
                </td>
            </tr>
        `;

        setWalletText(
            'transactionResultCount',
            'Unavailable'
        );

        return;
    }

    const type = document.getElementById(
        'transactionTypeFilter'
    ).value;

    const transactions = walletState.transactions.filter(
        transaction =>
            !type || transaction.transactionType === type
    );

    setWalletText(
        'transactionResultCount',
        `Showing ${transactions.length} of
         ${walletState.transactions.length} records`
    );

    if (transactions.length === 0) {

        body.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-4">
                    No matching credit transactions.
                </td>
            </tr>
        `;

        return;
    }

    transactions.forEach(transaction => {

        const row = document.createElement('tr');

        const amount = Number(transaction.amount);

        const amountClass = amount > 0
            ? 'wallet-credit-positive'
            : 'wallet-credit-negative';

        const amountLabel = amount > 0
            ? `+${amount}`
            : String(amount);

        row.innerHTML = `

            <td>
                ${esc(formatDateTime(transaction.createdAt))}
            </td>

            <td>
                ${esc(transaction.packName)}
                <br>
                <small>
                    Pack #${esc(transaction.userPackId)}
                </small>
            </td>

            <td>
                ${esc(customerLabel(transaction.transactionType))}
            </td>

            <td class="wallet-transaction-description">
                ${esc(transaction.description)}
            </td>

            <td>
                ${transaction.bookingId
                    ? `#${esc(transaction.bookingId)}`
                    : '—'}
            </td>

            <td class="${amountClass}">
                ${esc(amountLabel)}
            </td>

            <td>
                ${esc(transaction.balanceAfter)}
            </td>

        `;

        body.appendChild(row);

    });
}


// 17. Refresh wallet information

async function refreshWalletData() {

    if (walletState.loading) {
        return false;
    }

    walletState.loading = true;

    const button = document.getElementById(
        'refreshWalletButton'
    );

    button.disabled = true;
    button.textContent = 'Refreshing...';

    try {

        const results = await Promise.allSettled([

            loadWallet(),
            loadWalletPackages(),
            loadWalletPurchases(),
            loadWalletTransactions(),
            loadNotificationBadge()

        ]);

        const keys = [
            'wallet',
            'packages',
            'purchases',
            'transactions'
        ];

        keys.forEach((key, index) => {

            if (results[index].status === 'rejected') {

                walletState[key] = null;

            }

        });

        renderWalletOverview();
        renderOwnedPacks();
        renderAvailablePacks();
        renderPurchaseHistory();
        renderTransactionHistory();

        return results.every(
            result => result.status === 'fulfilled'
        );

    } finally {

        walletState.loading = false;

        button.disabled = walletState.submitting;
        button.textContent = 'Refresh Wallet';

    }
}


// 18. Render purchase confirmation

function renderPurchaseDetails(pack) {

    document.getElementById(
        'purchasePackDetails'
    ).innerHTML = `

        <h3 class="wallet-pack-title">
            ${esc(pack.name)}
        </h3>

        <p>
            ${esc(pack.description)}
        </p>

        <div class="wallet-pack-details">

            <div>
                <span>Class Credits</span>
                <strong>${esc(pack.credits)}</strong>
            </div>

            <div>
                <span>Package Price</span>
                <strong>
                    ${esc(formatWalletPrice(pack.price))}
                </strong>
            </div>

            <div>
                <span>Validity</span>
                <strong>
                    ${esc(pack.validityDays)} days
                </strong>
            </div>

            <div>
                <span>Activation</span>
                <strong>After approval</strong>
            </div>

        </div>
    `;
}


// 19. Update confirmation button

function updatePurchaseConfirmation() {

    const agreement = document.getElementById(
        'purchaseAgreement'
    );

    document.getElementById(
        'confirmPurchaseButton'
    ).disabled =

        walletState.submitting ||

        !walletState.selectedPack ||

        !agreement.checked ||

        !walletState.purchases ||

        hasPendingPurchase(walletState.selectedPack?.id);
}


// 20. Open purchase modal

function openPurchaseModal(packId) {

    if (walletState.submitting || walletState.loading) {
        return;
    }

    const pack = walletState.packages?.find(
        item => Number(item.id) === Number(packId)
    );

    if (!pack || !walletState.purchases) {

        showWalletMessage(
            'Package information is unavailable.'
        );

        return;
    }

    if (hasPendingPurchase(packId)) {

        showWalletMessage(
            'You already have a pending request for this package.',
            'warning'
        );

        return;
    }

    walletState.selectedPack = pack;

    document.getElementById(
        'purchaseAgreement'
    ).checked = false;

    clearPurchaseMessage();

    renderPurchaseDetails(pack);

    updatePurchaseConfirmation();

    bootstrap.Modal.getOrCreateInstance(

        document.getElementById('purchaseModal')

    ).show();
}


// 21. Manage purchase submission state

function setPurchaseSubmitting(submitting) {

    walletState.submitting = submitting;

    const modal = document.getElementById(
        'purchaseModal'
    );

    modal.querySelectorAll(
        '[data-bs-dismiss="modal"]'
    ).forEach(button => {

        button.disabled = submitting;

    });

    document.getElementById(
        'purchaseAgreement'
    ).disabled = submitting;

    document.getElementById(
        'confirmPurchaseButton'
    ).textContent = submitting
        ? 'Submitting...'
        : 'Submit Purchase Request';

    document.getElementById(
        'refreshWalletButton'
    ).disabled = submitting || walletState.loading;

    updatePurchaseConfirmation();
}


// 22. Submit purchase request

async function submitWalletPurchase() {

    if (
        walletState.submitting ||
        walletState.loading ||
        !walletState.selectedPack
    ) {
        return;
    }

    const pack = walletState.selectedPack;

    const agreement = document.getElementById(
        'purchaseAgreement'
    );

    if (!agreement.checked) {

        showPurchaseMessage(
            'Please acknowledge the purchase conditions.'
        );

        return;
    }

    if (
        !walletState.purchases ||
        hasPendingPurchase(pack.id)
    ) {

        showPurchaseMessage(
            'A purchase request is already pending or its status is unavailable.'
        );

        return;
    }

    clearPurchaseMessage();

    setPurchaseSubmitting(true);

    let requestSent = false;
    let success = false;

    try {

        // Recheck the current package details.

        await loadWalletPackages();
        await loadWalletPurchases();

        const latestPack = walletState.packages.find(
            item => Number(item.id) === Number(pack.id)
        );

        if (!latestPack || hasPendingPurchase(pack.id)) {

            walletState.selectedPack = null;

            showPurchaseMessage(
                'This package is unavailable or already has a pending request.'
            );

            renderAvailablePacks();
            renderPurchaseHistory();
            renderWalletOverview();

            return;
        }

        if (
            Number(latestPack.price) !== Number(pack.price) ||
            Number(latestPack.credits) !== Number(pack.credits) ||
            Number(latestPack.validityDays) !==
                Number(pack.validityDays) ||
            latestPack.name !== pack.name ||
            latestPack.description !== pack.description
        ) {

            walletState.selectedPack = latestPack;

            agreement.checked = false;

            renderPurchaseDetails(latestPack);

            showPurchaseMessage(
                'Package details have changed. Please review them again.',
                'warning'
            );

            return;
        }

        // Send only the package ID to the backend.

        requestSent = true;

        const result = await apiRequest(

            '/api/wallet/purchase',

            'POST',

            { packId: Number(pack.id) }

        );

        if (result.status === 401) {

            window.location.href = 'login.html';

            return;
        }

        if (!result.ok) {

            showPurchaseMessage(

                result.data.message ||
                'Unable to submit purchase request.'

            );

            if (
                result.status === 409 ||
                result.status === 404 ||
                result.status >= 500
            ) {

                walletState.selectedPack = null;

                await refreshWalletData();

            }

            return;
        }

        success = true;

        walletState.selectedPack = null;

        const refreshed = await refreshWalletData();

        showWalletMessage(

            refreshed

                ? 'Purchase request submitted successfully. Your credits will become available after administrator approval.'

                : 'Purchase request submitted successfully. Please refresh your wallet to update all information.',

            refreshed ? 'success' : 'warning'

        );

    } catch (error) {

        if (requestSent) {

            walletState.selectedPack = null;

            showPurchaseMessage(
                'The purchase result could not be verified. Refresh your wallet before submitting another request.',
                'warning'
            );

            await refreshWalletData();

        } else {

            showPurchaseMessage(
                'Unable to verify the current package details. Please try again.'
            );

        }

    } finally {

        setPurchaseSubmitting(false);

        if (success) {

            bootstrap.Modal.getOrCreateInstance(

                document.getElementById('purchaseModal')

            ).hide();

        }
    }
}


// 23. Initialize page actions

function initializeWalletActions() {

    document.getElementById(
        'purchaseStatusFilter'
    ).addEventListener(
        'change',
        renderPurchaseHistory
    );

    document.getElementById(
        'transactionTypeFilter'
    ).addEventListener(
        'change',
        renderTransactionHistory
    );

    document.getElementById(
        'purchaseAgreement'
    ).addEventListener(
        'change',
        updatePurchaseConfirmation
    );

    document.getElementById(
        'confirmPurchaseButton'
    ).addEventListener(
        'click',
        submitWalletPurchase
    );

    document.getElementById(
        'refreshWalletButton'
    ).addEventListener('click', async () => {

        if (walletState.submitting) {
            return;
        }

        try {

            const refreshed = await refreshWalletData();

            showWalletMessage(

                refreshed
                    ? 'Your wallet is up to date.'
                    : 'Some wallet information is unavailable.',

                refreshed ? 'success' : 'warning'

            );

        } catch (error) {

            showWalletMessage('Unable to refresh wallet.');

        }

    });

    const modal = document.getElementById(
        'purchaseModal'
    );

    modal.addEventListener('hide.bs.modal', event => {

        if (walletState.submitting) {

            event.preventDefault();

        }

    });

    modal.addEventListener('hidden.bs.modal', () => {

        walletState.selectedPack = null;

        clearPurchaseMessage();

        updatePurchaseConfirmation();

    });
}


// 24. Initialize protected wallet page

async function initializeWallet() {

    const portal = document.getElementById(
        'customerPortal'
    );

    const message = document.getElementById(
        'portalMessage'
    );

    try {

        const user = await initializeCustomerPortal(
            'wallet'
        );

        if (!user) {
            return;
        }

        walletState.user = user;

        initializeWalletActions();

        portal.hidden = false;
        message.hidden = true;

        const loaded = await refreshWalletData();

        if (!loaded) {

            showWalletMessage(
                'Some wallet information could not be loaded.',
                'warning'
            );

        }

    } catch (error) {

        portal.hidden = true;
        message.hidden = false;

        message.className =
            'container py-4 alert alert-danger';

        message.textContent =
            error.message || 'Unable to load your wallet.';

    }
}


// 25. Page initialization

document.addEventListener(
    'DOMContentLoaded',
    initializeWallet
);