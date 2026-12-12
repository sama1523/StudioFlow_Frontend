// ========================================
// StudioFlow Administrator Dashboard
// ========================================


// 1. Dashboard state

const adminDashboardState = {

    user: null,
    overview: null,
    analytics: null,
    activity: null,
    loading: false

};


// 2. Display helpers

function setAdminText(id, value) {

    document.getElementById(id).textContent =
        value ?? '—';
}

function showAdminDashboardMessage(
    message,
    type = 'danger'
) {

    const element = document.getElementById(
        'adminDashboardMessage'
    );

    element.className = `alert alert-${type} mt-3`;

    element.textContent = message;

    element.hidden = false;
}

function clearAdminDashboardMessage() {

    document.getElementById(
        'adminDashboardMessage'
    ).hidden = true;
}


// 3. Retrieve overview statistics

async function loadAdminOverview() {

    const result = await adminRequest(
        '/api/dashboard/overview'
    );

    if (!result.data?.customers) {

        throw new Error('Invalid dashboard overview.');

    }

    adminDashboardState.overview = result.data;
}


// 4. Retrieve business analytics

async function loadAdminAnalytics() {

    const result = await adminRequest(
        '/api/dashboard/analytics'
    );

    if (!Array.isArray(result.data?.popularClasses)) {

        throw new Error('Invalid dashboard analytics.');

    }

    adminDashboardState.analytics = result.data;
}


// 5. Retrieve recent activity

async function loadAdminActivity() {

    const result = await adminRequest(
        '/api/dashboard/activity'
    );

    if (!Array.isArray(result.data?.recentBookings)) {

        throw new Error('Invalid dashboard activity.');

    }

    adminDashboardState.activity = result.data;
}


// 6. Render key performance indicators

function renderAdminOverview() {

    const overview = adminDashboardState.overview;

    setAdminText(

        'adminTotalRevenue',

        adminMoney(overview?.revenue?.totalRevenue)

    );

    setAdminText(

        'adminMonthlyRevenue',

        adminMoney(overview?.revenue?.monthlyRevenue)

    );

    setAdminText(
        'adminActiveCustomers',
        overview?.customers?.active
    );

    setAdminText(

        'adminCustomerSummary',

        overview

            ? `${overview.customers.total} registered customers`

            : 'Unavailable'

    );

    setAdminText(
        'adminUpcomingSessions',
        overview?.sessions?.upcoming
    );

    setAdminText(

        'adminSessionSummary',

        overview

            ? `${overview.sessions.completed} completed sessions`

            : 'Unavailable'

    );

    setAdminText(
        'adminTotalBookings',
        overview?.bookings?.total
    );

    setAdminText(

        'adminBookingSummary',

        overview

            ? `${overview.bookings.confirmed} confirmed bookings`

            : 'Unavailable'

    );

    const rate = overview?.attendance?.attendanceRate;

    setAdminText(

        'adminAttendanceRate',

        rate == null ? '—' : `${rate}%`

    );

    setAdminText(

        'adminAttendanceSummary',

        overview

            ? `${overview.attendance.recordedAttendance} recorded attendances`

            : 'Unavailable'

    );

    setAdminText(
        'adminPendingPurchases',
        overview?.packages?.pending
    );

    setAdminText(
        'adminWaitingCount',
        overview?.waitlist?.waiting
    );

    setAdminText(

        'adminWaitlistSummary',

        overview

            ? `${overview.waitlist.promoted} successful promotions`

            : 'Unavailable'

    );
}


// 7. Shared horizontal bar chart renderer

function renderAdminBars(containerId, items, maximum) {

    const container = document.getElementById(
        containerId
    );

    container.replaceChildren();

    if (!Array.isArray(items) || items.length === 0) {

        container.innerHTML = adminEmptyState(
            'No chart data available.'
        );

        return;
    }

    const allowedColours = [
        'green', 'red', 'gold', 'neutral'
    ];

    items.forEach(item => {

        const value = Math.max(
            0,
            Number(item.value) || 0
        );

        const percentage = maximum > 0

            ? Math.min(100, value / maximum * 100)

            : 0;

        const row = document.createElement('div');

        row.className = 'admin-bar-row';

        const colour = allowedColours.includes(
            item.colour
        )

            ? item.colour

            : '';

        row.innerHTML = `

            <div class="admin-bar-heading">

                <span>${esc(item.label)}</span>

                <strong>${esc(value)}</strong>

            </div>

            <div class="admin-bar-track"
                 role="progressbar"
                 aria-valuemin="0"
                 aria-valuemax="100"
                 aria-valuenow="${percentage.toFixed(1)}">

                <div class="admin-bar-fill ${colour}"></div>

            </div>

            ${item.detail ? `

                <div class="admin-bar-detail">

                    ${esc(item.detail)}

                </div>

            ` : ''}

        `;

        row.querySelector(
            '.admin-bar-track'
        ).setAttribute('aria-label', item.label);

        row.querySelector(
            '.admin-bar-fill'
        ).style.width = `${percentage}%`;

        container.appendChild(row);

    });
}


// 8. Booking distribution

function renderBookingDistribution() {

    const bookings =
        adminDashboardState.overview?.bookings;

    if (!bookings) {

        renderAdminBars(
            'bookingDistribution', [], 0
        );

        return;
    }

    renderAdminBars(

        'bookingDistribution',

        [

            {
                label: 'Confirmed',
                value: bookings.confirmed
            },

            {
                label: 'Attended',
                value: bookings.attended,
                colour: 'green'
            },

            {
                label: 'Cancelled',
                value: bookings.cancelled,
                colour: 'red'
            },

            {
                label: 'No-shows',
                value: bookings.noShows,
                colour: 'gold'
            }

        ],

        bookings.total

    );
}


// 9. Waitlist distribution

function renderWaitlistDistribution() {

    const waitlist =
        adminDashboardState.overview?.waitlist;

    if (!waitlist) {

        renderAdminBars(
            'waitlistDistribution', [], 0
        );

        return;
    }

    renderAdminBars(

        'waitlistDistribution',

        [

            {
                label: 'Waiting',
                value: waitlist.waiting,
                colour: 'gold'
            },

            {
                label: 'Promoted',
                value: waitlist.promoted,
                colour: 'green'
            },

            {
                label: 'Skipped',
                value: waitlist.skipped,
                colour: 'red'
            },

            {
                label: 'Left voluntarily',
                value: waitlist.left,
                colour: 'neutral'
            },

            {
                label: 'Cancelled',
                value: waitlist.cancelled,
                colour: 'red'
            }

        ],

        waitlist.total

    );
}


// 10. Attendance doughnut chart

function renderAttendanceChart() {

    const attendance =
        adminDashboardState.overview?.attendance;

    const donut = document.getElementById(
        'attendanceDonut'
    );

    setAdminText(
        'chartAttended',
        attendance?.attended
    );

    setAdminText(
        'chartNoShows',
        attendance?.noShows
    );

    if (
        !attendance ||
        attendance.recordedAttendance === 0 ||
        attendance.attendanceRate == null
    ) {

        donut.style.background = '#EEE5E5';

        donut.setAttribute(
            'aria-label',
            'No recorded attendance data'
        );

        setAdminText(
            'attendanceDonutValue',
            '—'
        );

        return;
    }

    const rate = Math.min(

        100,

        Math.max(
            0,
            Number(attendance.attendanceRate) || 0
        )

    );

    donut.style.background = `conic-gradient(

        #74967C 0% ${rate}%,

        #D6A3A9 ${rate}% 100%

    )`;

    donut.setAttribute(

        'aria-label',

        `${rate}% attendance, ${100 - rate}% no-shows`

    );

    setAdminText(
        'attendanceDonutValue',
        `${rate}%`
    );
}


// 11. Monthly revenue chart

function renderMonthlyRevenue() {

    const records =
        adminDashboardState.analytics?.monthlyRevenue;

    const container = document.getElementById(
        'monthlyRevenueChart'
    );

    container.replaceChildren();

    if (!Array.isArray(records) || records.length === 0) {

        container.innerHTML = adminEmptyState(
            'No approved purchase revenue recorded.'
        );

        return;
    }

    const maximum = Math.max(

        1,

        ...records.map(
            record => Number(record.revenue) || 0
        )

    );

    const sortedRecords = [...records].sort(

        (a, b) => String(a.month).localeCompare(
            String(b.month)
        )

    );

    sortedRecords.forEach(record => {

        const column = document.createElement('div');

        column.className = 'admin-revenue-column';

        const percentage = Math.min(

            100,

            Math.max(
                0,
                Number(record.revenue) / maximum * 100 || 0
            )

        );

        column.innerHTML = `

            <span class="admin-revenue-value">

                ${esc(adminMoney(record.revenue))}

            </span>

            <div class="admin-revenue-track">

                <div class="admin-revenue-fill"></div>

            </div>

            <strong class="admin-revenue-month">

                ${esc(record.month)}

            </strong>

            <span class="admin-revenue-purchases">

                ${esc(record.approvedPurchases)} purchases

            </span>

        `;

        column.querySelector(
            '.admin-revenue-fill'
        ).style.height = `${percentage}%`;

        container.appendChild(column);

    });
}


// 12. Popular classes

function renderPopularClasses() {

    const classes =
        adminDashboardState.analytics?.popularClasses;

    if (!Array.isArray(classes)) {

        renderAdminBars(
            'popularClassesChart', [], 0
        );

        return;
    }

    const maximum = Math.max(

        1,

        ...classes.map(
            item => Number(item.totalBookings) || 0
        )

    );

    renderAdminBars(

        'popularClassesChart',

        classes.map(item => ({

            label: item.className,

            value: item.totalBookings,

            detail:
                `${adminLabel(item.category)} · ` +
                `${item.confirmed} confirmed · ` +
                `${item.attended} attended · ` +
                `${item.noShows} no-shows`

        })),

        maximum

    );
}


// 13. Category performance

function renderCategoryPerformance() {

    const categories =
        adminDashboardState.analytics?.categoryPerformance;

    renderAdminTable(

        'categoryPerformanceContainer',

        [
            'Category',
            'Sessions',
            'Bookings',
            'Attended',
            'No-shows'
        ],

        (categories || []).map(item => [

            esc(adminLabel(item.category)),
            esc(item.totalSessions),
            esc(item.totalBookings),
            esc(item.attended),
            esc(item.noShows)

        ]),

        'No category performance data available.'

    );
}


// 14. Instructor performance

function renderInstructorPerformance() {

    const instructors =
        adminDashboardState.analytics?.instructorPerformance;

    renderAdminTable(

        'instructorPerformanceContainer',

        [

            'Instructor',
            'Completed Sessions',
            'Attended',
            'No-shows',
            'Attendance Rate'

        ],

        (instructors || []).map(item => [

            esc(item.instructorName),

            esc(item.completedSessions),

            esc(item.totalAttended),

            esc(item.totalNoShows),

            item.attendanceRate == null

                ? 'Not yet recorded'

                : esc(`${item.attendanceRate}%`)

        ]),

        'No instructor performance data available.'

    );
}


// 15. Class pack performance

function renderPackagePerformance() {

    const packages =
        adminDashboardState.analytics?.packagePerformance;

    renderAdminTable(

        'packagePerformanceContainer',

        [

            'Class Pack',
            'Approved Purchases',
            'Approved Revenue'

        ],

        (packages || []).map(item => [

            esc(item.packName),

            esc(item.approvedPurchases),

            esc(adminMoney(item.revenue))

        ]),

        'No class pack performance data available.'

    );
}


// 16. Pending purchase requests

function renderPendingPurchases() {

    const purchases =
        adminDashboardState.activity?.pendingPurchases;

    renderAdminTable(

        'pendingPurchaseContainer',

        [

            'Request',
            'Customer',
            'Class Pack',
            'Credits',
            'Amount',
            'Requested At',
            'Status'

        ],

        (purchases || []).map(item => [

            esc(`#${item.purchaseId}`),

            esc(item.customerName),

            esc(item.packName),

            esc(item.totalCredits),

            esc(adminMoney(item.purchasePrice)),

            esc(adminFormatDateTime(item.requestedAt)),

            adminStatusBadge('pending')

        ]),

        purchases

            ? 'No purchase requests awaiting review.'

            : 'Purchase request information unavailable.'

    );
}


// 17. Recent bookings

function renderRecentBookings() {

    const bookings =
        adminDashboardState.activity?.recentBookings;

    renderAdminTable(

        'recentBookingsContainer',

        [

            'Booking',
            'Customer',
            'Class',
            'Session Date',
            'Source',
            'Credits',
            'Status'

        ],

        (bookings || []).map(item => [

            esc(`#${item.bookingId}`),

            esc(item.customerName),

            esc(item.className),

            esc(adminFormatDateTime(item.sessionStartTime)),

            esc(adminLabel(item.bookingSource)),

            esc(item.creditsUsed),

            adminStatusBadge(item.status)

        ]),

        'No recent booking information available.'

    );
}


// 18. Recent purchases

function renderRecentPurchases() {

    const purchases =
        adminDashboardState.activity?.recentPurchases;

    renderAdminTable(

        'recentPurchasesContainer',

        [

            'Request',
            'Customer',
            'Class Pack',
            'Credits',
            'Amount',
            'Requested At',
            'Status'

        ],

        (purchases || []).map(item => [

            esc(`#${item.purchaseId}`),

            esc(item.customerName),

            esc(item.packName),

            esc(item.totalCredits),

            esc(adminMoney(item.purchasePrice)),

            esc(adminFormatDateTime(item.requestedAt)),

            adminStatusBadge(item.status)

        ]),

        'No recent purchase information available.'

    );
}


// 19. Render complete administrator dashboard

function renderAdminDashboard() {

    renderAdminOverview();

    renderPendingPurchases();

    renderMonthlyRevenue();

    renderAttendanceChart();

    renderBookingDistribution();

    renderWaitlistDistribution();

    renderPopularClasses();

    renderCategoryPerformance();

    renderInstructorPerformance();

    renderPackagePerformance();

    renderRecentBookings();

    renderRecentPurchases();
}


// 20. Refresh administrator dashboard

async function refreshAdminDashboardData() {

    if (adminDashboardState.loading) {

        return false;
    }

    adminDashboardState.loading = true;

    const button = document.getElementById(
        'refreshAdminDashboard'
    );

    button.disabled = true;

    button.textContent = 'Refreshing...';

    try {

        const results = await Promise.allSettled([

            loadAdminOverview(),

            loadAdminAnalytics(),

            loadAdminActivity()

        ]);

        const sections = [
            'overview',
            'analytics',
            'activity'
        ];

        results.forEach((result, index) => {

            if (result.status === 'rejected') {

                adminDashboardState[sections[index]] = null;

            }

        });

        renderAdminDashboard();

        const successful = results.every(

            result => result.status === 'fulfilled'

        );

        setAdminText(

            'adminLastUpdated',

            successful

                ? `Last refreshed: ${adminFormatDateTime(new Date())}`

                : 'Dashboard partially unavailable'

        );

        return successful;

    } finally {

        adminDashboardState.loading = false;

        button.disabled = false;

        button.textContent = 'Refresh Dashboard';

    }
}


// 21. Initialize administrator dashboard actions

function initializeAdminDashboardActions() {

    document.getElementById(
        'refreshAdminDashboard'
    ).addEventListener('click', async () => {

        clearAdminDashboardMessage();

        try {

            const loaded =
                await refreshAdminDashboardData();

            showAdminDashboardMessage(

                loaded

                    ? 'Dashboard refreshed successfully.'

                    : 'Some dashboard information is unavailable.',

                loaded ? 'success' : 'warning'

            );

        } catch (error) {

            showAdminDashboardMessage(
                'Unable to refresh the dashboard.'
            );

        }

    });
}


// 22. Initialize protected administrator dashboard

async function initializeAdminDashboard() {

    const portal = document.getElementById(
        'adminPortal'
    );

    const message = document.getElementById(
        'adminPortalMessage'
    );

    try {

        const user = await initializeAdminPortal(
            'dashboard'
        );

        if (!user) {
            return;
        }

        adminDashboardState.user = user;

        setAdminText(

            'adminCurrentDate',

            new Intl.DateTimeFormat('en-GB', {

                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'Africa/Cairo'

            }).format(new Date())

        );

        initializeAdminDashboardActions();

        portal.hidden = false;

        message.hidden = true;

        const loaded =
            await refreshAdminDashboardData();

        if (!loaded) {

            showAdminDashboardMessage(

                'Some dashboard information could not be loaded.',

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
            'Unable to load administrator dashboard.';

    }
}


// 23. Page initialization

document.addEventListener(

    'DOMContentLoaded',

    initializeAdminDashboard

);