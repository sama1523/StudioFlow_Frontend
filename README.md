# StudioFlow Frontend

StudioFlow is a booking and management system for a Pilates and yoga studio. This repository contains the public website, customer portal and administrator portal. It serves pages with HTML, CSS and plain JavaScript, and uses the browser's Fetch API to exchange JSON with StudioFlow Backend.

## Main features

- Guests can browse classes, instructors, class packs and published studio policies, register for a customer account, and log in.
- Customers can filter the session schedule, make and cancel bookings, join and leave waitlists, view their credit balance and transaction history, and submit class-pack purchase requests. They can also view attendance progress, set a weekly attendance goal, read notifications, and update their profile and password.
- Administrators can view operational and financial summaries, manage classes, instructors, sessions and class packs, oversee customer accounts, bookings, waitlists and attendance, review purchase requests, adjust credits, and update studio policies.

## Technologies and third-party libraries

- **HTML, CSS and JavaScript** provide the pages, custom styles and browser behavior. **Fetch** is the built-in browser API used for REST requests.
- **[Bootstrap 5.3.9](https://getbootstrap.com/)** (MIT) provides the responsive grid, layout utilities and components such as navigation, forms and dialogs. Its CSS and JavaScript bundle are included in the repository.
- **[Popper](https://popper.js.org/)** is included in the Bootstrap JavaScript bundle. Bootstrap uses it to position floating components such as dropdown menus and tooltips.

## Project structure

| Files | Purpose |
| --- | --- |
| `index.html`, `script.js` | Public studio information and catalog |
| `login.html`, `signup.html`, and their matching scripts | Account login and customer registration |
| `home.html`, `schedule.html`, `bookings.html`, `waitlist.html`, `wallet.html`, `progress.html`, `notifications.html`, `profile.html`, and their matching scripts | Customer portal |
| `admin.html`, `admin-*.html`, `admin.js`, `admin-*.js` | Administrator dashboard, pages and shared tools |
| `config.js`, `customer.js`, `admin-common.js` | API requests, authentication checks and shared portal functions |
| `style.css`, `assets/css/`, `assets/js/`, `assets/images/` | Custom styles, local Bootstrap assets and studio images |

## Run locally with Live Server

1. Open the `StudioFlow-Frontend` folder in Visual Studio Code and make sure the **Live Server** extension by Ritwick Dey is available. Live Server serves the repository's HTML, CSS and JavaScript directly. The browser-side configuration is in `config.js`.
2. In the separate `StudioFlow-Backend` repository, follow its README to configure MySQL and the backend `.env`, then run `npm start` from that repository. Keep it running. Use `HOST=127.0.0.1`, `PORT=5000` and `FRONTEND_URL=http://127.0.0.1:5500` for the standard local setup.
3. In the frontend folder, right-click `index.html` and select **Open with Live Server**. If your settings differ from the defaults, set `liveServer.settings.host` to `127.0.0.1` and `liveServer.settings.port` to `5500`. Use [the local homepage](http://127.0.0.1:5500/index.html) or [the local login page](http://127.0.0.1:5500/login.html).
4. `config.js` derives the API hostname from the page hostname and uses port `5000`, giving an API base address of `http://127.0.0.1:5000` in this setup. Use `127.0.0.1` consistently. The full frontend origin, including the scheme and port, must match `FRONTEND_URL` exactly for credentialed requests.
5. Use **Sign Up** for a customer account, or **Log In** with an existing account. To open the administrator portal, log in with an administrator account prepared using the backend README. The login page sends each role to its portal.

## Security

API requests include the browser's cookies. The backend sets the session JWT and browser identifier in `HttpOnly`, `SameSite=Lax` cookies and validates the request origin and browser binding on protected routes. The portals check the signed-in user and role before loading account data, and the backend enforces access to protected endpoints. The frontend validates email and password input on account forms and uses a shared function to escape text where it inserts dynamic HTML.

## Acknowledgement

The module lecturer provided the original base repositories for the coursework. StudioFlow was developed from the [frontend base](https://github.com/TKH-EH27/frontend-base) and the companion [backend base](https://github.com/TKH-EH27/web-backend-base).
