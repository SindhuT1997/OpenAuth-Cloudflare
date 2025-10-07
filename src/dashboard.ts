import { escapeHtml } from "./utils/helpers";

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
              <summary class="nav-btn">
                <span class="label">
                  <span class="icon"><i class="material-icons">settings</i></span> Configuration
                </span>
              </summary>
              <div class="nested-menu">
                <button id="globalAppBtn" class="nav-btn nested-btn">
                  <span class="icon"><i class="material-icons">lock</i></span> Global Settings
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
            <h1>Application Settings</h1>
            <p>Manage general system settings.</p>
            
          </div>
          ` : ''}
          ${safeRole === "admin" || safeRole === "super_user" ? `
          <div id="ddnsServiceView" class="view ddns-view">
              <div class="view-header">
                  <h1>Dynamic DNS</h1>
                  <button id="createDdnsBtn" class="primary-btn">
                      <i class="material-icons">add</i> Create New DDNS Entry
                  </button>
              </div>
              <div id="ddnsTableContainer" class="table-container">
                  <table>
                      <thead>
                          <tr>
                              <th>Site</th>
                              <th>Interface</th>
                              <th>Username</th>
                              <th>Domain Name</th>
                              <th>Update Interval</th>
                              <th>Enabled</th>
                              <th>Action</th>
                          </tr>
                      </thead>
                      <tbody id="ddnsTableBody">
                          <tr>
                              <td colspan="7" style="text-align: center; padding: 2rem;">
                                  <div class="loading"></div>
                                  Loading DDNS users...
                              </td>
                          </tr>
                      </tbody>
                  </table>
              </div>
          </div>
          ` : ''}
          ${safeRole === "admin" || safeRole === "super_user" ? `
        <div id="ddnsFormModal" class="modal" style="display: none;">
            <div class="modal-content">
                <span class="close-btn">&times;</span>
                <h2 id="ddnsFormTitle">Create New DDNS Entry</h2>
                <form id="ddnsUserForm" class="ddns-form">
                <input type="hidden" id="ddns-entry-id" name="id" />
                    <input type="hidden" name="csrfToken" value="${csrfToken}" />
                    <div class="form-grid">
                        <div class="form-field">
                            <label for="ddns-site">Site</label>
                            <div class="custom-select">
                              <input id="ddns-site" name="site" placeholder="Type or select site" autocomplete="off" />
                              <ul id="site-options" class="options-list hidden"></ul>
                            </div>
                          </div>
                        <div class="form-field">
                          <label for="ddns-interface">Interface</label>
                          <div class="custom-select">
                            <input id="ddns-interface" name="interface" placeholder="Type or select interface" autocomplete="off" />
                            <ul id="interface-options" class="options-list hidden"></ul>
                          </div>
                        </div>
                        <div class="form-field">
                            <label for="ddns-username">Username</label>
                            <input type="text" id="ddns-username" name="username" placeholder="Enter username" required />
                        </div>
                        <div class="form-field">
                            <label for="ddns-password">Password</label>
                            <input type="password" id="ddns-password" name="password" placeholder="Enter password" required />
                        </div>
                        <div class="form-field full-width">
                            <label for="ddns-domain">Domain</label>
                            <input type="text" id="ddns-domain" name="domain" placeholder="e.g., example.com" required />
                        </div>
                        <div class="form-field full-width">
                            <label for="ddns-cf-token">CF Token</label>
                            <input type="text" id="ddns-cf-token" name="cf_token" placeholder="Enter Cloudflare API Token" />
                        </div>
                        <div class="form-field">
                            <label for="ddns-cf-zone-id">CF Zone ID</label>
                            <input type="text" id="ddns-cf-zone-id" name="cf_zone_id" placeholder="Enter Cloudflare Zone ID" />
                        </div>
                        <div class="form-field">
                            <label for="ddns-update-interval">Update Interval</label>
                            <input type="number" id="ddns-update-interval" name="update_interval" min="1" value="15" placeholder="minutes" required />
                        </div>
                        <div class="form-field checkbox-field">
                            <label for="ddns-enabled">Enabled</label>
                            <input type="checkbox" id="ddns-enabled" name="enabled" checked />
                        </div>
                    </div>
                    <div class="button-container">
                        <button type="submit" class="save-btn">Save DDNS Entry</button>
                        <button type="button" class="cancel-btn">Cancel</button>
                    </div>
                </form>
            </div>
        </div>

         <!-- Delete Confirmation Modal -->
          <div id="deleteDDNSModal" class="modal" style="display: none;">
            <div class="modal-content">
              <div class="modal-header">
                  <span class="close-btn">&times;</span>
                  <h2>Confirm Deletion</h2>
              </div>
              <div class="modal-body">
                  <p>Are you sure you want to delete the DDNS Entry <strong id="ddnsToDelete"></strong>?</p>
              </div>
              
              <div class="modal-footer">
                <button type="button" class="btn cancel-btn">Cancel</button>
                <button type="button" class="btn btn-danger" id="confirmDeleteDDNSBtn">Delete DDNS Entry</button>
              </div>
            </div>
          </div>
        ` : ''}
        ${safeRole === "admin" || safeRole === "super_user" ? `
        <div id="domainSettingsView" class="view">
          <div class="view-domain-header">
            <h1>Domain Settings</h1>
            <button id="addDomainBtn" class="primary-btn">
              <i class="material-icons">add</i> Add Domain
            </button>
          </div>
          
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="domainsTableBody">
                <tr><td colspan="4" style="text-align: center; padding: 2rem;">Loading domains...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        ` : ''}
        ${safeRole === "admin" || safeRole === "super_user" ? `
          <!-- Add/Edit Domain Modal -->
          <div id="domainModal" class="modal" style="display: none;">
            <div class="modal-content">
              <span class="close-btn">&times;</span>
              <h2 id="modalTitle">Add New Domain</h2>
              <form id="domainForm" class="domain-form">
                <input type="hidden" name="csrfToken" value="${csrfToken}" />
                <input type="hidden" id="domain-id" name="id" />
                
                <div class="form-grid">
                  <div class="form-field full-width">
                    <label for="domainName">Domain Name</label>
                    <input type="text" id="domainName"  placeholder="example.com" required>
                    <p class="form-error-msg" id="domainNameError"></p>
                  </div>
                </div>
                
                <div class="button-container">
                  <button type="submit" class="save-btn">Save</button>
                  <button type="button" class="cancel-btn">Cancel</button>
                </div>
              </form>
            </div>
          </div>

          <!-- Delete Confirmation Modal -->
          <div id="deleteDomainModal" class="modal" style="display: none;">
            <div class="modal-content">
              <div class="modal-header">
                  <span class="close-btn">&times;</span>
                  <h2>Confirm Deletion</h2>
              </div>
              <div class="modal-body">
                  <p>Are you sure you want to delete the domain <strong id="domainToDelete">example.com</strong>?</p>
              </div>
              
              <div class="modal-footer">
                <button type="button" class="btn cancel-btn">Cancel</button>
                <button type="button" class="btn btn-danger" id="confirmDeleteDomainBtn">Delete Domain</button>
              </div>
            </div>
          </div>
          ` : ''}
          ${safeRole === "admin" || safeRole === "super_user" ? `
          <div id="userFormModal" class="modal" style="display: none;">
              <div class="modal-content">
                  <span class="close-btn">&times;</span>
                  <h2 id="userFormTitle">Edit User</h2>
                  <form id="userForm" class="user-form">
                      <input type="hidden" id="user-email" name="email" />
                      <input type="hidden" name="csrfToken" value="${csrfToken}" />
                      <div class="form-grid">
                          <div class="form-field full-width">
                              <label for="user-email-display">Email</label>
                              <input type="text" id="user-email-display" disabled class="disabled-field" />
                          </div>
                          
                          <div class="form-field full-width">
                              <label for="user-role">Role</label>
                              <select id="user-role" name="role" required>
                                  <option value="restricted_user">Restricted User</option>
                                  <option value="rwuser">Read-Write User</option>
                                  <option value="rouser">Read-Only User</option>
                                  <option value="admin">Admin</option>
                              </select>
                          </div>
                          
                          <div class="form-field checkbox-field">
                              <label for="user-enabled">Enabled</label>
                              <input type="checkbox" id="user-enabled" name="enabled" checked />
                          </div>
                      </div>
                      <div class="button-container">
                      <button type="submit" class="save-btn">Save User</button>
                      <button type="button" class="cancel-btn">Cancel</button>
                      <button type="button" class="btn btn-danger" id="deleteUserBtn">Delete User</button>
                      </div>
                  </form>
              </div>
          </div>
                <div id="confirmationModal" class="modal confirmation-modal">
                    <div class="modal-content">
                        <div class="modal-header">
                            <span class="close-btn">&times;</span>
                            <h2>Confirm Deletion</h2>
                        </div>
                        <div class="modal-body">
                            <p class="confirmation-message" id="confirmationMessage">Are you sure you want to delete this user?</p>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn cancel-btn">Cancel</button>
                            <button type="button" class="btn btn-danger" id="confirmDeleteBtn">Yes, Delete</button>
                        </div>
                    </div>
                </div>
            </div>
          <div id="usersView" class="view">
              <div class="view-header">
                  <h1>User Management</h1>
                  <p>Manage user roles and permissions.</p>
              </div>
              
              <div class="table-container">
                  <table>
                      <thead>
                          <tr>
                              <th>Email</th>
                              <th>Role</th>
                              <th>Status</th>
                              <th>Actions</th>
                          </tr>
                      </thead>
                      <tbody id="usersTableBody">
                          <tr><td colspan="4" style="text-align: center; padding: 2rem;">Click the Users button to load users</td></tr>
                      </tbody>
                  </table>
              </div>
          </div>
          ` : ''}
        </main>
        <script type="module" src="dashboard.js"></script>
      
        <script>
  // Initialize the application after all scripts are loaded
  document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
  });
</script>
        <script>
          window.CSRF_TOKEN = "${csrfToken}";
          window.CURRENT_USER_ROLE = "${safeRole}";
          window.CURRENT_USER_EMAIL = "${safeEmail}";
        </script>
      </body>
    </html>
  `, {
    headers: { "Content-Type": "text/html" },
  });
}