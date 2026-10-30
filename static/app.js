// CropLens V2 - Mobile Client Engine (ADR-0006, ADR-0015)

// 1. Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => console.log('[PWA] Service Worker registered:', reg.scope))
      .catch((err) => console.warn('[PWA] Service Worker registration failed:', err));
  });
}

// 2. DOM Elements
const networkBadge = document.getElementById('networkBadge');
const networkText = document.getElementById('networkText');
const cameraInput = document.getElementById('cameraInput');
const galleryInput = document.getElementById('galleryInput');
const previewContainer = document.getElementById('previewContainer');
const imagePreview = document.getElementById('imagePreview');
const loadingSpinner = document.getElementById('loadingSpinner');
const resultCard = document.getElementById('resultCard');
const resCropBadge = document.getElementById('resCropBadge');
const resConditionTitle = document.getElementById('resConditionTitle');
const resVernacularName = document.getElementById('resVernacularName');
const resConfidenceText = document.getElementById('resConfidenceText');
const resConfidenceFill = document.getElementById('resConfidenceFill');
const oodAlert = document.getElementById('oodAlert');
const remCulturalText = document.getElementById('remCulturalText');
const remOrganicText = document.getElementById('remOrganicText');
const remChemicalText = document.getElementById('remChemicalText');
const queueCount = document.getElementById('queueCount');
const queueList = document.getElementById('queueList');
const syncNowBtn = document.getElementById('syncNowBtn');
const cropChips = document.querySelectorAll('.crop-chip');
let activeCrop = 'auto';

// Interactive Crop Badge Selector Chips (Ticket 11)
cropChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    cropChips.forEach((c) => {
      c.classList.remove('active');
      c.setAttribute('aria-checked', 'false');
    });
    chip.classList.add('active');
    chip.setAttribute('aria-checked', 'true');
    activeCrop = chip.getAttribute('data-crop') || 'auto';
  });
});

// 3. Network Status Management
function updateNetworkStatus() {
  if (navigator.onLine) {
    networkBadge.className = 'network-badge online';
    networkText.textContent = 'Online';
    syncPendingQueue();
  } else {
    networkBadge.className = 'network-badge offline';
    networkText.textContent = 'Offline (Nakapila)';
  }
}
window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);
updateNetworkStatus();

// 4. IndexedDB Pending Diagnosis Queue (ADR-0015)
const DB_NAME = 'croplens_db';
const DB_VERSION = 1;
const STORE_NAME = 'pending_queue';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e.target.error);
  });
}

async function enqueuePending(blob, crop = activeCrop) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const item = {
      blob: blob,
      crop: crop || 'auto',
      timestamp: new Date().toISOString(),
      status: 'pending'
    };
    const req = store.add(item);
    req.onsuccess = () => {
      refreshQueueUI();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  });
}

async function getPendingItems() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function removePendingItem(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => {
      refreshQueueUI();
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
}

async function refreshQueueUI() {
  const items = await getPendingItems();
  queueCount.textContent = items.length;
  queueList.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'queue-item';
    const time = new Date(item.timestamp).toLocaleTimeString();
    li.innerHTML = `
      <span>Dahon #${item.id} (${time})</span>
      <span style="color: var(--warning-text); font-weight:600;">Nakabinbin</span>
    `;
    queueList.appendChild(li);
  });
}
refreshQueueUI();

// 5. Client-Side Image Compression Contract (ADR-0006)
async function compressImage(file, maxDimension = 768) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Canvas compression failed'));
          }
        }, 'image/jpeg', 0.85);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// 6. Diagnosis Transmission & UI Update (Ticket 11)
async function transmitDiagnosis(blob, crop = activeCrop) {
  const formData = new FormData();
  formData.append('file', blob, 'leaf_capture.jpg');
  if (crop) {
    formData.append('crop', crop);
  }

  const queryParam = crop ? `?crop=${encodeURIComponent(crop)}` : '';
  const response = await fetch(`/api/predict${queryParam}`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Server returned HTTP ${response.status}`);
  }

  const result = await response.json();
  renderResult(result);
}

function renderResult(data) {
  resultCard.style.display = 'block';
  resCropBadge.textContent = data.crop || 'Unknown';
  resConditionTitle.textContent = data.condition || 'Unknown';
  resVernacularName.textContent = data.vernacular_name || '';

  const pct = Math.round((data.confidence || 0) * 100);
  resConfidenceText.textContent = `${pct}%`;
  resConfidenceFill.style.width = `${pct}%`;

  if (data.is_ood) {
    oodAlert.style.display = 'block';
  } else {
    oodAlert.style.display = 'none';
  }

  if (data.remediation) {
    remCulturalText.textContent = data.remediation.cultural || '-';
    remOrganicText.textContent = data.remediation.organic || '-';
    remChemicalText.textContent = data.remediation.chemical || '-';
  }
}

async function handleImageFile(file) {
  if (!file) return;

  loadingSpinner.style.display = 'block';
  resultCard.style.display = 'none';

  try {
    // 1. Show immediate local preview
    imagePreview.src = URL.createObjectURL(file);
    previewContainer.style.display = 'block';

    // 2. Client-side canvas compression downscaled to <= 768px (ADR-0006)
    const compressedBlob = await compressImage(file, 768);

    // 3. Network routing
    if (navigator.onLine) {
      try {
        await transmitDiagnosis(compressedBlob, activeCrop);
      } catch (err) {
        console.warn('Network transmission failed. Staging offline in queue.', err);
        await enqueuePending(compressedBlob, activeCrop);
        alert('Mahina ang koneksyon. Nai-save ang larawan sa Pending Queue.');
      }
    } else {
      await enqueuePending(compressedBlob, activeCrop);
      alert('Kasalukuyang offline. Nai-save ang larawan sa Pending Queue.');
    }
  } catch (err) {
    console.error('Diagnostic error:', err);
    alert('Nagkaroon ng aberya sa pagsusuri ng larawan: ' + err.message);
  } finally {
    loadingSpinner.style.display = 'none';
  }
}

cameraInput.addEventListener('change', (e) => handleImageFile(e.target.files[0]));
galleryInput.addEventListener('change', (e) => handleImageFile(e.target.files[0]));

// 7. Queue Synchronization
async function syncPendingQueue() {
  if (!navigator.onLine) return;
  const items = await getPendingItems();
  if (items.length === 0) return;

  console.log(`[Queue] Synchronizing ${items.length} pending captures...`);
  for (const item of items) {
    try {
      await transmitDiagnosis(item.blob, item.crop || activeCrop);
      await removePendingItem(item.id);
    } catch (err) {
      console.warn(`[Queue] Failed to sync item ${item.id}:`, err);
      break; // Pause until network improves
    }
  }
}

syncNowBtn.addEventListener('click', () => {
  syncPendingQueue();
});
