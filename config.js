// ========================================
// StudioFlow Configuration
// ========================================


// 1. Backend API address

const API = `http://${window.location.hostname || '127.0.0.1'}:5000`;


// 2. Escape text before displaying it inside HTML

function esc(value) {

    const element = document.createElement('div');

    element.textContent = value ?? '';

    return element.innerHTML;
}


// 3. Shared API request function

async function apiRequest(endpoint, method = 'GET', data = null) {

    const options = {
        method: method,
        credentials: 'include'
    };

    if (data !== null) {

        options.headers = {
            'Content-Type': 'application/json'
        };

        options.body = JSON.stringify(data);
    }

    const response = await fetch(
        `${API}${endpoint}`,
        options
    );

    const result = await response.json();

    return {
        ok: response.ok,
        status: response.status,
        data: result
    };
}


// 4. Retrieve the authenticated user

async function getCurrentUser() {

    const result = await apiRequest('/api/auth/me');

    if (result.status === 401) {
        return null;
    }

    if (!result.ok) {
        throw new Error(
            result.data.message ||
            'Unable to verify authentication.'
        );
    }

    return result.data.user;
}


// 5. Redirect according to user role

function redirectByRole(user) {

    if (user.role === 'admin') {

        window.location.href = 'admin.html';

    } else if (user.role === 'customer') {

        window.location.href = 'home.html';

    } else {

        window.location.href = 'index.html';
    }
}


// 6. Logout

async function logout() {

    const result = await apiRequest(
        '/api/auth/logout',
        'POST'
    );

    if (!result.ok) {

        throw new Error(
            result.data.message || 'Logout failed.'
        );
    }

    window.location.href = 'login.html';
}


// 7. Email validation

function isValidEmail(email) {

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return typeof email === 'string' &&
        email.length <= 255 &&
        emailRegex.test(email);
}


// 8. Password size validation

function passwordByteLength(password) {

    return new TextEncoder().encode(password).length;
}


// 9. Password strength validation

function isStrongPassword(password) {

    if (typeof password !== 'string') {
        return false;
    }

    const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

    return passwordRegex.test(password) &&
        passwordByteLength(password) <= 72;
}


// 10. Password visibility

function togglePassword(inputId, button) {

    const input = document.getElementById(inputId);

    const isHidden = input.type === 'password';

    input.type = isHidden ? 'text' : 'password';

    button.textContent = isHidden ? 'Hide' : 'Show';

    button.setAttribute(
        'aria-pressed',
        String(isHidden)
    );
}


// 11. Form feedback

function showFormMessage(element, message, type = 'danger') {

    element.className = `alert alert-${type}`;

    element.textContent = message;

    element.hidden = false;
}


function clearFormMessage(element) {

    element.hidden = true;

    element.textContent = '';
}