// StudioFlow administrator policy management

const policyElement = id => document.getElementById(id);

const policyState = {
    current: null,
    busy: false
};

// Display feedback

function showPolicyMessage(message, type = 'danger') {

    const element = policyElement('policiesMessage');

    element.className = `alert alert-${type} mt-4`;

    element.textContent = message;

    element.hidden = false;
}

function clearPolicyMessage() {

    policyElement('policiesMessage').hidden = true;

    policyElement('policiesMessage').textContent = '';
}

// Retrieve form values

function getPolicyFormData() {

    return {

        cancellationHours:
            policyElement('cancellationHours').valueAsNumber,

        promotionCutoffHours:
            policyElement('promotionCutoffHours').valueAsNumber,

        policyText:
            policyElement('policyText').value.trim()
    };
}

// Validate policy values

function validatePolicyForm(data) {

    if (
        !Number.isSafeInteger(data.cancellationHours) ||
        data.cancellationHours < 0 ||
        data.cancellationHours > 168
    ) {

        return 'Cancellation hours must be an integer between 0 and 168.';
    }

    if (
        !Number.isSafeInteger(data.promotionCutoffHours) ||
        data.promotionCutoffHours < 0 ||
        data.promotionCutoffHours > 168
    ) {

        return 'Promotion cutoff hours must be an integer between 0 and 168.';
    }

    if (
        data.policyText.length < 10 ||
        data.policyText.length > 5000
    ) {

        return 'Policy text must contain between 10 and 5000 characters.';
    }

    return null;
}

// Detect unsaved changes

function policyHasChanges() {

    if (!policyState.current) return false;

    const data = getPolicyFormData();

    return (

        data.cancellationHours !==
            Number(policyState.current.cancellationHours) ||

        data.promotionCutoffHours !==
            Number(policyState.current.promotionCutoffHours) ||

        data.policyText !==
            policyState.current.policyText
    );
}

// Update character counter and buttons

function updatePolicyFormState() {

    const text = policyElement('policyText').value;

    policyElement('policyCharacterCount').textContent =
        `${text.length} / 5000`;

    const changed = policyHasChanges();

    policyElement('savePolicies').disabled =

        policyState.busy ||
        !policyState.current ||
        !changed;

    policyElement('resetPolicies').disabled =

        policyState.busy ||
        !changed;
}

// Disable controls while processing requests

function setPolicyBusy(busy) {

    policyState.busy = busy;

    const fields = [

        'cancellationHours',
        'promotionCutoffHours',
        'policyText'
    ];

    fields.forEach(id => {

        policyElement(id).disabled =
            busy || !policyState.current;
    });

    policyElement('refreshPolicies').disabled = busy;

    policyElement('savePolicies').textContent =
        busy ? 'Please Wait...' : 'Save Policies';

    updatePolicyFormState();
}

// Populate policy form

function populatePolicyForm(policy) {

    policyElement('cancellationHours').value =
        policy.cancellationHours;

    policyElement('promotionCutoffHours').value =
        policy.promotionCutoffHours;

    policyElement('policyText').value =
        policy.policyText || '';

    updatePolicyFormState();
}

// Display currently published policies

function renderCurrentPolicies(policy) {

    policyElement('currentCancellationHours').textContent =
        `${policy.cancellationHours} hrs`;

    policyElement('currentPromotionHours').textContent =
        `${policy.promotionCutoffHours} hrs`;

    policyElement('policyUpdatedBy').textContent =

        policy.updatedByName ||

        (
            policy.updatedBy
                ? `Administrator #${policy.updatedBy}`
                : 'Not recorded'
        );

    policyElement('policyUpdatedAt').textContent =
        adminFormatDateTime(policy.updatedAt);

    // Use textContent to display policy text safely.

    policyElement('publishedPolicyPreview').textContent =
        policy.policyText || 'No published policy available.';
}

// Retrieve administrator policy details

async function loadStudioPolicies() {

    const result = await adminRequest(
        '/api/policies/admin'
    );

    if (!result.data) {

        throw new Error('Studio policies are unavailable.');
    }

    policyState.current = result.data;

    populatePolicyForm(policyState.current);

    renderCurrentPolicies(policyState.current);
}

// Refresh published policies

async function refreshStudioPolicies() {

    if (policyState.busy) return;

    setPolicyBusy(true);

    try {

        if (policyHasChanges()) {

            const confirmed = await financeConfirm(

                'Discard Unsaved Changes',

                'Refreshing will discard your unsaved policy changes. Continue?',

                'Refresh Policies'
            );

            if (!confirmed) return;
        }

        clearPolicyMessage();

        await loadStudioPolicies();

        showPolicyMessage(
            'Studio policies refreshed successfully.',
            'success'
        );

    } catch (error) {

        showPolicyMessage(error.message);

    } finally {

        setPolicyBusy(false);
    }
}

// Discard local changes

async function resetPolicyForm() {

    if (
        policyState.busy ||
        !policyState.current ||
        !policyHasChanges()
    ) {

        return;
    }

    setPolicyBusy(true);

    try {

        const confirmed = await financeConfirm(

            'Discard Changes',

            'Restore the currently published studio policies?',

            'Discard Changes'
        );

        if (!confirmed) return;

        populatePolicyForm(policyState.current);

        clearPolicyMessage();

        showPolicyMessage(
            'Unsaved changes discarded.',
            'success'
        );

    } finally {

        setPolicyBusy(false);
    }
}

// Save policy changes

async function saveStudioPolicies(event) {

    event.preventDefault();

    if (
        policyState.busy ||
        !policyState.current ||
        !policyHasChanges()
    ) {

        return;
    }

    clearPolicyMessage();

    const data = getPolicyFormData();

    const validationError = validatePolicyForm(data);

    if (validationError) {

        showPolicyMessage(validationError);

        return;
    }

    setPolicyBusy(true);

    try {

        const confirmed = await financeConfirm(

            'Update Studio Policies',

            'These changes will affect subsequent booking cancellations and waitlist operations. Confirm the policy update?',

            'Publish Policies'
        );

        if (!confirmed) return;

        const result = await adminRequest(

            '/api/policies',

            'PUT',

            data
        );

        try {

            await loadStudioPolicies();

            showPolicyMessage(

                result.message ||
                'Studio policies updated successfully.',

                'success'
            );

        } catch (refreshError) {

            // The update succeeded, but the audit details
            // could not be retrieved.

            policyState.current = {

                ...policyState.current,

                ...data,

                updatedBy: result.data?.updatedBy ?? null,

                updatedByName: null,

                updatedAt: null
            };

            populatePolicyForm(policyState.current);

            renderCurrentPolicies(policyState.current);

            showPolicyMessage(

                'Policies saved successfully. Refresh to retrieve the latest audit information.',

                'warning'
            );
        }

    } catch (error) {

        showPolicyMessage(error.message);

    } finally {

        setPolicyBusy(false);
    }
}

// Initialize administrator policy page

document.addEventListener('DOMContentLoaded', async () => {

    try {

        const user = await initializeAdminPortal(
            'policies'
        );

        if (!user) return;

        policyElement('policiesLoading').hidden = true;

        policyElement('policiesPortal').hidden = false;

        policyElement('policiesForm').addEventListener(
            'submit',
            saveStudioPolicies
        );

        policyElement('policiesForm').addEventListener(
            'input',
            updatePolicyFormState
        );

        policyElement('refreshPolicies').addEventListener(
            'click',
            refreshStudioPolicies
        );

        policyElement('resetPolicies').addEventListener(
            'click',
            resetPolicyForm
        );

        setPolicyBusy(true);

        await loadStudioPolicies();

    } catch (error) {

        if (policyElement('policiesPortal').hidden) {

            policyElement('policiesLoading').textContent =
                error.message;

        } else {

            showPolicyMessage(error.message);
        }

    } finally {

        setPolicyBusy(false);
    }
});