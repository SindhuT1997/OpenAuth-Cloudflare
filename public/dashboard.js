// Client-side HTML escaping for security
import { showToast } from './toaster.js';

// Example usage
// showToast("DDNS entry saved successfully!");
// showToast("Error while saving entry.");
function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// A single source of truth for all view-related elements
const elements = {
  dashboardBtn: document.getElementById('dashboardBtn'),
  globalAppBtn: document.getElementById('globalAppBtn'),
  ddnsServiceBtn: document.getElementById('ddnsServiceBtn'),
  usersBtn: document.getElementById('usersBtn'),
  domainSettingsBtn: document.getElementById('domainSettingsBtn'),
  dashboardView: document.getElementById('dashboardView'),
  globalAppView: document.getElementById('globalAppView'),
  generalAppView: document.getElementById('generalAppView'),
  ddnsServiceView: document.getElementById('ddnsServiceView'),
  usersView: document.getElementById('usersView'),
  domainSettingsView: document.getElementById('domainSettingsView'),
  savePasswordConfigBtn: null,
  resetPasswordConfigBtn: null,
  generatePasswordBtn: null,
  generatedPasswordDisplay: null,
  logoutForm: document.getElementById('logoutForm'),
  usersTableBody: document.getElementById('usersTableBody'),
  usersTableContainer: document.getElementById('usersTableContainer')
};

// Store initial password config state
let initialPasswordConfig = null;
// Global variable to track the current user email for modals
let currentUserEmail = '';
// View and Button mapping
const viewMap = {
  dashboard: { btn: elements.dashboardBtn, view: elements.dashboardView },
  globalApp: { btn: elements.globalAppBtn, view: elements.globalAppView, action: loadPasswordConfig },
  ddnsService: { btn: elements.ddnsServiceBtn, view: elements.ddnsServiceView, action: loadDdnsEntries },
  users: { btn: elements.usersBtn, view: elements.usersView, action: loadUsers },
  domainSettings: { btn: elements.domainSettingsBtn, view: elements.domainSettingsView, action: loadDomains }
};

// State management for loading/saving states
let isSaving = false;
let isLoading = false;

// View management function
function showView(viewName) {
  if (isLoading || isSaving) return; // Prevent view change during an operation

  // Remove 'active' class from all views and nav buttons
  Object.values(viewMap).forEach(({ btn, view }) => {
    if (view) view.classList.remove('active');
    if (btn) btn.classList.remove('active');
  });
  // Handle the nested menu buttons
  const nestedBtns = document.querySelectorAll('.nested-btn');
  nestedBtns.forEach(btn => btn.classList.remove('active'));

  const { btn, view, action } = viewMap[viewName] || {};
  if (view) view.classList.add('active');
  if (btn) btn.classList.add('active');

  // Expand the parent 'details' element if a nested button is clicked
  if (btn && btn.closest('.nav-details')) {
    btn.closest('.nav-details').open = true;
  }

  // Execute action if it exists
  if (action) {
    action();
  }

  // Update URL without reloading
  const newUrl = new URL(window.location.href);
  newUrl.searchParams.set('view', viewName);
  window.history.replaceState({ view: viewName }, '', newUrl);
}

// --- DDNS Modal Functions ---
function initDdnsDeleteModal() {
  const deleteModal = document.getElementById('deleteDDNSModal');
  const cancelBtn = deleteModal.querySelector('.cancel-btn');
  const closeBtn = deleteModal.querySelector('.close-btn');
  const confirmBtn = document.getElementById('confirmDeleteDDNSBtn');

  // Handle modal closing
  function hideModal() {
    deleteModal.style.display = 'none';
    confirmBtn.removeAttribute('data-entry-id'); // Clear the entry ID on close
  }

  cancelBtn.addEventListener('click', hideModal);
  closeBtn.addEventListener('click', hideModal);

  // Close when clicking outside the modal content
  deleteModal.addEventListener('click', (event) => {
    if (event.target === deleteModal) {
      hideModal();
    }
  });

  // Handle the confirmation click
  confirmBtn.addEventListener('click', async () => {
    const entryId = confirmBtn.dataset.entryId;
    if (entryId) {
      await deleteDdnsEntry(entryId);
      hideModal(); // Hide modal after deletion attempt
    }
  });
}

function showddnsDeleteModal(entryId) {
  const deleteModal = document.getElementById('deleteDDNSModal');
  const ddnsToDeleteSpan = document.getElementById('ddnsToDelete');
  const confirmBtn = document.getElementById('confirmDeleteDDNSBtn');

  if (!deleteModal || !ddnsToDeleteSpan || !confirmBtn) {
    return;
  }

  // Set the data-entry-id on the confirm button
  confirmBtn.dataset.entryId = entryId;

  // You may want to fetch and display the domain name instead of the ID
  // For now, we'll just show the ID
  ddnsToDeleteSpan.textContent = `${entryId}`;

  deleteModal.style.display = 'block';
}

async function deleteDdnsEntry(entryId) {
  try {
    const response = await fetch(`/api/ddns-entries/${entryId}`, {
      method: 'DELETE',
      headers: {
        'X-CSRF-Token': CSRF_TOKEN
      }
    });

    if (response.ok) {
      showToast('DDNS entry deleted successfully!', 'success');
      loadDdnsEntries(); // Refresh the table
    } else {
      const error = await response.text();
      showToast(error || 'Failed to delete DDNS entry.', 'error');
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error deleting DDNS entry:', error);
  }
}
function initDdnsModal() {
  const ddnsFormModal = document.getElementById('ddnsFormModal');
  const ddnsForm = document.getElementById('ddnsUserForm');
  const createDdnsBtn = document.getElementById('createDdnsBtn');
  const closeDdnsModalBtn = document.querySelector('#ddnsFormModal .close-btn');
  const cancelDdnsModalBtn = document.querySelector('#ddnsFormModal .cancel-btn');

  // Show modal for creating new entry
  if (createDdnsBtn) {
    createDdnsBtn.addEventListener('click', () => {
      showDdnsModal('create');
    });
  }

  // Close modal buttons
  if (closeDdnsModalBtn) {
    closeDdnsModalBtn.addEventListener('click', hideDdnsModal);
  }

  if (cancelDdnsModalBtn) {
    cancelDdnsModalBtn.addEventListener('click', hideDdnsModal);
  }

  // Close modal when clicking outside
  if (ddnsFormModal) {
    ddnsFormModal.addEventListener('click', (event) => {
      if (event.target === ddnsFormModal) {
        hideDdnsModal();
      }
    });
  }

  // Form submission
  if (ddnsForm) {
    ddnsForm.addEventListener('submit', handleDdnsFormSubmit);
  }

}
async function loadSiteAndInterfaceOptions() {
  try {
    // Load Sites
    const siteRes = await fetch('/api/ddns-sites', { cache: "no-store" });
    if (siteRes.ok) {
      const sites = await siteRes.json();
      const siteOptions = document.getElementById("site-options");
      siteOptions.innerHTML = sites.map(s => `<li>${escapeHtml(s.site_name)}</li>`).join('');
    }

    // Load Interfaces
    const intRes = await fetch('/api/ddns-interfaces', { cache: "no-store" });
    if (intRes.ok) {
      const interfaces = await intRes.json();
      const intOptions = document.getElementById("interface-options");
      intOptions.innerHTML = interfaces.map(i => `<li>${escapeHtml(i.interface_name)}</li>`).join('');
    }

    // Attach dropdown toggle
    setupDropdown("ddns-site", "site-options");
    setupDropdown("ddns-interface", "interface-options");

  } catch (err) {
    console.error("Failed to load options", err);
  }
}

function setupDropdown(inputId, listId, addNewFn) {
  const input = document.getElementById(inputId);
  const list = document.getElementById(listId);

  input.addEventListener("focus", () => list.classList.remove("hidden"));
  input.addEventListener("input", () => {
    const filter = input.value.toLowerCase();
    [...list.children].forEach(li => {
      li.style.display = li.textContent.toLowerCase().includes(filter) ? "" : "none";
    });
    list.classList.remove("hidden");
  });

  list.addEventListener("click", (e) => {
    if (e.target.tagName === "LI") {
      input.value = e.target.textContent;
      list.classList.add("hidden");
    }
  });

  document.addEventListener("click", (e) => {
    if (!input.parentElement.contains(e.target)) {
      list.classList.add("hidden");
    }
  });

  // 🔥 Add handler for blur (when leaving input)
  input.addEventListener("blur", async () => {
    const typedValue = input.value.trim();
    if (!typedValue) return;

    // check if typedValue already exists in list
    const exists = [...list.children].some(li => li.textContent === typedValue);

    if (!exists) {
      console.log(`Adding new value: ${typedValue}`);
      await addNewFn(typedValue);   // call addNewSite() or addNewInterface()
    }
  });
}
function showDdnsModal(mode = 'create', entryData = null) {
  const ddnsFormModal = document.getElementById('ddnsFormModal');
  const ddnsForm = document.getElementById('ddnsUserForm');
  const formTitle = document.getElementById('ddnsFormTitle');

  if (!ddnsFormModal || !ddnsForm) return;

  // Reset form and set mode
  ddnsForm.reset();
  ddnsForm.dataset.mode = mode;

  if (mode === 'create') {
    formTitle.textContent = 'Create New DDNS Entry';
    if (document.getElementById('ddns-entry-id')) {
      document.getElementById('ddns-entry-id').value = '';
    }
  } else if (mode === 'edit' && entryData) {
    formTitle.textContent = 'Edit DDNS Entry';
    populateDdnsForm(entryData);
  }
  // Load latest site & interface options
  loadSiteAndInterfaceOptions();
  ddnsFormModal.style.display = 'block';

}

function hideDdnsModal() {
  const ddnsFormModal = document.getElementById('ddnsFormModal');
  if (ddnsFormModal) {
    ddnsFormModal.style.display = 'none';
  }
}

function populateDdnsForm(entryData) {
  // Fill form fields with existing data for editing
  document.getElementById('ddns-entry-id').value = entryData.id || '';
  document.getElementById('ddns-site').value = entryData.site || 'India';
  document.getElementById('ddns-interface').value = entryData.interface || '';
  document.getElementById('ddns-username').value = entryData.username || '';
  document.getElementById('ddns-password').value = entryData.password || '';
  document.getElementById('ddns-domain').value = entryData.domain || '';
  document.getElementById('ddns-cf-token').value = entryData.cf_token || '';
  document.getElementById('ddns-cf-zone-id').value = entryData.cf_zone_id || '';
  document.getElementById('ddns-update-interval').value = entryData.update_interval || 15;
  document.getElementById('ddns-enabled').checked = entryData.enabled !== 0; // Check if enabled is not 0
}

async function handleDdnsFormSubmit(e) {
  e.preventDefault();

  const form = e.target;
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  const mode = form.dataset.mode;

  // Convert checkbox value to boolean
  data.enabled = data.enabled === 'on';

  // Check if site and interface are new values and add them to their respective tables
  try {
    // Check if site is new (not in the datalist options)
    const siteOptions = Array.from(document.getElementById('site-options').options).map(opt => opt.value);
    if (data.site && !siteOptions.includes(data.site)) {
      await addNewSite(data.site);
    }

    // Check if interface is new (not in the datalist options)
    const interfaceOptions = Array.from(document.getElementById('interface-options').options).map(opt => opt.value);
    if (data.interface && !interfaceOptions.includes(data.interface)) {
      await addNewInterface(data.interface);
    }
  } catch (error) {
    console.error("Error adding new site/interface:", error);
    // Continue with DDNS entry save even if site/interface addition fails
  }

  const url = mode === 'create' ? '/api/ddns-users' : `/api/ddns-entries/${data.id}`;
  const method = mode === 'create' ? 'POST' : 'PUT';

  const submitBtn = form.querySelector('.save-btn');
  const originalText = submitBtn.textContent;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    const response = await fetch(url, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify(data)
    });

    if (response.ok) {
      showToast('DDNS entry saved successfully!', 'success');
      hideDdnsModal();
      loadDdnsEntries(); // Refresh the table
    } else {
      const error = await response.text();
      showToast(error || 'Failed to save DDNS entry.', 'error');
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error saving DDNS entry:', error);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}
// Function to add a new site
async function addNewSite(siteName) {
  try {
    const response = await fetch('/api/ddns-sites', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify({ site: siteName })
    });

    if (response.ok) {
      console.log(`New site "${siteName}" added successfully`);
      // Reload site options to include the new site
      loadSiteAndInterfaceOptions();
    } else {
      console.error(`Failed to add new site "${siteName}"`);
    }
  } catch (error) {
    console.error('Error adding new site:', error);
  }
}

// Function to add a new interface
async function addNewInterface(interfaceName) {
  try {
    const response = await fetch('/api/ddns-interfaces', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify({ interface: interfaceName })
    });

    if (response.ok) {
      console.log(`New interface "${interfaceName}" added successfully`);
      // Reload interface options to include the new interface
      loadSiteAndInterfaceOptions();
    } else {
      console.error(`Failed to add new interface "${interfaceName}"`);
    }
  } catch (error) {
    console.error('Error adding new interface:', error);
  }
}
// Enhanced loadDdnsEntries function
async function loadDdnsEntries() {
  const tableBody = document.getElementById('ddnsTableBody');
  if (!tableBody) return;

  tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;"><div class="loading"></div>Loading DDNS entries...</td></tr>';

  try {
    const response = await fetch('/api/ddns-entries', {
      headers: { 'X-CSRF-Token': window.CSRF_TOKEN }
    });

    if (!response.ok) {
      throw new Error('HTTP error! status: ${response.status}');
    }

    const ddnsEntries = await response.json();

    if (ddnsEntries.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">No DDNS entries found.</td></tr>';
      return;
    }

    tableBody.innerHTML = ddnsEntries.map(entry => `
            <tr data-entry-id="${entry.id}">
                <td>${escapeHtml(entry.site || 'N/A')}</td>
                <td>${escapeHtml(entry.interface || 'N/A')}</td>
                <td>${escapeHtml(entry.username || 'N/A')}</td>
                <td>${escapeHtml(entry.domain || 'N/A')}</td>
                <td>${(entry.update_interval || 15)} minutes</td>
                <td>
                <label class="toggle-switch">
                    <input type="checkbox" class="ddns-toggle" data-entry-id="${entry.id}" ${entry.enabled ? "checked" : ""}>
                    <span class="slider"></span>
                  </label>
                </td>
                  <td>
                      <button class="edit-btn" data-entry='${JSON.stringify(entry).replace(/'/g, "&#39;")}'>
                          <i class="material-icons">edit</i>
                      </button>
                    <button class="delete-btn" data-entry-id="${entry.id}">
                        <i class="material-icons">delete</i>
                    </button>
                </td>
            </tr>
        `).join('');

    // Add event listeners for edit and delete buttons
    attachDdnsTableListeners();

  } catch (error) {
    console.error('Failed to load DDNS entries:', error);
    tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #ef4444; padding: 2rem;">Failed to load entries. Please try again.</td></tr>';
  }
}
async function toggleDdnsEntry(entryId, isEnabled) {
  try {
    const response = await fetch(`/api/ddns-entries/${entryId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': CSRF_TOKEN
      },
      body: JSON.stringify({ enabled: isEnabled })
    });

    if (response.ok) {
      // showToast({ message: "Saved successfully!", type: "success" });
      showToast(`DDNS entry ${isEnabled ? 'enabled' : 'disabled'} successfully!`, "success");
    } else {
      const error = await response.text();
      showToast(error || 'Failed to update entry status.', 'error');// Revert the toggle state on failure
      const toggle = document.querySelector(`.ddns-toggle[data-entry-id="${entryId}"]`); if (toggle) {
        toggle.checked = !isEnabled;
      }
    }
  } catch (error) {
    showToast('An error occurred while updating the status.', 'error');
    console.error('Error updating DDNS status:', error);
  }
}
function attachDdnsTableListeners() {
  // Edit buttons
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const entryData = JSON.parse(btn.dataset.entry.replace(/&#39;/g, "'"));
      showDdnsModal('edit', entryData);
    });
  });

  // Delete buttons
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const entryId = btn.dataset.entryId;
      showddnsDeleteModal(entryId);
    });
  });
  // Add event listeners for the new toggle switches
  document.querySelectorAll('.ddns-toggle').forEach(toggle => {
    toggle.addEventListener('change', (event) => {
      const entryId = event.target.dataset.entryId;
      const isEnabled = event.target.checked;
      toggleDdnsEntry(entryId, isEnabled);
    });
  });
}

// --- Password configuration functions ---
async function loadPasswordConfig() {
  isLoading = true;
  const view = elements.globalAppView;
  view.innerHTML = '<div class="loading-state" style="text-align:center; padding: 2rem;"><div class="loading"></div>Loading configuration...</div>';

  try {
    const res = await fetch('/api/password-config', {
      headers: { 'X-CSRF-Token': window.CSRF_TOKEN, 'Content-Type': 'application/json' }
    });

    if (res.ok) {
      const config = await res.json();
      initialPasswordConfig = config; // Store initial config
      view.innerHTML = renderPasswordConfigForm(config);
      attachPasswordConfigListeners();
    } else {
      view.innerHTML = '<p class="error-message">Failed to load password configuration. Please try again.</p>';
    }
  } catch (error) {
    view.innerHTML = '<p class="error-message">Error loading configuration. Check your connection.</p>';
    console.error('Error loading password configuration:', error);
  } finally {
    isLoading = false;
  }
}

function renderPasswordConfigForm(config) {
  const { min_length = 8, require_alpha = true, require_numeric = true, require_special = true, min_alpha = 1, min_numeric = 1, min_special = 1 } = config || {};
  return `
        <h1>Password Policy</h1>
        <p>Configure password validation requirements for all users.</p>
        <div class="config-form">
          <div class="form-row">
            <div class="form-field">
              <label>Requirements</label>
              <div class="checkbox-group">
                <label for="requireAlpha">
                  <input type="checkbox" id="requireAlpha" name="requireAlpha" ${require_alpha ? 'checked' : ''} />
                  Require letters -   
                </label>
                <label for="minAlpha">Minimum Letters Required :   </label>
                <input type="number" id="minAlpha" name="minAlpha" min="0" max="99" value="${min_alpha}" />
              </div>
              <div class="checkbox-group">
                <label for="requireNumeric">
                  <input type="checkbox" id="requireNumeric" name="requireNumeric" ${require_numeric ? 'checked' : ''} />
                  Require numbers -   
                </label>
                <label for="minNumeric">Minimum Numbers Required :   </label>
                <input type="number" id="minNumeric" name="minNumeric" min="0" max="99" value="${min_numeric}" />
              </div>
              <div class="checkbox-group">
                <label for="requireSpecial">
                  <input type="checkbox" id="requireSpecial" name="requireSpecial" ${require_special ? 'checked' : ''} />
                  Require special characters -   
                </label>
                <label for="minSpecial">Minimum Special Characters Required :   </label>
                <input type="number" id="minSpecial" name="minSpecial" min="0" max="99" value="${min_special}" />
              </div>
              <div class="checkbox-group">
                <label for="minLength">
                  Minimum Password Length
                </label>
                <input type="number" id="minLength" name="minLength" min="1" max="50" value="${min_length}" />
              </div>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 1rem; width: 25%;">
              <button id="generatePassword" class="save-btn">Generate Password</button>
                <div class="password-container">
                  <div id="generatedPasswordDisplay" class="password-display"></div>
                  <button id="copyPassword" class="copy-btn" title="Copy password">
                    <i class="material-icons">content_copy</i>
                  </button>
                </div>
          </div>

          <div class="button-group">
            <button id="savePasswordConfig" class="save-btn" disabled>Save</button>
            <button id="resetPasswordConfig" class="save-btn" disabled>Reset</button>
          </div>
        </div>
      `;
}

function attachPasswordConfigListeners() {
  elements.savePasswordConfigBtn = document.getElementById('savePasswordConfig');
  elements.resetPasswordConfigBtn = document.getElementById('resetPasswordConfig');
  elements.generatePasswordBtn = document.getElementById('generatePassword');
  elements.generatedPasswordDisplay = document.getElementById('generatedPasswordDisplay');
  const copyBtn = document.getElementById('copyPassword');
  const passwordDisplay = document.getElementById('generatedPasswordDisplay');

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const pwd = passwordDisplay.textContent;
      if (!pwd) return;

      navigator.clipboard.writeText(pwd).then(() => {
        copyBtn.classList.add('copied');
        setTimeout(() => copyBtn.classList.remove('copied'), 1500);
      }).catch(() => {
        // Optional: handle error, e.g., show an error message
      });
    });
  }


  const formFields = document.querySelectorAll('#globalAppView .config-form input');

  // Add event listener for any input change
  formFields.forEach(field => {
    field.addEventListener('input', checkChanges);
    field.addEventListener('change', checkChanges);
  });

  // Add click listeners for buttons
  if (elements.savePasswordConfigBtn) {
    elements.savePasswordConfigBtn.addEventListener('click', savePasswordConfig);
  }
  if (elements.resetPasswordConfigBtn) {
    elements.resetPasswordConfigBtn.addEventListener('click', resetPasswordConfig);
  }
  if (elements.generatePasswordBtn) {
    elements.generatePasswordBtn.addEventListener('click', () => {
      const generatedPassword = generatePasswordFromConfig();
      if (elements.generatedPasswordDisplay) {
        elements.generatedPasswordDisplay.textContent = generatedPassword;
        // showMessage('Password generated!', 'success');
      }
    });
  }
}

// Check if any value has changed from the initial state
function checkChanges() {
  if (!initialPasswordConfig) return;

  const currentConfig = {
    min_length: parseInt(document.getElementById('minLength').value),
    require_alpha: document.getElementById('requireAlpha').checked,
    require_numeric: document.getElementById('requireNumeric').checked,
    require_special: document.getElementById('requireSpecial').checked,
    min_alpha: parseInt(document.getElementById('minAlpha').value),
    min_numeric: parseInt(document.getElementById('minNumeric').value),
    min_special: parseInt(document.getElementById('minSpecial').value)
  };

  const hasChanged =
    currentConfig.min_length !== initialPasswordConfig.min_length ||
    currentConfig.require_alpha !== initialPasswordConfig.require_alpha ||
    currentConfig.require_numeric !== initialPasswordConfig.require_numeric ||
    currentConfig.require_special !== initialPasswordConfig.require_special ||
    currentConfig.min_alpha !== initialPasswordConfig.min_alpha ||
    currentConfig.min_numeric !== initialPasswordConfig.min_numeric ||
    currentConfig.min_special !== initialPasswordConfig.min_special;

  elements.savePasswordConfigBtn.disabled = !hasChanged;
  elements.resetPasswordConfigBtn.disabled = !hasChanged;
  elements.generatePasswordBtn.disabled = hasChanged;
}

// Reset password settings to their initial values
function resetPasswordConfig() {
  if (initialPasswordConfig) {
    document.getElementById('minLength').value = initialPasswordConfig.min_length;
    document.getElementById('requireAlpha').checked = initialPasswordConfig.require_alpha;
    document.getElementById('requireNumeric').checked = initialPasswordConfig.require_numeric;
    document.getElementById('requireSpecial').checked = initialPasswordConfig.require_special;
    document.getElementById('minAlpha').value = initialPasswordConfig.min_alpha;
    document.getElementById('minNumeric').value = initialPasswordConfig.min_numeric;
    document.getElementById('minSpecial').value = initialPasswordConfig.min_special;

    // After resetting, disable the buttons again
    checkChanges();
  }
}

function generatePasswordFromConfig() {
  const config = {
    min_length: parseInt(document.getElementById('minLength').value),
    require_alpha: document.getElementById('requireAlpha').checked,
    require_numeric: document.getElementById('requireNumeric').checked,
    require_special: document.getElementById('requireSpecial').checked,
    min_alpha: parseInt(document.getElementById('minAlpha').value),
    min_numeric: parseInt(document.getElementById('minNumeric').value),
    min_special: parseInt(document.getElementById('minSpecial').value)
  };

  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const specials = '!@#$%^&*()_+-=[]{};:,.?';

  let password = '';
  let charSet = '';
  let remainingLength = config.min_length;

  // Ensure minimum required characters are met first
  if (config.require_alpha) {
    charSet += letters;
    for (let i = 0; i < config.min_alpha; i++) {
      password += letters[Math.floor(Math.random() * letters.length)];
      remainingLength--;
    }
  }
  if (config.require_numeric) {
    charSet += numbers;
    for (let i = 0; i < config.min_numeric; i++) {
      password += numbers[Math.floor(Math.random() * numbers.length)];
      remainingLength--;
    }
  }
  if (config.require_special) {
    charSet += specials;
    for (let i = 0; i < config.min_special; i++) {
      password += specials[Math.floor(Math.random() * specials.length)];
      remainingLength--;
    }
  }

  // Fill the rest of the password length with a mix of all required character sets
  if (charSet.length === 0) {
    // If no requirements are set, just use letters and numbers
    charSet = letters + numbers;
  }

  for (let i = 0; i < remainingLength; i++) {
    password += charSet[Math.floor(Math.random() * charSet.length)];
  }

  // Shuffle the password to ensure randomness
  const passwordArray = password.split('');
  for (let i = passwordArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [passwordArray[i], passwordArray[j]] = [passwordArray[j], passwordArray[i]];
  }

  return passwordArray.join('');
}
async function savePasswordConfig() {
  if (isSaving) return;
  isSaving = true;
  const saveBtn = elements.savePasswordConfigBtn;
  const originalText = saveBtn.innerHTML;
  saveBtn.innerHTML = '<div class="loading"></div>Saving...';
  saveBtn.disabled = true;
  elements.resetPasswordConfigBtn.disabled = true;

  const config = {
    min_length: parseInt(document.getElementById('minLength').value),
    require_alpha: document.getElementById('requireAlpha').checked,
    require_numeric: document.getElementById('requireNumeric').checked,
    require_special: document.getElementById('requireSpecial').checked,
    min_alpha: parseInt(document.getElementById('minAlpha').value),
    min_numeric: parseInt(document.getElementById('minNumeric').value),
    min_special: parseInt(document.getElementById('minSpecial').value)
  };

  try {
    const res = await fetch('/api/password-config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify(config)
    });

    if (res.ok) {
      // Update the initial state after a successful save
      initialPasswordConfig = config;
      checkChanges();
      // showMessage('Password configuration saved successfully!', 'success');
    } else {
      throw new Error('Failed to save configuration.');
    }
  } catch (error) {
    showToast(error.message || 'Error saving configuration. Please try again.', 'error');
    console.error('Error saving password configuration:', error);
  } finally {
    isSaving = false;
    saveBtn.innerHTML = originalText;
    checkChanges();
  }
}

// Initialize user modal
function initUserModal() {
  const userFormModal = document.getElementById('userFormModal');
  const userForm = document.getElementById('userForm');
  const closeUserModalBtn = document.querySelector('#userFormModal .close-btn');
  const cancelUserModalBtn = document.querySelector('#userFormModal .cancel-btn');
  const deleteUserBtn = document.getElementById('deleteUserBtn');
  const showUserModalBtn = document.getElementById('showUserModal');
  // Close modal buttons
  if (closeUserModalBtn) {
    closeUserModalBtn.addEventListener('click', hideUserModal);
  }

  if (cancelUserModalBtn) {
    cancelUserModalBtn.addEventListener('click', hideUserModal);
  }

  // Show modal button
  if (showUserModalBtn) {
    showUserModalBtn.addEventListener('click', () => showUserModal());
  }

  // Close modal when clicking outside
  if (userFormModal) {
    userFormModal.addEventListener('click', (event) => {
      if (event.target === userFormModal) {
        hideUserModal();
      }
    });
  }

  // Form submission
  if (userForm) {
    userForm.addEventListener('submit', handleUserFormSubmit);
  }

  // Delete user button
  if (deleteUserBtn) {
    deleteUserBtn.addEventListener('click', () => {
      hideUserModal();
      showConfirmationModal(currentUserEmail);
    });
  }
}

// Initialize confirmation modal
function initConfirmationModal() {
  const confirmationModal = document.getElementById('confirmationModal');
  const closeConfirmationBtn = confirmationModal.querySelector('.close-btn');
  const cancelConfirmationBtn = confirmationModal.querySelector('.cancel-btn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  // Close modal buttons
  if (closeConfirmationBtn) {
    closeConfirmationBtn.addEventListener('click', hideConfirmationModal);
  }

  if (cancelConfirmationBtn) {
    cancelConfirmationBtn.addEventListener('click', hideConfirmationModal);
  }

  // Close modal when clicking outside
  if (confirmationModal) {
    confirmationModal.addEventListener('click', (event) => {
      if (event.target === confirmationModal) {
        hideConfirmationModal();
      }
    });
  }

  // Confirm delete button
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
      hideConfirmationModal();
      await deleteUser(currentUserEmail);
    });
  }
}
function showUserModal(userData = null) {
  const userFormModal = document.getElementById('userFormModal');
  const userForm = document.getElementById('userForm');
  const formTitle = document.getElementById('userFormTitle');
  const deleteUserBtn = document.getElementById('deleteUserBtn');

  if (!userFormModal || !userForm) return;

  // Reset form
  userForm.reset();

  if (userData) {
    formTitle.textContent = 'Edit User';
    populateUserForm(userData);
    deleteUserBtn.style.display = 'block';
    currentUserEmail = userData.email;
  } else {
    formTitle.textContent = 'Create New User';
    deleteUserBtn.style.display = 'none';
    currentUserEmail = '';
  }

  userFormModal.style.display = 'block';
}

function hideUserModal() {
  const userFormModal = document.getElementById('userFormModal');
  if (userFormModal) {
    userFormModal.style.display = 'none';
  }
}
function showConfirmationModal(userEmail) {
  const confirmationModal = document.getElementById('confirmationModal');
  const confirmationMessage = document.getElementById('confirmationMessage');

  if (!confirmationModal) return;

  confirmationMessage.textContent = `Are you sure you want to delete user ${userEmail}?`;
  currentUserEmail = userEmail;
  confirmationModal.style.display = 'block';
}

function hideConfirmationModal() {
  const confirmationModal = document.getElementById('confirmationModal');
  if (confirmationModal) {
    confirmationModal.style.display = 'none';
  }
}
function populateUserForm(userData) {
  document.getElementById('user-email').value = userData.email || '';
  document.getElementById('user-email-display').value = userData.email || '';
  document.getElementById('user-role').value = userData.role || 'restricted_user';
  document.getElementById('user-enabled').checked = userData.enabled === 1 || userData.enabled === true;
}

async function handleUserFormSubmit(e) {
  e.preventDefault();

  const form = e.target;
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());

  // Convert checkbox value to boolean
  data.enabled = data.enabled === 'on';

  const submitBtn = form.querySelector('.save-btn');
  const originalText = submitBtn.textContent;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    const response = await fetch('/api/users', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify(data)
    });

    if (response.ok) {
      showToast('User updated successfully!', 'success');
      hideUserModal();
      loadUsers(); // Refresh the table
    } else {
      const error = await response.text();
      showToast(error || 'Failed to update user.', 'error');
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error updating user:', error);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

async function updateUserStatus(userEmail, isEnabled) {
  try {
    const toggle = document.querySelector(`.user-toggle[data-user-email="${userEmail}"]`);

    // Immediately show loading state on the toggle
    toggle.disabled = true;

    const response = await fetch('/api/users', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify({
        email: userEmail,
        enabled: isEnabled
      })
    });

    if (response.ok) {
      showToast(`User ${isEnabled ? 'enabled' : 'disabled'} successfully!`, 'success');
      // Don't revert the toggle - it should stay in the new position
    } else {
      const error = await response.text();
      showToast(error || 'Failed to update user status.', 'error');
      // Revert toggle on error
      toggle.checked = !isEnabled;
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error updating user status:', error);
    // Revert toggle on error
    const toggle = document.querySelector(`.user-toggle[data-user-email="${userEmail}"]`);
    if (toggle) {
      toggle.checked = !isEnabled;
    }
  } finally {
    // Re-enable the toggle
    const toggle = document.querySelector(`.user-toggle[data-user-email="${userEmail}"]`);
    if (toggle) {
      toggle.disabled = false;
    }
  }
}

// Update the loadUsers function
async function loadUsers() {
  if (isLoading) return;
  isLoading = true;

  const tableBody = document.getElementById('usersTableBody');
  if (!tableBody) return;

  tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 2rem;"><div class="loading"></div>Loading users...</td></tr>';

  try {
    const res = await fetch('/api/users', {
      headers: {
        'X-CSRF-Token': window.CSRF_TOKEN,
        'Content-Type': 'application/json'
      }
    });

    if (res.ok) {
      const users = await res.json();
      renderUsersTable(users, tableBody);
    } else if (res.status === 401) {
      showToast('Session expired. Please log in again.', 'error');
      setTimeout(() => window.location.href = '/', 2000);
    } else if (res.status === 403) {
      showToast('You do not have permission to view users.', 'error');
      tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 2rem;">Access denied</td></tr>';
    } else {
      throw new Error('Failed to load users');
    }
  } catch (error) {
    tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #ef4444; padding: 2rem;">Error loading users. Please try again.</td></tr>';
    console.error('Error loading users:', error);
  } finally {
    isLoading = false;
  }
}

// Update the renderUsersTable function
function renderUsersTable(users, tableBody) {
  if (!tableBody) return;

  // Filter out super users if current user is not super_user
  const filteredUsers = window.CURRENT_USER_ROLE === "super_user"
    ? users
    : users.filter(user => user.role !== "super_user");

  if (!filteredUsers || filteredUsers.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 2rem;">No users found</td></tr>';
    return;
  }

  tableBody.innerHTML = filteredUsers.map(user => {
    const safeUserEmail = escapeHtml(user.email);
    const safeUserRole = escapeHtml(user.role);
    const isCurrentUser = safeUserEmail === window.CURRENT_USER_EMAIL;
    const isEnabled = user.enabled === 1 || user.enabled === true; // Default to true if not specified

    return `
            <tr data-user-email="${safeUserEmail}">
                <td>${safeUserEmail}${isCurrentUser ? ' <span style="color:#a78bfa;">(You)</span>' : ''}</td>
                <td>${safeUserRole}</td>
                 <td>
                <label class="toggle-switch">
                    <input type="checkbox" class="user-toggle" data-user-email="${safeUserEmail}" ${isEnabled ? "checked" : ""}>
                    <span class="slider"></span>
                </label>
            </td>
                <td>
                    <button class="edit-btn" data-user='${JSON.stringify(user).replace(/'/g, "&#39;")}'>
                        <i class="material-icons">edit</i>
                    </button>
                   
                </td>
            </tr>
        `;
  }).join('');

  attachUserTableListeners();
}

// Update the attachUserTableListeners function
function attachUserTableListeners() {
  // Edit buttons
  console.log('[DEBUG] attachUserTableListeners called');
  document.querySelectorAll('.edit-btn[data-user]').forEach(btn => {
    console.log('[DEBUG] Attaching click to edit-btn:', btn);
    btn.addEventListener('click', () => {
      try {
        console.log('[DEBUG] Edit button clicked:', btn.dataset.user);
        const userData = JSON.parse(btn.dataset.user.replace(/&#39;/g, "'"));
        console.log('[DEBUG] Parsed userData:', userData);
        showUserModal(userData);
      } catch (err) {
        console.error('[DEBUG] Error in edit button click handler:', err);
      }
    });
  });

  // Toggle switches (UI only as requested)
  document.querySelectorAll('.user-toggle').forEach(toggle => {
    toggle.addEventListener('change', (e) => {
      const userEmail = e.target.dataset.userEmail;
      const isEnabled = e.target.checked;
      updateUserStatus(userEmail, isEnabled);

    });
  });
}


// Add delete user function
async function deleteUser(userEmail) {
  try {
    const response = await fetch('/api/users', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify({ email: userEmail })
    });

    if (response.ok) {
      showToast('User deleted successfully!', 'success');
      loadUsers(); // Refresh the table
    } else {
      const error = await response.text();
      showToast(error || 'Failed to delete user.', 'error');
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error deleting user:', error);
  }
}

// Initialize domain modal
function initDomainModal() {
  const domainModal = document.getElementById('domainModal');
  const domainForm = document.getElementById('domainForm');
  const addDomainBtn = document.getElementById('addDomainBtn');
  const closeDomainModalBtn = document.querySelector('#domainModal .close-btn');
  const cancelDomainModalBtn = document.querySelector('#domainModal .cancel-btn');

  if (addDomainBtn) {
    addDomainBtn.addEventListener('click', () => {
      showDomainModal('create');
    });
  }

  if (closeDomainModalBtn) {
    closeDomainModalBtn.addEventListener('click', hideDomainModal);
  }

  if (cancelDomainModalBtn) {
    cancelDomainModalBtn.addEventListener('click', hideDomainModal);
  }

  if (domainModal) {
    domainModal.addEventListener('click', (event) => {
      if (event.target === domainModal) {
        hideDomainModal();
      }
    });
  }

  if (domainForm) {
    domainForm.addEventListener('submit', handleDomainFormSubmit);
    // Clear error message on input change
    document.getElementById('domainName').addEventListener('input', () => {
      document.getElementById('domainNameError').textContent = '';
    });
  }
}
// Initialize domain delete modal
function initDomainDeleteModal() {
  const deleteDomainModal = document.getElementById('deleteDomainModal');
  const closeDeleteModalBtn = document.querySelector('#deleteDomainModal .close-btn');
  const cancelDeleteBtn = document.querySelector('#deleteDomainModal .cancel-btn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteDomainBtn');

  if (closeDeleteModalBtn) {
    closeDeleteModalBtn.addEventListener('click', hideDomainDeleteModal);
  }

  if (cancelDeleteBtn) {
    cancelDeleteBtn.addEventListener('click', hideDomainDeleteModal);
  }

  if (deleteDomainModal) {
    deleteDomainModal.addEventListener('click', (event) => {
      if (event.target === deleteDomainModal) {
        hideDomainDeleteModal();
      }
    });
  }

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
      const domainId = confirmDeleteBtn.dataset.domainId;
      hideDomainDeleteModal();
      await deleteDomain(domainId);
    });
  }
}

// Show domain modal
function showDomainModal(mode = 'create', domainData = null) {
  const domainModal = document.getElementById('domainModal');
  const domainForm = document.getElementById('domainForm');
  const modalTitle = document.getElementById('modalTitle');
  const domainNameError = document.getElementById('domainNameError');

  if (!domainModal || !domainForm) return;

  domainForm.reset();
  domainForm.dataset.mode = mode;
  domainNameError.textContent = ''; // Clear any previous error message

  if (mode === 'create') {
    modalTitle.textContent = 'Add New Domain';
    document.getElementById('domain-id').value = '';
  } else if (mode === 'edit' && domainData) {
    modalTitle.textContent = 'Edit Domain';
    populateDomainForm(domainData);
  }

  domainModal.style.display = 'block';
}

// Hide domain modal
function hideDomainModal() {
  const domainModal = document.getElementById('domainModal');
  if (domainModal) {
    domainModal.style.display = 'none';
  }
}

// Show domain delete modal
function showDomainDeleteModal(domainId, domainName) {
  const deleteDomainModal = document.getElementById('deleteDomainModal');
  const domainToDelete = document.getElementById('domainToDelete');
  const confirmDeleteBtn = document.getElementById('confirmDeleteDomainBtn');

  if (!deleteDomainModal || !domainToDelete || !confirmDeleteBtn) return;

  domainToDelete.textContent = domainName;
  confirmDeleteBtn.dataset.domainId = domainId;
  deleteDomainModal.style.display = 'block';
}

// Hide domain delete modal
function hideDomainDeleteModal() {
  const deleteDomainModal = document.getElementById('deleteDomainModal');
  if (deleteDomainModal) {
    deleteDomainModal.style.display = 'none';
  }
}

// Populate domain form
function populateDomainForm(domainData) {
  document.getElementById('domain-id').value = domainData.id || '';
  document.getElementById('domainName').value = domainData.domain || '';
  document.getElementById('domainStatus').checked = domainData.enabled === 1 || domainData.enabled === true;
}

// Handle domain form submission
async function handleDomainFormSubmit(e) {
  e.preventDefault();

  const form = e.target;
  const domainNameInput = document.getElementById('domainName');
  const domainNameError = document.getElementById('domainNameError');
  const domain = domainNameInput.value.trim();

  // Validate domain format
  if (!isValidDomain(domain)) {
    domainNameError.textContent = 'Please enter a valid domain name (e.g., example.com)';
    return;
  }

  domainNameError.textContent = ''; // Clear error message

  const data = { domain: domain };
  const url = '/api/domains';
  const method = 'POST'; // Simplified to only 'create'

  const submitBtn = form.querySelector('.save-btn');
  const originalText = submitBtn.textContent;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    const response = await fetch(url, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify(data)
    });

    if (response.ok) {
      showToast('Domain saved successfully!', 'success');
      hideDomainModal();
      loadDomains();
    } else {
      const error = await response.text();
      showToast(error || 'Failed to save domain.', 'error');
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error saving domain:', error);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

// Domain validation function
function isValidDomain(domain) {
  const domainRegex = /^(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.[A-Za-z]{2,})+$/;
  return domainRegex.test(domain);
}

// Load domains
async function loadDomains() {
  const tableBody = document.getElementById('domainsTableBody');
  if (!tableBody) return;

  tableBody.innerHTML = '<tr><td colspan="2" style="text-align: center; padding: 2rem;"><div class="loading"></div>Loading domains...</td></tr>';

  try {
    const response = await fetch('/api/domains', {
      headers: { 'X-CSRF-Token': window.CSRF_TOKEN }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const domains = await response.json();

    if (domains.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="2" style="text-align: center; padding: 2rem;">No domains found. Add your first domain to restrict user registration.</td></tr>';
      return;
    }

    tableBody.innerHTML = domains.map(domain => `
  <tr data-domain-id="${domain.id}">
    <td>${escapeHtml(domain.domain || 'N/A')}</td>
    <td>
      <label class="toggle-switch">
        <input type="checkbox" class="domain-toggle" data-domain-id="${domain.id}" ${domain.enabled ? 'checked' : ''}>
        <span class="slider"></span>
      </label>
    </td>
    <td class="action-buttons">
      <button class="delete-btn" data-domain-id="${domain.id}" data-domain-name="${domain.domain}">
        <i class="material-icons">delete</i>
      </button>
    </td>
  </tr>
`).join('');

    attachDomainsTableListeners();
  } catch (error) {
    console.error('Failed to load domains:', error);
    tableBody.innerHTML = '<tr><td colspan="2" style="text-align: center; color: #ef4444; padding: 2rem;">Failed to load domains. Please try again.</td></tr>';
  }
}

// Attach domain table listeners
function attachDomainsTableListeners() {
  // Delete buttons
  document.querySelectorAll('.delete-btn[data-domain-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const domainId = btn.dataset.domainId;
      const domainName = btn.dataset.domainName;
      showDomainDeleteModal(domainId, domainName);
    });
  });

  // Toggle switches
  document.querySelectorAll('.domain-toggle[data-domain-id]').forEach(toggle => {
    toggle.addEventListener('change', (e) => {
      const domainId = e.target.dataset.domainId;
      const isEnabled = e.target.checked;
      toggleDomainStatus(domainId, isEnabled);
    });
  });
}

// Toggle domain status
async function toggleDomainStatus(domainId, isEnabled) {
  try {
    const response = await fetch(`/api/domains/${domainId}`, {
      method: 'PATCH', // Using PATCH for partial updates
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      },
      body: JSON.stringify({ enabled: isEnabled })
    });

    if (response.ok) {
      showToast(`Domain status ${isEnabled ? 'enabled' : 'disabled'} successfully!`, 'success');
    } else {
      const error = await response.text();
      showToast(error || 'Failed to update domain status.', 'error');
      // Revert the toggle state on failure
      const toggle = document.querySelector(`.domain-toggle[data-domain-id="${domainId}"]`);
      if (toggle) {
        toggle.checked = !isEnabled;
      }
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error toggling domain status:', error);
    // Revert the toggle state on error
    const toggle = document.querySelector(`.domain-toggle[data-domain-id="${domainId}"]`);
    if (toggle) {
      toggle.checked = !isEnabled;
    }
  }
}

// Delete domain
async function deleteDomain(domainId) {
  try {
    const response = await fetch(`/api/domains/${domainId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': window.CSRF_TOKEN
      }
    });

    if (response.ok) {
      showToast('Domain deleted successfully!', 'success');
      loadDomains();
    } else {
      const error = await response.text();
      showToast(error || 'Failed to delete domain.', 'error');
    }
  } catch (error) {
    showToast('An error occurred. Please try again.', 'error');
    console.error('Error deleting domain:', error);
  }
}

function showMessage(message, type) {
  const existingMessage = document.querySelector('.main-message-container');
  if (existingMessage) existingMessage.remove();

  const container = document.createElement('div');
  container.className = 'main-message-container ' + (type === 'error' ? 'error-message' : 'success-message');
  container.textContent = message;

  const main = document.querySelector('main');
  if (main) {
    main.prepend(container);
  }

  setTimeout(() => container.remove(), 5000);
}

// --- Initialization and Event Listeners ---
Object.keys(viewMap).forEach(viewName => {
  const { btn } = viewMap[viewName];
  if (btn) {
    btn.addEventListener('click', () => showView(viewName));
  }
});

document.addEventListener('DOMContentLoaded', () => {
  loadSiteAndInterfaceOptions();
  initUserModal();
  initDdnsModal();
  initDdnsDeleteModal();
  initConfirmationModal();
  loadUsers();
  initDomainModal();
  initDomainDeleteModal();
  setupDropdown("ddns-site", "site-options", addNewSite);
  setupDropdown("ddns-interface", "interface-options", addNewInterface);
  const urlParams = new URLSearchParams(window.location.search);
  const initialView = urlParams.get('view');
  if (initialView && viewMap[initialView]) {
    showView(initialView);
  }
});