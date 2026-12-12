// Backend API address
const API = `http://${window.location.hostname || '127.0.0.1'}:5000`;

// Escape text before displaying it inside HTML
function esc(value) {
    const element = document.createElement('div');
    element.textContent = value ?? '';
    return element.innerHTML;
}