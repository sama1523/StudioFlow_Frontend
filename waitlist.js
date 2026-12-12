// ========================================
// StudioFlow Customer Waitlist Management
// ========================================


// 1. Page state

const waitlistState = {
    user: null,
    entries: [],
    policy: null,
    credits: null,
    selectedEntry: null,
    submitting: false,
    loading: false,
    entriesLoaded: false
};


// 2. Shared display helpers

function setWaitlistText(id, value) {
    document.getElementById(id).textContent = value;
}

function showWaitlistMessage(message, type = 'danger') {
    const element = document.getElementById('waitlistMessage');

    element.className = `alert alert-${type} mt-4`;
    element.textContent = message;
    element.hidden = false;
}

function clearWaitlistMessage() {
    document.getElementById('waitlistMessage').hidden = true;
}

function showLeaveMessage(message, type = 'danger') {
    const element = document.getElementById('leaveWaitlistMessage');

    element.className = `alert alert-${type}`;
    element.textContent = message;
    element.hidden = false;
}


// 3. Session image selection

function getWaitlistImage(entry) {

    const name = entry.className || '';

    if (/reformer/i.test(name)) {
        return 'assets/images/reformer pilates.jpeg';
    }

    if (/pilates/i.test(name)) {
        return 'assets/images/mat pilates.jpeg';
    }

    if (/yoga/i.test(name)) {
        return 'assets/images/yoga.jpeg';
    }

    return 'assets/images/placeholder.jpeg';
}

function applyWaitlistImage(container, entry) {

    const image = container.querySelector('img');

    image.src = getWaitlistImage(entry);
    image.alt = `${entry.className} session`;

    image.addEventListener('error', () => {
        image.src = 'assets/images/placeholder.jpeg';
    }, { once: true });
}


// 4. Status indicators

function getWaitlistStatus(status) {

    const statuses = {
        waiting: 'Waiting',
        promoted: 'Promoted',
        skipped: 'Skipped',
        left: 'Left',
        cancelled: 'Cancelled'
    };

    if (!Object.hasOwn(statuses, status)) {
        return {
            label: 'Unknown',
            className: 'booking-status-neutral'
        };
    }

    return {
        label: statuses[status],
        className: `waitlist-status-${status}`
    };
}


// 5. Retrieve authenticated customer's waitlist

async function loadWaitlistEntries() {

    const result = await customerRequest('/api/waitlist');

    if (!Array.isArray(result.data)) {
        throw new Error('Invalid waitlist response.');
    }

    waitlistState.entries = result.data;
    waitlistState.entriesLoaded = true;
}


// 6. Retrieve wallet balance

async function loadWaitlistWallet() {

    const result = await customerRequest('/api/wallet');

    const credits = Number(result.availableCredits);

    if (!Number.isFinite(credits) || credits < 0) {
        throw new Error('Invalid wallet balance.');
    }

    waitlistState.credits = credits;
}


// 7. Retrieve promotion policy

async function loadWaitlistPolicy() {

    const result = await customerRequest('/api/policies');

    const policy = result.data;

    if (
        !policy ||
        policy.promotionCutoffHours == null ||
        !Number.isFinite(Number(policy.promotionCutoffHours)) ||
        Number(policy.promotionCutoffHours) < 0
    ) {
        throw new Error('Waitlist policy unavailable.');
    }

    waitlistState.policy = policy;
}


// 8. Separate active and historical entries

function getActiveWaitlist() {

    return waitlistState.entries
        .filter(entry => entry.status === 'waiting')
        .sort((a, b) =>
            new Date(a.startTime) - new Date(b.startTime)
        );
}

function getWaitlistHistory() {

    return waitlistState.entries.filter(
        entry => entry.status !== 'waiting'
    );
}


// 9. Calculate automatic promotion cutoff

function getPromotionInformation(entry) {

    if (!waitlistState.policy) {
        return 'Promotion policy unavailable.';
    }

    const startTime = new Date(entry.startTime).getTime();

    const cutoffHours = Number(
        waitlistState.policy.promotionCutoffHours
    );

    const cutoff = new Date(
        startTime - cutoffHours * 60 * 60 * 1000
    );

    if (Number.isNaN(cutoff.getTime())) {
        return 'Promotion deadline unavailable.';
    }

    if (cutoff.getTime() <= Date.now()) {
        return 'The automatic promotion window has closed.';
    }

    return `Automatic promotion closes on ${formatDateTime(cutoff)}.`;
}


// 10. Render waitlist statistics

function renderWaitlistOverview() {

    const promoted = waitlistState.entries.filter(
        entry => entry.status === 'promoted'
    );

    const closed = waitlistState.entries.filter(
        entry => ['left', 'skipped', 'cancelled']
            .includes(entry.status)
    );

    setWaitlistText(
        'waitingCount',
        waitlistState.entriesLoaded
            ? getActiveWaitlist().length : '—'
    );

    setWaitlistText(
        'promotedCount',
        waitlistState.entriesLoaded ? promoted.length : '—'
    );

    setWaitlistText(
        'closedCount',
        waitlistState.entriesLoaded ? closed.length : '—'
    );

    setWaitlistText(
        'waitlistCredits',
        waitlistState.credits ?? 'Unavailable'
    );
}


// 11. Create active waitlist card

function createActiveWaitlistCard(entry) {

    const column = document.createElement('div');
    column.className = 'col-12 col-xl-6';

    const position = Number(entry.position);

    const positionLabel =
        Number.isInteger(position) && position > 0
            ? `#${position}`
            : '—';

    column.innerHTML = `

        <article class="waitlist-card">

            <img class="waitlist-card-image" alt="Studio session">

            <div class="waitlist-card-content">

                <span class="booking-reference">
                    Waitlist #${esc(entry.id)}
                </span>

                <h3 class="booking-card-title">
                    ${esc(entry.className)}
                </h3>

                <p class="dashboard-muted">
                    With ${esc(entry.instructorName)}
                </p>

                <span class="booking-status waitlist-status-waiting">
                    Waiting
                </span>

                <div class="waitlist-position-panel">

                    <strong class="waitlist-position-number">
                        ${esc(positionLabel)}
                    </strong>

                    <div>

                        <strong>Your Queue Position</strong>

                        <div class="waitlist-position-description">
                            Your position is private and may change
                            when other entries are processed.
                        </div>

                    </div>

                </div>

                <div class="booking-information-grid">

                    <div class="booking-information-item">
                        <span>Session Starts</span>
                        <strong>
                            ${esc(formatDateTime(entry.startTime))}
                        </strong>
                    </div>

                    <div class="booking-information-item">
                        <span>Session Ends</span>
                        <strong>
                            ${esc(formatDateTime(entry.endTime))}
                        </strong>
                    </div>

                    <div class="booking-information-item">
                        <span>Joined Waitlist</span>
                        <strong>
                            ${esc(formatDateTime(entry.joinedAt))}
                        </strong>
                    </div>

                    <div class="booking-information-item">
                        <span>Joining Cost</span>
                        <strong>0 credits</strong>
                    </div>

                </div>

                <div class="waitlist-policy-note">
                    ${esc(getPromotionInformation(entry))}
                </div>

            </div>

            <div class="booking-card-actions">

                <a href="wallet.html" class="btn btn-outline-rose">
                    Manage Credits
                </a>

                <button type="button"
                        class="btn btn-cancel-booking">
                    Leave Waitlist
                </button>

            </div>

        </article>
    `;

    applyWaitlistImage(column, entry);

    const button = column.querySelector('.btn-cancel-booking');

    button.addEventListener('click', () => {
        openLeaveWaitlistModal(entry.id);
    });

    return column;
}


// 12. Render active entries

function renderActiveWaitlist() {

    const container = document.getElementById(
        'activeWaitlistContainer'
    );

    container.replaceChildren();

    if (!waitlistState.entriesLoaded) {
        container.textContent = 'Waitlist information unavailable.';
        return;
    }

    const entries = getActiveWaitlist();

    if (entries.length === 0) {

        container.innerHTML = `

            <div class="col-12">

                <div class="dashboard-card text-center py-5">

                    <h3 class="dashboard-heading">
                        No active waitlist entries.
                    </h3>

                    <p class="dashboard-muted">
                        Explore available sessions or join a
                        waitlist when a class is fully booked.
                    </p>

                    <a href="schedule.html" class="btn btn-rose">
                        Explore Sessions
                    </a>

                </div>

            </div>
        `;

        return;
    }

    entries.forEach(entry => {
        container.appendChild(createActiveWaitlistCard(entry));
    });
}


// 13. Create historical waitlist record

function createWaitlistHistoryItem(entry) {

    const article = document.createElement('article');

    article.className = 'booking-history-item';

    const status = getWaitlistStatus(entry.status);

    article.innerHTML = `

        <img class="booking-history-image" alt="Studio session">

        <div class="booking-history-main">

            <span class="booking-history-reference">
                Waitlist #${esc(entry.id)}
            </span>

            <h3 class="booking-history-title">
                ${esc(entry.className)}
            </h3>

            <p class="booking-history-meta">
                With ${esc(entry.instructorName)}
            </p>

            <p class="booking-history-meta">
                ${esc(formatDateTime(entry.startTime))}
            </p>

            ${entry.statusReason ? `
                <div class="booking-history-reason">
                    <strong>Outcome:</strong>
                    ${esc(entry.statusReason)}
                </div>
            ` : ''}

            ${entry.processedAt ? `
                <p class="booking-history-meta mt-2">
                    Processed:
                    ${esc(formatDateTime(entry.processedAt))}
                </p>
            ` : ''}

        </div>

        <div class="booking-history-side">

            <span class="booking-status ${status.className}">
                ${esc(status.label)}
            </span>

            ${entry.status === 'promoted' &&
              entry.promotedBookingId ? `

                <span class="booking-history-reference">
                    Booking #${esc(entry.promotedBookingId)}
                </span>

                <a href="bookings.html"
                   class="btn btn-outline-rose btn-sm">
                    My Bookings
                </a>

            ` : ''}

        </div>
    `;

    applyWaitlistImage(article, entry);

    return article;
}


// 14. Filter and render waitlist history

function renderWaitlistHistory() {

    const container = document.getElementById(
        'waitlistHistoryContainer'
    );

    container.replaceChildren();

    if (!waitlistState.entriesLoaded) {

        container.textContent = 'Waitlist history unavailable.';

        setWaitlistText('waitlistHistoryCount', 'Unavailable');

        return;
    }

    const status = document.getElementById(
        'waitlistStatusFilter'
    ).value;

    const history = getWaitlistHistory();

    const filtered = history.filter(
        entry => !status || entry.status === status
    );

    setWaitlistText(
        'waitlistHistoryCount',
        `Showing ${filtered.length} of ${history.length} records`
    );

    if (filtered.length === 0) {

        container.innerHTML = `

            <div class="dashboard-card text-center py-5">

                <h3 class="dashboard-heading">
                    No matching waitlist records.
                </h3>

                <p class="dashboard-muted mb-0">
                    Your previous waitlist outcomes will appear here.
                </p>

            </div>
        `;

        return;
    }

    filtered.forEach(entry => {
        container.appendChild(createWaitlistHistoryItem(entry));
    });
}


// 15. Display current waitlist rules

function renderWaitlistPolicy() {

    const container = document.getElementById(
        'waitlistPolicyContainer'
    );

    if (!waitlistState.policy) {
        container.textContent = 'Policy information unavailable.';
        return;
    }

    container.innerHTML = `

        <div class="waitlist-policy-note mt-3">

            <p>
                <strong>Private Queue:</strong>
                Only your own position is displayed.
            </p>

            <p>
                <strong>Automatic Promotion:</strong>
                Eligible customers are considered in queue order
                when a reservation becomes available.
            </p>

            <p>
                <strong>Credit Requirements:</strong>
                Joining is free. Sufficient valid credits are
                required when a booking is created through promotion.
            </p>

            <p>
                <strong>Promotion Cutoff:</strong>
                Automatic promotion closes
                ${esc(waitlistState.policy.promotionCutoffHours)}
                hours before the session starts.
            </p>

            <p>
                <strong>Notifications:</strong>
                Check your notifications for promotion
                and other waitlist outcomes.
            </p>

        </div>
    `;
}


// 16. Refresh all page information

async function refreshWaitlistData() {

    if (waitlistState.loading) {
        return false;
    }

    waitlistState.loading = true;

    const button = document.getElementById(
        'refreshWaitlistButton'
    );

    button.disabled = true;
    button.textContent = 'Refreshing...';

    try {

        const results = await Promise.allSettled([
            loadWaitlistEntries(),
            loadWaitlistWallet(),
            loadWaitlistPolicy(),
            loadNotificationBadge()
        ]);

        if (results[0].status === 'rejected') {
            waitlistState.entries = [];
            waitlistState.entriesLoaded = false;
        }

        if (results[1].status === 'rejected') {
            waitlistState.credits = null;
        }

        if (results[2].status === 'rejected') {
            waitlistState.policy = null;
        }

        renderWaitlistOverview();
        renderActiveWaitlist();
        renderWaitlistHistory();
        renderWaitlistPolicy();

        return results.every(
            result => result.status === 'fulfilled'
        );

    } finally {

        waitlistState.loading = false;

        button.disabled = waitlistState.submitting;
        button.textContent = 'Refresh Position';
    }
}


// 17. Open leave confirmation modal

function openLeaveWaitlistModal(id) {

    if (waitlistState.submitting || waitlistState.loading) {
        return;
    }

    const entry = waitlistState.entries.find(
        item => Number(item.id) === Number(id) &&
                item.status === 'waiting'
    );

    if (!entry) {
        showWaitlistMessage('This entry is no longer active.');
        return;
    }

    waitlistState.selectedEntry = entry;

    document.getElementById('leaveWaitlistMessage').hidden = true;

    document.getElementById('confirmLeaveWaitlist').disabled = false;

    document.getElementById('leaveWaitlistDetails').innerHTML = `

        <h3 class="booking-card-title">
            ${esc(entry.className)}
        </h3>

        <p>With ${esc(entry.instructorName)}</p>

        <p>${esc(formatDateTime(entry.startTime))}</p>

        <p class="mb-0">
            Waitlist reference: #${esc(entry.id)}
        </p>
    `;

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById('leaveWaitlistModal')
    ).show();
}


// 18. Manage submission state

function setLeaveSubmitting(submitting) {

    waitlistState.submitting = submitting;

    const modal = document.getElementById('leaveWaitlistModal');

    modal.querySelectorAll('[data-bs-dismiss="modal"]')
        .forEach(button => {
            button.disabled = submitting;
        });

    const button = document.getElementById('confirmLeaveWaitlist');

    button.disabled = submitting || !waitlistState.selectedEntry;

    button.textContent = submitting
        ? 'Leaving...'
        : 'Leave Waitlist';

    document.getElementById('refreshWaitlistButton').disabled =
        submitting || waitlistState.loading;
}


// 19. Submit leave request

async function submitLeaveWaitlist() {

    if (
        waitlistState.submitting ||
        !waitlistState.selectedEntry
    ) {
        return;
    }

    const entry = waitlistState.selectedEntry;

    setLeaveSubmitting(true);

    let success = false;

    try {

        const result = await apiRequest(
            `/api/waitlist/${entry.id}/leave`,
            'PATCH'
        );

        if (result.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        if (!result.ok) {

            showLeaveMessage(
                result.data.message ||
                'Unable to leave the waitlist.'
            );

            if (
                result.status === 404 ||
                result.status === 409 ||
                result.status >= 500
            ) {
                waitlistState.selectedEntry = null;
                await refreshWaitlistData();
            }

            return;
        }

        success = true;

        waitlistState.selectedEntry = null;

        const refreshed = await refreshWaitlistData();

        showWaitlistMessage(
            refreshed
                ? 'You have successfully left the waitlist.'
                : 'Waitlist left successfully. Please refresh to update all information.',
            refreshed ? 'success' : 'warning'
        );

    } catch (error) {

        waitlistState.selectedEntry = null;

        showLeaveMessage(
            'The result could not be verified. Refresh your waitlist before trying again.',
            'warning'
        );

        await refreshWaitlistData();

    } finally {

        setLeaveSubmitting(false);

        if (success) {

            bootstrap.Modal.getOrCreateInstance(
                document.getElementById('leaveWaitlistModal')
            ).hide();
        }
    }
}


// 20. Initialize page actions

function initializeWaitlistActions() {

    document.getElementById('waitlistStatusFilter')
        .addEventListener('change', renderWaitlistHistory);

    document.getElementById('refreshWaitlistButton')
        .addEventListener('click', async () => {

            if (waitlistState.submitting) {
                return;
            }

            clearWaitlistMessage();

            try {

                const refreshed = await refreshWaitlistData();

                showWaitlistMessage(
                    refreshed
                        ? 'Your waitlist information is up to date.'
                        : 'Some information could not be refreshed.',
                    refreshed ? 'success' : 'warning'
                );

            } catch (error) {

                showWaitlistMessage('Unable to refresh waitlist.');
            }
        });

    document.getElementById('confirmLeaveWaitlist')
        .addEventListener('click', submitLeaveWaitlist);

    const modal = document.getElementById('leaveWaitlistModal');

    modal.addEventListener('hide.bs.modal', event => {

        if (waitlistState.submitting) {
            event.preventDefault();
        }
    });

    modal.addEventListener('hidden.bs.modal', () => {
        waitlistState.selectedEntry = null;
    });
}


// 21. Initialize protected customer page

async function initializeWaitlist() {

    const portal = document.getElementById('customerPortal');
    const message = document.getElementById('portalMessage');

    try {

        const user = await initializeCustomerPortal('waitlist');

        if (!user) {
            return;
        }

        waitlistState.user = user;

        initializeWaitlistActions();

        portal.hidden = false;
        message.hidden = true;

        const loaded = await refreshWaitlistData();

        if (!loaded) {

            showWaitlistMessage(
                'Some waitlist information is temporarily unavailable.',
                'warning'
            );
        }

    } catch (error) {

        portal.hidden = true;
        message.hidden = false;

        message.className = 'container py-4 alert alert-danger';

        message.textContent =
            error.message || 'Unable to load your waitlist.';
    }
}


// 22. Page initialization

document.addEventListener(
    'DOMContentLoaded',
    initializeWaitlist
);