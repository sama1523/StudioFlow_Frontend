// ========================================
// StudioFlow Customer Progress
// ========================================


// 1. Page state

const progressState = {
    user: null,
    progress: null,
    attendance: null,
    submitting: false,
    loading: false
};


// 2. Display helpers

function setProgressText(id, value) {
    document.getElementById(id).textContent = value;
}

function showProgressMessage(message, type = 'danger') {

    const element = document.getElementById(
        'progressMessage'
    );

    element.className = `alert alert-${type} mt-4`;
    element.textContent = message;
    element.hidden = false;
}

function clearProgressMessage() {

    document.getElementById(
        'progressMessage'
    ).hidden = true;
}


// 3. Format reporting dates

function formatProgressDate(value) {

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


// 4. Retrieve personal progress

async function loadPersonalProgress() {

    const result = await customerRequest(
        '/api/progress'
    );

    if (!result.data || typeof result.data !== 'object') {
        throw new Error('Invalid progress response.');
    }

    progressState.progress = result.data;
}


// 5. Retrieve attendance records

async function loadPersonalAttendance() {

    const result = await customerRequest(
        '/api/bookings'
    );

    if (!Array.isArray(result.data)) {
        throw new Error('Invalid attendance response.');
    }

    progressState.attendance = result.data.filter(
        booking => ['attended', 'no_show'].includes(
            booking.status
        )
    );
}


// 6. Render Flow Meter

function renderPersonalFlowMeter() {

    const progress = progressState.progress;

    const battery = document.getElementById(
        'progressBattery'
    );

    const fill = document.getElementById(
        'progressBatteryFill'
    );

    if (!progress) {

        fill.style.width = '0%';

        battery.setAttribute('aria-valuenow', '0');
        battery.classList.remove('goal-achieved');

        setProgressText('progressPercentage', '—');
        setProgressText('progressAttendance', 'Unavailable');
        setProgressText('progressWeekRange', 'Unavailable');

        setProgressText(
            'progressMotivation',
            'Your progress could not be retrieved.'
        );

        return;
    }

    const rawPercentage = Number(
        progress.batteryPercentage
    );

    const percentage = Number.isFinite(rawPercentage)
        ? Math.min(100, Math.max(0, rawPercentage))
        : 0;

    fill.style.width = `${percentage}%`;

    battery.setAttribute(
        'aria-valuenow',
        String(percentage)
    );

    battery.classList.toggle(
        'goal-achieved',
        progress.goalAchieved === true
    );

    setProgressText(
        'progressPercentage',
        `${percentage}%`
    );

    setProgressText(
        'progressWeekRange',
        `${formatProgressDate(progress.weekStart)} –
         ${formatProgressDate(progress.weekEnd)}`
    );

    setProgressText(
        'progressAttendance',
        `${progress.weeklyAttended} of
         ${progress.weeklyGoal} sessions attended`
    );

    setProgressText(
        'progressMotivation',
        progress.progressMessage || ''
    );
}


// 7. Render weekly goal

function renderWeeklyGoal() {

    const progress = progressState.progress;

    const input = document.getElementById(
        'weeklyGoalInput'
    );

    input.value = progress?.weeklyGoal ?? '';

    input.disabled = !progress;

    setProgressText(
        'remainingSessions',
        progress?.remainingSessions ?? '—'
    );

    updateGoalButton();
}


// 8. Render weekly activity

function renderWeeklyActivity() {

    const breakdown =
        progressState.progress?.weeklyBreakdown;

    setProgressText(
        'weeklyPilates',
        breakdown?.pilates ?? '—'
    );

    setProgressText(
        'weeklyYoga',
        breakdown?.yoga ?? '—'
    );
}


// 9. Render overall statistics

function renderOverallAttendance() {

    const overall =
        progressState.progress?.overall;

    setProgressText(
        'totalAttended',
        overall?.totalAttended ?? '—'
    );

    setProgressText(
        'totalNoShows',
        overall?.totalNoShows ?? '—'
    );

    setProgressText(
        'totalRecorded',
        overall?.totalRecorded ?? '—'
    );

    setProgressText(
        'attendanceRate',
        overall?.attendanceRate == null
            ? '—'
            : `${overall.attendanceRate}%`
    );
}


// 10. Render attendance history

function renderAttendanceHistory() {

    const body = document.getElementById(
        'attendanceHistoryBody'
    );

    body.replaceChildren();

    if (!progressState.attendance) {

        body.innerHTML = `
            <tr>
                <td colspan="5">
                    Attendance history unavailable.
                </td>
            </tr>
        `;

        setProgressText(
            'attendanceResultCount',
            'Unavailable'
        );

        return;
    }

    const filter = document.getElementById(
        'attendanceFilter'
    ).value;

    const records = progressState.attendance

        .filter(record =>
            !filter || record.status === filter
        )

        .sort((a, b) =>
            new Date(b.startTime) -
            new Date(a.startTime)
        );

    setProgressText(
        'attendanceResultCount',
        `Showing ${records.length} of
         ${progressState.attendance.length} records`
    );

    if (records.length === 0) {

        body.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-4">
                    No matching attendance records.
                </td>
            </tr>
        `;

        return;
    }

    records.forEach(record => {

        const row = document.createElement('tr');

        const attended = record.status === 'attended';

        row.innerHTML = `

            <td>
                <strong>${esc(record.className)}</strong>
            </td>

            <td>
                ${esc(record.instructorName)}
            </td>

            <td>
                ${esc(formatDateTime(record.startTime))}
            </td>

            <td>
                ${esc(customerLabel(record.category || '—'))}
            </td>

            <td>
                <span class="progress-attendance-status
                    ${attended
                        ? 'progress-attended'
                        : 'progress-no-show'}">

                    ${attended ? 'Attended' : 'No-Show'}

                </span>
            </td>

        `;

        body.appendChild(row);

    });
}


// 11. Render complete progress page

function renderProgressPage() {

    renderPersonalFlowMeter();
    renderWeeklyGoal();
    renderWeeklyActivity();
    renderOverallAttendance();
    renderAttendanceHistory();
}


// 12. Refresh progress data

async function refreshProgressData() {

    if (progressState.loading) {
        return false;
    }

    progressState.loading = true;

    const button = document.getElementById(
        'refreshProgressButton'
    );

    button.disabled = true;
    button.textContent = 'Refreshing...';

    updateGoalButton();

    try {

        const results = await Promise.allSettled([

            loadPersonalProgress(),
            loadPersonalAttendance(),
            loadNotificationBadge()

        ]);

        if (results[0].status === 'rejected') {
            progressState.progress = null;
        }

        if (results[1].status === 'rejected') {
            progressState.attendance = null;
        }

        renderProgressPage();

        return results.slice(0, 2).every(
            result => result.status === 'fulfilled'
        );

    } finally {

        progressState.loading = false;

        button.disabled = progressState.submitting;
        button.textContent = 'Refresh Progress';

        updateGoalButton();

    }
}


// 13. Validate weekly goal

function isValidWeeklyGoal(goal) {

    return Number.isInteger(goal) &&
        goal >= 1 &&
        goal <= 14;
}


// 14. Update goal button

function updateGoalButton() {

    const input = document.getElementById(
        'weeklyGoalInput'
    );

    const goal = Number(input.value);

    document.getElementById(
        'saveGoalButton'
    ).disabled =

        progressState.submitting ||

        progressState.loading ||

        !progressState.progress ||

        !isValidWeeklyGoal(goal) ||

        goal === Number(
            progressState.progress?.weeklyGoal
        );
}


// 15. Manage submission state

function setGoalSubmitting(submitting) {

    progressState.submitting = submitting;

    document.getElementById(
        'weeklyGoalInput'
    ).disabled = submitting || !progressState.progress;

    document.getElementById(
        'refreshProgressButton'
    ).disabled = submitting || progressState.loading;

    document.getElementById(
        'saveGoalButton'
    ).textContent = submitting
        ? 'Updating...'
        : 'Update My Goal';

    updateGoalButton();
}


// 16. Submit updated weekly goal

async function submitWeeklyGoal(event) {

    event.preventDefault();

    if (
        progressState.submitting ||
        progressState.loading ||
        !progressState.progress
    ) {
        return;
    }

    const goal = Number(
        document.getElementById('weeklyGoalInput').value
    );

    if (!isValidWeeklyGoal(goal)) {

        showProgressMessage(
            'Your weekly goal must be between 1 and 14 sessions.'
        );

        return;
    }

    if (goal === Number(progressState.progress.weeklyGoal)) {
        return;
    }

    clearProgressMessage();

    setGoalSubmitting(true);

    let saved = false;

    try {

        const result = await apiRequest(

            '/api/progress/goal',

            'PATCH',

            { weeklyGoal: goal }

        );

        if (result.status === 401) {

            window.location.href = 'login.html';

            return;
        }

        if (!result.ok) {

            showProgressMessage(
                result.data.message ||
                'Unable to update your weekly goal.'
            );

            return;
        }

        saved = true;

        const refreshed = await refreshProgressData();

        showProgressMessage(

            refreshed

                ? 'Your weekly goal has been updated successfully.'

                : 'Your goal was saved. Refresh the page to retrieve the latest progress.',

            refreshed ? 'success' : 'warning'

        );

    } catch (error) {

        showProgressMessage(

            saved

                ? 'Your goal was saved, but progress could not be refreshed.'

                : 'The update result could not be verified. Refresh your progress before trying again.',

            'warning'

        );

        await refreshProgressData();

    } finally {

        setGoalSubmitting(false);

    }
}


// 17. Initialize page actions

function initializeProgressActions() {

    document.getElementById(
        'weeklyGoalInput'
    ).addEventListener(
        'input',
        updateGoalButton
    );

    document.getElementById(
        'weeklyGoalForm'
    ).addEventListener(
        'submit',
        submitWeeklyGoal
    );

    document.getElementById(
        'attendanceFilter'
    ).addEventListener(
        'change',
        renderAttendanceHistory
    );

    document.getElementById(
        'refreshProgressButton'
    ).addEventListener('click', async () => {

        if (progressState.submitting) {
            return;
        }

        try {

            const refreshed = await refreshProgressData();

            showProgressMessage(

                refreshed
                    ? 'Your progress is up to date.'
                    : 'Some progress information is unavailable.',

                refreshed ? 'success' : 'warning'

            );

        } catch (error) {

            showProgressMessage(
                'Unable to refresh your progress.'
            );

        }

    });
}


// 18. Initialize protected progress page

async function initializeProgress() {

    const portal = document.getElementById(
        'customerPortal'
    );

    const message = document.getElementById(
        'portalMessage'
    );

    try {

        const user = await initializeCustomerPortal(
            'progress'
        );

        if (!user) {
            return;
        }

        progressState.user = user;

        initializeProgressActions();

        portal.hidden = false;
        message.hidden = true;

        const loaded = await refreshProgressData();

        if (!loaded) {

            showProgressMessage(
                'Some progress information could not be loaded.',
                'warning'
            );

        }

    } catch (error) {

        portal.hidden = true;
        message.hidden = false;

        message.className =
            'container py-4 alert alert-danger';

        message.textContent =
            error.message || 'Unable to load your progress.';

    }
}


// 19. Page initialization

document.addEventListener(
    'DOMContentLoaded',
    initializeProgress
);