// Temporary protected administrator homepage

document.addEventListener('DOMContentLoaded', async () => {

    const heading =
        document.getElementById('welcomeHeading');

    const content =
        document.getElementById('dashboardContent');

    try {

        const user = await getCurrentUser();

        if (!user) {

            window.location.replace('login.html');

            return;
        }

        if (user.role !== 'admin') {

            redirectByRole(user);

            return;
        }

        heading.textContent =
            `Welcome, ${user.fullName}`;

        content.hidden = false;

        document.getElementById('logoutButton')
            .addEventListener('click', async () => {

                try {

                    await logout();

                } catch (error) {

                    alert('Unable to log out. Please try again.');
                }

            });

    } catch (error) {

        heading.textContent =
            'Unable to verify authentication.';

        console.error(error);
    }

});