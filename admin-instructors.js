startManagementPage({

    page: 'instructors',

    endpoint: '/api/instructors',

    singular: 'Instructor',

    title: 'Manage Instructors',

    description:
        'Maintain instructor profiles, qualifications and teaching specializations.',

    statuses: ['active', 'inactive'],

    headers: [
        'Instructor',
        'Specialization',
        'Qualifications',
        'Status',
        'Actions'
    ],

    status: record => record.isActive ? 'active' : 'inactive',

    search: record =>
        `${record.fullName} ${record.specialization} ${record.qualifications}`,

    metrics: records => [
        ['Total Instructors', records.length],
        ['Active Instructors', records.filter(r => r.isActive).length],
        ['Inactive Instructors', records.filter(r => !r.isActive).length]
    ],

    row: record => `
        <td>
            <div class="management-record-identity">

                <img class="management-record-image"
                     src="${managementImage(record.imagePath)}"
                     alt="Instructor image">

                <div>
                    <span class="management-record-name">
                        ${esc(record.fullName)}
                    </span>

                    <p class="management-record-description">
                        ${esc(record.bio || '')}
                    </p>
                </div>

            </div>
        </td>

        <td>${esc(record.specialization)}</td>

        <td>${esc(record.qualifications)}</td>

        <td>
            ${managementBadge(record.isActive ? 'active' : 'inactive')}
        </td>

        <td>
            <div class="management-actions">

                ${managementButton('Edit', 'edit', record.id)}

                ${managementButton(
                    record.isActive ? 'Deactivate' : 'Activate',
                    'status',
                    record.id,
                    record.isActive
                        ? 'management-danger-button'
                        : 'management-success-button'
                )}

            </div>
        </td>
    `,

    fields: record => [

        {
            name: 'fullName',
            label: 'Full Name',
            required: true,
            minLength: 2,
            maxLength: 150,
            value: record?.fullName,
            full: true
        },

        {
            name: 'specialization',
            label: 'Specialization',
            required: true,
            maxLength: 255,
            value: record?.specialization,
            full: true
        },

        {
            name: 'qualifications',
            label: 'Qualifications',
            type: 'textarea',
            required: true,
            maxLength: 10000,
            value: record?.qualifications,
            full: true
        },

        {
            name: 'bio',
            label: 'Biography',
            type: 'textarea',
            maxLength: 10000,
            value: record?.bio,
            full: true
        },

        {
            name: 'imagePath',
            label: 'Profile Image',
            type: 'select',
            options: managementImageOptions(),
            value: record?.imagePath || '',
            full: true
        }
    ],

    payload: form => ({
        fullName: form.get('fullName').trim(),
        specialization: form.get('specialization').trim(),
        qualifications: form.get('qualifications').trim(),
        bio: form.get('bio').trim() || null,
        imagePath: form.get('imagePath') || null
    }),

    action: (record, action) => {

        if (action !== 'status') return null;

        const isActive = !Boolean(record.isActive);

        return {
            title: isActive
                ? 'Activate Instructor'
                : 'Deactivate Instructor',

            description: isActive
                ? `Activate ${record.fullName}?`
                : `Deactivate ${record.fullName}? This instructor cannot be selected for new sessions while inactive. Existing records will be preserved.`,

            endpoint: `/api/instructors/${record.id}/status`,

            data: { isActive },

            button: isActive ? 'Activate' : 'Deactivate'
        };
    }
});