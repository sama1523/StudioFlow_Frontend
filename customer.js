// ========================================
// StudioFlow Shared Customer Portal
// ========================================


// 1. Customer authentication protection

async function requireCustomer() {

    const user = await getCurrentUser();

    if (!user) {

        window.location.replace('login.html');

        return null;
    }

    if (user.role !== 'customer') {

        redirectByRole(user);

        return null;
    }

    return user;
}


// 2. Retrieve customer API data

async function customerRequest(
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

        throw new Error('Authentication expired.');
    }

    if (!result.ok) {

        throw new Error(
            result.data.message ||
            'Unable to complete the request.'
        );
    }

    return result.data;
}


// 3. Format session dates

function formatDateTime(value) {

    const date = new Date(value);

    if (!value || Number.isNaN(date.getTime())) {

        return 'Not available';
    }

    return date.toLocaleString('en-GB', {

        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Africa/Cairo'

    });
}


// 4. Format status labels

function customerLabel(value) {

    return String(value ?? '')

        .replace(/_/g, ' ')

        .replace(
            /\b\w/g,
            character => character.toUpperCase()
        );
}


// 5. Customer navigation

function renderCustomerNavigation(activePage) {

    const container =
        document.getElementById('customerNavigation');

    if (!container) {
        return;
    }

    const pages = [

        { file: 'home.html', label: 'Overview' },

        { file: 'schedule.html', label: 'Book a Class' },

        { file: 'bookings.html', label: 'My Bookings' },

        { file: 'waitlist.html', label: 'My Waitlist' },

        { file: 'wallet.html', label: 'My Class Packs' },

        { file: 'progress.html', label: 'My Progress' },

        { file: 'notifications.html', label: 'Notifications' },

        { file: 'profile.html', label: 'My Profile' }

    ];

    container.innerHTML = `

        <p class="section-label">
            Your Space
        </p>

        <nav class="customer-menu"
             aria-label="Customer navigation">

            ${pages.map(page => `

                <a href="${page.file}"

                   class="customer-menu-link
                   ${page.file === activePage ? 'active' : ''}"

                   ${page.file === activePage
                       ? 'aria-current="page"'
                       : ''}>

                    ${page.label}

                </a>

            `).join('')}

            <hr>

            <a href="index.html"
               class="customer-menu-link">

                Explore Studio

            </a>

            <button type="button"
                    id="customerLogoutButton"
                    class="customer-menu-link customer-logout">

                Log Out

            </button>

        </nav>

    `;

    document.getElementById('customerLogoutButton')
        .addEventListener('click', async function () {

            this.disabled = true;

            try {

                await logout();

            } catch (error) {

                alert('Unable to log out. Please try again.');

                this.disabled = false;

            }

        });
}


// 6. Update customer header

function renderCustomerHeader(user) {

    const name =
        document.getElementById('customerHeaderName');

    if (name) {

        name.textContent = user.fullName;

    }

}


// 7. Update unread notification badge

async function loadNotificationBadge() {

    const badge =
        document.getElementById('notificationBadge');

    if (!badge) {
        return;
    }

    try {

        const result = await customerRequest(
            '/api/notifications/unread-count'
        );

        badge.textContent = result.unreadCount;

        badge.hidden = result.unreadCount === 0;

    } catch (error) {

        console.error(
            'Notification count unavailable:',
            error
        );

    }

}


// 8. Initialize shared customer portal

async function initializeCustomerPortal(activePage) {

    const user = await requireCustomer();

    if (!user) {
        return null;
    }

    renderCustomerNavigation(activePage);

    renderCustomerHeader(user);

    loadNotificationBadge();

    return user;
}