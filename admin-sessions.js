// Convert stored UTC timestamps into Cairo form values.

function sessionFormDate(value) {

    if (!value) return '';

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(new Date(value));

    const result = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${result.year}-${result.month}-${result.day}T${result.hour}:${result.minute}:${result.second}`;
}

// Convert Cairo form values into UTC for the API.

function sessionUTCDate(value) {

    if (!value) {
        throw new Error('Session date and time are required.');
    }

    const normalized = value.length === 16
        ? `${value}:00`
        : value;

    const target = Date.parse(`${normalized}Z`);

    if (!Number.isFinite(target)) {
        throw new Error('Invalid session date.');
    }

    let utc = target;

    for (let attempt = 0; attempt < 4; attempt++) {

        const displayed = sessionFormDate(
            new Date(utc).toISOString()
        );

        const displayedTime = Date.parse(`${displayed}Z`);

        const difference = target - displayedTime;

        if (difference === 0) break;

        utc += difference;
    }

    const result = new Date(utc).toISOString();

    if (sessionFormDate(result) !== normalized) {
        throw new Error('Invalid Cairo local time.');
    }

    return result.slice(0, 19) + 'Z';
}

function sessionActions(record) {

    if (record.status !== 'scheduled') {
        return '<span class="text-muted">Closed</span>';
    }

    const now = Date.now();

    const start = new Date(record.startTime).getTime();

    const end = new Date(record.endTime).getTime();

    let buttons = '';

    if (start > now) {

        if (Number(record.bookedSpaces) === 0) {
            buttons += managementButton(
                'Edit',
                'edit',
                record.id
            );
        }

        buttons += managementButton(
            'Cancel',
            'cancel',
            record.id,
            'management-danger-button'
        );

    } else if (end <= now) {

        buttons += managementButton(
            'Complete',
            'complete',
            record.id,
            'management-success-button'
        );

    } else {

        buttons = '<span class="text-muted">In progress</span>';
    }

    return buttons;
}

startManagementPage({

    page: 'sessions',

    endpoint: '/api/sessions',

    singular: 'Session',

    title: 'Manage Sessions',

    description:
        'Schedule studio sessions, manage capacity and control session availability.',

    statuses: ['scheduled', 'completed', 'cancelled'],

    categories: ['pilates', 'yoga'],

    headers: [
        'Session',
        'Instructor',
        'Date and Time',
        'Capacity',
        'Credits',
        'Status',
        'Actions'
    ],

    status: record => record.status,

    search: record =>
        `${record.id} ${record.className} ${record.instructorName} ${record.sessionType} ${record.genderEligibility}`,

    metrics: records => [

        ['Total Sessions', records.length],

        ['Upcoming', records.filter(r =>
            r.status === 'scheduled' &&
            new Date(r.startTime) > new Date()
        ).length],

        ['Completed', records.filter(r =>
            r.status === 'completed'
        ).length],

        ['Cancelled', records.filter(r =>
            r.status === 'cancelled'
        ).length]
    ],

    row: record => {

        const capacity = Number(record.capacity);

        const booked = Number(record.bookedSpaces);

        const percentage = capacity > 0
            ? Math.min(100, Math.max(0, booked / capacity * 100))
            : 0;

        return `
            <td>
                <span class="management-record-name">
                    ${esc(record.className)}
                </span>

                <small class="text-muted">
                    #${Number(record.id)} ·
                    ${esc(managementLabel(record.sessionType))}
                </small>

                <div class="management-record-description">
                    ${esc(managementLabel(record.genderEligibility))}
                </div>
            </td>

            <td>${esc(record.instructorName)}</td>

            <td>
                <strong>${esc(managementDate(record.startTime))}</strong>

                <div class="management-record-description">
                    Ends: ${esc(managementDate(record.endTime))}
                </div>

                <small class="text-muted">Cairo time</small>
            </td>

            <td>
                <div class="management-capacity">

                    <strong>${booked} / ${capacity}</strong>

                    <div class="management-capacity-track">
                        <div class="management-capacity-fill"
                             style="width: ${percentage}%">
                        </div>
                    </div>

                    <small class="text-muted">
                        ${Number(record.availableSpaces)} available
                    </small>

                </div>
            </td>

            <td>${Number(record.creditCost)}</td>

            <td>${managementBadge(record.status)}</td>

            <td>
                <div class="management-actions">
                    ${sessionActions(record)}
                </div>
            </td>
        `;
    },

    fields: async record => {

        const [classesResult, instructorsResult] = await Promise.all([
            managementRequest('/api/classes/admin'),
            managementRequest('/api/instructors/admin')
        ]);

        const classes = classesResult.data
            .filter(item => item.isActive);

        const instructors = instructorsResult.data
            .filter(item => item.isActive);

        if (!classes.length || !instructors.length) {
            throw new Error(
                'At least one active class and instructor are required.'
            );
        }

        return [

            {
                name: 'classId',
                label: 'Class',
                type: 'select',
                required: true,

                options: [
                    { value: '', label: 'Select a class' },
                    ...classes.map(item => ({
                        value: item.id,
                        label: item.name
                    }))
                ],

                value: record?.classId || ''
            },

            {
                name: 'instructorId',
                label: 'Instructor',
                type: 'select',
                required: true,

                options: [
                    { value: '', label: 'Select an instructor' },
                    ...instructors.map(item => ({
                        value: item.id,
                        label: item.fullName
                    }))
                ],

                value: record?.instructorId || ''
            },

            {
                name: 'startTime',
                label: 'Start Date and Time (Cairo)',
                type: 'datetime-local',
                required: true,
                step: 1,
                value: sessionFormDate(record?.startTime)
            },

            {
                name: 'endTime',
                label: 'End Date and Time (Cairo)',
                type: 'datetime-local',
                required: true,
                step: 1,
                value: sessionFormDate(record?.endTime)
            },

            {
                name: 'sessionType',
                label: 'Session Type',
                type: 'select',
                required: true,

                options: managementSelectOptions([
                    'group',
                    'private'
                ]),

                value: record?.sessionType || 'group'
            },

            {
                name: 'genderEligibility',
                label: 'Gender Eligibility',
                type: 'select',
                required: true,

                options: managementSelectOptions([
                    'mixed',
                    'women_only',
                    'men_only'
                ]),

                value: record?.genderEligibility || 'mixed'
            },

            {
                name: 'capacity',
                label: 'Maximum Capacity',
                type: 'number',
                required: true,
                min: 1,
                max: 2147483647,
                step: 1,
                value: record?.capacity || 6
            },

            {
                name: 'creditCost',
                label: 'Credit Cost',
                type: 'number',
                required: true,
                min: 1,
                max: 2147483647,
                step: 1,
                value: record?.creditCost || 2
            }
        ];
    },

    afterForm: () => {

        const type = managementElement('field-sessionType');

        const capacity = managementElement('field-capacity');

        function updateCapacity() {

            if (type.value === 'private') {
                capacity.value = 1;
                capacity.readOnly = true;

            } else {
                capacity.readOnly = false;
            }
        }

        type.addEventListener('change', updateCapacity);

        updateCapacity();

        const note = document.createElement('div');

        note.className = 'management-form-note mt-3';

        note.textContent =
            'All dates are entered in Cairo time and converted to UTC before submission. Private sessions allow one customer. Sessions with existing reservations cannot be edited.';

        managementElement('recordFormFields').appendChild(note);
    },

    payload: form => {

        const data = {
            classId: Number(form.get('classId')),
            instructorId: Number(form.get('instructorId')),
            startTime: sessionUTCDate(form.get('startTime')),
            endTime: sessionUTCDate(form.get('endTime')),
            sessionType: form.get('sessionType'),
            genderEligibility: form.get('genderEligibility'),
            capacity: Number(form.get('capacity')),
            creditCost: Number(form.get('creditCost'))
        };

        if (new Date(data.startTime) <= new Date()) {
            throw new Error('Session must start in the future.');
        }

        if (new Date(data.endTime) <= new Date(data.startTime)) {
            throw new Error('End time must be after start time.');
        }

        if (data.sessionType === 'private' && data.capacity !== 1) {
            throw new Error('Private sessions must have capacity one.');
        }

        return data;
    },

    action: (record, action) => {

        if (action === 'cancel') {

            return {
                title: 'Cancel Studio Session',

                description:
                    `Cancel ${record.className} on ${managementDate(record.startTime)}? Confirmed bookings will be cancelled, their credits refunded and waiting customers notified.`,

                endpoint: `/api/sessions/${record.id}/cancel`,

                button: 'Cancel Session',

                resultMessage: result =>
                    `${result.message}. Bookings cancelled: ${result.cancelledBookings}. Waitlist entries cancelled: ${result.cancelledWaitlistEntries}. Credits refunded: ${result.refundedCredits}.`
            };
        }

        if (action === 'complete') {

            return {
                title: 'Complete Session',

                description:
                    `Complete ${record.className}? All confirmed bookings must have their attendance recorded first. Remaining waitlist entries will be closed.`,

                endpoint: `/api/sessions/${record.id}/complete`,

                button: 'Complete Session',

                resultMessage: result =>
                    `${result.message}. Waitlist entries closed: ${result.closedWaitlistEntries}.`
            };
        }

        return null;
    }
});