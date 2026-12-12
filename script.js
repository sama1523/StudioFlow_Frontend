// ========================================
// StudioFlow Public Homepage
// ========================================


// 1. API communication

async function fetchData(endpoint) {

    const response = await fetch(`${API}${endpoint}`, {
        method: 'GET',
        credentials: 'include'
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    const result = await response.json();

    if (result.status !== 'success') {
        throw new Error('Unable to retrieve data.');
    }

    return result.data;
}


// 2. Display messages

function showMessage(container, message) {

    container.innerHTML = `
        <div class="col-12 text-center py-4">
            <p class="mb-0">${esc(message)}</p>
        </div>
    `;
}


// 3. Display readable labels

function formatLabel(value) {

    return String(value ?? '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, character =>
            character.toUpperCase()
        );
}


// 4. Local image handling

function getImagePath(path) {

    const allowedPattern =
        /^assets\/images\/[a-zA-Z0-9 _-]+\.(jpeg|jpg|png|webp)$/i;

    if (
        typeof path === 'string' &&
        allowedPattern.test(path)
    ) {
        return path;
    }

    return 'assets/images/placeholder.jpeg';
}


function applyImageFallback(container) {

    container.querySelectorAll('img').forEach(image => {

        function useFallback() {

            image.removeEventListener('error', useFallback);

            image.src = 'assets/images/placeholder.jpeg';
        }

        image.addEventListener('error', useFallback);

        if (image.complete && image.naturalWidth === 0) {
            useFallback();
        }

    });
}


// 5. Retrieve and display classes

async function loadClasses() {

    const container =
        document.getElementById('classesContainer');

    showMessage(container, 'Loading classes...');

    try {

        const classes = await fetchData('/api/classes');

        if (classes.length === 0) {

            showMessage(
                container,
                'No classes are currently available.'
            );

            return;
        }

        container.innerHTML = classes.map(studioClass => `

            <div class="col-md-6 col-lg-4">

                <article class="studio-card">

                    <img
                        src="${getImagePath(studioClass.imagePath)}"
                        alt=""
                        class="studio-card-image"
                        loading="lazy">

                    <div class="studio-card-body">

                        <p class="section-label">
                            ${esc(formatLabel(studioClass.category))}
                        </p>

                        <h3 class="studio-card-title">
                            ${esc(studioClass.name)}
                        </h3>

                        <span class="status-badge status-available mb-3">
                            ${esc(formatLabel(studioClass.difficultyLevel))}
                        </span>

                        <p class="studio-card-text">
                            ${esc(studioClass.description)}
                        </p>

                    </div>

                </article>

            </div>

        `).join('');

        applyImageFallback(container);

    } catch (error) {

        console.error('Classes:', error);

        showMessage(
            container,
            'Unable to load classes. Please try again later.'
        );
    }
}


// 6. Retrieve and display instructors

async function loadInstructors() {

    const container =
        document.getElementById('instructorsContainer');

    showMessage(container, 'Loading instructors...');

    try {

        const instructors =
            await fetchData('/api/instructors');

        if (instructors.length === 0) {

            showMessage(
                container,
                'No instructor profiles are currently available.'
            );

            return;
        }

        container.innerHTML = instructors.map(instructor => `

            <div class="col-md-6 col-lg-4">

                <article class="studio-card">

                    <img
                        src="${getImagePath(instructor.imagePath)}"
                        alt=""
                        class="studio-card-image instructor-image"
                        loading="lazy">

                    <div class="studio-card-body">

                        <p class="section-label">
                            StudioFlow Instructor
                        </p>

                        <h3 class="studio-card-title">
                            ${esc(instructor.fullName)}
                        </h3>

                        <p class="instructor-specialization">
                            ${esc(instructor.specialization)}
                        </p>

                        <p class="studio-card-text">
                            ${esc(instructor.bio)}
                        </p>

                        <hr>

                        <p class="qualification-label">
                            Qualifications
                        </p>

                        <p class="studio-card-text mb-0">
                            ${esc(instructor.qualifications)}
                        </p>

                    </div>

                </article>

            </div>

        `).join('');

        applyImageFallback(container);

    } catch (error) {

        console.error('Instructors:', error);

        showMessage(
            container,
            'Unable to load instructors. Please try again later.'
        );
    }
}


// 7. Retrieve and display class packs

async function loadPacks() {

    const container =
        document.getElementById('packagesContainer');

    showMessage(container, 'Loading class packs...');

    try {

        const packs = await fetchData('/api/packs');

        if (packs.length === 0) {

            showMessage(
                container,
                'No class packs are currently available.'
            );

            return;
        }

        container.innerHTML = packs.map(pack => `

            <div class="col-md-6 col-lg-4">

                <article class="studio-card package-card">

                    <div class="studio-card-body text-center">

                        <p class="section-label">
                            StudioFlow Credits
                        </p>

                        <h3 class="studio-card-title">
                            ${esc(pack.name)}
                        </h3>

                        <div class="package-credits">
                            ${esc(pack.credits)}
                        </div>

                        <p>Class Credits</p>

                        <div class="package-price">
                            ${esc(Number(pack.price).toLocaleString('en-EG', {
                                maximumFractionDigits: 2
                            }))} EGP
                        </div>

                        <p class="studio-card-text">
                            Valid for ${esc(pack.validityDays)} days
                        </p>

                        <hr>

                        <p class="studio-card-text">
                            ${esc(pack.description)}
                        </p>

                        <a href="signup.html"
                           class="btn btn-outline-rose mt-3">
                            Join StudioFlow
                        </a>

                    </div>

                </article>

            </div>

        `).join('');

    } catch (error) {

        console.error('Class packs:', error);

        showMessage(
            container,
            'Unable to load class packs. Please try again later.'
        );
    }
}


// 8. Retrieve and display studio policies

async function loadPolicies() {

    const container =
        document.getElementById('policiesContainer');

    showMessage(container, 'Loading studio policies...');

    try {

        const policy = await fetchData('/api/policies');

        container.innerHTML = `

            <div class="row g-4 justify-content-center mt-3">

                <div class="col-md-5">

                    <div class="dashboard-card">

                        <p class="section-label">
                            Cancellation Window
                        </p>

                        <div class="metric-value">
                            ${esc(policy.cancellationHours)} Hours
                        </div>

                        <p class="mb-0">
                            Advance cancellation required
                            for a credit refund.
                        </p>

                    </div>

                </div>

                <div class="col-md-5">

                    <div class="dashboard-card">

                        <p class="section-label">
                            Waitlist Promotion
                        </p>

                        <div class="metric-value">
                            ${esc(policy.promotionCutoffHours)} Hours
                        </div>

                        <p class="mb-0">
                            Automatic promotion closes
                            before the session starts.
                        </p>

                    </div>

                </div>

            </div>

            <div class="policy-description mt-4">

                <p>${esc(policy.policyText)}</p>

            </div>

        `;

    } catch (error) {

        console.error('Studio policies:', error);

        showMessage(
            container,
            'Unable to load studio policies. Please try again later.'
        );
    }
}

// ========================================
// Authentication-aware navigation
// ========================================


// 1. Display guest navigation

function showGuestNavigation(container) {

    container.innerHTML = `
        <a href="login.html"
           class="btn btn-outline-rose">
            Log In
        </a>

        <a href="signup.html"
           class="btn btn-rose">
            Join StudioFlow
        </a>
    `;
}


// 2. Display authenticated navigation

function showAuthenticatedNavigation(container, user) {

    const isAdmin = user.role === 'admin';

    const dashboardPage = isAdmin
        ? 'admin.html'
        : 'home.html';

    const dashboardLabel = isAdmin
        ? 'Admin Dashboard'
        : 'My Dashboard';

    container.innerHTML = `
        <a href="${dashboardPage}"
           class="btn btn-outline-rose">

            ${dashboardLabel}

        </a>

        <button type="button"
                id="navigationLogoutButton"
                class="btn btn-rose">

            Log Out

        </button>
    `;

    const logoutButton =
        document.getElementById('navigationLogoutButton');

    logoutButton.addEventListener('click', async () => {

        logoutButton.disabled = true;

        logoutButton.textContent = 'Logging out...';

        try {

            await logout();

        } catch (error) {

            console.error('Logout failed:', error);

            alert('Unable to log out. Please try again.');

            logoutButton.disabled = false;

            logoutButton.textContent = 'Log Out';

        }

    });

}


// 3. Update registration call-to-action links

function updateAccountLinks(user) {

    const signupLinks =
        document.querySelectorAll(
            'main a[href="signup.html"]'
        );

    signupLinks.forEach(link => {

        if (user.role === 'admin') {

            link.href = 'admin.html';

            link.textContent = 'Admin Dashboard';

        } else {

            link.href = 'home.html';

            link.textContent = 'My Dashboard';

        }

    });

}


// 4. Check authentication status

async function checkAuthentication() {

    const container =
        document.getElementById('navigationActions');

    if (!container) {
        return;
    }

    try {

        const user = await getCurrentUser();

        if (!user) {

            showGuestNavigation(container);

            return;
        }

        if (
            user.role !== 'customer' &&
            user.role !== 'admin'
        ) {

            showGuestNavigation(container);

            return;
        }

        showAuthenticatedNavigation(container, user);

        updateAccountLinks(user);

    } catch (error) {

        console.error(
            'Unable to verify authentication:',
            error
        );

        showGuestNavigation(container);

    }

}

// 9. Initialize homepage

document.addEventListener('DOMContentLoaded', () => {

    checkAuthentication();
    loadClasses();
    loadInstructors();
    loadPacks();
    loadPolicies();

});