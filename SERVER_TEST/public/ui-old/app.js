/**
 * Relay Control - v0 UI adapted for existing Node.js API
 * Date: 2026-04-13
 */

// ============================================================
// STATE
// ============================================================

let appConfig = null;
let relays = [];
let schedules = [];
let logs = [];
let historyFilter = 'all';

// ============================================================
// INITIALIZATION
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
  initDaySelector();
  loadConfig();
  loadLogs();
  updateDeviceTime();
  
  setInterval(updateDeviceTime, 1000);
  setInterval(loadConfig, 5000);
  setInterval(loadLogs, 10000);
});

// ============================================================
// SIDEBAR
// ============================================================

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('open');
}

// ============================================================
// NAVIGATION
// ============================================================

function showPage(pageName) {
  document.querySelectorAll('.page').forEach(function(p) { p.classList.remove('active'); });
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  document.getElementById('page-' + pageName).classList.add('active');
  document.querySelector('[data-page="' + pageName + '"]').classList.add('active');
  toggleSidebar();
  
  // Rafraîchir le contenu de la page appropriée
  if (pageName === 'dashboard') renderRelays();
  if (pageName === 'schedules') renderSchedules();
  if (pageName === 'history') renderHistory();
  if (pageName === 'settings') renderSettings();
}

// ============================================================
// API CALLS
// ============================================================

async function loadConfig() {
  try {
    const res = await fetch('/api/config');
    const json = await res.json();
    
    if (json.success) {
      appConfig = json.data;
      relays = json.data.relays || [];
      
      // Extraire les schedules de tous les relais
      schedules = [];
      relays.forEach(function(relay) {
        if (relay.schedules) {
          relay.schedules.forEach(function(s) {
            schedules.push({
              ...s,
              relayId: relay.id
            });
          });
        }
      });
      
      renderRelays();
      updateConnectionStatus(true);
    }
  } catch (err) {
    console.error('Erreur loadConfig:', err);
    updateConnectionStatus(false);
  }
}

async function loadLogs() {
  try {
    const res = await fetch('/api/logs?limit=50');
    const json = await res.json();
    
    if (json.success) {
      logs = json.data.logs || [];
      if (document.getElementById('page-history').classList.contains('active')) {
        renderHistory();
      }
    }
  } catch (err) {
    console.error('Erreur loadLogs:', err);
  }
}

function updateConnectionStatus(connected) {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  
  if (connected) {
    dot.classList.remove('offline');
    text.textContent = 'Connecté';
  } else {
    dot.classList.add('offline');
    text.textContent = 'Déconnecté';
  }
}

// ============================================================
// DASHBOARD - RELAYS
// ============================================================

function renderRelays() {
  const grid = document.getElementById('relayGrid');
  
  if (!relays || relays.length === 0) {
    grid.innerHTML = '<p style="text-align:center;color:var(--muted);">Chargement des relais...</p>';
    return;
  }
  
  grid.innerHTML = relays.map(function(r) {
    const isOn = r.manualState === 1;
    return '<div class="relay-card ' + (isOn ? 'on' : '') + '" id="relay-' + r.id + '">' +
      '<div class="relay-header">' +
        '<div class="relay-info">' +
          '<h3>' + r.name + '</h3>' +
          '<p>GPIO ' + r.pin + '</p>' +
        '</div>' +
        '<div class="relay-led ' + (isOn ? 'on' : '') + '"></div>' +
      '</div>' +
      '<div class="relay-status">' +
        '<span class="relay-state ' + (isOn ? 'on' : 'off') + '">' + (isOn ? 'MARCHE' : 'ARRÊT') + '</span>' +
        '<div class="toggle ' + (isOn ? 'on' : '') + '" onclick="toggleRelay(' + r.id + ')"></div>' +
      '</div>' +
    '</div>';
  }).join('');
}

async function toggleRelay(relayId) {
  const relay = relays.find(function(r) { return r.id === relayId; });
  if (!relay) return;
  
  const newState = relay.manualState === 1 ? 0 : 1;
  
  try {
    const res = await fetch('/api/relay/' + relayId + '/set', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: newState })
    });
    
    const json = await res.json();
    
    if (json.success) {
      relay.manualState = newState;
      renderRelays();
      showToast(relay.name + ' ' + (newState ? 'activé' : 'désactivé'));
      loadLogs();
    }
  } catch (err) {
    console.error('Erreur toggleRelay:', err);
    showToast('Erreur de communication', 'error');
  }
}

async function allOff() {
  if (!confirm('Êtes-vous sûr de vouloir éteindre tous les relais ?')) return;
  
  try {
    for (let i = 0; i < relays.length; i++) {
      await fetch('/api/relay/' + relays[i].id + '/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: 0 })
      });
      relays[i].manualState = 0;
    }
    renderRelays();
    showToast('Tous les relais éteints');
    loadLogs();
  } catch (err) {
    console.error('Erreur allOff:', err);
  }
}

// ============================================================
// SCHEDULES
// ============================================================

function renderSchedules() {
  const list = document.getElementById('scheduleList');
  
  if (!relays || relays.length === 0) {
    list.innerHTML = '<p style="text-align:center;color:var(--muted);">Chargement...</p>';
    return;
  }
  
  list.innerHTML = relays.map(function(relay) {
    const relaySchedules = relay.schedules || [];
    
    return '<div class="schedule-card">' +
      '<div class="schedule-header" onclick="toggleScheduleCard(this)">' +
        '<span class="schedule-relay">' + relay.name + '</span>' +
        '<span class="schedule-count">' + relaySchedules.length + ' planning' + (relaySchedules.length > 1 ? 's' : '') + '</span>' +
      '</div>' +
      '<div class="schedule-content">' +
        (relaySchedules.length === 0 ? '<p style="color:var(--muted);font-size:14px;padding:12px;">Aucune planification</p>' :
        relaySchedules.map(function(s) {
          return '<div class="schedule-item">' +
            '<div style="flex:1;">' +
              '<div class="schedule-time">' + s.startTime + ' → ' + s.endTime + '</div>' +
              '<div class="schedule-days">' + formatDays(s.daysOfWeek) + '</div>' +
              '<div style="margin-top:4px;">' +
                '<span style="font-size:11px;background:' + (s.enabled ? '#22c55e33' : '#ef444433') + ';padding:2px 8px;border-radius:4px;display:inline-block;">' +
                  (s.enabled ? '✓ Activée' : '✗ Désactivée') +
                '</span>' +
              '</div>' +
            '</div>' +
            '<div class="schedule-actions">' +
              '<button class="btn btn-sm btn-secondary" onclick="editSchedule(' + relay.id + ', ' + s.scheduleId + ')" title="Éditer">✏️</button>' +
              '<button class="btn btn-sm btn-danger" onclick="deleteSchedule(' + relay.id + ', ' + s.scheduleId + ')" title="Supprimer">🗑️</button>' +
            '</div>' +
          '</div>';
        }).join('')) +
      '</div>' +
    '</div>';
  }).join('');
}

function toggleScheduleCard(el) {
  el.nextElementSibling.classList.toggle('open');
}

function formatDays(days) {
  const names = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  return days.map(function(d) { return names[d]; }).join(', ');
}

// ============================================================
// SCHEDULE MODAL
// ============================================================

let currentEditingRelay = null;
let currentEditingScheduleId = null;

function openScheduleModal(relayId, scheduleId) {
  currentEditingRelay = relayId !== undefined ? relayId : 0;
  currentEditingScheduleId = scheduleId !== undefined ? scheduleId : null;
  
  document.getElementById('scheduleRelay').value = currentEditingRelay;
  
  if (currentEditingScheduleId !== null) {
    // Mode édition
    const relay = relays[currentEditingRelay];
    const schedule = relay.schedules.find(function(s) { return s.scheduleId === currentEditingScheduleId; });
    
    if (schedule) {
      document.getElementById('modalTitle').textContent = 'Éditer Planification';
      document.getElementById('scheduleStartTime').value = schedule.startTime;
      document.getElementById('scheduleEndTime').value = schedule.endTime;
      document.getElementById('scheduleEnabled').checked = schedule.enabled;
      
      // Clear all days
      document.querySelectorAll('.day-btn').forEach(function(btn) { btn.classList.remove('active'); });
      // Select days from schedule
      schedule.daysOfWeek.forEach(function(day) {
        const btn = document.querySelector('.day-btn[data-day="' + day + '"]');
        if (btn) btn.classList.add('active');
      });
    }
  } else {
    // Mode ajout
    document.getElementById('modalTitle').textContent = 'Ajouter Planification';
    document.getElementById('scheduleStartTime').value = '08:00';
    document.getElementById('scheduleEndTime').value = '18:00';
    document.getElementById('scheduleEnabled').checked = true;
    
    // Jours par défaut : Lun-Ven
    document.querySelectorAll('.day-btn').forEach(function(btn) {
      const day = parseInt(btn.dataset.day);
      if (day >= 1 && day <= 5) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }
  
  document.getElementById('scheduleModal').classList.add('open');
}

function closeScheduleModal() {
  document.getElementById('scheduleModal').classList.remove('open');
  currentEditingRelay = null;
  currentEditingScheduleId = null;
}

function initDaySelector() {
  document.querySelectorAll('.day-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      btn.classList.toggle('active');
    });
  });
}

async function saveSchedule() {
  const relayId = parseInt(document.getElementById('scheduleRelay').value);
  const startTime = document.getElementById('scheduleStartTime').value;
  const endTime = document.getElementById('scheduleEndTime').value;
  const enabled = document.getElementById('scheduleEnabled').checked;
  
  const daysOfWeek = [];
  document.querySelectorAll('.day-btn.active').forEach(function(btn) {
    daysOfWeek.push(parseInt(btn.dataset.day));
  });
  
  if (daysOfWeek.length === 0) {
    showToast('Veuillez sélectionner au moins un jour', 'error');
    return;
  }
  
  const scheduleData = {
    startTime: startTime,
    endTime: endTime,
    daysOfWeek: daysOfWeek,
    enabled: enabled
  };
  
  try {
    let url, method;
    
    if (currentEditingScheduleId !== null) {
      // Éditer schedule existant
      url = '/api/relay/' + relayId + '/schedules/' + currentEditingScheduleId;
      method = 'PUT';
    } else {
      // Nouveau schedule
      url = '/api/relay/' + relayId + '/schedules';
      method = 'POST';
    }
    
    const res = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scheduleData)
    });
    
    const json = await res.json();
    
    if (json.success) {
      showToast('Planification enregistrée');
      closeScheduleModal();
      loadConfig();
    } else {
      showToast('Erreur: ' + (json.message || 'Unknown'), 'error');
    }
  } catch (err) {
    console.error('Erreur saveSchedule:', err);
    showToast('Erreur de communication', 'error');
  }
}

function editSchedule(relayId, scheduleId) {
  openScheduleModal(relayId, scheduleId);
}

async function deleteSchedule(relayId, scheduleId) {
  if (!confirm('Êtes-vous sûr de vouloir supprimer cette planification ?')) return;
  
  try {
    const res = await fetch('/api/relay/' + relayId + '/schedules/' + scheduleId, {
      method: 'DELETE'
    });
    
    const json = await res.json();
    
    if (json.success) {
      showToast('Planification supprimée');
      loadConfig();
    }
  } catch (err) {
    console.error('Erreur deleteSchedule:', err);
    showToast('Erreur de communication', 'error');
  }
}

// ============================================================
// HISTORY
// ============================================================

function renderHistory() {
  // Stats
  renderHistoryStats();
  
  // Filters
  renderHistoryFilters();
  
  // List
  const list = document.getElementById('historyList');
  
  if (!logs || logs.length === 0) {
    list.innerHTML = '<p style="text-align:center;color:var(--muted);">Aucun historique</p>';
    return;
  }
  
  const filtered = logs.filter(function(log) {
    if (historyFilter === 'all') return true;
    return log.source === historyFilter;
  });
  
  list.innerHTML = filtered.slice(0, 30).map(function(log) {
    const logDate = new Date(log.timestamp * 1000);
    const time = logDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const relay = relays[log.relayId];
    const relayName = relay ? relay.name : 'Relay ' + log.relayId;
    const isManual = log.source === 'manual';
    
    return '<div class="history-item ' + log.source + '">' +
      '<div class="history-icon">' +
        '<svg class="icon-sm" fill="none" stroke="' + (log.action === 'ON' ? 'var(--success)' : 'var(--danger)') + '" viewBox="0 0 24 24">' +
          '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>' +
        '</svg>' +
      '</div>' +
      '<div class="history-details">' +
        '<div class="history-action">' + relayName + ' - ' + (log.action === 'ON' ? '🟢 MARCHE' : '🔴 ARRÊT') + '</div>' +
        '<div class="history-meta">' + (isManual ? '👤 Manuel' : '⏱️ Automatique') + '</div>' +
      '</div>' +
      '<div class="history-time">' + time + '</div>' +
    '</div>';
  }).join('');
}

function renderHistoryStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTimestamp = Math.floor(today.getTime() / 1000);
  
  const todayLogs = logs.filter(function(log) {
    return log.timestamp >= todayTimestamp;
  });
  
  const onCount = todayLogs.filter(function(log) { return log.action === 'ON'; }).length;
  const offCount = todayLogs.filter(function(log) { return log.action === 'OFF'; }).length;
  
  document.getElementById('statsBox').innerHTML = 
    '<div class="stat-item"><div class="stat-value">' + onCount + '</div><div class="stat-label">ON (aujourd\'hui)</div></div>' +
    '<div class="stat-item"><div class="stat-value">' + offCount + '</div><div class="stat-label">OFF (aujourd\'hui)</div></div>';
}

function renderHistoryFilters() {
  document.getElementById('historyFilters').innerHTML = 
    '<button class="filter-btn ' + (historyFilter === 'all' ? 'active' : '') + '" onclick="setHistoryFilter(\'all\')">Tout</button>' +
    '<button class="filter-btn ' + (historyFilter === 'manual' ? 'active' : '') + '" onclick="setHistoryFilter(\'manual\')">Manuel</button>' +
    '<button class="filter-btn ' + (historyFilter === 'scheduler' ? 'active' : '') + '" onclick="setHistoryFilter(\'scheduler\')">Auto</button>';
}

function setHistoryFilter(filter) {
  historyFilter = filter;
  renderHistory();
}

// ============================================================
// SETTINGS
// ============================================================

function renderSettings() {
  if (!appConfig) return;
  
  // Device info
  document.getElementById('deviceName').textContent = appConfig.device.name;
  document.getElementById('deviceVersion').textContent = appConfig.device.version;
  
  if (appConfig.time.syncedAt > 0) {
    const syncDate = new Date(appConfig.time.syncedAt * 1000);
    document.getElementById('lastSync').textContent = syncDate.toLocaleString('fr-FR');
  }
  
  // Relays & GPIO
  const pinsContainer = document.getElementById('relaysPins');
  pinsContainer.innerHTML = relays.map(function(relay) {
    return '<div class="settings-row">' +
      '<span class="settings-label">' + relay.name + '</span>' +
      '<span class="settings-value">GPIO ' + relay.pin + ' • ' + (relay.schedules ? relay.schedules.length : 0) + ' planning(s)</span>' +
    '</div>';
  }).join('');
}

function updateDeviceTime() {
  const now = new Date();
  document.getElementById('deviceTime').textContent = now.toLocaleTimeString('fr-FR');
}

async function syncTime() {
  try {
    const now = new Date();
    const timestamp = Math.floor(now.getTime() / 1000);
    
    const res = await fetch('/api/time', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timestamp: timestamp,
        timezone: 0
      })
    });
    
    const json = await res.json();
    
    if (json.success) {
      showToast('Temps synchronisé');
      document.getElementById('lastSync').textContent = 'À l\'instant';
      loadConfig();
    }
  } catch (err) {
    console.error('Erreur syncTime:', err);
    showToast('Erreur de synchronisation', 'error');
  }
}

// ============================================================
// HELPERS
// ============================================================

function showToast(message, type) {
  // Simple toast notification (could be improved with a proper toast component)
  console.log('[Toast]', message);
  
  // For now, just log to console
  // TODO: Implement visual toast notification
}
