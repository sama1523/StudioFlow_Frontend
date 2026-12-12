// ========================================
// StudioFlow Customer Booking Management
// ========================================


// 1. Booking page state

const bookingsState = {

    user: null,

    bookings: [],

    availableCredits: null,

    policy: null,

    selectedBooking: null,

    submitting: false

};


// 2. Update text content

function setBookingText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}


// 3. Booking page feedback

function showBookingsMessage(message, type = 'danger') {

    const element = document.getElementById(
        'bookingsMessage'
    );

    element.className = `alert alert-${type} mt-4`;

    element.textContent = message;

    element.hidden = false;

}


function clearBookingsMessage() {

    const element = document.getElementById(
        'bookingsMessage'
    );

    element.textContent = '';

    element.hidden = true;

}


// 4. Format booking date in Cairo time

function formatBookingDate(value) {

    const date = new Date(value);

    if (!value || Number.isNaN(date.getTime())) {

        return 'Date unavailable';

    }

    return new Intl.DateTimeFormat('en-GB', {

        timeZone: 'Africa/Cairo',

        weekday: 'long',

        day: 'numeric',

        month: 'long',

        year: 'numeric'

    }).format(date);

}


// 5. Format booking time

function formatBookingTime(value) {

    const date = new Date(value);

    if (!value || Number.isNaN(date.getTime())) {

        return 'Time unavailable';

    }

    return new Intl.DateTimeFormat('en-GB', {

        timeZone: 'Africa/Cairo',

        hour: 'numeric',

        minute: '2-digit',

        hour12: true

    }).format(date);

}


// 6. Generate calendar date information

function getBookingCalendarDate(value) {

    const date = new Date(value);

    if (!value || Number.isNaN(date.getTime())) {

        return {

            day: '--',

            month: 'N/A'

        };

    }

    return {

        day: new Intl.DateTimeFormat('en-GB', {

            timeZone: 'Africa/Cairo',

            day: '2-digit'

        }).format(date),

        month: new Intl.DateTimeFormat('en-GB', {

            timeZone: 'Africa/Cairo',

            month: 'short'

        }).format(date)

    };

}

// 7. Select an appropriate booking image

function getBookingImage(booking) {

    if (booking.category === 'yoga') {

        return 'assets/images/yoga.jpeg';

    }

    if (booking.category === 'pilates') {

        if (/reformer/i.test(booking.className)) {

            return 'assets/images/reformer pilates.jpeg';

        }

        return 'assets/images/mat pilates.jpeg';

    }

    return 'assets/images/placeholder.jpeg';

}


// 8. Generate booking status indicator

function getBookingStatusDetails(status) {

    const statuses = {

        confirmed: {

            label: 'Confirmed',

            className: 'booking-status-confirmed'

        },

        attended: {

            label: 'Attended',

            className: 'booking-status-attended'

        },

        cancelled: {

            label: 'Cancelled',

            className: 'booking-status-cancelled'

        },

        no_show: {

            label: 'No-show',

            className: 'booking-status-no-show'

        }

    };

    return statuses[status] || {

        label: 'Unknown',

        className: 'booking-status-neutral'

    };

}


// 9. Identify upcoming reservations

function isUpcomingBooking(booking) {

    const startTime = new Date(
        booking.startTime
    ).getTime();

    return booking.status === 'confirmed' &&

        booking.sessionStatus === 'scheduled' &&

        Number.isFinite(startTime) &&

        startTime > Date.now();

}


// 10. Separate upcoming reservations and history

function getUpcomingReservations() {

    return bookingsState.bookings

        .filter(isUpcomingBooking)

        .sort((a, b) =>

            new Date(a.startTime) -

            new Date(b.startTime)

        );

}


function getBookingHistory() {

    return bookingsState.bookings

        .filter(booking =>

            !isUpcomingBooking(booking)

        )

        .sort((a, b) =>

            new Date(b.startTime) -

            new Date(a.startTime)

        );

}

// 11. Retrieve personal booking records

async function loadCustomerBookings() {

    const result = await customerRequest(
        '/api/bookings'
    );

    if (!Array.isArray(result.data)) {

        throw new Error(
            'Invalid booking information received.'
        );

    }

    bookingsState.bookings = result.data;

}


// 12. Retrieve available wallet credits

async function loadBookingWallet() {

    const result = await customerRequest(
        '/api/wallet'
    );

    const credits = Number(
        result.availableCredits
    );

    if (!Number.isFinite(credits) || credits < 0) {

        throw new Error(
            'Invalid wallet balance received.'
        );

    }

    bookingsState.availableCredits = credits;

    setBookingText(

        'bookingWalletCredits',

        bookingsState.availableCredits

    );

}


// 13. Retrieve current cancellation policies

async function loadBookingPolicies() {

    const result = await customerRequest(
        '/api/policies'
    );

    const policy = result.data;

    if (

        !policy ||

        !Number.isFinite(
            Number(policy.cancellationHours)
        ) ||

        Number(policy.cancellationHours) < 0 ||

        !Number.isFinite(
            Number(policy.promotionCutoffHours)
        ) ||

        Number(policy.promotionCutoffHours) < 0

    ) {

        throw new Error(
            'Cancellation policy is unavailable.'
        );

    }

    bookingsState.policy = policy;

}

// 14. Determine cancellation eligibility

function getCancellationEligibility(booking) {

    if (!isUpcomingBooking(booking)) {

        return {

            canCancel: false,

            refundable: false,

            refundCredits: null,

            title: 'Cancellation unavailable',

            message:
                'Only upcoming confirmed reservations can be cancelled.',

            className:
                'booking-cancellation-unavailable'

        };

    }

    if (!bookingsState.policy) {

        return {

            canCancel: false,

            refundable: false,

            refundCredits: null,

            title: 'Policy unavailable',

            message:
                'The current cancellation policy could not be retrieved.',

            className:
                'booking-cancellation-unavailable'

        };

    }

    const startTime = new Date(
        booking.startTime
    ).getTime();

    const cancellationHours = Number(
        bookingsState.policy.cancellationHours
    );

    const remainingHours =

        (startTime - Date.now()) /

        (1000 * 60 * 60);

    const refundable =

        remainingHours >= cancellationHours;

    if (refundable) {

        return {

            canCancel: true,

            refundable: true,

            refundCredits: Number(
                booking.creditsUsed
            ),

            title: 'Eligible for a credit refund',

            message:
                `Cancellation is currently outside the ${cancellationHours}-hour late cancellation window.`,

            className: 'booking-refundable'

        };

    }

    return {

        canCancel: true,

        refundable: false,

        refundCredits: 0,

        title: 'Late cancellation',

        message:
            `This reservation begins within ${cancellationHours} hours. Credits are not refundable under the current policy.`,

        className: 'booking-non-refundable'

    };

}


// 15. Calculate cancellation deadline

function getCancellationDeadline(booking) {

    if (!bookingsState.policy) {

        return 'Unavailable';

    }

    const startTime = new Date(
        booking.startTime
    ).getTime();

    const cancellationHours = Number(
        bookingsState.policy.cancellationHours
    );

    const deadline = new Date(

        startTime -

        cancellationHours * 60 * 60 * 1000

    );

    if (Number.isNaN(deadline.getTime())) {

        return 'Unavailable';

    }

    return formatDateTime(deadline);

}

// 16. Render reservation overview

function renderBookingOverview() {

    const upcoming = getUpcomingReservations();

    const attended = bookingsState.bookings.filter(

        booking => booking.status === 'attended'

    );

    const cancelled = bookingsState.bookings.filter(

        booking => booking.status === 'cancelled'

    );

    setBookingText(

        'upcomingBookingCount',

        upcoming.length

    );

    setBookingText(

        'attendedBookingCount',

        attended.length

    );

    setBookingText(

        'cancelledBookingCount',

        cancelled.length

    );

    setBookingText(

        'bookingWalletCredits',

        bookingsState.availableCredits ?? '—'

    );

}

// 17. Generate an upcoming reservation card

function createUpcomingBookingCard(booking) {

    const column = document.createElement('div');

    column.className = 'col-12 col-xl-6';

    const status = getBookingStatusDetails(
        booking.status
    );

    const calendar = getBookingCalendarDate(
        booking.startTime
    );

    const eligibility = getCancellationEligibility(
        booking
    );

    column.innerHTML = `

        <article class="booking-card">

            <div class="booking-card-header">

                <img class="booking-card-image"
                     alt="Studio session">

                <div class="booking-card-heading">

                    <span class="booking-reference">

                        Booking #${esc(booking.id)}

                    </span>

                    <h3 class="booking-card-title">

                        ${esc(booking.className)}

                    </h3>

                    <p class="booking-card-instructor">

                        With ${esc(booking.instructorName)}

                    </p>

                    <span class="booking-status ${status.className}">

                        ${esc(status.label)}

                    </span>

                </div>

            </div>


            <div class="booking-card-body">

                <div class="booking-date-panel">

                    <div class="booking-date-block">

                        <span class="booking-date-day">

                            ${esc(calendar.day)}

                        </span>

                        <span class="booking-date-month">

                            ${esc(calendar.month)}

                        </span>

                    </div>

                    <div class="booking-date-details">

                        <strong>

                            ${esc(formatBookingDate(
                                booking.startTime
                            ))}

                        </strong>

                        <span>

                            ${esc(formatBookingTime(
                                booking.startTime
                            ))}

                            –

                            ${esc(formatBookingTime(
                                booking.endTime
                            ))}

                        </span>

                    </div>

                </div>


                <div class="booking-information-grid">

                    <div class="booking-information-item">

                        <span>Session Type</span>

                        <strong>

                            ${esc(customerLabel(
                                booking.sessionType
                            ))}

                        </strong>

                    </div>

                    <div class="booking-information-item">

                        <span>Gender Eligibility</span>

                        <strong>

                            ${esc(customerLabel(
                                booking.genderEligibility
                            ))}

                        </strong>

                    </div>

                    <div class="booking-information-item">

                        <span>Credits Used</span>

                        <strong>

                            ${esc(booking.creditsUsed)} credits

                        </strong>

                    </div>

                    <div class="booking-information-item">

                        <span>Booking Source</span>

                        <strong>

                            ${esc(customerLabel(
                                booking.bookingSource
                            ))}

                        </strong>

                    </div>

                </div>


                <div class="booking-cancellation-preview
                            ${eligibility.className}">

                    <strong>

                        ${esc(eligibility.title)}

                    </strong>

                    <p>

                        ${esc(eligibility.message)}

                    </p>

                    ${bookingsState.policy ? `

                        <p class="mt-2">

                            Refund deadline:

                            ${esc(getCancellationDeadline(
                                booking
                            ))}

                        </p>

                    ` : ''}

                </div>

            </div>


            <div class="booking-card-actions">

                <a href="schedule.html"
                   class="btn btn-outline-rose">

                    View Schedule

                </a>

                <button type="button"
                        class="btn btn-cancel-booking"
                        disabled>

                    Cancel Booking

                </button>

            </div>

        </article>

    `;

    const image = column.querySelector(
        '.booking-card-image'
    );

    image.src = getBookingImage(booking);

    image.alt = `${booking.className} session`;

    image.addEventListener('error', () => {

        image.src = 'assets/images/placeholder.jpeg';

    }, { once: true });

    const cancelButton = column.querySelector(
        '.btn-cancel-booking'
    );

    cancelButton.dataset.bookingId = String(
        booking.id
    );

    cancelButton.dataset.action = 'cancel';

    cancelButton.disabled = !eligibility.canCancel;

    return column;

}


// 18. Render upcoming reservations

function renderUpcomingReservations() {

    const container = document.getElementById(
        'upcomingBookingsContainer'
    );

    const upcoming = getUpcomingReservations();

    container.replaceChildren();

    setBookingText(

        'upcomingResultCount',

        `${upcoming.length} upcoming ${
            upcoming.length === 1
                ? 'reservation'
                : 'reservations'
        }`

    );

    if (upcoming.length === 0) {

        container.innerHTML = `

            <div class="col-12">

                <div class="dashboard-card text-center py-5">

                    <h3 class="dashboard-heading">

                        Your next session awaits.

                    </h3>

                    <p class="dashboard-muted">

                        You do not have any upcoming reservations.

                    </p>

                    <a href="schedule.html"
                       class="btn btn-rose">

                        Explore Available Sessions

                    </a>

                </div>

            </div>

        `;

        return;

    }

    upcoming.forEach(booking => {

        container.appendChild(

            createUpcomingBookingCard(booking)

        );

    });

}

// 19. Generate a booking history record

function createBookingHistoryItem(booking) {

    const article = document.createElement(
        'article'
    );

    article.className = 'booking-history-item';

    const status = getBookingStatusDetails(
        booking.status
    );

    article.innerHTML = `

        <img class="booking-history-image"
             alt="Studio session">

        <div class="booking-history-main">

            <span class="booking-history-reference">

                Booking #${esc(booking.id)}

            </span>

            <h3 class="booking-history-title">

                ${esc(booking.className)}

            </h3>

            <p class="booking-history-meta">

                With ${esc(booking.instructorName)}

                ·

                ${esc(customerLabel(
                    booking.sessionType
                ))}

            </p>

            <p class="booking-history-meta">

                ${esc(formatBookingDate(
                    booking.startTime
                ))}

                ·

                ${esc(formatBookingTime(
                    booking.startTime
                ))}

            </p>

            ${booking.cancellationReason ? `

                <div class="booking-history-reason">

                    <strong>

                        Cancellation reason:

                    </strong>

                    ${esc(booking.cancellationReason)}

                </div>

            ` : ''}

        </div>

        <div class="booking-history-side">

            <span class="booking-status ${status.className}">

                ${esc(status.label)}

            </span>

            <span class="booking-history-credits">

                ${esc(booking.creditsUsed)} credits

            </span>

            <span class="booking-history-reference">

                Original booking cost

            </span>

        </div>

    `;

    const image = article.querySelector(
        '.booking-history-image'
    );

    image.src = getBookingImage(booking);

    image.alt = `${booking.className} session`;

    image.addEventListener('error', () => {

        image.src = 'assets/images/placeholder.jpeg';

    }, { once: true });

    return article;

}

// 19.1 Filter booking history

function getFilteredBookingHistory() {

    const status = document.getElementById(
        'bookingStatusFilter'
    ).value;

    const category = document.getElementById(
        'bookingCategoryFilter'
    ).value;

    return getBookingHistory().filter(booking => {

        const matchesStatus =

            !status || booking.status === status;

        const matchesCategory =

            !category || booking.category === category;

        return matchesStatus && matchesCategory;

    });

}

// 20. Render filtered booking history

function renderBookingHistory() {

    const container = document.getElementById(
        'bookingHistoryContainer'
    );

    const history = getFilteredBookingHistory();

    const totalHistory = getBookingHistory().length;

    container.replaceChildren();

    setBookingText(

        'historyResultCount',

        `Showing ${history.length} of ${totalHistory} records`

    );

    if (history.length === 0) {

        if (totalHistory === 0) {

            container.innerHTML = `

                <div class="dashboard-card text-center py-5">

                    <h3 class="dashboard-heading">

                        Your journey starts here.

                    </h3>

                    <p class="dashboard-muted mb-0">

                        Previous reservations will appear here.

                    </p>

                </div>

            `;

        } else {

            container.innerHTML = `

                <div class="dashboard-card text-center py-5">

                    <h3 class="dashboard-heading">

                        No matching bookings.

                    </h3>

                    <p class="dashboard-muted">

                        Try changing your selected filters.

                    </p>

                    <button type="button"
                            id="resetHistoryEmptyButton"
                            class="btn btn-outline-rose">

                        Reset Filters

                    </button>

                </div>

            `;

            document.getElementById(
                'resetHistoryEmptyButton'
            ).addEventListener('click', () => {

                document.getElementById(
                    'bookingHistoryFilterForm'
                ).reset();

            });

        }

        return;

    }

    history.forEach(booking => {

        container.appendChild(

            createBookingHistoryItem(booking)

        );

    });

}

// 21. Render the current cancellation policy

function renderCancellationPolicy() {

    const container = document.getElementById(
        'cancellationPolicyContainer'
    );

    const policy = bookingsState.policy;

    if (!policy) {

        container.textContent =
            'The cancellation policy is currently unavailable.';

        return;

    }

    container.innerHTML = `

        <div class="cancellation-policy-summary">

            <div class="cancellation-policy-card">

                <strong>

                    ${esc(policy.cancellationHours)} hours

                </strong>

                <span>

                    Minimum notice for a refundable cancellation.

                </span>

            </div>

            <div class="cancellation-policy-card">

                <strong>

                    ${esc(policy.promotionCutoffHours)} hours

                </strong>

                <span>

                    Automatic waitlist promotion cutoff
                    before a session begins.

                </span>

            </div>

        </div>

        <p class="cancellation-policy-description">

            ${esc(policy.policyText)}

        </p>

    `;

}

// 22. Initialize the booking management page

async function initializeBookings() {

    const portal = document.getElementById(
        'customerPortal'
    );

    const portalMessage = document.getElementById(
        'portalMessage'
    );

    try {

        const user = await initializeCustomerPortal(
            'bookings'
        );

        if (!user) {

            return;

        }

        bookingsState.user = user;

        const results = await Promise.allSettled([

            loadCustomerBookings(),

            loadBookingWallet(),

            loadBookingPolicies()

        ]);

        portal.hidden = false;

        portalMessage.hidden = true;


        // Handle booking retrieval failure

        if (results[0].status === 'rejected') {

            document.getElementById(
                'upcomingBookingsContainer'
            ).textContent =
                'Upcoming reservations are unavailable.';

            document.getElementById(
                'bookingHistoryContainer'
            ).textContent =
                'Booking history is unavailable.';

            setBookingText(
                'upcomingResultCount',
                'Unavailable'
            );

            setBookingText(
                'historyResultCount',
                'Unavailable'
            );

            showBookingsMessage(

                'Unable to retrieve your reservations. Please refresh the page.'

            );

        } else {

            initializeCancellationActions();

            initializeBookingHistoryFilters();

            renderBookingOverview();

            renderUpcomingReservations();

            renderBookingHistory();

        }


        // Handle wallet retrieval failure

        if (results[1].status === 'rejected') {

            bookingsState.availableCredits = null;

            setBookingText(
                'bookingWalletCredits',
                'Unavailable'
            );

        }


        // Handle policy retrieval failure

        if (results[2].status === 'rejected') {

            bookingsState.policy = null;

        }

        renderCancellationPolicy();


        // Display partial availability warning

        if (

            results[0].status === 'fulfilled' &&

            results.some(
                result => result.status === 'rejected'
            )

        ) {

            showBookingsMessage(

                'Some booking information is temporarily unavailable. Please refresh the page.',

                'warning'

            );

        }

    } catch (error) {

        portal.hidden = true;

        portalMessage.hidden = false;

        portalMessage.className =
            'container py-4 alert alert-danger';

        portalMessage.textContent =

            error.message ||

            'Unable to load your booking management page.';

    }

}


// 24. Initialize booking history filters

function initializeBookingHistoryFilters() {

    const form = document.getElementById(
        'bookingHistoryFilterForm'
    );

    const statusFilter = document.getElementById(
        'bookingStatusFilter'
    );

    const categoryFilter = document.getElementById(
        'bookingCategoryFilter'
    );

    statusFilter.addEventListener(
        'change',
        renderBookingHistory
    );

    categoryFilter.addEventListener(
        'change',
        renderBookingHistory
    );

    form.addEventListener('submit', event => {

        event.preventDefault();

        renderBookingHistory();

    });

    form.addEventListener('reset', () => {

        setTimeout(() => {

            renderBookingHistory();

        }, 0);

    });

}

// 25. Display cancellation feedback

function showCancellationMessage(message, type = 'danger') {

    const element = document.getElementById(
        'cancellationModalMessage'
    );

    element.className = `alert alert-${type} mt-3`;
    element.textContent = message;
    element.hidden = false;

}


function clearCancellationMessage() {

    const element = document.getElementById(
        'cancellationModalMessage'
    );

    element.textContent = '';
    element.hidden = true;

}


// 26. Render selected reservation details

function renderCancellationDetails(booking) {

    const container = document.getElementById(
        'cancellationBookingDetails'
    );

    container.innerHTML = `

        <h3 class="booking-card-title">
            ${esc(booking.className)}
        </h3>

        <p>
            Instructor: ${esc(booking.instructorName)}
        </p>

        <p>
            ${esc(formatBookingDate(booking.startTime))}
        </p>

        <p>
            ${esc(formatBookingTime(booking.startTime))}
            –
            ${esc(formatBookingTime(booking.endTime))}
        </p>

        <p>
            Session type:
            ${esc(customerLabel(booking.sessionType))}
        </p>

        <p class="mb-0">
            Booking reference: #${esc(booking.id)}
        </p>

    `;

}


// 27. Render refund eligibility

function renderCancellationRefund(booking) {

    const eligibility = getCancellationEligibility(booking);

    const notice = document.getElementById(
        'cancellationRefundNotice'
    );

    const noticeClass = !eligibility.canCancel
        ? 'is-unavailable'
        : eligibility.refundable
            ? 'is-refundable'
            : 'is-non-refundable';

    notice.className =
        `cancellation-refund-notice ${noticeClass}`;

    notice.innerHTML = `

        <h3>${esc(eligibility.title)}</h3>

        <p>${esc(eligibility.message)}</p>

        <p>
            Refund deadline:
            ${esc(getCancellationDeadline(booking))}
        </p>

        <p>
            The final refund is determined by the server.
            Credits returned to expired packs may not
            increase your available balance.
        </p>

    `;

    setBookingText(
        'cancellationCreditsUsed',
        booking.creditsUsed
    );

    setBookingText(
        'cancellationRefundCredits',
        eligibility.refundCredits ?? 'Unavailable'
    );

    setBookingText(
        'cancellationCurrentCredits',
        bookingsState.availableCredits ?? 'Unavailable'
    );

    setBookingText(
        'cancellationPolicyNotice',
        bookingsState.policy?.policyText ||
        'Cancellation policy unavailable.'
    );

}


// 28. Update cancellation confirmation controls

function updateCancellationConfirmationButton() {

    const button = document.getElementById(
        'confirmCancellationButton'
    );

    const agreement = document.getElementById(
        'cancellationPolicyAgreement'
    );

    const reason = document.getElementById(
        'cancellationReason'
    ).value.trim();

    const booking = bookingsState.selectedBooking;

    button.disabled =

        bookingsState.submitting ||

        !booking ||

        !agreement.checked ||

        reason.length === 0 ||

        reason.length > 255 ||

        !getCancellationEligibility(booking).canCancel;

}


// 29. Open cancellation confirmation modal

async function openCancellationModal(bookingId) {

    if (bookingsState.submitting) {

        return;

    }

    clearBookingsMessage();

    bookingsState.selectedBooking = null;
    bookingsState.submitting = true;

    try {

        const result = await customerRequest(
            `/api/bookings/${bookingId}`
        );

        const booking = result.data;

        await loadBookingPolicies();

        await loadBookingWallet();

        if (!booking || !getCancellationEligibility(booking).canCancel) {

            throw new Error(
                'This reservation is no longer eligible for cancellation.'
            );

        }

        bookingsState.selectedBooking = booking;

        document.getElementById(
            'cancellationReason'
        ).value = '';

        document.getElementById(
            'cancellationPolicyAgreement'
        ).checked = false;

        clearCancellationMessage();

        renderCancellationDetails(booking);

        renderCancellationRefund(booking);

        const modal = bootstrap.Modal.getOrCreateInstance(

            document.getElementById('cancellationModal')

        );

        modal.show();

    } catch (error) {

        bookingsState.selectedBooking = null;

        showBookingsMessage(

            error.message ||
            'Unable to retrieve reservation details.'

        );

    } finally {

        bookingsState.submitting = false;

        updateCancellationConfirmationButton();

    }

}


// 30. Initialize cancellation actions

function initializeCancellationActions() {

    const container = document.getElementById(
        'upcomingBookingsContainer'
    );

    container.addEventListener('click', event => {

        const button = event.target.closest(
            '[data-action="cancel"]'
        );

        if (!button || button.disabled) {

            return;

        }

        const bookingId = Number(
            button.dataset.bookingId
        );

        if (Number.isInteger(bookingId) && bookingId > 0) {

            openCancellationModal(bookingId);

        }

    });

    document.getElementById(
        'cancellationPolicyAgreement'
    ).addEventListener(

        'change',

        updateCancellationConfirmationButton

    );

    document.getElementById(
        'cancellationReason'
    ).addEventListener(

        'input',

        updateCancellationConfirmationButton

    );

    document.getElementById(
        'cancellationModal'
    ).addEventListener('hidden.bs.modal', () => {

        bookingsState.selectedBooking = null;

        clearCancellationMessage();

        updateCancellationConfirmationButton();

    });

    document.getElementById(
    'confirmCancellationButton'
).addEventListener(

    'click',

    submitCancellation

);


document.getElementById(
    'cancellationModal'
).addEventListener('hide.bs.modal', event => {

    if (bookingsState.submitting) {

        event.preventDefault();

    }

});

}

// 31. Manage cancellation submission state

function setCancellationSubmitting(submitting) {

    bookingsState.submitting = submitting;

    const modal = document.getElementById(
        'cancellationModal'
    );

    modal.querySelectorAll(
        '[data-bs-dismiss="modal"]'
    ).forEach(button => {

        button.disabled = submitting;

    });

    document.getElementById(
        'cancellationReason'
    ).disabled = submitting;

    document.getElementById(
        'cancellationPolicyAgreement'
    ).disabled = submitting;

    document.getElementById(
        'confirmCancellationButton'
    ).textContent = submitting

        ? 'Cancelling...'

        : 'Confirm Cancellation';

    updateCancellationConfirmationButton();

}


// 32. Refresh booking information after cancellation

async function refreshBookingData() {

    const results = await Promise.allSettled([

        loadCustomerBookings(),

        loadBookingWallet(),

        loadBookingPolicies(),

        loadNotificationBadge()

    ]);

    if (results[1].status === 'rejected') {

        bookingsState.availableCredits = null;

    }

    if (results[2].status === 'rejected') {

        bookingsState.policy = null;

    }

    if (results[0].status === 'fulfilled') {

        renderBookingOverview();

        renderUpcomingReservations();

        renderBookingHistory();

    } else {

        document.getElementById(
            'upcomingBookingsContainer'
        ).replaceChildren();

        document.getElementById(
            'bookingHistoryContainer'
        ).replaceChildren();

        setBookingText(
            'upcomingResultCount',
            'Unavailable'
        );

        setBookingText(
            'historyResultCount',
            'Unavailable'
        );

        setBookingText(
            'upcomingBookingCount',
            '—'
        );

        setBookingText(
            'attendedBookingCount',
            '—'
        );

        setBookingText(
            'cancelledBookingCount',
            '—'
        );

    }

    setBookingText(

        'bookingWalletCredits',

        bookingsState.availableCredits ?? 'Unavailable'

    );

    renderCancellationPolicy();

    return results.every(

        result => result.status === 'fulfilled'

    );

}


// 33. Submit cancellation request

async function submitCancellation() {

    if (bookingsState.submitting) {

        return;

    }

    const booking = bookingsState.selectedBooking;

    const reason = document.getElementById(
        'cancellationReason'
    ).value.trim();

    const agreement = document.getElementById(
        'cancellationPolicyAgreement'
    ).checked;

    if (!booking) {

        return;

    }

    clearCancellationMessage();

    if (!reason || reason.length > 255) {

        showCancellationMessage(

            'Please enter a cancellation reason of 1–255 characters.'

        );

        return;

    }

    if (!agreement) {

        showCancellationMessage(

            'Please acknowledge the cancellation policy.'

        );

        return;

    }

    const eligibility = getCancellationEligibility(
        booking
    );

    if (!eligibility.canCancel) {

        showCancellationMessage(

            eligibility.message

        );

        updateCancellationConfirmationButton();

        return;

    }

    const previousEligibility = eligibility.refundable;

    const previousPolicy = Number(
        bookingsState.policy.cancellationHours
    );

    setCancellationSubmitting(true);

    let requestSent = false;

    try {

        // Recheck the current server policy.

        await loadBookingPolicies();

        const currentEligibility =
            getCancellationEligibility(booking);

        if (

            !currentEligibility.canCancel ||

            previousEligibility !==
                currentEligibility.refundable ||

            previousPolicy !== Number(
                bookingsState.policy.cancellationHours
            )

        ) {

            renderCancellationRefund(booking);

            document.getElementById(
                'cancellationPolicyAgreement'
            ).checked = false;

            showCancellationMessage(

                'Cancellation conditions have changed. Please review the updated policy.',

                'warning'

            );

            return;

        }


        // Send cancellation request.

        requestSent = true;

        const result = await apiRequest(

            `/api/bookings/${booking.id}/cancel`,

            'PATCH',

            { reason: reason }

        );

        if (result.status === 401) {

            window.location.href = 'login.html';

            return;

        }

        if (!result.ok) {

            showCancellationMessage(

                result.data.message ||

                'Unable to cancel this reservation.'

            );

            if (

                result.status === 404 ||

                result.status === 409 ||

                result.status >= 500

            ) {

                bookingsState.selectedBooking = null;

                await refreshBookingData();

            }

            return;

        }


        // Cancellation confirmed by the backend.

        bookingsState.selectedBooking = null;

        const refreshed = await refreshBookingData();

        setCancellationSubmitting(false);

        bootstrap.Modal.getOrCreateInstance(

            document.getElementById('cancellationModal')

        ).hide();

        if (refreshed) {

            showBookingsMessage(

                'Your reservation has been cancelled successfully. Your booking history and credit balance have been updated.',

                'success'

            );

        } else {

            showBookingsMessage(

                'Your reservation was cancelled successfully, but some information could not be refreshed. Please reload the page.',

                'warning'

            );

        }

    } catch (error) {

        if (requestSent) {

            bookingsState.selectedBooking = null;

            showCancellationMessage(

                'The cancellation result could not be verified. Please refresh your bookings before attempting another cancellation.',

                'warning'

            );

            await refreshBookingData();

        } else {

            showCancellationMessage(

                'Unable to verify the current cancellation policy. Please try again.'

            );

        }

    } finally {

        setCancellationSubmitting(false);

    }

}

// 23. Run after the HTML document loads

document.addEventListener(

    'DOMContentLoaded',

    initializeBookings

);

