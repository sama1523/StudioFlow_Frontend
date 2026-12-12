// StudioFlow administrator customer operations

const operationPage = document.body.dataset.operation;

const operationState = {
    records: [],
    sessions: [],
    selectedSession: null,
    busy: false,
    loading: false,
    detailsModal: null
};

const op = id => document.getElementById(id);

// Page configuration

const operationConfig = {

    customers: {
        title: 'Manage Customers',
        description: 'Manage customer accounts and monitor studio membership.',
        tableTitle: 'Customer Directory',
        endpoint: '/api/users',
        statuses: ['active', 'inactive']
    },

    bookings: {
        title: 'Manage Bookings',
        description: 'Monitor customer reservations and booking history.',
        tableTitle: 'Booking Register',
        endpoint: '/api/bookings/admin',
        statuses: [
            'confirmed',
            'cancelled',
            'attended',
            'no_show'
        ]
    },

    waitlist: {
        title: 'Manage Waitlist',
        description: 'Monitor waiting customers and automatic booking promotions.',
        tableTitle: 'Waitlist Register',
        endpoint: '/api/waitlist/admin',
        statuses: [
            'waiting',
            'promoted',
            'skipped',
            'left',
            'cancelled'
        ]
    },

    attendance: {
        title: 'Manage Attendance',
        description: 'Record attendance and no-shows after scheduled sessions end.',
        tableTitle: 'Attendance Register',
        statuses: [
            'confirmed',
            'attended',
            'no_show'
        ]
    }
};

// Shared administrator layout

function buildOperationsLayout() {

    const config = operationConfig[operationPage];

    op('operationsPortal').innerHTML = `

        <header class="admin-header">

            <div class="d-flex align-items-center gap-3">

                <button class="btn btn-outline-rose d-lg-none"
                        data-bs-toggle="collapse"
                        data-bs-target="#adminSidebar">
                    Menu
                </button>

                <a href="admin.html" class="brand-name">
                    StudioFlow
                </a>

                <span class="admin-header-label">
                    Studio Management
                </span>

            </div>

            <div class="admin-account">

                <div>
                    <strong id="adminHeaderName"></strong>
                    <small>Administrator</small>
                </div>

                <div id="adminAvatar"
                     class="admin-avatar"></div>

            </div>

        </header>

        <div class="admin-layout">

            <aside id="adminSidebar"
                   class="admin-sidebar collapse d-lg-block">

                <div id="adminNavigation"></div>

            </aside>

            <main class="admin-main">

                <section class="admin-welcome">

                    <div>

                        <p class="section-label">
                            Customer Operations
                        </p>

                        <h1>${esc(config.title)}</h1>

                        <p>${esc(config.description)}</p>

                    </div>

                </section>

                <div id="operationsMessage"
                     class="alert mt-4"
                     role="status"
                     hidden></div>

                <section id="operationsMetrics"
                         class="admin-kpi-grid mt-4"></section>

                <section class="admin-panel mt-4">

                    <div class="admin-panel-heading">

                        <h2>${esc(config.tableTitle)}</h2>

                        <button id="operationsRefresh"
                                class="btn btn-outline-rose">
                            Refresh
                        </button>

                    </div>

                    <div id="operationsNotice"
                         class="finance-note mb-3"
                         hidden></div>

                    <div id="operationsSessionArea"
                         class="mb-3"
                         hidden>

                        <label for="operationsSession"
                               class="form-label">
                            Select Session
                        </label>

                        <select id="operationsSession"
                                class="form-select">

                            <option value="">
                                Select a session
                            </option>

                        </select>

                    </div>

                    <div class="management-filters">

                        <input id="operationsSearch"
                               class="form-control"
                               type="search"
                               placeholder="Search records..."
                               aria-label="Search records">

                        <select id="operationsStatus"
                                class="form-select"
                                aria-label="Filter by status">

                            <option value="all">
                                All statuses
                            </option>

                            ${config.statuses.map(status => `

                                <option value="${status}">
                                    ${operationPage === 'attendance'
                                        && status === 'confirmed'
                                        ? 'Pending Attendance'
                                        : esc(adminLabel(status))}
                                </option>

                            `).join('')}

                        </select>

                    </div>

                    <p id="operationsRecordCount"
                       class="management-result-count"></p>

                    <div id="operationsTable"></div>

                </section>

            </main>

        </div>

        <div class="modal fade"
             id="operationsDetailsModal"
             tabindex="-1"
             aria-labelledby="operationsDetailsTitle"
             aria-hidden="true">

            <div class="modal-dialog modal-lg modal-dialog-scrollable">

                <div class="modal-content management-modal">

                    <div class="modal-header">

                        <h2 id="operationsDetailsTitle"
                            class="modal-title fs-4">
                            Record Details
                        </h2>

                        <button type="button"
                                class="btn-close"
                                data-bs-dismiss="modal"
                                aria-label="Close"></button>

                    </div>

                    <div id="operationsDetailsBody"
                         class="modal-body"></div>

                    <div class="modal-footer">

                        <button type="button"
                                class="btn btn-outline-rose"
                                data-bs-dismiss="modal">
                            Close
                        </button>

                    </div>

                </div>

            </div>

        </div>
    `;
}

// Messages

function operationMessage(message, type = 'danger') {

    const element = op('operationsMessage');

    element.className = `alert alert-${type} mt-4`;

    element.textContent = message;

    element.hidden = false;
}

function clearOperationMessage() {

    op('operationsMessage').hidden = true;

    op('operationsMessage').textContent = '';
}

function operationNotice(message) {

    op('operationsNotice').textContent = message;

    op('operationsNotice').hidden = !message;
}

// Formatting helpers

function operationValue(value) {

    return esc(value ?? '—');
}

function operationDate(value) {

    return esc(adminFormatDateTime(value));
}

function operationStatus(record) {

    if (operationPage === 'customers') {

        return Number(record.isActive)
            ? 'active'
            : 'inactive';
    }

    return record.status;
}

function operationBadge(status) {

    if (
        operationPage === 'attendance' &&
        status === 'confirmed'
    ) {

        return `
            <span class="admin-status admin-status-pending">
                Pending Attendance
            </span>
        `;
    }

    return adminStatusBadge(status);
}

function operationDescription(title, ...details) {

    return `

        <div class="finance-record-description">

            <strong>${operationValue(title)}</strong>

            ${details.map(detail => `

                <small class="d-block finance-muted">
                    ${operationValue(detail)}
                </small>

            `).join('')}

        </div>
    `;
}

function operationButton(
    action,
    id,
    label,
    style = 'btn-outline-rose'
) {

    return `

        <button type="button"
                class="btn btn-sm ${style}"
                data-action="${action}"
                data-id="${Number(id)}">

            ${esc(label)}

        </button>
    `;
}

// KPI cards

function renderOperationMetrics() {

    const records = operationState.records;

    const count = status => records.filter(
        record => operationStatus(record) === status
    ).length;

    let metrics = [];

    switch (operationPage) {

        case 'customers':

            metrics = [
                ['Total Customers', records.length],
                ['Active Customers', count('active')],
                ['Inactive Customers', count('inactive')]
            ];

            break;

        case 'bookings':

            metrics = [
                ['Total Bookings', records.length],
                ['Confirmed', count('confirmed')],
                ['Cancelled', count('cancelled')],
                ['Attended', count('attended')],
                ['No-Shows', count('no_show')]
            ];

            break;

        case 'waitlist':

            metrics = [
                ['Total Entries', records.length],
                ['Currently Waiting', count('waiting')],
                ['Promoted', count('promoted')],
                ['Skipped', count('skipped')],
                ['Left', count('left')],
                ['Cancelled', count('cancelled')]
            ];

            break;

        case 'attendance':

            metrics = [
                ['Registered Customers', records.length],
                ['Pending Attendance', count('confirmed')],
                ['Attended', count('attended')],
                ['No-Shows', count('no_show')]
            ];

            break;
    }

    op('operationsMetrics').innerHTML = metrics.map(
        ([label, value]) => `

            <article class="admin-kpi-card">

                <p class="admin-kpi-label">
                    ${esc(label)}
                </p>

                <h2 class="admin-kpi-value">
                    ${esc(value)}
                </h2>

            </article>

        `
    ).join('');
}

// Retrieve session options

async function loadOperationSessions() {

    const result = await adminRequest(
        '/api/sessions/admin'
    );

    operationState.sessions = result.data;

    const select = op('operationsSession');

    const previousValue = select.value;

    select.replaceChildren();

    const placeholder = document.createElement('option');

    placeholder.value = '';

    placeholder.textContent = operationPage === 'attendance'
        ? 'Select a session'
        : 'All sessions';

    select.appendChild(placeholder);

    operationState.sessions.forEach(session => {

        const option = document.createElement('option');

        option.value = session.id;

        option.textContent =

            `#${session.id} — ` +
            `${session.className || 'Session'} — ` +
            `${adminFormatDateTime(session.startTime)} — ` +
            `${adminLabel(session.status)}`;

        select.appendChild(option);
    });

    if (
        operationState.sessions.some(
            session => String(session.id) === previousValue
        )
    ) {

        select.value = previousValue;
    }

    op('operationsSessionArea').hidden = false;
}

// Retrieve operation records

async function loadOperationRecords() {

    if (operationState.loading) return;

    operationState.loading = true;

    op('operationsRefresh').disabled = true;

    op('operationsSession').disabled = true;

    try {

        if (operationPage === 'attendance') {

            const sessionId = Number(
                op('operationsSession').value
            );

            operationState.selectedSession =
                operationState.sessions.find(
                    session => Number(session.id) === sessionId
                ) || null;

            if (!operationState.selectedSession) {

                operationState.records = [];

                operationNotice(
                    'Select a session to view its attendance register.'
                );

            } else {

                const result = await adminRequest(
                    `/api/attendance/session/${sessionId}`
                );

                operationState.records = result.data;

                operationState.selectedSession.status =
                    result.session.status;

                const session = operationState.selectedSession;

                if (session.status !== 'scheduled') {

                    operationNotice(
                        `This session is ${session.status}. Its attendance register is read-only.`
                    );

                } else if (!attendanceCanBeMarked()) {

                    operationNotice(
                        'Attendance can only be recorded after the session ends.'
                    );

                } else {

                    operationNotice(
                        'Record each confirmed customer as attended or no-show before completing the session.'
                    );
                }
            }

        } else {

            const result = await adminRequest(
                operationConfig[operationPage].endpoint
            );

            operationState.records = result.data;
        }

        renderOperationMetrics();

        renderOperationTable();

    } finally {

        operationState.loading = false;

        op('operationsRefresh').disabled = false;

        op('operationsSession').disabled = false;
    }
}

// Search and filter

function filteredOperationRecords() {

    const search = op('operationsSearch')
        .value.trim().toLowerCase();

    const status = op('operationsStatus').value;

    const sessionId = op('operationsSession').value;

    return operationState.records.filter(record => {

        const searchable = Object.values(record)
            .filter(value => value !== null)
            .join(' ')
            .toLowerCase();

        const matchesSearch =
            searchable.includes(search);

        const matchesStatus =
            status === 'all' ||
            operationStatus(record) === status;

        const matchesSession =

            !['bookings', 'waitlist'].includes(operationPage) ||

            !sessionId ||

            String(record.sessionId) === sessionId;

        return matchesSearch &&
            matchesStatus &&
            matchesSession;
    });
}

// Customer directory

function renderCustomers(records) {

    const headings = [

        'Customer',
        'Gender',
        'Experience',
        'Weekly Goal',
        'Joined',
        'Status',
        'Actions'
    ];

    const rows = records.map(customer => {

        const active = Number(customer.isActive) === 1;

        return [

            operationDescription(
                customer.fullName,
                customer.email,
                `Customer #${customer.id}`
            ),

            operationValue(
                adminLabel(customer.gender)
            ),

            operationValue(
                adminLabel(customer.experienceLevel)
            ),

            operationValue(customer.weeklyGoal),

            operationDate(customer.createdAt),

            operationBadge(
                active ? 'active' : 'inactive'
            ),

            `
                <div class="d-flex flex-wrap gap-2">

                    ${operationButton(
                        'details',
                        customer.id,
                        'View'
                    )}

                    ${operationButton(
                        'status',
                        customer.id,
                        active ? 'Deactivate' : 'Activate',
                        active
                            ? 'btn-outline-danger'
                            : 'btn-outline-success'
                    )}

                </div>
            `
        ];
    });

    renderAdminTable(
        'operationsTable',
        headings,
        rows,
        'No matching customers found.'
    );
}

// Booking register

function renderBookings(records) {

    const headings = [

        'Booking',
        'Customer',
        'Session',
        'Credits',
        'Source',
        'Status',
        'Actions'
    ];

    const rows = records.map(booking => [

        operationDescription(
            `#${booking.id}`,
            adminFormatDateTime(booking.bookedAt)
        ),

        operationDescription(
            booking.customerName,
            booking.customerEmail
        ),

        operationDescription(
            booking.className,
            booking.instructorName,
            adminFormatDateTime(booking.startTime)
        ),

        operationValue(booking.creditsUsed),

        operationValue(
            adminLabel(booking.bookingSource)
        ),

        operationBadge(booking.status),

        operationButton(
            'details',
            booking.id,
            'View Details'
        )
    ]);

    renderAdminTable(
        'operationsTable',
        headings,
        rows,
        'No matching bookings found.'
    );
}

// Waitlist queue position

function operationQueuePosition(record) {

    if (record.status !== 'waiting') {

        return '—';
    }

    // The administrator API returns entries ordered
    // by joinedAt and ID.

    const queue = operationState.records.filter(
        entry =>

            Number(entry.sessionId) ===
                Number(record.sessionId) &&

            entry.status === 'waiting'
    );

    const position = queue.findIndex(
        entry => Number(entry.id) === Number(record.id)
    );

    return position >= 0 ? position + 1 : '—';
}

// Waitlist register

function renderWaitlist(records) {

    const headings = [

        'Entry',
        'Customer',
        'Session',
        'Queue Position',
        'Joined',
        'Status',
        'Actions'
    ];

    const rows = records.map(entry => [

        operationValue(`#${entry.id}`),

        operationDescription(
            entry.customerName,
            entry.customerEmail
        ),

        operationDescription(
            entry.className,
            `Session #${entry.sessionId}`
        ),

        operationValue(
            operationQueuePosition(entry)
        ),

        operationDate(entry.joinedAt),

        operationBadge(entry.status),

        operationButton(
            'details',
            entry.id,
            'View Details'
        )
    ]);

    renderAdminTable(
        'operationsTable',
        headings,
        rows,
        'No matching waitlist entries found.'
    );
}

// Attendance eligibility

function attendanceCanBeMarked() {

    const session = operationState.selectedSession;

    if (!session || session.status !== 'scheduled') {

        return false;
    }

    const endTime = new Date(session.endTime).getTime();

    return Number.isFinite(endTime) &&
        endTime <= Date.now();
}

// Attendance register

function renderAttendance(records) {

    const headings = [

        'Booking',
        'Customer',
        'Credits Used',
        'Attendance',
        'Recorded At',
        'Actions'
    ];

    const rows = records.map(record => {

        const canMark =

            record.status === 'confirmed' &&

            attendanceCanBeMarked();

        return [

            operationValue(`#${record.bookingId}`),

            operationDescription(
                record.customerName,
                `Customer #${record.customerId}`
            ),

            operationValue(record.creditsUsed),

            operationBadge(record.status),

            operationDate(record.markedAt),

            canMark

                ? `
                    <div class="d-flex flex-wrap gap-2">

                        ${operationButton(
                            'attended',
                            record.bookingId,
                            'Mark Attended',
                            'btn-outline-success'
                        )}

                        ${operationButton(
                            'no_show',
                            record.bookingId,
                            'Mark No-Show',
                            'btn-outline-danger'
                        )}

                    </div>
                `

                : '<span class="finance-muted">No actions</span>'
        ];
    });

    renderAdminTable(
        'operationsTable',
        headings,
        rows,
        operationState.selectedSession
            ? 'No matching attendance records found.'
            : 'Select a session to view attendance.'
    );
}

// Render current operation table

function renderOperationTable() {

    const records = filteredOperationRecords();

    op('operationsRecordCount').textContent =

        `Showing ${records.length} of ` +
        `${operationState.records.length} records`;

    switch (operationPage) {

        case 'customers':
            renderCustomers(records);
            break;

        case 'bookings':
            renderBookings(records);
            break;

        case 'waitlist':
            renderWaitlist(records);
            break;

        case 'attendance':
            renderAttendance(records);
            break;
    }
}

// Details modal

function showOperationDetails(title, fields) {

    op('operationsDetailsTitle').textContent = title;

    op('operationsDetailsBody').innerHTML = `

        <div class="row g-3">

            ${fields.map(([label, value]) => `

                <div class="col-md-6">

                    <div class="border rounded p-3 h-100">

                        <small class="finance-muted d-block">

                            ${esc(label)}

                        </small>

                        <strong>

                            ${operationValue(value)}

                        </strong>

                    </div>

                </div>

            `).join('')}

        </div>
    `;

    operationState.detailsModal.show();
}

// Customer details

async function viewCustomerDetails(id) {

    const result = await adminRequest(
        `/api/users/${id}`
    );

    const customer = result.data;

    showOperationDetails(

        'Customer Details',

        [
            ['Customer ID', customer.id],
            ['Full Name', customer.fullName],
            ['Email', customer.email],
            ['Gender', adminLabel(customer.gender)],
            ['Experience', adminLabel(customer.experienceLevel)],
            ['Weekly Goal', customer.weeklyGoal],
            [
                'Account Status',
                Number(customer.isActive)
                    ? 'Active'
                    : 'Inactive'
            ],
            [
                'Registered At',
                adminFormatDateTime(customer.createdAt)
            ]
        ]
    );
}

// Booking details

function viewBookingDetails(booking) {

    showOperationDetails(

        'Booking Details',

        [
            ['Booking ID', booking.id],
            ['Customer ID', booking.userId],
            ['Customer', booking.customerName],
            ['Email', booking.customerEmail],
            ['Session ID', booking.sessionId],
            ['Class', booking.className],
            ['Instructor', booking.instructorName],
            ['Session Type', adminLabel(booking.sessionType)],
            ['Start Time', adminFormatDateTime(booking.startTime)],
            ['End Time', adminFormatDateTime(booking.endTime)],
            ['Credits Used', booking.creditsUsed],
            ['Booking Status', adminLabel(booking.status)],
            ['Session Status', adminLabel(booking.sessionStatus)],
            ['Booking Source', adminLabel(booking.bookingSource)],
            ['Booked At', adminFormatDateTime(booking.bookedAt)],
            ['Cancelled At', adminFormatDateTime(booking.cancelledAt)],
            ['Cancellation Reason', booking.cancellationReason]
        ]
    );
}

// Waitlist details

function viewWaitlistDetails(entry) {

    showOperationDetails(

        'Waitlist Details',

        [
            ['Entry ID', entry.id],
            ['Customer ID', entry.userId],
            ['Customer', entry.customerName],
            ['Email', entry.customerEmail],
            ['Session ID', entry.sessionId],
            ['Class', entry.className],
            ['Queue Position', operationQueuePosition(entry)],
            ['Status', adminLabel(entry.status)],
            ['Joined At', adminFormatDateTime(entry.joinedAt)],
            ['Processed At', adminFormatDateTime(entry.processedAt)],
            ['Status Reason', entry.statusReason],
            ['Promoted Booking ID', entry.promotedBookingId]
        ]
    );
}

// Activate or deactivate customer

async function changeCustomerStatus(customer) {

    if (operationState.busy) return;

    operationState.busy = true;

    const isActive = !Number(customer.isActive);

    const action = isActive ? 'Activate' : 'Deactivate';

    try {

        const confirmed = await financeConfirm(

            `${action} Customer`,

            `${action} the account belonging to ` +
            `${customer.fullName}? Existing records will be preserved.`,

            action
        );

        if (!confirmed) return;

        const result = await adminRequest(

            `/api/users/${customer.id}/status`,

            'PATCH',

            { isActive }
        );

        try {

            await loadOperationRecords();

            operationMessage(
                result.message,
                'success'
            );

        } catch (error) {

            operationMessage(
                'Account status updated. Refresh the customer directory.',
                'warning'
            );
        }

    } catch (error) {

        operationMessage(error.message);

    } finally {

        operationState.busy = false;
    }
}

// Mark attendance

async function updateOperationAttendance(record, status) {

    if (
        operationState.busy ||
        operationState.loading ||
        record.status !== 'confirmed' ||
        !attendanceCanBeMarked()
    ) {

        return;
    }

    operationState.busy = true;

    const label = status === 'attended'
        ? 'Attended'
        : 'No-Show';

    try {

        const confirmed = await financeConfirm(

            `Mark ${label}`,

            `Record ${record.customerName} as ${label}? ` +
            'Attendance cannot be changed through this register after submission.',

            `Confirm ${label}`
        );

        if (!confirmed) return;

        const result = await adminRequest(

            `/api/attendance/${record.bookingId}`,

            'PATCH',

            { status }
        );

        try {

            await loadOperationRecords();

            operationMessage(
                result.message,
                'success'
            );

        } catch (error) {

            operationMessage(
                'Attendance recorded. Refresh the register.',
                'warning'
            );
        }

    } catch (error) {

        operationMessage(error.message);

        if (error.status === 409) {

            try {

                await loadOperationRecords();

            } catch (refreshError) {

                console.error(refreshError);
            }
        }

    } finally {

        operationState.busy = false;
    }
}

// Handle table actions

async function handleOperationAction(event) {

    const button = event.target.closest('[data-action]');

    if (
        !button ||
        operationState.busy ||
        operationState.loading
    ) {

        return;
    }

    const id = Number(button.dataset.id);

    const action = button.dataset.action;

    const record = operationState.records.find(
        item => Number(
            operationPage === 'attendance'
                ? item.bookingId
                : item.id
        ) === id
    );

    if (!record) return;

    clearOperationMessage();

    try {

        if (operationPage === 'customers') {

            if (action === 'details') {

                await viewCustomerDetails(id);

            } else if (action === 'status') {

                await changeCustomerStatus(record);
            }

        } else if (
            operationPage === 'bookings' &&
            action === 'details'
        ) {

            viewBookingDetails(record);

        } else if (
            operationPage === 'waitlist' &&
            action === 'details'
        ) {

            viewWaitlistDetails(record);

        } else if (
            operationPage === 'attendance' &&
            ['attended', 'no_show'].includes(action)
        ) {

            await updateOperationAttendance(
                record,
                action
            );
        }

    } catch (error) {

        operationMessage(error.message);
    }
}

// Initialize page

document.addEventListener('DOMContentLoaded', async () => {

    try {

        if (!operationConfig[operationPage]) {

            throw new Error('Invalid management page.');
        }

        buildOperationsLayout();

        const user = await initializeAdminPortal(
            operationPage
        );

        if (!user) return;

        operationState.detailsModal = new bootstrap.Modal(
            op('operationsDetailsModal')
        );

        op('operationsLoading').hidden = true;

        op('operationsPortal').hidden = false;

        op('operationsSearch').addEventListener(
            'input',
            renderOperationTable
        );

        op('operationsStatus').addEventListener(
            'change',
            renderOperationTable
        );

        op('operationsTable').addEventListener(
            'click',
            handleOperationAction
        );

        op('operationsRefresh').addEventListener(
            'click',
            async () => {

                if (
                    operationState.busy ||
                    operationState.loading
                ) return;

                clearOperationMessage();

                try {

                    if (operationPage !== 'customers') {

                        await loadOperationSessions();
                    }

                    await loadOperationRecords();

                } catch (error) {

                    operationMessage(error.message);
                }
            }
        );

        op('operationsSession').addEventListener(
            'change',
            async () => {

                if (
                    operationState.busy ||
                    operationState.loading
                ) {

                    if (operationPage === 'attendance') {

                        op('operationsSession').value =
                            operationState.selectedSession?.id || '';
                    }

                    return;
                }

                clearOperationMessage();

                try {

                    if (operationPage === 'attendance') {

                        await loadOperationRecords();

                    } else {

                        renderOperationTable();
                    }

                } catch (error) {

                    operationState.records = [];

                    renderOperationMetrics();

                    renderOperationTable();

                    operationMessage(error.message);
                }
            }
        );

        if (operationPage !== 'customers') {

            await loadOperationSessions();
        }

        if (operationPage === 'bookings') {

            operationNotice(
                'Monitor reservations and cancellation history. Customer cancellations follow the studio cancellation policy.'
            );
        }

        if (operationPage === 'waitlist') {

            operationNotice(
                'Waitlist promotion is automatic when eligible spaces become available. Customer identities are restricted to administrators.'
            );
        }

        await loadOperationRecords();

    } catch (error) {

        if (op('operationsPortal').hidden) {

            op('operationsLoading').textContent =
                error.message;

        } else {

            operationMessage(error.message);
        }
    }
});