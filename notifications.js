// ========================================
// StudioFlow Customer Notifications
// ========================================


// 1. Notification state

const notificationState = {
    user: null,
    records: [],
    unreadOnly: false,
    page: 1,
    limit: 10,
    total: null,
    unreadCount: null,
    pagination: null,
    loading: false,
    submitting: false,
    loaded: false
};


// 2. Display helpers

function setNotificationText(id, value) {

    document.getElementById(id).textContent = value;
}

function showNotificationMessage(message, type = 'danger') {

    const element = document.getElementById(
        'notificationsMessage'
    );

    element.className = `alert alert-${type} mt-4`;
    element.textContent = message;
    element.hidden = false;
}

function clearNotificationMessage() {

    document.getElementById(
        'notificationsMessage'
    ).hidden = true;
}


// 3. Notification type configuration

function getNotificationAppearance(type) {

    const appearances = {

        booking_confirmed: {
            symbol: '✓',
            style: 'positive',
            label: 'Booking Confirmed',
            destination: 'bookings.html',
            action: 'My Bookings'
        },

        booking_cancelled: {
            symbol: '×',
            style: 'negative',
            label: 'Booking Cancelled',
            destination: 'bookings.html',
            action: 'My Bookings'
        },

        waitlist_promoted: {
            symbol: '↑',
            style: 'positive',
            label: 'Waitlist Promotion',
            destination: 'bookings.html',
            action: 'My Bookings'
        },

        waitlist_skipped: {
            symbol: '!',
            style: 'warning',
            label: 'Waitlist Update',
            destination: 'waitlist.html',
            action: 'My Waitlist'
        },

        pack_approved: {
            symbol: '+',
            style: 'positive',
            label: 'Package Approved',
            destination: 'wallet.html',
            action: 'My Class Packs'
        },

        pack_rejected: {
            symbol: '×',
            style: 'negative',
            label: 'Package Rejected',
            destination: 'wallet.html',
            action: 'My Class Packs'
        },

        session_cancelled: {
            symbol: '×',
            style: 'negative',
            label: 'Session Cancelled',
            destination: 'bookings.html',
            action: 'My Bookings'
        },

        credit_adjustment: {
            symbol: '±',
            style: 'warning',
            label: 'Credit Adjustment',
            destination: 'wallet.html',
            action: 'My Class Packs'
        },

        general: {
            symbol: 'i',
            style: '',
            label: 'Studio Update',
            destination: null,
            action: null
        }
    };

    return Object.prototype.hasOwnProperty.call(
        appearances, type
    )
        ? appearances[type]
        : appearances.general;
}


// 4. Determine read status

function isNotificationRead(notification) {

    return notification.isRead === true ||
        Number(notification.isRead) === 1;
}


// 5. Retrieve notification records

async function loadNotificationRecords() {

    const params = new URLSearchParams({

        page: String(notificationState.page),

        limit: String(notificationState.limit)

    });

    if (notificationState.unreadOnly) {

        params.set('unreadOnly', 'true');

    }

    const result = await customerRequest(

        `/api/notifications?${params.toString()}`

    );

    if (
        !Array.isArray(result.data) ||
        !result.pagination
    ) {

        throw new Error('Invalid notification response.');

    }

    notificationState.records = result.data;

    notificationState.pagination = result.pagination;

    notificationState.loaded = true;

    if (!notificationState.unreadOnly) {

        notificationState.total =
            Number(result.pagination.total);

    }
}


// 6. Retrieve notification totals

async function loadNotificationTotals() {

    const [allResult, unreadResult] =
        await Promise.all([

            customerRequest(
                '/api/notifications?page=1&limit=1'
            ),

            customerRequest(
                '/api/notifications?unreadOnly=true&page=1&limit=1'
            )

        ]);

    const total = Number(
        allResult.pagination?.total
    );

    const unread = Number(
        unreadResult.pagination?.total
    );

    if (
        !Number.isInteger(total) ||
        !Number.isInteger(unread) ||
        total < 0 ||
        unread < 0
    ) {

        throw new Error('Invalid notification totals.');

    }

    notificationState.total = total;

    notificationState.unreadCount = unread;
}


// 7. Render notification overview

function renderNotificationOverview() {

    const total = notificationState.total;

    const unread = notificationState.unreadCount;

    setNotificationText(
        'totalNotifications',
        total ?? '—'
    );

    setNotificationText(
        'unreadNotifications',
        unread ?? '—'
    );

    setNotificationText(
        'readNotifications',

        total === null || unread === null

            ? '—'

            : Math.max(0, total - unread)
    );

    updateNotificationControls();
}


// 8. Render empty notification state

function renderEmptyNotifications(container) {

    const title = notificationState.unreadOnly

        ? 'You are all caught up.'

        : 'Your inbox is quiet.';

    const description = notificationState.unreadOnly

        ? 'You have no unread notifications.'

        : 'Your studio updates will appear here.';

    container.innerHTML = `

        <div class="notification-empty">

            <div class="notification-empty-symbol"
                 aria-hidden="true">
                ✓
            </div>

            <h3 class="dashboard-heading">
                ${esc(title)}
            </h3>

            <p class="dashboard-muted">
                ${esc(description)}
            </p>

        </div>
    `;
}


// 9. Create notification card

function createNotificationCard(notification) {

    const appearance = getNotificationAppearance(
        notification.type
    );

    const read = isNotificationRead(notification);

    const article = document.createElement('article');

    article.className =
        `notification-item ${read ? 'read' : 'unread'}`;

    article.innerHTML = `

        <div class="notification-symbol ${appearance.style}"
             aria-hidden="true">

            ${esc(appearance.symbol)}

        </div>

        <div class="notification-item-content">

            <div class="d-flex flex-wrap gap-2 mb-2">

                <span class="notification-type-label">

                    ${esc(appearance.label)}

                </span>

                ${read ? '' : `

                    <span class="notification-unread-label">
                        New
                    </span>

                `}

            </div>

            <h3 class="notification-item-title">

                ${esc(notification.title)}

            </h3>

            <p class="notification-item-message">

                ${esc(notification.message)}

            </p>

            <div class="notification-item-date">

                ${esc(formatDateTime(notification.createdAt))}

            </div>

            ${read && notification.readAt ? `

                <div class="notification-item-date mt-1">

                    Read:
                    ${esc(formatDateTime(notification.readAt))}

                </div>

            ` : ''}

        </div>

        <div class="notification-item-actions"></div>
    `;

    const actions = article.querySelector(
        '.notification-item-actions'
    );

    if (!read) {

        const button = document.createElement('button');

        button.type = 'button';

        button.className =
            'btn btn-outline-rose mark-notification-read';

        button.textContent = 'Mark as Read';

        button.disabled =
            notificationState.submitting ||
            notificationState.loading;

        button.addEventListener('click', () => {

            markNotificationAsRead(notification.id);

        });

        actions.appendChild(button);

    }

    if (appearance.destination) {

        const link = document.createElement('a');

        link.href = appearance.destination;

        link.className = 'btn btn-outline-rose';

        link.textContent = appearance.action;

        actions.appendChild(link);

    }

    return article;
}


// 10. Render notification records

function renderNotificationRecords() {

    const container = document.getElementById(
        'notificationList'
    );

    container.replaceChildren();

    if (!notificationState.loaded) {

        container.innerHTML = `

            <div class="notification-empty">

                Notifications are temporarily unavailable.

            </div>
        `;

        setNotificationText(
            'notificationResultCount',
            'Unavailable'
        );

        return;
    }

    const records = notificationState.records;

    const pagination = notificationState.pagination;

    setNotificationText(

        'notificationResultCount',

        `Showing ${records.length} of
         ${pagination.total} notifications`

    );

    if (records.length === 0) {

        renderEmptyNotifications(container);

        return;
    }

    records.forEach(notification => {

        container.appendChild(
            createNotificationCard(notification)
        );

    });
}


// 11. Render pagination

function renderNotificationPagination() {

    const pagination = notificationState.pagination;

    const container = document.getElementById(
        'notificationPagination'
    );

    if (
        !notificationState.loaded ||
        !pagination ||
        Number(pagination.totalPages) <= 1
    ) {

        container.hidden = true;

        return;
    }

    container.hidden = false;

    setNotificationText(

        'notificationPageIndicator',

        `Page ${pagination.page} of ${pagination.totalPages}`

    );

    updateNotificationControls();
}


// 12. Update notification controls

function updateNotificationControls() {

    const busy =
        notificationState.loading ||
        notificationState.submitting;

    const pagination = notificationState.pagination;

    document.getElementById(
        'refreshNotificationsButton'
    ).disabled = busy;

    document.getElementById(
        'markAllReadButton'
    ).disabled =

        busy ||
        notificationState.unreadCount === null ||
        notificationState.unreadCount === 0;

    document.getElementById(
        'allNotificationsTab'
    ).disabled = busy;

    document.getElementById(
        'unreadNotificationsTab'
    ).disabled = busy;

    document.getElementById(
        'notificationPageSize'
    ).disabled = busy;

    document.getElementById(
        'previousNotificationPage'
    ).disabled =

        busy ||
        notificationState.page <= 1;

    document.getElementById(
        'nextNotificationPage'
    ).disabled =

        busy ||
        !pagination ||
        notificationState.page >= Number(
            pagination.totalPages
        );

    document.querySelectorAll(
        '.mark-notification-read'
    ).forEach(button => {

        button.disabled = busy;

    });

    document.getElementById(
        'notificationList'
    ).setAttribute(

        'aria-busy',

        String(busy)

    );
}


// 13. Render active filter

function renderNotificationFilter() {

    const all = document.getElementById(
        'allNotificationsTab'
    );

    const unread = document.getElementById(
        'unreadNotificationsTab'
    );

    all.classList.toggle(
        'active',
        !notificationState.unreadOnly
    );

    unread.classList.toggle(
        'active',
        notificationState.unreadOnly
    );

    all.setAttribute(
        'aria-pressed',
        String(!notificationState.unreadOnly)
    );

    unread.setAttribute(
        'aria-pressed',
        String(notificationState.unreadOnly)
    );
}


// 14. Refresh notification data

async function refreshNotificationData() {

    if (notificationState.loading) {
        return false;
    }

    notificationState.loading = true;

    updateNotificationControls();

    try {

        const results = await Promise.allSettled([

            loadNotificationRecords(),

            loadNotificationTotals(),

            loadNotificationBadge()

        ]);

        if (results[0].status === 'rejected') {

            notificationState.loaded = false;

            notificationState.records = [];

            notificationState.pagination = null;

        }

        if (results[1].status === 'rejected') {

            notificationState.total = null;

            notificationState.unreadCount = null;

        }

        // Return to the previous valid page when the
        // last unread notification on a page is read.

        if (
            notificationState.loaded &&
            notificationState.pagination
        ) {

            const lastPage = Math.max(

                1,

                Number(
                    notificationState.pagination.totalPages
                ) || 1

            );

            if (notificationState.page > lastPage) {

                notificationState.page = lastPage;

                await loadNotificationRecords();

            }
        }

        renderNotificationOverview();

        renderNotificationRecords();

        renderNotificationPagination();

        renderNotificationFilter();

        return results.slice(0, 2).every(

            result => result.status === 'fulfilled'

        );

    } finally {

        notificationState.loading = false;

        updateNotificationControls();

    }
}


// 15. Manage notification submission state

function setNotificationSubmitting(submitting) {

    notificationState.submitting = submitting;

    updateNotificationControls();
}


// 16. Mark individual notification as read

async function markNotificationAsRead(id) {

    if (
        notificationState.submitting ||
        notificationState.loading
    ) {
        return;
    }

    const notificationId = Number(id);

    if (
        !Number.isInteger(notificationId) ||
        notificationId <= 0
    ) {
        return;
    }

    clearNotificationMessage();

    setNotificationSubmitting(true);

    let updated = false;

    try {

        const result = await apiRequest(

            `/api/notifications/${notificationId}/read`,

            'PATCH'

        );

        if (result.status === 401) {

            window.location.href = 'login.html';

            return;
        }

        if (!result.ok) {

            showNotificationMessage(

                result.data.message ||
                'Unable to mark notification as read.'

            );

            await refreshNotificationData();

            return;
        }

        updated = true;

        const refreshed = await refreshNotificationData();

        showNotificationMessage(

            refreshed

                ? 'Notification marked as read.'

                : 'Notification updated. Refresh to retrieve the latest inbox.',

            refreshed ? 'success' : 'warning'

        );

    } catch (error) {

        showNotificationMessage(

            updated

                ? 'Notification updated, but the inbox could not be refreshed.'

                : 'The update result could not be verified. Refresh your inbox.',

            'warning'

        );

    } finally {

        setNotificationSubmitting(false);

    }
}


// 17. Mark all notifications as read

async function markAllNotificationsAsRead() {

    if (
        notificationState.submitting ||
        notificationState.loading ||
        !notificationState.unreadCount
    ) {
        return;
    }

    clearNotificationMessage();

    setNotificationSubmitting(true);

    let updated = false;

    try {

        const result = await apiRequest(

            '/api/notifications/read-all',

            'PATCH'

        );

        if (result.status === 401) {

            window.location.href = 'login.html';

            return;
        }

        if (!result.ok) {

            showNotificationMessage(

                result.data.message ||
                'Unable to mark all notifications as read.'

            );

            await refreshNotificationData();

            return;
        }

        updated = true;

        notificationState.page = 1;

        const refreshed = await refreshNotificationData();

        showNotificationMessage(

            refreshed

                ? 'All notifications have been marked as read.'

                : 'Notifications updated. Refresh to retrieve the latest inbox.',

            refreshed ? 'success' : 'warning'

        );

    } catch (error) {

        showNotificationMessage(

            updated

                ? 'Notifications updated, but the inbox could not be refreshed.'

                : 'The update result could not be verified. Refresh your inbox.',

            'warning'

        );

    } finally {

        setNotificationSubmitting(false);

    }
}


// 18. Change notification view

async function changeNotificationView() {

    clearNotificationMessage();

    try {

        const loaded = await refreshNotificationData();

        if (!loaded) {

            showNotificationMessage(

                'Some notification information is unavailable.',

                'warning'

            );

        }

    } catch (error) {

        showNotificationMessage(
            'Unable to retrieve notifications.'
        );

    }
}


// 19. Initialize notification actions

function initializeNotificationActions() {

    document.getElementById(
        'allNotificationsTab'
    ).addEventListener('click', async () => {

        if (
            notificationState.loading ||
            notificationState.submitting
        ) {
            return;
        }

        notificationState.unreadOnly = false;

        notificationState.page = 1;

        await changeNotificationView();

    });

    document.getElementById(
        'unreadNotificationsTab'
    ).addEventListener('click', async () => {

        if (
            notificationState.loading ||
            notificationState.submitting
        ) {
            return;
        }

        notificationState.unreadOnly = true;

        notificationState.page = 1;

        await changeNotificationView();

    });

    document.getElementById(
        'notificationPageSize'
    ).addEventListener('change', async event => {

        const limit = Number(event.target.value);

        if (![5, 10, 20].includes(limit)) {
            return;
        }

        notificationState.limit = limit;

        notificationState.page = 1;

        await changeNotificationView();

    });

    document.getElementById(
        'previousNotificationPage'
    ).addEventListener('click', async () => {

        if (
            notificationState.loading ||
            notificationState.submitting ||
            notificationState.page <= 1
        ) {
            return;
        }

        notificationState.page--;

        await changeNotificationView();

    });

    document.getElementById(
        'nextNotificationPage'
    ).addEventListener('click', async () => {

        if (
            notificationState.loading ||
            notificationState.submitting ||
            !notificationState.pagination ||
            notificationState.page >=
                notificationState.pagination.totalPages
        ) {
            return;
        }

        notificationState.page++;

        await changeNotificationView();

    });

    document.getElementById(
        'markAllReadButton'
    ).addEventListener(

        'click',

        markAllNotificationsAsRead

    );

    document.getElementById(
        'refreshNotificationsButton'
    ).addEventListener('click', async () => {

        clearNotificationMessage();

        try {

            const loaded = await refreshNotificationData();

            showNotificationMessage(

                loaded

                    ? 'Your inbox is up to date.'

                    : 'Some notification information is unavailable.',

                loaded ? 'success' : 'warning'

            );

        } catch (error) {

            showNotificationMessage(
                'Unable to refresh your inbox.'
            );

        }

    });
}


// 20. Initialize protected notification page

async function initializeNotifications() {

    const portal = document.getElementById(
        'customerPortal'
    );

    const message = document.getElementById(
        'portalMessage'
    );

    try {

        const user = await initializeCustomerPortal(

            'notifications'

        );

        if (!user) {
            return;
        }

        notificationState.user = user;

        initializeNotificationActions();

        portal.hidden = false;

        message.hidden = true;

        const loaded = await refreshNotificationData();

        if (!loaded) {

            showNotificationMessage(

                'Some notification information could not be loaded.',

                'warning'

            );

        }

    } catch (error) {

        portal.hidden = true;

        message.hidden = false;

        message.className =
            'container py-4 alert alert-danger';

        message.textContent =

            error.message ||
            'Unable to load notifications.';

    }
}


// 21. Page initialization

document.addEventListener(

    'DOMContentLoaded',

    initializeNotifications

);