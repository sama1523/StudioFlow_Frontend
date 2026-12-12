// ========================================
// StudioFlow Shared Administrator Functions
// ========================================


// 1. Require administrator authentication

async function requireAdmin() {

    const user = await getCurrentUser();

    if (!user) {

        window.location.replace('login.html');

        return null;
    }

    if (user.role !== 'admin') {

        redirectByRole(user);

        return null;
    }

    return user;
}


// 2. Protected administrator API requests

async function adminRequest(
    endpoint,
    method = 'GET',
    data = null
) {

    const result = await apiRequest(
        endpoint,
        method,
        data
    );

    if (result.status === 401) {

        window.location.replace('login.html');

        throw new Error('Authentication required.');
    }

    if (!result.ok) {

        const error = new Error(

            result.data?.message ||
            'Unable to complete administrator request.'

        );

        error.status = result.status;

        throw error;
    }

    return result.data;
}


// 3. Administrator date formatting

function adminFormatDateTime(value) {

    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Unavailable';
    }

    return new Intl.DateTimeFormat('en-GB', {

        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Africa/Cairo'

    }).format(date);
}


// 4. Currency formatting

function adminMoney(value) {

    if (
        value === null ||
        value === undefined ||
        !Number.isFinite(Number(value))
    ) {
        return '—';
    }

    return new Intl.NumberFormat('en-EG', {

        style: 'currency',
        currency: 'EGP',
        maximumFractionDigits: 2

    }).format(Number(value));
}


// 5. Human-readable labels

function adminLabel(value) {

    return String(value ?? '—')

        .replace(/_/g, ' ')

        .replace(/\b\w/g, letter => letter.toUpperCase());
}


// 6. Status badges

function adminStatusBadge(status) {

    const allowedStatuses = [

        'confirmed',
        'cancelled',
        'attended',
        'no_show',
        'pending',
        'approved',
        'rejected',
        'scheduled',
        'completed',
        'waiting',
        'promoted',
        'skipped',
        'left',
        'active',
        'inactive'

    ];

    const safeStatus = allowedStatuses.includes(status)

        ? status

        : 'unknown';

    return `

        <span class="admin-status admin-status-${safeStatus}">

            ${esc(adminLabel(status))}

        </span>

    `;
}


// 7. Shared administrator navigation

function renderAdminNavigation(activePage) {

    const groups = [

        {
            title: 'Overview',
            items: [
                ['dashboard', 'admin.html', 'Dashboard']
            ]
        },

        {
            title: 'Studio Management',
            items: [
                ['classes', 'admin-classes.html', 'Classes'],
                ['instructors', 'admin-instructors.html', 'Instructors'],
                ['sessions', 'admin-sessions.html', 'Sessions']
            ]
        },

        {
            title: 'Customer Operations',
            items: [
                ['customers', 'admin-customers.html', 'Customers'],
                ['bookings', 'admin-bookings.html', 'Bookings'],
                ['waitlist', 'admin-waitlist.html', 'Waitlist'],
                ['attendance', 'admin-attendance.html', 'Attendance']
            ]
        },

        {
            title: 'Financial Management',
            items: [
                ['packs', 'admin-packs.html', 'Class Packs'],
                ['purchases', 'admin-purchases.html', 'Purchase Requests'],
                ['credits', 'admin-credits.html', 'Credit Adjustments']
            ]
        },

        {
            title: 'Settings',
            items: [
                ['policies', 'admin-policies.html', 'Studio Policies']
            ]
        }

    ];

    // Add page identifiers here as management pages
    // are implemented in Step 17.

    const availablePages = new Set([
        'dashboard',
        'classes',
        'instructors',
        'sessions'
    ]);

    const container = document.getElementById(
        'adminNavigation'
    );

    container.innerHTML = `

        <div class="admin-sidebar-brand">

            <span>STUDIOFLOW</span>

            <strong>Administration</strong>

        </div>

    `;

    groups.forEach(group => {

        const section = document.createElement('section');

        section.className = 'admin-nav-group';

        const heading = document.createElement('p');

        heading.className = 'admin-nav-heading';

        heading.textContent = group.title;

        section.appendChild(heading);

        group.items.forEach(([id, href, label]) => {

            const available = availablePages.has(id);

            const link = document.createElement(
                available ? 'a' : 'span'
            );

            link.className = 'admin-nav-link';

            link.textContent = label;

            if (available) {

                link.href = href;

                if (id === activePage) {

                    link.classList.add('active');

                    link.setAttribute(
                        'aria-current',
                        'page'
                    );

                }

            } else {

                link.classList.add('admin-nav-unavailable');

                link.setAttribute('aria-disabled', 'true');

                link.title = 'Coming in Step 17';

            }

            section.appendChild(link);

        });

        container.appendChild(section);

    });

    const footer = document.createElement('div');

    footer.className = 'admin-nav-group';

    footer.innerHTML = `

        <a href="index.html" class="admin-nav-link">
            View Public Website
        </a>

        <button type="button"
                id="adminLogoutButton"
                class="admin-nav-link admin-logout-button">
            Log Out
        </button>

    `;

    container.appendChild(footer);

    document.getElementById(
        'adminLogoutButton'
    ).addEventListener('click', async event => {

        const button = event.currentTarget;

        button.disabled = true;

        try {

            await logout();

        } catch (error) {

            alert(error.message || 'Logout failed.');

            button.disabled = false;

        }

    });
}


// 8. Render administrator header

function renderAdminHeader(user) {

    document.getElementById(
        'adminHeaderName'
    ).textContent = user.fullName;

    document.getElementById(
        'adminAvatar'
    ).textContent = String(user.fullName)

        .trim()

        .split(/\s+/)

        .slice(0, 2)

        .map(part => part.charAt(0).toUpperCase())

        .join('');
}


// 9. Shared empty state

function adminEmptyState(message) {

    return `

        <div class="admin-empty-state">

            ${esc(message)}

        </div>

    `;
}


// 10. Shared table generator

function renderAdminTable(
    containerId,
    headings,
    rows,
    emptyMessage = 'No records available.'
) {

    const container = document.getElementById(
        containerId
    );

    if (!Array.isArray(rows) || rows.length === 0) {

        container.innerHTML = adminEmptyState(
            emptyMessage
        );

        return;
    }

    container.innerHTML = `

        <div class="table-responsive">

            <table class="table admin-table align-middle">

                <thead>

                    <tr>

                        ${headings.map(heading => `

                            <th>${esc(heading)}</th>

                        `).join('')}

                    </tr>

                </thead>

                <tbody>

                    ${rows.map(row => `

                        <tr>

                            ${row.map(cell => `

                                <td>${cell}</td>

                            `).join('')}

                        </tr>

                    `).join('')}

                </tbody>

            </table>

        </div>

    `;
}


// 11. Initialize protected administrator portal

async function initializeAdminPortal(activePage) {

    const user = await requireAdmin();

    if (!user) {
        return null;
    }

    renderAdminNavigation(activePage);

    renderAdminHeader(user);

    return user;
}