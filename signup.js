// ========================================
// StudioFlow Customer Registration
// ========================================


// 1. Validate registration input

function validateRegistration(
    fullName,
    email,
    password,
    confirmPassword
) {

    if (
        !fullName ||
        !email ||
        !password.trim() ||
        !confirmPassword.trim()
    ) {

        return 'Please complete all required fields.';
    }

    if (
        fullName.length < 2 ||
        fullName.length > 150
    ) {

        return 'Full name must contain between 2 and 150 characters.';
    }

    if (!isValidEmail(email)) {

        return 'Please enter a valid email address.';
    }

    if (passwordByteLength(password) > 72) {

        return 'Password must not exceed 72 bytes.';
    }

    if (!isStrongPassword(password)) {

        return 'Password must contain at least 8 characters, uppercase, lowercase, number and special character.';
    }

    if (password !== confirmPassword) {

        return 'Passwords do not match.';
    }

    return null;
}


// 2. Handle registration

async function handleRegistration(event) {

    event.preventDefault();

    const message =
        document.getElementById('signupMessage');

    const button =
        document.getElementById('signupButton');

    clearFormMessage(message);


    // Retrieve form values

    const fullName =
        document.getElementById('fullName')
            .value.trim();

    const email =
        document.getElementById('email')
            .value.trim().toLowerCase();

    const password =
        document.getElementById('password').value;

    const confirmPassword =
        document.getElementById('confirmPassword').value;


    // Client-side validation

    const validationError = validateRegistration(
        fullName,
        email,
        password,
        confirmPassword
    );

    if (validationError) {

        showFormMessage(
            message,
            validationError
        );

        return;
    }


    // Prevent duplicate submissions

    button.disabled = true;

    button.textContent = 'Creating your account...';

    let redirecting = false;


    try {

        // Send registration request

        const result = await apiRequest(
            '/api/auth/register',
            'POST',
            {
                fullName,
                email,
                password
            }
        );


        // Handle backend errors

        if (!result.ok) {

            if (result.status === 429) {

                showFormMessage(
                    message,
                    'Too many registration attempts. Please try again later.'
                );

            } else {

                showFormMessage(
                    message,
                    result.data.message ||
                    'Registration failed.'
                );

            }

            return;
        }


        // Verify the authentication cookie

        const user = await getCurrentUser();

        if (!user || user.role !== 'customer') {

            showFormMessage(
                message,
                'Your account was created, but automatic login could not be verified. Please log in.'
            );

            return;
        }


        // Successful registration

        showFormMessage(
            message,
            'Account created successfully. Welcome to StudioFlow!',
            'success'
        );

        document.getElementById('signupForm').reset();

        redirecting = true;

        redirectByRole(user);


    } catch (error) {

        console.error('Registration request failed:', error);

        showFormMessage(
            message,
            'Unable to complete registration. If your account was created, please try logging in.'
        );


    } finally {

        if (!redirecting) {

            button.disabled = false;

            button.textContent = 'Create My Account';

        }

    }

}


// 3. Initialize registration page

document.addEventListener('DOMContentLoaded', async () => {

    const form =
        document.getElementById('signupForm');

    const message =
        document.getElementById('signupMessage');

    const button =
        document.getElementById('signupButton');


    // Prevent submission during authentication check

    button.disabled = true;


    // Password visibility

    document.getElementById('togglePasswordButton')
        .addEventListener('click', function () {

            togglePassword('password', this);

        });


    document.getElementById('toggleConfirmPasswordButton')
        .addEventListener('click', function () {

            togglePassword('confirmPassword', this);

        });


    // Register form event

    form.addEventListener('submit', handleRegistration);


    // Redirect already authenticated users

    try {

        const user = await getCurrentUser();

        if (user) {

            redirectByRole(user);

            return;
        }

    } catch (error) {

        console.error('Authentication check:', error);

        showFormMessage(
            message,
            'Unable to verify authentication. Please ensure the server is running and refresh the page.'
        );

        return;
    }


    button.disabled = false;

});