// Set footer year and highlight active nav
document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const current = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.site-nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === current) a.classList.add('active');
  });

  const page = document.body.getAttribute('data-page');
  if (page === 'track') initTracking();
  if (page === 'contact') initContactForm();
  if (page === 'passenger') initPassengerCare();
  if (page === 'admin') initAdmin();
});

function initTracking() {
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const progressBar = document.getElementById('progressBar');
  const status = document.getElementById('trackingStatus');
  const feed = document.getElementById('liveFeed');
  const startTimeEl = document.getElementById('startTime');
  const stopTimeEl = document.getElementById('stopTime');
  const currentLocEl = document.getElementById('currentLoc');

  let interval = null;
  let progress = 0;
  const stops = ['Rayachoty', 'Chinnamandem', 'Gurram Konda', 'Madanapalle', 'Bangalore'];
  const segment = 100 / stops.length; // progress per stop

  const log = (msg) => {
    const li = document.createElement('li');
    li.textContent = msg;
    feed.appendChild(li);
  };

  const fmt = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  startBtn?.addEventListener('click', () => {
    if (interval) return; // already running
    const start = new Date();
    startTimeEl.textContent = fmt(start);
    stopTimeEl.textContent = '—';
    status.textContent = 'Bus tracking started.';
    log(`Started at ${fmt(start)} from Central Station`);
    progress = 0;
    progressBar.style.width = '0%';
    currentLocEl.textContent = stops[0];
    interval = setInterval(() => {
      progress = Math.min(100, progress + Math.floor(Math.random() * 8));
      progressBar.style.width = progress + '%';
      const idx = Math.min(stops.length - 1, Math.floor(progress / segment));
      const loc = stops[idx];
      if (currentLocEl.textContent !== loc) {
        currentLocEl.textContent = loc;
        log(`Update: Current location ${loc}`);
      }
      if (progress >= 100) {
        clearInterval(interval);
        interval = null;
        const stop = new Date();
        stopTimeEl.textContent = fmt(stop);
        status.textContent = 'Bus has arrived at final stop.';
        log(`Arrived at ${fmt(stop)} at ${stops[stops.length - 1]}`);
      } else if (progress % 20 < 8) {
        // occasional update
        const now = new Date();
        log(`Update ${fmt(now)}: passing ${loc}`);
      }
    }, 1200);
  });

  stopBtn?.addEventListener('click', () => {
    if (interval) {
      clearInterval(interval);
      interval = null;
      const stop = new Date();
      stopTimeEl.textContent = fmt(stop);
      status.textContent = 'Tracking stopped by user.';
      log(`Stopped at ${fmt(stop)} (manual)`);
    }
  });
}

// Passenger Care CRUD
const STORAGE_KEY = 'assu_passengers';
function loadPassengers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
function savePassengers(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}
function initPassengerCare() {
  const form = document.getElementById('passengerForm');
  const status = document.getElementById('pStatus');
  const tbody = document.getElementById('passengerBody');
  let passengers = loadPassengers();

  const render = () => {
    tbody.innerHTML = '';
    if (!passengers.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 5;
      td.className = 'muted';
      td.textContent = 'No passengers yet. Add a passenger using the form.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }
    passengers.forEach((p, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(p.name)}</td>
        <td>${escapeHtml(p.address)}</td>
        <td>${escapeHtml(p.location)}</td>
        <td>${escapeHtml(p.phone)}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-outline" data-action="edit" data-index="${i}">Edit</button>
            <button class="btn btn-outline" data-action="delete" data-index="${i}">Delete</button>
          </div>
        </td>`;
      tbody.appendChild(tr);
    });
  };

  const escapeHtml = (s) => String(s).replace(/[&<>"]+/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = fd.get('name')?.toString().trim();
    const address = fd.get('address')?.toString().trim();
    const location = fd.get('location')?.toString().trim();
    const phone = fd.get('phone')?.toString().trim();
    if (!name || !address || !location || !phone) {
      status.textContent = 'Please fill out all fields.';
      status.className = 'error';
      return;
    }
    passengers.push({ name, address, location, phone });
    savePassengers(passengers);
    status.textContent = 'Passenger added.';
    status.className = 'success';
    form.reset();
    render();
  });

  tbody?.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    const action = target.getAttribute('data-action');
    const idxStr = target.getAttribute('data-index');
    if (!action || idxStr == null) return;
    const idx = parseInt(idxStr, 10);
    if (action === 'delete') {
      passengers.splice(idx, 1);
      savePassengers(passengers);
      render();
    } else if (action === 'edit') {
      const p = passengers[idx];
      // Replace row with editable inputs
      const row = tbody.children[idx];
      row.innerHTML = `
        <td><input class="inline-input" name="name" value="${escapeHtml(p.name)}" /></td>
        <td><input class="inline-input" name="address" value="${escapeHtml(p.address)}" /></td>
        <td><input class="inline-input" name="location" value="${escapeHtml(p.location)}" /></td>
        <td><input class="inline-input" name="phone" value="${escapeHtml(p.phone)}" /></td>
        <td>
          <div class="table-actions">
            <button class="btn btn-accent" data-action="save" data-index="${idx}">Save</button>
            <button class="btn btn-outline" data-action="cancel" data-index="${idx}">Cancel</button>
          </div>
        </td>`;
    } else if (action === 'save') {
      const row = tbody.children[idx];
      const inputs = row.querySelectorAll('input');
      const updated = {
        name: inputs[0].value.trim(),
        address: inputs[1].value.trim(),
        location: inputs[2].value.trim(),
        phone: inputs[3].value.trim(),
      };
      if (!updated.name || !updated.address || !updated.location || !updated.phone) {
        alert('All fields are required');
        return;
      }
      passengers[idx] = updated;
      savePassengers(passengers);
      render();
    } else if (action === 'cancel') {
      render();
    }
  });

  // Seed demo data if empty
  if (!passengers.length) {
    passengers = [
      { name: 'Ravi Kumar', address: '12 Market St, Rayachoty', location: 'Rayachoty Bus Stand', phone: '9876543210' },
      { name: 'Anita Sharma', address: 'Main Rd, Chinnamandem', location: 'Chinnamandem Center', phone: '9123456780' }
    ];
    savePassengers(passengers);
  }
  render();
}

// Admin page
function initAdmin() {
  const form = document.getElementById('adminForm');
  const status = document.getElementById('adminStatus');
  const loginSection = document.getElementById('adminLogin');
  const contentSection = document.getElementById('adminContent');
  const tbody = document.getElementById('adminPassengerBody');

  const renderAdminList = () => {
    const passengers = loadPassengers();
    tbody.innerHTML = '';
    if (!passengers.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.className = 'muted';
      td.textContent = 'No passengers.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }
    passengers.forEach(p => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.name}</td>
        <td>${p.address}</td>
        <td>${p.location}</td>
        <td>${p.phone}</td>`;
      tbody.appendChild(tr);
    });
  };

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const pass = fd.get('password')?.toString();
    if (pass === '709') {
      status.textContent = 'Login successful.';
      status.className = 'success';
      loginSection.style.display = 'none';
      contentSection.style.display = '';
      renderAdminList();
    } else {
      status.textContent = 'Wrong password.';
      status.className = 'error';
    }
  });
}
function initContactForm() {
  const form = document.getElementById('contactForm');
  const status = document.getElementById('formStatus');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = fd.get('name')?.toString().trim();
    const email = fd.get('email')?.toString().trim();
    const message = fd.get('message')?.toString().trim();
    if (!name || !email || !message) {
      status.textContent = 'Please fill out all fields.';
      status.style.color = '#ef4444';
      return;
    }
    status.textContent = 'Message sent! We will get back to you soon.';
    status.style.color = '#16a34a';
    form.reset();
  });
}