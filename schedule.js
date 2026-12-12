// ========================================
// StudioFlow Session Browsing and Booking
// ========================================


// 1. Page state

const scheduleState = {

    user: null,

    sessions: [],

    instructors: [],

    classes: [],

    bookings: [],

    waitlist: [],

    availableCredits: null,

    activePacks: 0,

    policy: null,

    selectedSession: null,

    submitting: false

};


// 2. Update page text

function setScheduleText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}


// 3. Display feedback messages

function showScheduleMessage(message, type = 'danger') {

    const element =
        document.getElementById('scheduleMessage');

    element.className = `alert alert-${type} mt-4`;

    element.textContent = message;

    element.hidden = false;

}


function clearScheduleMessage() {

    const element =
        document.getElementById('scheduleMessage');

    element.hidden = true;

    element.textContent = '';

}


// 4. Format session dates

function formatSessionDate(value) {

    return new Date(value).toLocaleDateString('en-GB', {

        weekday: 'long',

        day: 'numeric',

        month: 'long',

        year: 'numeric',

        timeZone: 'Africa/Cairo'

    });

}


// 5. Format session times

function formatSessionTime(value) {

    return new Date(value).toLocaleTimeString('en-GB', {

        hour: 'numeric',

        minute: '2-digit',

        hour12: true,

        timeZone: 'Africa/Cairo'

    });

}


// 6. Validate local image paths

function getScheduleImage(path) {

    const allowedPath =
        /^assets\/images\/[a-zA-Z0-9 _-]+\.(jpeg|jpg|png|webp)$/i;

    if (
        typeof path === 'string' &&
        allowedPath.test(path)
    ) {

        return path;

    }

    return 'assets/images/placeholder.jpeg';

}


// 7. Populate dynamic filter options

function populateFilterOptions(
    elementId,
    records,
    labelProperty
) {

    const select =
        document.getElementById(elementId);

    while (select.options.length > 1) {

        select.remove(1);

    }

    records.forEach(record => {

        const option =
            document.createElement('option');

        option.value = record.id;

        option.textContent = record[labelProperty];

        select.appendChild(option);

    });

}


// 8. Retrieve instructor and class information

async function loadFilterOptions() {

    const [instructors, classes] = await Promise.all([

        customerRequest('/api/instructors'),

        customerRequest('/api/classes')

    ]);

    scheduleState.instructors = instructors.data;

    scheduleState.classes = classes.data;

    populateFilterOptions(

        'instructorFilter',

        scheduleState.instructors,

        'fullName'

    );

    populateFilterOptions(

        'classFilter',

        scheduleState.classes,

        'name'

    );

}


// 9. Retrieve customer credit wallet

async function loadScheduleWallet() {

    const result = await customerRequest(
        '/api/wallet'
    );

    scheduleState.availableCredits =
        Number(result.availableCredits);

    scheduleState.activePacks =
        Number(result.activePacks);

    setScheduleText(

        'scheduleCredits',

        scheduleState.availableCredits

    );

    const count = scheduleState.activePacks;

    setScheduleText(

        'scheduleActivePacks',

        count === 1

            ? '1 active class pack'

            : `${count} active class packs`

    );

}


// 10. Retrieve customer reservations

async function loadCustomerReservations() {

    const [bookings, waitlist] = await Promise.all([

        customerRequest('/api/bookings'),

        customerRequest('/api/waitlist')

    ]);

    scheduleState.bookings = bookings.data;

    scheduleState.waitlist = waitlist.data;

}


// 11. Retrieve studio policies

async function loadSchedulePolicies() {

    const result = await customerRequest(
        '/api/policies'
    );

    scheduleState.policy = result.data;

    renderSchedulePolicies();

}


// 12. Render current studio policies

function renderSchedulePolicies() {

    const policy = scheduleState.policy;

    const container =
        document.getElementById(
            'bookingPolicyContainer'
        );

    container.innerHTML = `

        <div class="row g-3 mb-3">

            <div class="col-md-6">

                <div class="policy-summary-card">

                    <strong>

                        ${esc(policy.cancellationHours)} hours

                    </strong>

                    <span>

                        Cancellation window for credit refunds

                    </span>

                </div>

            </div>

            <div class="col-md-6">

                <div class="policy-summary-card">

                    <strong>

                        ${esc(policy.promotionCutoffHours)} hours

                    </strong>

                    <span>

                        Automatic waitlist promotion cutoff

                    </span>

                </div>

            </div>

        </div>

        <div class="booking-policy-text">

            ${esc(policy.policyText)}

        </div>

    `;

}


// 13. Construct session filter parameters

function buildSessionQuery() {

    const parameters = new URLSearchParams();

    const filters = {

        category: 'categoryFilter',

        difficultyLevel: 'difficultyFilter',

        instructorId: 'instructorFilter',

        sessionType: 'sessionTypeFilter',

        genderEligibility: 'genderFilter',

        classId: 'classFilter'

    };

    Object.entries(filters).forEach(([key, id]) => {

        const value =
            document.getElementById(id).value;

        if (value) {

            parameters.set(key, value);

        }

    });

    const from =
        document.getElementById('fromFilter').value;

    const to =
        document.getElementById('toFilter').value;

    if (from && to && from > to) {

        throw new Error(
            'The starting date cannot be after the ending date.'
        );

    }

    return {

        parameters,

        from,

        to

    };

}


// 14. Filter session dates using Cairo calendar dates

function getCairoCalendarDate(value) {

    const parts = new Intl.DateTimeFormat('en-GB', {

        year: 'numeric',

        month: '2-digit',

        day: '2-digit',

        timeZone: 'Africa/Cairo'

    }).formatToParts(new Date(value));

    const year =
        parts.find(part => part.type === 'year').value;

    const month =
        parts.find(part => part.type === 'month').value;

    const day =
        parts.find(part => part.type === 'day').value;

    return `${year}-${month}-${day}`;

}


function filterSessionDates(sessions, from, to) {

    return sessions.filter(session => {

        const date =
            getCairoCalendarDate(session.startTime);

        if (from && date < from) {

            return false;

        }

        if (to && date > to) {

            return false;

        }

        return true;

    });

}


// 15. Retrieve available sessions

async function loadSessions() {

    const container =
        document.getElementById('sessionsContainer');

    const applyButton =
        document.getElementById('applyFiltersButton');

    const resetButton =
        document.getElementById('resetFiltersButton');

    try {

        const { parameters, from, to } =
            buildSessionQuery();

        applyButton.disabled = true;

        resetButton.disabled = true;

        scheduleState.sessions = [];

        container.innerHTML = `

            <div class="col-12">

                <p class="dashboard-muted">

                    Retrieving available sessions...

                </p>

            </div>

        `;

        setScheduleText(

            'sessionResultCount',

            'Loading sessions...'

        );

        const query = parameters.toString();

        const endpoint = query

            ? `/api/sessions?${query}`

            : '/api/sessions';

        const result =
            await customerRequest(endpoint);

        const availableSessions = result.data.filter(

            session =>

                session.status === 'scheduled' &&

                new Date(session.startTime).getTime()
                    > Date.now()

        );

        scheduleState.sessions = filterSessionDates(

            availableSessions,

            from,

            to

        ).sort((first, second) =>

            new Date(first.startTime) -
            new Date(second.startTime)

        );

        renderSessions();

    } catch (error) {

        scheduleState.sessions = [];

        container.innerHTML = '';

        const message = document.createElement('div');

        message.className = 'alert alert-warning';

        message.textContent = error.message;

        container.appendChild(message);

        setScheduleText(

            'sessionResultCount',

            'Sessions unavailable'

        );

    } finally {

        applyButton.disabled = false;

        resetButton.disabled = false;

    }

}


// 16. Check existing confirmed bookings

function hasConfirmedBooking(sessionId) {

    return scheduleState.bookings.some(booking =>

        Number(booking.sessionId) === Number(sessionId) &&

        booking.status === 'confirmed'

    );

}


// 17. Check active waitlist membership

function hasActiveWaitlistEntry(sessionId) {

    return scheduleState.waitlist.some(entry =>

        Number(entry.sessionId) === Number(sessionId) &&

        entry.status === 'waiting'

    );

}


// 18. Check gender eligibility

function checkGenderEligibility(session) {

    const gender = scheduleState.user.gender;

    if (session.genderEligibility === 'mixed') {

        return true;

    }

    if (session.genderEligibility === 'women_only') {

        return gender === 'female';

    }

    if (session.genderEligibility === 'men_only') {

        return gender === 'male';

    }

    return false;

}


// 19. Check waitlist promotion cutoff

function isWaitlistOpen(session) {

    if (!scheduleState.policy) {

        return false;

    }

    const cutoffMilliseconds =

        Number(
            scheduleState.policy.promotionCutoffHours
        ) * 60 * 60 * 1000;

    const remainingTime =

        new Date(session.startTime).getTime() -
        Date.now();

    return remainingTime > cutoffMilliseconds;

}


// 20. Determine the appropriate session action

function getSessionAction(session) {

    if (hasConfirmedBooking(session.id)) {

        return {

            type: 'link',

            label: 'Manage Booking',

            page: 'bookings.html',

            note: 'You already have a confirmed booking.',

            noteClass: 'confirmed'

        };

    }

    if (hasActiveWaitlistEntry(session.id)) {

        return {

            type: 'link',

            label: 'View My Waitlist',

            page: 'waitlist.html',

            note: 'You are already on the waitlist.',

            noteClass: 'waiting'

        };

    }

    if (
        !scheduleState.user.gender &&
        session.genderEligibility !== 'mixed'
    ) {

        return {

            type: 'link',

            label: 'Complete My Profile',

            page: 'profile.html',

            note: 'Gender information is required for this session.',

            noteClass: 'restricted'

        };

    }

    if (!checkGenderEligibility(session)) {

        return {

            type: 'disabled',

            label: 'Not Eligible',

            note: 'This session has a gender eligibility restriction.',

            noteClass: 'restricted'

        };

    }

    if (session.availableSpaces <= 0) {

        if (!isWaitlistOpen(session)) {

            return {

                type: 'disabled',

                label: 'Waitlist Closed',

                note: 'The waitlist promotion window has closed or is unavailable.',

                noteClass: 'restricted'

            };

        }

        return {

            type: 'waitlist',

            label: 'Join Waitlist',

            note: 'This session is full. Join the waiting queue.',

            noteClass: 'waiting'

        };

    }

    if (scheduleState.availableCredits === null) {

        return {

            type: 'disabled',

            label: 'Balance Unavailable',

            note: 'Your credit balance could not be verified.',

            noteClass: 'restricted'

        };

    }

    if (
        scheduleState.availableCredits <
        Number(session.creditCost)
    ) {

        return {

            type: 'link',

            label: 'Explore Class Packs',

            page: 'wallet.html',

            note: 'You do not have enough available credits.',

            noteClass: 'restricted'

        };

    }

    return {

        type: 'book',

        label: `Book Now — ${session.creditCost} Credits`,

        note: 'Reserve your place using your available credits.',

        noteClass: ''

    };

}


// 21. Generate session action controls

function renderSessionAction(session, container) {

    const action = getSessionAction(session);

    let control;

    if (action.type === 'link') {

        control = document.createElement('a');

        control.href = action.page;

        control.className = 'btn btn-outline-rose';

    } else {

        control = document.createElement('button');

        control.type = 'button';

        control.className = 'btn btn-rose';

        if (action.type === 'disabled') {

            control.disabled = true;

        } else {

            control.dataset.action = action.type;

            control.dataset.sessionId = session.id;

        }

    }

    control.textContent = action.label;

    container.appendChild(control);

    const note = document.createElement('p');

    note.className =
        `session-action-note ${action.noteClass}`;

    note.textContent = action.note;

    container.appendChild(note);

}


// 22. Calculate session availability

function getAvailabilityDetails(session) {

    const capacity = Number(session.capacity);

    const booked = Number(session.bookedSpaces);

    const available = Number(session.availableSpaces);

    const percentage = capacity > 0

        ? Math.min(
            100,
            Math.max(0, (booked / capacity) * 100)
        )

        : 0;

    if (available <= 0) {

        return {

            label: 'Fully Booked',

            className: 'availability-full',

            percentage

        };

    }

    return {

        label: available === 1

            ? '1 place available'

            : `${available} places available`,

        className: available <= 2

            ? 'availability-limited'

            : 'availability-open',

        percentage

    };

}


// 23. Create a session card

function createSessionCard(session) {

    const classDetails = scheduleState.classes.find(

        item => Number(item.id) === Number(session.classId)

    );

    const availability =
        getAvailabilityDetails(session);

    const column = document.createElement('div');

    column.className = 'col-md-6 col-xxl-4';

    column.innerHTML = `

        <article class="session-card">

            <div class="session-card-visual">

                <img class="session-card-image"
                     alt="Studio wellness class"
                     loading="lazy">

                <span class="session-category-badge">

                    ${esc(customerLabel(session.category))}

                </span>

            </div>

            <div class="session-card-content">

                <h3 class="session-card-title">

                    ${esc(session.className)}

                </h3>

                <p class="session-instructor">

                    With ${esc(session.instructorName)}

                </p>

                <p class="session-description">

                    ${esc(classDetails?.description || '')}

                </p>

                <div class="session-tags">

                    <span class="session-tag">

                        ${esc(customerLabel(session.difficultyLevel))}

                    </span>

                    <span class="session-tag">

                        ${esc(customerLabel(session.sessionType))}

                    </span>

                    <span class="session-tag">

                        ${esc(customerLabel(session.genderEligibility))}

                    </span>

                </div>

                <div class="session-date-panel">

                    <p class="session-date-label">

                        Session Date

                    </p>

                    <p class="session-date-value">

                        ${esc(formatSessionDate(session.startTime))}

                    </p>

                    <p class="session-time-value">

                        ${esc(formatSessionTime(session.startTime))}

                        &ndash;

                        ${esc(formatSessionTime(session.endTime))}

                    </p>

                </div>

                <div class="session-availability">

                    <div class="session-availability-heading">

                        <span>Availability</span>

                        <strong class="${availability.className}">

                            ${esc(availability.label)}

                        </strong>

                    </div>

                    <div class="session-capacity-track"
                         role="progressbar"
                         aria-label="Occupied session capacity"
                         aria-valuemin="0"
                         aria-valuemax="100"
                         aria-valuenow="${Math.round(availability.percentage)}">

                        <div class="session-capacity-fill
                             ${session.availableSpaces <= 0 ? 'is-full' : ''}">
                        </div>

                    </div>

                    <p class="session-capacity-caption">

                        ${esc(session.bookedSpaces)} of
                        ${esc(session.capacity)} places reserved

                    </p>

                </div>

                <div class="session-credit-row">

                    <span class="session-credit-label">

                        Session Cost

                    </span>

                    <strong class="session-credit-value">

                        ${esc(session.creditCost)} Credits

                    </strong>

                </div>

                <div class="session-actions">

                </div>

            </div>

        </article>

    `;

    const image =
        column.querySelector('.session-card-image');

    image.alt = session.className;

    image.addEventListener('error', function () {

        this.src = 'assets/images/placeholder.jpeg';

    }, { once: true });

    image.src =
        getScheduleImage(classDetails?.imagePath);

    const capacityFill =
        column.querySelector('.session-capacity-fill');

    capacityFill.style.width =
        `${availability.percentage}%`;

    renderSessionAction(

        session,

        column.querySelector('.session-actions')

    );

    return column;

}


// 24. Render session results

function renderSessions() {

    const container =
        document.getElementById('sessionsContainer');

    container.innerHTML = '';

    const count = scheduleState.sessions.length;

    setScheduleText(

        'sessionResultCount',

        count === 1

            ? '1 session found'

            : `${count} sessions found`

    );

    if (count === 0) {

        container.innerHTML = `

            <div class="col-12">

                <div class="dashboard-empty">

                    <h3>

                        No matching sessions

                    </h3>

                    <p>

                        Try changing your filters or selecting
                        another date to discover available classes.

                    </p>

                    <button type="button"
                            id="emptyResetButton"
                            class="btn btn-outline-rose">

                        Reset Filters

                    </button>

                </div>

            </div>

        `;

        document.getElementById('emptyResetButton')
            .addEventListener('click', () => {

                document.getElementById('filterForm')
                    .reset();

            });

        return;

    }

    scheduleState.sessions.forEach(session => {

        container.appendChild(
            createSessionCard(session)
        );

    });

}


// 25. Register filter events

function initializeScheduleFilters() {

    const form =
        document.getElementById('filterForm');

    form.addEventListener('submit', async event => {

        event.preventDefault();

        clearScheduleMessage();

        await loadSessions();

    });

    form.addEventListener('reset', () => {

        clearScheduleMessage();

        setTimeout(() => {

            loadSessions();

        }, 0);

    });

}


// 26. Initialize session browsing

async function initializeSchedule() {

    const portal =
        document.getElementById('customerPortal');

    const message =
        document.getElementById('portalMessage');

    try {

        const user = await initializeCustomerPortal(
            'schedule.html'
        );

        if (!user) {

            return;

        }

        scheduleState.user = user;

        document.getElementById('profileReminder')
            .hidden = Boolean(

                user.gender &&
                user.experienceLevel

            );

        await Promise.all([

            loadFilterOptions(),

            loadScheduleWallet(),

            loadCustomerReservations(),

            loadSchedulePolicies()

        ]);

        initializeScheduleFilters();

        initializeBookingActions();

        initializeWaitlistActions();

        message.hidden = true;

        portal.hidden = false;

        await loadSessions();

    } catch (error) {

        portal.hidden = true;

        message.hidden = false;

        message.className =
            'container alert alert-danger mt-4';

        message.textContent =
            'Unable to load the session booking page. Please refresh and try again.';

        console.error(

            'Schedule initialization:',

            error.message

        );

    }

}

// ========================================
// Booking Confirmation and Submission
// ========================================


// 28. Render reservation session details

function renderReservationDetails(containerId, session) {

    const container =
        document.getElementById(containerId);

    container.innerHTML = `

        <h3>

            ${esc(session.className)}

        </h3>

        <p>

            <strong>Instructor:</strong>
            ${esc(session.instructorName)}

        </p>

        <p>

            <strong>Date:</strong>
            ${esc(formatSessionDate(session.startTime))}

        </p>

        <p>

            <strong>Time:</strong>
            ${esc(formatSessionTime(session.startTime))}
            &ndash;
            ${esc(formatSessionTime(session.endTime))}

        </p>

        <p>

            <strong>Session Type:</strong>
            ${esc(customerLabel(session.sessionType))}

        </p>

        <p>

            <strong>Difficulty:</strong>
            ${esc(customerLabel(session.difficultyLevel))}

        </p>

        <p>

            <strong>Gender Eligibility:</strong>
            ${esc(customerLabel(session.genderEligibility))}

        </p>

        <p>

            <strong>Credit Cost:</strong>
            ${esc(session.creditCost)} credits

        </p>

    `;

}


// 29. Display modal feedback

function showReservationMessage(
    elementId,
    message,
    type = 'danger'
) {

    const element =
        document.getElementById(elementId);

    element.className = `alert alert-${type} mt-3`;

    element.textContent = message;

    element.hidden = false;

}


function clearReservationMessage(elementId) {

    const element =
        document.getElementById(elementId);

    element.hidden = true;

    element.textContent = '';

}


// 30. Update booking confirmation button

function updateBookingConfirmationButton() {

    const agreement =
        document.getElementById('bookingPolicyAgreement');

    const button =
        document.getElementById('confirmBookingButton');

    button.disabled =

        !agreement.checked ||

        scheduleState.submitting ||

        !scheduleState.selectedSession;

}


// 31. Open booking confirmation modal

function openBookingModal(session) {

    if (scheduleState.submitting) {

        return;

    }

    clearScheduleMessage();

    const action = getSessionAction(session);

    if (action.type !== 'book') {

        showScheduleMessage(

            'This session is not currently available for booking.',

            'warning'

        );

        return;

    }

    if (!scheduleState.policy) {

        showScheduleMessage(

            'The current booking policy is unavailable. Please try again.'

        );

        return;

    }

    scheduleState.selectedSession = session;

    renderReservationDetails(

        'bookingSessionDetails',

        session

    );

    const availableCredits =
        scheduleState.availableCredits;

    const creditCost =
        Number(session.creditCost);

    const remainingCredits =
        availableCredits - creditCost;

    setScheduleText(

        'bookingAvailableCredits',

        availableCredits

    );

    setScheduleText(

        'bookingCreditCost',

        `- ${creditCost}`

    );

    setScheduleText(

        'bookingRemainingCredits',

        remainingCredits

    );

    const policy = scheduleState.policy;

    document.getElementById(
        'bookingPolicyNotice'
    ).innerHTML = `

        <p>

            <strong>Studio Cancellation Policy</strong>

        </p>

        <p>

            ${esc(policy.policyText)}

        </p>

    `;

    document.getElementById(
        'bookingPolicyAgreement'
    ).checked = false;

    clearReservationMessage(
        'bookingModalMessage'
    );

    updateBookingConfirmationButton();

    const modal = bootstrap.Modal.getOrCreateInstance(

        document.getElementById('bookingModal')

    );

    modal.show();

}


// 32. Prevent duplicate booking submissions

function setBookingSubmitting(isSubmitting) {

    scheduleState.submitting = isSubmitting;

    const button =
        document.getElementById('confirmBookingButton');

    const agreement =
        document.getElementById('bookingPolicyAgreement');

    const modal =
        document.getElementById('bookingModal');

    button.textContent = isSubmitting

        ? 'Confirming Booking...'

        : 'Confirm Booking';

    agreement.disabled = isSubmitting;

    modal.querySelectorAll(
        '[data-bs-dismiss="modal"]'
    ).forEach(control => {

        control.disabled = isSubmitting;

    });

    updateBookingConfirmationButton();

}


// 33. Refresh customer data after reservation changes

async function refreshReservationData() {

    const results = await Promise.allSettled([

        loadScheduleWallet(),

        loadCustomerReservations(),

        loadNotificationBadge()

    ]);

    const walletFailed =
        results[0].status === 'rejected';

    const reservationsFailed =
        results[1].status === 'rejected';

    if (walletFailed) {

        scheduleState.availableCredits = null;

        setScheduleText('scheduleCredits', '—');

        setScheduleText(

            'scheduleActivePacks',

            'Balance temporarily unavailable'

        );

    }

    if (reservationsFailed) {

        scheduleState.sessions = [];

        document.getElementById(
            'sessionsContainer'
        ).textContent =

            'Unable to refresh your reservations. Please reload the page.';

        setScheduleText(

            'sessionResultCount',

            'Refresh required'

        );

        return false;

    }

    await loadSessions();

    return !walletFailed &&

        document.getElementById(
            'sessionResultCount'
        ).textContent !== 'Sessions unavailable';

}


// 34. Submit booking request

async function submitBooking() {

    if (scheduleState.submitting) {

        return;

    }

    const session =
        scheduleState.selectedSession;

    const agreement =
        document.getElementById('bookingPolicyAgreement');

    if (!session) {

        showReservationMessage(

            'bookingModalMessage',

            'Please select a session.'

        );

        return;

    }

    if (!agreement.checked) {

        showReservationMessage(

            'bookingModalMessage',

            'Please acknowledge the studio booking policy.'

        );

        return;

    }

    if (getSessionAction(session).type !== 'book') {

        showReservationMessage(

            'bookingModalMessage',

            'This session is no longer available for booking.',

            'warning'

        );

        return;

    }

    clearReservationMessage(
        'bookingModalMessage'
    );

    setBookingSubmitting(true);

    let bookingConfirmed = false;

    try {

        const result = await apiRequest(

            '/api/bookings',

            'POST',

            {

                sessionId: Number(session.id)

            }

        );

        // Authentication expired

        if (result.status === 401) {

            window.location.replace('login.html');

            return;

        }

        // Backend rejected the booking

        if (!result.ok) {

            showReservationMessage(

                'bookingModalMessage',

                result.data.message ||

                'Unable to complete your booking.'

            );

            return;

        }

        // Backend confirmed the booking

        bookingConfirmed = true;

        // Immediately prevent another booking attempt
        // while updated records are being retrieved

        scheduleState.bookings.push({

            sessionId: session.id,

            status: 'confirmed'

        });

        setBookingSubmitting(false);

        const modal = bootstrap.Modal.getOrCreateInstance(

            document.getElementById('bookingModal')

        );

        modal.hide();

        scheduleState.selectedSession = null;

        showScheduleMessage(

            `Your booking for ${session.className} has been confirmed successfully.`,

            'success'

        );

        // Retrieve authoritative backend information

        const refreshed =
            await refreshReservationData();

        if (!refreshed) {

            showScheduleMessage(

                'Your booking was confirmed, but some information could not be refreshed. Please reload the page.',

                'warning'

            );

        }

        document.getElementById('scheduleMessage')
            .scrollIntoView({

                behavior: 'auto',

                block: 'center'

            });

    } catch (error) {

        if (bookingConfirmed) {

            showScheduleMessage(

                'Your booking was confirmed. Please refresh the page to view your updated information.',

                'warning'

            );

        } else {

            showReservationMessage(

                'bookingModalMessage',

                'Unable to verify the booking result. Check My Bookings before attempting another reservation.',

                'warning'

            );

            // Prevent an immediate retry when the
            // request outcome is uncertain

            agreement.checked = false;
            scheduleState.selectedSession = null;

        }

        console.error(

            'Booking request:',

            error.message

        );

    } finally {

        setBookingSubmitting(false);

    }

}


// 35. Initialize booking event listeners

function initializeBookingActions() {

    const container =
        document.getElementById('sessionsContainer');

    const agreement =
        document.getElementById('bookingPolicyAgreement');

    const confirmButton =
        document.getElementById('confirmBookingButton');

    const modal =
        document.getElementById('bookingModal');


    // Handle dynamically generated booking buttons

    container.addEventListener('click', event => {

        const button = event.target.closest(

            'button[data-action="book"]'

        );

        if (!button || scheduleState.submitting) {

            return;

        }

        const session = scheduleState.sessions.find(

            item =>

                Number(item.id) ===

                Number(button.dataset.sessionId)

        );

        if (session) {

            openBookingModal(session);

        }

    });


    // Require policy acknowledgement

    agreement.addEventListener(

        'change',

        updateBookingConfirmationButton

    );


    // Submit confirmed booking

    confirmButton.addEventListener(

        'click',

        submitBooking

    );


    // Prevent closing during submission

    modal.addEventListener(

        'hide.bs.modal',

        event => {

            if (scheduleState.submitting) {

                event.preventDefault();

            }

        }

    );


    // Reset modal after closing

    modal.addEventListener(

        'hidden.bs.modal',

        () => {

            scheduleState.selectedSession = null;

            agreement.checked = false;

            clearReservationMessage(

                'bookingModalMessage'

            );

            updateBookingConfirmationButton();

        }

    );

}

// ========================================
// Waitlist Confirmation and Submission
// ========================================


// 36. Update waitlist confirmation button

function updateWaitlistConfirmationButton() {

    const agreement =
        document.getElementById('waitlistPolicyAgreement');

    const button =
        document.getElementById('confirmWaitlistButton');

    button.disabled =

        !agreement.checked ||

        scheduleState.submitting ||

        !scheduleState.selectedSession;

}


// 37. Open waitlist confirmation modal

function openWaitlistModal(session) {

    if (scheduleState.submitting) {

        return;

    }

    clearScheduleMessage();

    const action = getSessionAction(session);

    if (action.type !== 'waitlist') {

        showScheduleMessage(

            'This session is not currently available for waitlist participation.',

            'warning'

        );

        return;

    }

    if (!scheduleState.policy) {

        showScheduleMessage(

            'The current waitlist policy is unavailable. Please try again.'

        );

        return;

    }

    scheduleState.selectedSession = session;

    renderReservationDetails(

        'waitlistSessionDetails',

        session

    );

    const policy = scheduleState.policy;

    document.getElementById(
        'waitlistPolicyNotice'
    ).innerHTML = `

        <p>

            <strong>Automatic Waitlist Promotion</strong>

        </p>

        <p>

            Automatic promotion closes

            ${esc(policy.promotionCutoffHours)}

            hours before the session begins.

        </p>

        <p>

            If a place becomes available, eligible customers
            are considered according to their position
            in the waiting queue.

        </p>

        <p>

            You must have sufficient valid credits
            and satisfy the booking requirements
            when promotion takes place.

        </p>

        <p>

            If you cannot be promoted, the system may
            offer the available place to the next
            eligible customer.

        </p>

    `;

    document.getElementById(
        'waitlistPolicyAgreement'
    ).checked = false;

    clearReservationMessage(
        'waitlistModalMessage'
    );

    updateWaitlistConfirmationButton();

    const modal = bootstrap.Modal.getOrCreateInstance(

        document.getElementById('waitlistModal')

    );

    modal.show();

}


// 38. Prevent duplicate waitlist submissions

function setWaitlistSubmitting(isSubmitting) {

    scheduleState.submitting = isSubmitting;

    const button =
        document.getElementById('confirmWaitlistButton');

    const agreement =
        document.getElementById('waitlistPolicyAgreement');

    const modal =
        document.getElementById('waitlistModal');

    button.textContent = isSubmitting

        ? 'Joining Waitlist...'

        : 'Join Waitlist';

    agreement.disabled = isSubmitting;

    modal.querySelectorAll(
        '[data-bs-dismiss="modal"]'
    ).forEach(control => {

        control.disabled = isSubmitting;

    });

    updateWaitlistConfirmationButton();

}


// 39. Submit waitlist request

async function submitWaitlist() {

    if (scheduleState.submitting) {

        return;

    }

    const session =
        scheduleState.selectedSession;

    const agreement =
        document.getElementById('waitlistPolicyAgreement');

    if (!session) {

        showReservationMessage(

            'waitlistModalMessage',

            'Please select a session.'

        );

        return;

    }

    if (!agreement.checked) {

        showReservationMessage(

            'waitlistModalMessage',

            'Please acknowledge the waitlist rules.'

        );

        return;

    }

    if (getSessionAction(session).type !== 'waitlist') {

        showReservationMessage(

            'waitlistModalMessage',

            'This session is no longer available for waitlist participation.',

            'warning'

        );

        return;

    }

    clearReservationMessage(
        'waitlistModalMessage'
    );

    setWaitlistSubmitting(true);

    let waitlistConfirmed = false;

    try {

        const result = await apiRequest(

            '/api/waitlist',

            'POST',

            {

                sessionId: Number(session.id)

            }

        );


        // Authentication expired

        if (result.status === 401) {

            window.location.replace('login.html');

            return;

        }


        // Backend rejected the request

        if (!result.ok) {

            showReservationMessage(

                'waitlistModalMessage',

                result.data.message ||

                'Unable to join the waitlist.'

            );

            return;

        }


        // Backend confirmed waitlist participation

        waitlistConfirmed = true;


        // Temporarily prevent duplicate participation

        scheduleState.waitlist.push({

            sessionId: session.id,

            status: 'waiting'

        });

        setWaitlistSubmitting(false);

        const modal = bootstrap.Modal.getOrCreateInstance(

            document.getElementById('waitlistModal')

        );

        modal.hide();

        scheduleState.selectedSession = null;

        showScheduleMessage(

            `You have successfully joined the waitlist for ${session.className}. You can manage your participation from My Waitlist.`,

            'success'

        );


        // Retrieve updated backend records

        const refreshed =
            await refreshReservationData();

        if (!refreshed) {

            showScheduleMessage(

                'You successfully joined the waitlist, but some information could not be refreshed. Please reload the page.',

                'warning'

            );

        }

        document.getElementById('scheduleMessage')
            .scrollIntoView({

                behavior: 'auto',

                block: 'center'

            });

    } catch (error) {

        if (waitlistConfirmed) {

            showScheduleMessage(

                'You successfully joined the waitlist. Please refresh the page to view your updated information.',

                'warning'

            );

        } else {

            showReservationMessage(

                'waitlistModalMessage',

                'Unable to verify the request result. Close this window and refresh the page before trying again.',

                'warning'

            );

            agreement.checked = false;

            scheduleState.selectedSession = null;

        }

        console.error(

            'Waitlist request:',

            error.message

        );

    } finally {

        setWaitlistSubmitting(false);

    }

}


// 40. Initialize waitlist event listeners

function initializeWaitlistActions() {

    const container =
        document.getElementById('sessionsContainer');

    const agreement =
        document.getElementById('waitlistPolicyAgreement');

    const confirmButton =
        document.getElementById('confirmWaitlistButton');

    const modal =
        document.getElementById('waitlistModal');


    // Handle dynamically generated waitlist buttons

    container.addEventListener('click', event => {

        const button = event.target.closest(

            'button[data-action="waitlist"]'

        );

        if (!button || scheduleState.submitting) {

            return;

        }

        const session = scheduleState.sessions.find(

            item =>

                Number(item.id) ===

                Number(button.dataset.sessionId)

        );

        if (session) {

            openWaitlistModal(session);

        }

    });


    // Require policy acknowledgement

    agreement.addEventListener(

        'change',

        updateWaitlistConfirmationButton

    );


    // Submit waitlist request

    confirmButton.addEventListener(

        'click',

        submitWaitlist

    );


    // Prevent modal closure during submission

    modal.addEventListener(

        'hide.bs.modal',

        event => {

            if (scheduleState.submitting) {

                event.preventDefault();

            }

        }

    );


    // Reset modal when closed

    modal.addEventListener(

        'hidden.bs.modal',

        () => {

            scheduleState.selectedSession = null;

            agreement.checked = false;

            clearReservationMessage(

                'waitlistModalMessage'

            );

            updateWaitlistConfirmationButton();

        }

    );

}

// 27. Start page initialization

document.addEventListener(

    'DOMContentLoaded',

    initializeSchedule

);