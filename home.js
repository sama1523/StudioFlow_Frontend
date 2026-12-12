// ========================================
// StudioFlow Customer Dashboard
// ========================================


// 1. Update dashboard text

function setDashboardText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}


// 2. Display dashboard empty states

function renderEmptyState(
    containerId,
    title,
    message,
    actionText = '',
    actionPage = ''
) {

    const container =
        document.getElementById(containerId);

    container.innerHTML = `

        <div class="dashboard-empty">

            <h3>${esc(title)}</h3>

            <p>${esc(message)}</p>

        </div>

    `;

    if (actionText && actionPage) {

        const link = document.createElement('a');

        link.href = actionPage;

        link.className = 'btn btn-outline-rose';

        link.textContent = actionText;

        container.querySelector('.dashboard-empty')
            .appendChild(link);

    }

}


// 3. Display dashboard loading errors

function renderDashboardError(containerId, message) {

    const container =
        document.getElementById(containerId);

    container.innerHTML = '';

    const alert = document.createElement('div');

    alert.className = 'alert alert-warning mb-0';

    alert.setAttribute('role', 'alert');

    alert.textContent = message;

    container.appendChild(alert);

}


// 4. Personalized customer welcome

function renderWelcome(user) {

    const firstName =
        user.fullName.trim().split(/\s+/)[0];

    setDashboardText('welcomeName', firstName);

    const profileIncomplete =
        !user.gender || !user.experienceLevel;

    document.getElementById('profileReminder')
        .hidden = !profileIncomplete;

}


// 5. Load credit wallet overview

async function loadWalletOverview() {

    try {

        const result = await customerRequest(
            '/api/wallet'
        );

        setDashboardText(
            'availableCredits',
            result.availableCredits
        );

        const packCount = result.activePacks;

        const packMessage = packCount === 1
            ? '1 active class pack'
            : `${packCount} active class packs`;

        setDashboardText(
            'activePacks',
            packMessage
        );

    } catch (error) {

        setDashboardText(
            'availableCredits',
            '—'
        );

        setDashboardText(
            'activePacks',
            'Credit balance unavailable'
        );

        console.error('Wallet:', error.message);

    }

}


// 6. Identify upcoming confirmed bookings

function getUpcomingBookings(bookings) {

    const currentTime = Date.now();

    return bookings.filter(booking =>

        booking.status === 'confirmed' &&

        booking.sessionStatus === 'scheduled' &&

        new Date(booking.startTime).getTime()
            > currentTime

    ).sort((first, second) =>

        new Date(first.startTime) -
        new Date(second.startTime)

    );

}


// 7. Select a local session image

function getSessionImage(category) {

    const images = {

        pilates: 'assets/images/reformer pilates.jpeg',

        yoga: 'assets/images/yoga.jpeg'

    };

    return Object.hasOwn(images, category)

        ? images[category]

        : 'assets/images/placeholder.jpeg';

}


// 8. Render the next upcoming session

function renderNextSession(bookings) {

    const container =
        document.getElementById(
            'nextSessionContainer'
        );

    if (bookings.length === 0) {

        renderEmptyState(

            'nextSessionContainer',

            'Your next session awaits',

            'Discover a class and make a little time for yourself.',

            'Explore Sessions',

            'schedule.html'

        );

        return;

    }

    const booking = bookings[0];

    container.innerHTML = `

        <img class="next-session-image"
             alt="Upcoming wellness session">

        <h3 class="next-session-title">

            ${esc(booking.className)}

        </h3>

        <p class="next-session-details">

            With ${esc(booking.instructorName)}

        </p>

        <p class="next-session-details">

            ${esc(formatDateTime(booking.startTime))}

        </p>

        <p class="next-session-details">

            ${esc(customerLabel(booking.sessionType))}
            session

        </p>

        <p class="next-session-details">

            ${esc(booking.creditsUsed)} credits

        </p>

        <span class="status-badge status-confirmed">

            Confirmed

        </span>

        <div class="mt-3">

            <a href="bookings.html"
               class="dashboard-text-link">

                Manage Booking &rarr;

            </a>

        </div>

    `;

    const image = container.querySelector('img');

    image.addEventListener('error', function () {

        this.src = 'assets/images/placeholder.jpeg';

    }, { once: true });

    image.src = getSessionImage(booking.category);

}


// 9. Render upcoming booking summaries

function renderUpcomingBookings(bookings) {

    const container =
        document.getElementById(
            'upcomingBookingsContainer'
        );

    if (bookings.length === 0) {

        renderEmptyState(

            'upcomingBookingsContainer',

            'No upcoming bookings',

            'Your confirmed future sessions will appear here.',

            'Book a Class',

            'schedule.html'

        );

        return;

    }

    const recentBookings = bookings.slice(0, 3);

    container.innerHTML = recentBookings.map(booking => `

        <div class="dashboard-booking-row">

            <div>

                <h3>

                    ${esc(booking.className)}

                </h3>

                <p>

                    With ${esc(booking.instructorName)}

                </p>

                <p>

                    ${esc(formatDateTime(booking.startTime))}

                </p>

                <p>

                    ${esc(customerLabel(booking.sessionType))}
                    session &bull;
                    ${esc(booking.creditsUsed)} credits

                </p>

            </div>

            <span class="status-badge status-confirmed">

                Confirmed

            </span>

        </div>

    `).join('');

}


// 10. Load booking overview

async function loadBookingOverview() {

    try {

        const result = await customerRequest(
            '/api/bookings'
        );

        const upcomingBookings =
            getUpcomingBookings(result.data);

        setDashboardText(

            'upcomingCount',

            upcomingBookings.length

        );

        renderNextSession(upcomingBookings);

        renderUpcomingBookings(upcomingBookings);

    } catch (error) {

        setDashboardText('upcomingCount', '—');

        renderDashboardError(

            'nextSessionContainer',

            'Unable to load your next session.'

        );

        renderDashboardError(

            'upcomingBookingsContainer',

            'Unable to load your bookings.'

        );

        console.error('Bookings:', error.message);

    }

}


// 11. Load active waitlist count

async function loadWaitlistOverview() {

    try {

        const result = await customerRequest(
            '/api/waitlist'
        );

        const activeEntries = result.data.filter(

            entry => entry.status === 'waiting'

        );

        setDashboardText(

            'waitlistCount',

            activeEntries.length

        );

    } catch (error) {

        setDashboardText('waitlistCount', '—');

        console.error('Waitlist:', error.message);

    }

}


// 12. Format calendar dates

function formatCalendarDate(value) {

    if (!value) {

        return 'Not available';

    }

    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {

        return 'Not available';

    }

    return date.toLocaleDateString('en-GB', {

        day: 'numeric',

        month: 'short',

        year: 'numeric',

        timeZone: 'UTC'

    });

}


// 13. Render the Flow Meter

function renderFlowMeter(progress) {

    const percentage = Math.min(

        100,

        Math.max(

            0,

            Number(progress.batteryPercentage) || 0

        )

    );

    setDashboardText(

        'progressWeek',

        `${formatCalendarDate(progress.weekStart)}
         – ${formatCalendarDate(progress.weekEnd)}`

    );

    setDashboardText(

        'flowPercentage',

        `${percentage}%`

    );

    const meter =
        document.getElementById('flowMeter');

    const meterFill =
        document.getElementById('flowMeterFill');

    meterFill.style.width = `${percentage}%`;

    meter.setAttribute(

        'aria-valuenow',

        String(percentage)

    );

    meter.setAttribute(

        'aria-valuetext',

        `${progress.weeklyAttended} of
         ${progress.weeklyGoal} sessions completed`

    );

    setDashboardText(

        'flowAttendance',

        `${progress.weeklyAttended} of
         ${progress.weeklyGoal} sessions completed`

    );

    setDashboardText(

        'flowMessage',

        progress.progressMessage

    );

    setDashboardText(

        'weeklyPilates',

        progress.weeklyBreakdown.pilates

    );

    setDashboardText(

        'weeklyYoga',

        progress.weeklyBreakdown.yoga

    );

}


// 14. Load weekly attendance progress

async function loadProgressOverview() {

    try {

        const result = await customerRequest(
            '/api/progress'
        );

        renderFlowMeter(result.data);

    } catch (error) {

        setDashboardText(

            'progressWeek',

            'Weekly progress unavailable'

        );

        setDashboardText('flowPercentage', '—');

        setDashboardText(

            'flowMessage',

            'Unable to retrieve your attendance progress.'

        );

        console.error('Progress:', error.message);

    }

}


// 15. Render recent notifications

function renderRecentNotifications(notifications) {

    const container =
        document.getElementById(
            'recentNotificationsContainer'
        );

    if (notifications.length === 0) {

        renderEmptyState(

            'recentNotificationsContainer',

            'You are all caught up',

            'Booking updates, class pack approvals and studio announcements will appear here.'

        );

        return;

    }

    const recentNotifications = [...notifications]

        .sort((first, second) =>

            new Date(second.createdAt) -
            new Date(first.createdAt)

        )

        .slice(0, 3);

    container.innerHTML = recentNotifications.map(notification => `

        <div class="dashboard-notification
            ${notification.isRead ? '' : 'unread'}">

            <span class="notification-indicator"
                  aria-label="${notification.isRead ? 'Read' : 'Unread'}">
            </span>

            <div class="dashboard-notification-content">

                <h3>

                    ${esc(notification.title)}

                </h3>

                <p>

                    ${esc(notification.message)}

                </p>

                <time>

                    ${esc(formatDateTime(notification.createdAt))}

                </time>

            </div>

        </div>

    `).join('');

}


// 16. Load recent notifications

async function loadNotificationOverview() {

    try {

        const result = await customerRequest(
            '/api/notifications'
        );

        renderRecentNotifications(result.data);

    } catch (error) {

        renderDashboardError(

            'recentNotificationsContainer',

            'Unable to load your recent notifications.'

        );

        console.error(

            'Notifications:',

            error.message

        );

    }

}


// 17. Initialize the customer dashboard

async function initializeDashboard() {

    const portal =
        document.getElementById('customerPortal');

    const message =
        document.getElementById('portalMessage');

    try {

        const user = await initializeCustomerPortal(
            'home.html'
        );

        if (!user) {

            return;

        }

        renderWelcome(user);

        message.hidden = true;

        portal.hidden = false;

        await Promise.all([

            loadWalletOverview(),

            loadBookingOverview(),

            loadWaitlistOverview(),

            loadProgressOverview(),

            loadNotificationOverview()

        ]);

    } catch (error) {

        portal.hidden = true;

        message.hidden = false;

        message.className =
            'container alert alert-danger mt-4';

        message.textContent =
            'Unable to load your dashboard. Please refresh the page or try again later.';

        console.error(

            'Dashboard initialization:',

            error.message

        );

    }

}


// 18. Start dashboard after HTML loads

document.addEventListener(

    'DOMContentLoaded',

    initializeDashboard

);