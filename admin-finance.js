// StudioFlow shared financial management functions

const financeElement = id => document.getElementById(id);

function financeText(id, value) {

    financeElement(id).textContent = value;
}

function financeMessage(id, message, type = 'danger') {

    const element = financeElement(id);

    element.className = `alert alert-${type} mt-3`;
    element.textContent = message;
    element.hidden = false;
}

function clearFinanceMessage(id) {

    const element = financeElement(id);

    element.hidden = true;
    element.textContent = '';
}

// Financial formatting

function financeMoney(value) {

    return adminMoney(value);
}

function financeDate(value) {

    return adminFormatDateTime(value);
}

function financeExpiry(value) {

    if (!value) return '—';

    const date = new Date(
        `${String(value).slice(0, 10)}T00:00:00Z`
    );

    if (Number.isNaN(date.getTime())) return '—';

    return new Intl.DateTimeFormat('en-GB', {

        timeZone: 'UTC',
        day: '2-digit',
        month: 'short',
        year: 'numeric'

    }).format(date);
}

function financeBadge(status) {

    if (status === 'expired') {

        return `
            <span class="admin-status admin-status-inactive">
                Expired
            </span>
        `;
    }

    return adminStatusBadge(status);
}

// Authenticated financial API requests

async function financeRequest(
    endpoint,
    method = 'GET',
    data = null
) {

    return adminRequest(endpoint, method, data);
}

// Initialize financial pages using the shared administrator portal

async function initializeFinancePortal(activePage) {

    const user = await initializeAdminPortal(activePage);

    if (!user) return null;

    financeElement('financeLoading').hidden = true;

    financeElement('financePortal').hidden = false;

    return user;
}

// Reusable confirmation modal

function financeConfirm(title, message, buttonText) {

    return new Promise(resolve => {

        const container = document.createElement('div');

        container.className = 'modal fade';
        container.tabIndex = -1;

        container.setAttribute(
            'aria-labelledby',
            'financeConfirmTitle'
        );

        container.innerHTML = `

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content management-modal">

                    <div class="modal-header">

                        <h2 id="financeConfirmTitle"
                            class="modal-title fs-4">
                        </h2>

                        <button type="button"
                                class="btn-close"
                                data-bs-dismiss="modal"
                                aria-label="Close">
                        </button>

                    </div>

                    <div class="modal-body"></div>

                    <div class="modal-footer">

                        <button type="button"
                                class="btn btn-outline-rose"
                                data-bs-dismiss="modal">
                            Go Back
                        </button>

                        <button type="button"
                                class="btn btn-rose finance-confirm-button">
                        </button>

                    </div>

                </div>

            </div>
        `;

        container.querySelector('.modal-title')
            .textContent = title;

        container.querySelector('.modal-body')
            .textContent = message;

        const button = container.querySelector(
            '.finance-confirm-button'
        );

        button.textContent = buttonText;

        document.body.appendChild(container);

        const modal = new bootstrap.Modal(container);

        let confirmed = false;

        button.addEventListener('click', () => {

            confirmed = true;

            modal.hide();
        });

        container.addEventListener(

            'hidden.bs.modal',

            () => {

                modal.dispose();

                container.remove();

                resolve(confirmed);
            },

            { once: true }
        );

        modal.show();
    });
}