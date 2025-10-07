import { escapeHtml } from "../utils/helpers";

export function renderDashboard(email: string, role: string, csrfToken: string): Response {
  const safeEmail = escapeHtml(email);
  const safeRole = escapeHtml(role);
  const username = safeEmail.split("@")[0];
  
  return new Response(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Dashboard</title>
        <link rel="stylesheet" href="/dashboard.css">
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
        <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
      </head>
      <body>
        <div class="sidebar">
          <h2>My Panel</h2>
          <nav>
            <button id="dashboardBtn" class="nav-btn active">
              <span class="icon"><i class="material-icons">dashboard</i></span>Dashboard
            </button>
            ${safeRole === "admin" || safeRole === "super_user" ? `
            <details class="nav-details">
              <summary class="nav-btn"><span class="icon"><i class="material-icons">settings</i></span> Configuration</summary>
              <div class="nested-menu">
                <button id="globalAppBtn" class="nav-btn nested-btn">
                  <span class="icon"><i class="material-icons">lock</i></span> Global Settings
                </button>
                <button id="generalAppBtn" class="nav-btn nested-btn">
                  <span class="icon"><i class="material-icons">tune</i></span> General Settings
                </button>
              </div>
            </details>
            ` : ""}
            ${safeRole === "admin" || safeRole === "super_user" ? `
            <button id="usersBtn" class="nav-btn">
              <span class="icon"><i class="fas fa-users"></i></span> Users
            </button>
            ` : ""}
          </nav>
          <form id="logoutForm" action="/logout" method="POST">
            <input type="hidden" name="csrfToken" value="${csrfToken}" />
            <button type="submit" class="logout-btn">
              <span class="icon"><i class="material-icons">logout</i></span> Logout
            </button>
          </form>
        </div>

        <main>
          <div id="dashboardView" class="view active">
            <h1>Hello, ${username} </h1>
            <p>Welcome to your dashboard. Here's what's happening today.</p>
            <div class="card-grid">
              <div class="card">
                <h3>Stats</h3>
                <p>View your recent activity and stats.</p>
              </div>
              <div class="card">
                <h3>Tasks</h3>
                <p>Check your pending and completed tasks.</p>
              </div>
              <div class="card">
                <h3>Settings</h3>
                <p>Customize your preferences here.</p>
              </div>
            </div>
          </div>

          ${safeRole === "admin" || safeRole === "super_user" ? `
          <div id="globalAppView" class="view">
            </div>

          <div id="generalAppView" class="view">
            <h1>General Settings</h1>
            <p>Manage general system settings.</p>
          </div>
          ` : ''}
          ${safeRole === "admin" || safeRole === "super_user" ? `
          <div id="usersView" class="view">
            <h1>👥 User Management</h1>
            <p>Manage user roles and permissions.</p>
            <div id="usersTableContainer">
              <table>
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="usersTableBody">
                  <tr><td colspan="3" style="text-align: center; padding: 2rem;">Click the Users button to load users</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          ` : ''}
        </main>

        <script>
          const CSRF_TOKEN = "${csrfToken}";
          const CURRENT_USER_ROLE = "${safeRole}";
          const CURRENT_USER_EMAIL = "${safeEmail}";
          
          ${getDashboardScript()}
        </script>
      </body>
    </html>
  `, {
    headers: { "Content-Type": "text/html" },
  });
}



function getDashboardScript(): string {
  return `
    // Client-side HTML escaping for security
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
      generalAppBtn: document.getElementById('generalAppBtn'),
      usersBtn: document.getElementById('usersBtn'),
      dashboardView: document.getElementById('dashboardView'),
      globalAppView: document.getElementById('globalAppView'),
      generalAppView: document.getElementById('generalAppView'),
      usersView: document.getElementById('usersView'),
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

    // View and Button mapping
    const viewMap = {
      dashboard: { btn: elements.dashboardBtn, view: elements.dashboardView },
      globalApp: { btn: elements.globalAppBtn, view: elements.globalAppView, action: loadPasswordConfig },
      generalApp: { btn: elements.generalAppBtn, view: elements.generalAppView },
      users: { btn: elements.usersBtn, view: elements.usersView, action: loadUsers }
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
   

    // --- Password configuration functions ---
    async function loadPasswordConfig() {
      isLoading = true;
      const view = elements.globalAppView;
      view.innerHTML = '<div class="loading-state" style="text-align:center; padding: 2rem;"><div class="loading"></div>Loading configuration...</div>';

      try {
        const res = await fetch('/api/password-config', {
          headers: { 'X-CSRF-Token': CSRF_TOKEN,'Content-Type': 'application/json' }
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
        return \`
          <h1>Password Policy</h1>
          <p>Configure password validation requirements for all users.</p>
          <div class="config-form">
            <div class="form-row">
              <div class="form-field">
                <label>Requirements</label>
                <div class="checkbox-group">
                  <label for="requireAlpha">
                    <input type="checkbox" id="requireAlpha" name="requireAlpha" \${require_alpha ? 'checked' : ''} />
                    Require letters -   
                  </label>
                  <label for="minAlpha">Minimum Letters Required :   </label>
                  <input type="number" id="minAlpha" name="minAlpha" min="0" max="99" value="\${min_alpha}" />
                </div>
                <div class="checkbox-group">
                  <label for="requireNumeric">
                    <input type="checkbox" id="requireNumeric" name="requireNumeric" \${require_numeric ? 'checked' : ''} />
                    Require numbers -   
                  </label>
                  <label for="minNumeric">Minimum Numbers Required :   </label>
                  <input type="number" id="minNumeric" name="minNumeric" min="0" max="99" value="\${min_numeric}" />
                </div>
                <div class="checkbox-group">
                  <label for="requireSpecial">
                    <input type="checkbox" id="requireSpecial" name="requireSpecial" \${require_special ? 'checked' : ''} />
                    Require special characters -   
                  </label>
                  <label for="minSpecial">Minimum Special Characters Required :   </label>
                  <input type="number" id="minSpecial" name="minSpecial" min="0" max="99" value="\${min_special}" />
                </div>
                <div class="checkbox-group">
                  <label for="minLength">
                    Minimum Password Length
                  </label>
                  <input type="number" id="minLength" name="minLength" min="1" max="50" value="\${min_length}" />
                </div>
              </div>
            </div>


            <div style="display: flex; align-items: center; gap: 1rem; width: 25%;">
                <button id="generatePassword" class="save-btn">Generate Password</button>
                <div id="generatedPasswordDisplay" class="password-display"></div>
            </div>

            <div class="button-group">
              <button id="savePasswordConfig" class="save-btn" disabled>Save</button>
              <button id="resetPasswordConfig" class="save-btn" disabled>Reset</button>
            </div>
          </div>
        \`;
    }

    function attachPasswordConfigListeners() {
      elements.savePasswordConfigBtn = document.getElementById('savePasswordConfig');
      elements.resetPasswordConfigBtn = document.getElementById('resetPasswordConfig');
      elements.generatePasswordBtn = document.getElementById('generatePassword');
      elements.generatedPasswordDisplay = document.getElementById('generatedPasswordDisplay');
      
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
            showMessage('Password generated!', 'success');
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
        showMessage('Password settings have been reset.', 'info');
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
                    'X-CSRF-Token': CSRF_TOKEN
                },
                body: JSON.stringify(config)
            });
            
            if (res.ok) {
                // Update the initial state after a successful save
                initialPasswordConfig = config;
                checkChanges();
                showMessage('Password configuration saved successfully!', 'success');
            } else {
                throw new Error('Failed to save configuration.');
            }
        } catch (error) {
            showMessage(error.message || 'Error saving configuration. Please try again.', 'error');
            console.error('Error saving password configuration:', error);
        } finally {
            isSaving = false;
            saveBtn.innerHTML = originalText;
            checkChanges();
        }
    }

    async function loadUsers() {
      if (isLoading) return;
      isLoading = true;
      const container = elements.usersTableContainer;
      container.innerHTML = '<table><thead><tr><th>Email</th><th>Role</th><th>Actions</th></tr></thead><tbody id="usersTableBody"><tr><td colspan="3" style="text-align: center; padding: 2rem;"><div class="loading"></div>Loading users...</td></tr></tbody></table>';
      const tableBody = document.getElementById('usersTableBody');
      
      try {
        const res = await fetch('/api/users', { headers: { 'X-CSRF-Token': CSRF_TOKEN,'Content-Type': 'application/json' } });
        
        if (res.ok) {
          const users = await res.json();
          renderUsersTable(users, tableBody);
        } else if (res.status === 401) {
          showMessage('Session expired. Please log in again.', 'error');
          setTimeout(() => window.location.href = '/', 2000);
        } else if (res.status === 403) {
          showMessage('You do not have permission to view users.', 'error');
          tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center; padding: 2rem;">Access denied</td></tr>';
        } else {
          throw new Error('Failed to load users');
        }
      } catch (error) {
        tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: #ef4444; padding: 2rem;">Error loading users. Please try again.</td></tr>';
        console.error('Error loading users:', error);
      } finally {
        isLoading = false;
      }
    }

    function renderUsersTable(users, tableBody) {
      if (!tableBody) return;
      const filteredUsers = users.filter(user => user.role !== "super_user");
      
      if (!filteredUsers || filteredUsers.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center; padding: 2rem;">No users found</td></tr>';
        return;
      }

      tableBody.innerHTML = filteredUsers.map(user => {
        const safeUserEmail = escapeHtml(user.email);
        const safeUserRole = escapeHtml(user.role);
        const isCurrentUser = safeUserEmail === CURRENT_USER_EMAIL;
        
        const disableSelect = isCurrentUser;
        
        const optionsHtml = \`
          <option value="restricted_user" \${safeUserRole === 'restricted_user' ? 'selected' : ''}>Restricted User</option>
          <option value="admin" \${safeUserRole === 'admin' ? 'selected' : ''}>Admin</option>
          <option value="rwuser" \${safeUserRole === 'rwuser' ? 'selected' : ''}>RW User</option>
          <option value="rouser" \${safeUserRole === 'rouser' ? 'selected' : ''}>RO User</option>
        \`;

        return \`
          <tr>
            <td>\${safeUserEmail}\${isCurrentUser ? ' <span style="color:#a78bfa;">(You)</span>' : ''}</td>
            <td>
              <select data-email="\${safeUserEmail}" data-original-role="\${safeUserRole}" \${disableSelect ? 'disabled' : ''}>
                \${optionsHtml}
              </select>
            </td>
            <td>
              <button data-email="\${safeUserEmail}" class="save-btn" \${disableSelect ? 'style="display:none;"' : 'disabled'}>Save</button>
              \${disableSelect ? '<span style="color:#b3b3b3;font-size:0.875rem;">(Cannot change your own role)</span>' : ''}
            </td>
          </tr>
        \`;
      }).join('');
      
      attachUserTableListeners();
    }

    function attachUserTableListeners() {
      document.querySelectorAll('select[data-email]').forEach(select => {
        select.addEventListener('change', function() {
          const originalRole = this.getAttribute('data-original-role');
          const currentRole = this.value;
          const saveBtn = this.closest('tr').querySelector('.save-btn');
          if (saveBtn) {
            saveBtn.disabled = originalRole === currentRole;
          }
        });
      });

      document.querySelectorAll('.save-btn').forEach(btn => {
        btn.addEventListener('click', async function() {
          const email = this.getAttribute('data-email');
          const select = this.closest('tr').querySelector('select');
          const role = select ? select.value : '';
          
          if (!email || !role || isSaving) return;
          
          if (role === "super_user" && CURRENT_USER_ROLE !== "super_user") {
            showMessage('Only super users can assign super_user role.', 'error');
            return;
          }

          const originalText = this.textContent;
          this.disabled = true;
          this.innerHTML = '<div class="loading"></div>Saving...';

          try {
            const res = await fetch('/api/users', {
              method: 'PATCH',
              headers: { 
                'Content-Type': 'application/json',
                'X-CSRF-Token': CSRF_TOKEN
              },
              body: JSON.stringify({ email, role })
            });
            
            if (res.ok) {
              if (select) select.setAttribute('data-original-role', role);
              showMessage('User role updated successfully!', 'success');
              this.disabled = true;
            } else if (res.status === 403) {
              throw new Error('You do not have permission to update users.');
            } else {
              throw new Error('Failed to update user.');
            }
          } catch (error) {
            showMessage(error.message || 'Error updating user role. Please try again.', 'error');
            console.error('Error updating user:', error);
          } finally {
            this.innerHTML = originalText;
            if (!this.disabled) this.disabled = false;
          }
        });
      });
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
    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view');
    const initialView = viewParam && viewMap[viewParam] ? viewParam : 'dashboard';
    showView(initialView);
  `;
}