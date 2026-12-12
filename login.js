// ========================================
// StudioFlow Login
// ========================================


// 1. Validate login input

function validateLogin(email, password) {

    if (!email || !password.trim()) {

        return 'Please provide both email and password.';
    }

    if (!isValidEmail(email)) {

        return 'Please enter a valid email address.';
    }

    if (passwordByteLength(password) > 72) {

        return 'Password must not exceed 72 bytes.';
    }

    return null;
}


// 2. Handle login

async function handleLogin(event) {

    event.preventDefault();

    const message =
        document.getElementById('loginMessage');

    const button =
        document.getElementById('loginButton');

    if (button.disabled) {
        return;
    }

    clearFormMessage(message);


    // Retrieve login credentials

    const email =
        document.getElementById('email')
            .value.trim().toLowerCase();

    const password =
        document.getElementById('password').value;


    // Client-side validation

    const validationError = validateLogin(
        email,
        password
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

    button.textContent = 'Logging in...';

    let redirecting = false;


    try {

        // Send login request

        const result = await apiRequest(
            '/api/auth/login',
            'POST',
            {
                email,
                password
            }
        );


        // Handle unsuccessful login

        if (!result.ok) {

            if (result.status === 429) {

                showFormMessage(
                    message,
                    'Too many login attempts. Please try again later.'
                );

            } else {

                showFormMessage(
                    message,
                    result.data.message ||
                    'Unable to log in.'
                );

            }

            return;
        }


        // Verify authentication cookies

        const user = await getCurrentUser();

        if (!user) {

            showFormMessage(
                message,
                'Authentication could not be verified. Please try again.'
            );

            return;
        }


        // Verify recognized user role

        if (
            user.role !== 'customer' &&
            user.role !== 'admin'
        ) {

            showFormMessage(
                message,
                'Unrecognized account role.'
            );

            return;
        }


        // Successful authentication

        showFormMessage(
            message,
            'Login successful. Welcome back!',
            'success'
        );

        document.getElementById('loginForm').reset();

        redirecting = true;


        // Redirect according to authenticated role

        redirectByRole(user);


    } catch (error) {

        console.error('Login request failed:', error);

        showFormMessage(
            message,
            'Unable to complete login. Please ensure the server is running and try again.'
        );


    } finally {

        if (!redirecting) {

            button.disabled = false;

            button.textContent = 'Log In';

        }

    }

}


// 3. Initialize login page

document.addEventListener('DOMContentLoaded', async () => {

    const form =
        document.getElementById('loginForm');

    const message =
        document.getElementById('loginMessage');

    const button =
        document.getElementById('loginButton');


    // Prevent submission during authentication check

    button.disabled = true;


    // Password visibility

    document.getElementById('togglePasswordButton')
        .addEventListener('click', function () {

            togglePassword('password', this);

        });


    // Register login event

    form.addEventListener('submit', handleLogin);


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