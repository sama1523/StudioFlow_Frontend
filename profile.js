// ========================================
// StudioFlow Customer Profile
// ========================================


// 1. Page state

const profileState = {
    user: null,
    savingProfile: false,
    changingPassword: false
};


// 2. Display helpers

function setProfileText(id, value) {
    document.getElementById(id).textContent = value;
}

function showProfileMessage(id, message, type = 'danger') {

    const element = document.getElementById(id);

    element.className = `alert alert-${type} mt-3`;
    element.textContent = message;
    element.hidden = false;
}

function clearProfileMessage(id) {

    document.getElementById(id).hidden = true;
}


// 3. Retrieve authenticated profile

async function loadCustomerProfile() {

    const user = await getCurrentUser();

    if (!user) {

        window.location.href = 'login.html';

        return null;
    }

    if (user.role !== 'customer') {

        redirectByRole(user);

        return null;
    }

    profileState.user = user;

    return user;
}


// 4. Generate profile initials

function getProfileInitials(name) {

    return String(name || 'StudioFlow')

        .trim()

        .split(/\s+/)

        .slice(0, 2)

        .map(part => part.charAt(0).toUpperCase())

        .join('');
}


// 5. Render account summary

function renderProfileSummary() {

    const user = profileState.user;

    if (!user) {
        return;
    }

    setProfileText(
        'profileAvatar',
        getProfileInitials(user.fullName)
    );

    setProfileText(
        'profileDisplayName',
        user.fullName
    );

    setProfileText(
        'profileDisplayEmail',
        user.email
    );

    setProfileText(
        'profileCreatedAt',
        user.createdAt
            ? formatDateTime(user.createdAt)
            : 'Unavailable'
    );

    setProfileText(
        'profileWeeklyGoal',
        `${user.weeklyGoal ?? '—'} sessions`
    );

    renderCustomerHeader(user);
}


// 6. Populate personal information

function populateProfileForm() {

    const user = profileState.user;

    if (!user) {
        return;
    }

    document.getElementById(
        'profileFullName'
    ).value = user.fullName || '';

    document.getElementById(
        'profileEmail'
    ).value = user.email || '';

    document.getElementById(
        'profileGender'
    ).value = user.gender || '';

    document.getElementById(
        'profileExperience'
    ).value = user.experienceLevel || '';

    updateProfileButton();
}


// 7. Retrieve profile form values

function getProfileFormData() {

    return {

        fullName: document.getElementById(
            'profileFullName'
        ).value.trim(),

        email: document.getElementById(
            'profileEmail'
        ).value.trim().toLowerCase(),

        gender: document.getElementById(
            'profileGender'
        ).value,

        experienceLevel: document.getElementById(
            'profileExperience'
        ).value
    };
}


// 8. Validate profile data

function validateProfileData(data) {

    if (
        data.fullName.length < 2 ||
        data.fullName.length > 150
    ) {

        return 'Full name must contain 2–150 characters.';
    }

    if (!isValidEmail(data.email)) {

        return 'Please enter a valid email address.';
    }

    if (!['male', 'female'].includes(data.gender)) {

        return 'Please select your gender.';
    }

    if (
        !['beginner', 'intermediate', 'advanced']
            .includes(data.experienceLevel)
    ) {

        return 'Please select your experience level.';
    }

    return null;
}


// 9. Detect profile changes

function hasProfileChanges(data) {

    const user = profileState.user;

    if (!user) {
        return false;
    }

    return (

        data.fullName !== user.fullName ||

        data.email !== String(user.email).toLowerCase() ||

        data.gender !== (user.gender || '') ||

        data.experienceLevel !==
            (user.experienceLevel || '')
    );
}


// 10. Update profile save button

function updateProfileButton() {

    const data = getProfileFormData();

    document.getElementById(
        'saveProfileButton'
    ).disabled =

        !profileState.user ||

        profileState.savingProfile ||

        profileState.changingPassword ||

        Boolean(validateProfileData(data)) ||

        !hasProfileChanges(data);
}


// 11. Manage profile submission state

function setProfileSubmitting(submitting) {

    profileState.savingProfile = submitting;

    document.querySelectorAll(
        '#profileForm input, #profileForm select'
    ).forEach(element => {

        element.disabled = submitting;

    });

    document.getElementById(
        'resetProfileButton'
    ).disabled = submitting;

    document.getElementById(
        'saveProfileButton'
    ).textContent = submitting

        ? 'Saving...'

        : 'Save Changes';

    updateProfileButton();
    updatePasswordButton();
}


// 12. Update personal information

async function submitProfileUpdate(event) {

    event.preventDefault();

    if (
        profileState.savingProfile ||
        profileState.changingPassword
    ) {
        return;
    }

    const data = getProfileFormData();

    const validationError = validateProfileData(data);

    if (validationError) {

        showProfileMessage(
            'profileFormMessage',
            validationError
        );

        return;
    }

    if (!hasProfileChanges(data)) {
        return;
    }

    clearProfileMessage('profileFormMessage');

    setProfileSubmitting(true);

    let saved = false;

    try {

        const result = await apiRequest(

            '/api/users/profile',

            'PUT',

            data

        );

        if (result.status === 401) {

            window.location.href = 'login.html';

            return;
        }

        if (!result.ok) {

            showProfileMessage(

                'profileFormMessage',

                result.data.message ||
                'Unable to update your profile.'

            );

            return;
        }

        saved = true;

        const user = await loadCustomerProfile();

        if (!user) {
            return;
        }

        renderProfileSummary();
        populateProfileForm();

        showProfileMessage(

            'profileFormMessage',

            'Your profile has been updated successfully.',

            'success'

        );

    } catch (error) {

        showProfileMessage(

            'profileFormMessage',

            saved

                ? 'Your changes were saved. Refresh the page to retrieve your updated profile.'

                : 'The update result could not be verified. Refresh your profile before retrying.',

            'warning'

        );

    } finally {

        setProfileSubmitting(false);

    }
}


// 13. Retrieve password form values

function getPasswordFormData() {

    return {

        currentPassword: document.getElementById(
            'currentPassword'
        ).value,

        newPassword: document.getElementById(
            'newPassword'
        ).value,

        confirmation: document.getElementById(
            'confirmNewPassword'
        ).value
    };
}


// 14. Render password requirements

function renderPasswordRequirements() {

    const { newPassword, confirmation } =
        getPasswordFormData();

    const requirements = {

        ruleLength: newPassword.length >= 8,

        ruleUppercase: /[A-Z]/.test(newPassword),

        ruleLowercase: /[a-z]/.test(newPassword),

        ruleNumber: /\d/.test(newPassword),

        ruleSpecial: /[\W_]/.test(newPassword),

        ruleBytes:

            newPassword.length > 0 &&

            passwordByteLength(newPassword) <= 72
    };

    Object.entries(requirements).forEach(

        ([id, valid]) => {

            document.getElementById(id)
                .classList.toggle('valid', valid);

        }

    );

    const message = document.getElementById(
        'passwordMatchMessage'
    );

    message.className = 'dashboard-muted';

    if (!confirmation) {

        message.textContent = '';

    } else if (confirmation === newPassword) {

        message.textContent = 'Passwords match.';

        message.classList.add(
            'profile-password-match'
        );

    } else {

        message.textContent = 'Passwords do not match.';

        message.classList.add(
            'profile-password-mismatch'
        );

    }
}


// 15. Validate password change

function validatePasswordChange(data) {

    if (!data.currentPassword) {

        return 'Enter your current password.';
    }

    if (!isStrongPassword(data.newPassword)) {

        return 'Your new password does not meet the security requirements.';
    }

    if (data.newPassword === data.currentPassword) {

        return 'Choose a password different from your current password.';
    }

    if (data.newPassword !== data.confirmation) {

        return 'The new passwords do not match.';
    }

    return null;
}


// 16. Update password button

function updatePasswordButton() {

    const data = getPasswordFormData();

    document.getElementById(
        'changePasswordButton'
    ).disabled =

        !profileState.user ||

        profileState.savingProfile ||

        profileState.changingPassword ||

        Boolean(validatePasswordChange(data));
}


// 17. Manage password submission state

function setPasswordSubmitting(submitting) {

    profileState.changingPassword = submitting;

    document.querySelectorAll(
        '#passwordForm input, #passwordForm .password-toggle'
    ).forEach(element => {

        element.disabled = submitting;

    });

    document.getElementById(
        'changePasswordButton'
    ).textContent = submitting

        ? 'Updating...'

        : 'Update Password';

    updatePasswordButton();
    updateProfileButton();
}


// 18. Clear sensitive form values

function resetPasswordForm() {

    document.getElementById('passwordForm').reset();

    document.querySelectorAll(
        '#passwordForm input'
    ).forEach(input => {

        input.type = 'password';

    });

    document.querySelectorAll(
        '#passwordForm .password-toggle'
    ).forEach(button => {

        button.textContent = 'Show';

        button.setAttribute('aria-pressed', 'false');

    });

    renderPasswordRequirements();
    updatePasswordButton();
}


// 19. Submit password change

async function submitPasswordChange(event) {

    event.preventDefault();

    if (
        profileState.changingPassword ||
        profileState.savingProfile
    ) {
        return;
    }

    const data = getPasswordFormData();

    const validationError = validatePasswordChange(data);

    if (validationError) {

        showProfileMessage(

            'passwordFormMessage',

            validationError

        );

        return;
    }

    clearProfileMessage('passwordFormMessage');

    setPasswordSubmitting(true);

    let changed = false;

    try {

        const result = await apiRequest(

            '/api/users/password',

            'PUT',

            {

                currentPassword: data.currentPassword,

                newPassword: data.newPassword

            }

        );

        if (result.status === 401) {

            // A 401 may indicate an incorrect current
            // password or expired authentication.

            const user = await getCurrentUser();

            if (!user) {

                resetPasswordForm();

                window.location.href = 'login.html';

                return;
            }
        }

        if (!result.ok) {

            showProfileMessage(

                'passwordFormMessage',

                result.data.message ||
                'Unable to update your password.'

            );

            return;
        }

        changed = true;

        resetPasswordForm();

        showProfileMessage(

            'passwordFormMessage',

            'Password updated successfully. Redirecting to login...',

            'success'

        );

        try {

            await apiRequest('/api/auth/logout', 'POST');

        } catch (error) {

            // The password update may already have
            // cleared the authentication cookies.

        }

        window.location.replace('login.html');

    } catch (error) {

        resetPasswordForm();

        showProfileMessage(

            'passwordFormMessage',

            'The password update result could not be verified. Check your account access before retrying.',

            'warning'

        );

    } finally {

        if (!changed) {

            setPasswordSubmitting(false);

        }
    }
}


// 20. Initialize profile actions

function initializeProfileActions() {

    document.getElementById(
        'profileForm'
    ).addEventListener(

        'submit',

        submitProfileUpdate

    );

    document.querySelectorAll(
        '#profileForm input, #profileForm select'
    ).forEach(element => {

        element.addEventListener(
            'input',
            updateProfileButton
        );

        element.addEventListener(
            'change',
            updateProfileButton
        );

    });

    document.getElementById(
        'resetProfileButton'
    ).addEventListener('click', () => {

        populateProfileForm();

        clearProfileMessage('profileFormMessage');

    });

    document.getElementById(
        'passwordForm'
    ).addEventListener(

        'submit',

        submitPasswordChange

    );

    document.querySelectorAll(
        '#passwordForm input'
    ).forEach(input => {

        input.addEventListener('input', () => {

            renderPasswordRequirements();

            updatePasswordButton();

        });

    });

    document.querySelectorAll(
        '[data-password-target]'
    ).forEach(button => {

        button.addEventListener('click', () => {

            togglePassword(

                button.dataset.passwordTarget,

                button

            );

        });

    });
}


// 21. Initialize protected profile page

async function initializeProfile() {

    const portal = document.getElementById(
        'customerPortal'
    );

    const message = document.getElementById(
        'portalMessage'
    );

    try {

        const user = await initializeCustomerPortal(
            'profile'
        );

        if (!user) {
            return;
        }

        profileState.user = user;

        initializeProfileActions();

        renderProfileSummary();

        populateProfileForm();

        renderPasswordRequirements();

        updatePasswordButton();

        portal.hidden = false;

        message.hidden = true;

    } catch (error) {

        portal.hidden = true;

        message.hidden = false;

        message.className =
            'container py-4 alert alert-danger';

        message.textContent =

            error.message ||
            'Unable to load your profile.';

    }
}


// 22. Page initialization

document.addEventListener(

    'DOMContentLoaded',

    initializeProfile

);