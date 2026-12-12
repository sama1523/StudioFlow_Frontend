startManagementPage({

    page: 'classes',

    endpoint: '/api/classes',

    singular: 'Class',

    title: 'Manage Classes',

    description:
        'Create and maintain the Pilates and yoga classes offered by StudioFlow.',

    statuses: ['active', 'inactive'],

    categories: ['pilates', 'yoga'],

    headers: [
        'Class',
        'Category',
        'Difficulty',
        'Status',
        'Actions'
    ],

    status: record => record.isActive ? 'active' : 'inactive',

    search: record =>
        `${record.name} ${record.description} ${record.category} ${record.difficultyLevel}`,

    metrics: records => [
        ['Total Classes', records.length],
        ['Active Classes', records.filter(r => r.isActive).length],
        ['Pilates Classes', records.filter(r => r.category === 'pilates').length],
        ['Yoga Classes', records.filter(r => r.category === 'yoga').length]
    ],

    row: record => `
        <td>
            <div class="management-record-identity">
                <img class="management-record-image"
                     src="${managementImage(record.imagePath)}"
                     alt="Class image">

                <div>
                    <span class="management-record-name">
                        ${esc(record.name)}
                    </span>

                    <p class="management-record-description">
                        ${esc(record.description)}
                    </p>
                </div>
            </div>
        </td>

        <td>${esc(managementLabel(record.category))}</td>

        <td>${esc(managementLabel(record.difficultyLevel))}</td>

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
            name: 'name',
            label: 'Class Name',
            required: true,
            minLength: 2,
            maxLength: 150,
            value: record?.name,
            full: true
        },

        {
            name: 'category',
            label: 'Category',
            type: 'select',
            required: true,
            options: managementSelectOptions(['pilates', 'yoga']),
            value: record?.category || 'pilates'
        },

        {
            name: 'difficultyLevel',
            label: 'Difficulty Level',
            type: 'select',
            required: true,
            options: managementSelectOptions([
                'beginner',
                'intermediate',
                'advanced',
                'all_levels'
            ]),
            value: record?.difficultyLevel || 'all_levels'
        },

        {
            name: 'description',
            label: 'Class Description',
            type: 'textarea',
            required: true,
            maxLength: 10000,
            value: record?.description,
            full: true
        },

        {
            name: 'imagePath',
            label: 'Class Image',
            type: 'select',
            options: managementImageOptions(),
            value: record?.imagePath || '',
            full: true
        }
    ],

    payload: form => ({
        name: form.get('name').trim(),
        description: form.get('description').trim(),
        category: form.get('category'),
        difficultyLevel: form.get('difficultyLevel'),
        imagePath: form.get('imagePath') || null
    }),

    action: (record, action) => {

        if (action !== 'status') return null;

        const isActive = !Boolean(record.isActive);

        return {
            title: isActive ? 'Activate Class' : 'Deactivate Class',

            description: isActive
                ? `Make ${record.name} available again?`
                : `Deactivate ${record.name}? Existing session and booking records will be preserved.`,

            endpoint: `/api/classes/${record.id}/status`,

            data: { isActive },

            button: isActive ? 'Activate' : 'Deactivate'
        };
    }
});