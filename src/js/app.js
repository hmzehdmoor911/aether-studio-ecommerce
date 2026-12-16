// ============================================================================
// AETHER // STUDIO — MASTER CLIENT APPLICATION CONTROLLER
// File: /src/js/app.js
// ============================================================================

import {
  initSupabaseClient,
  getSupabase,
  isSupabaseConnected,
  getStoredCredentials,
  saveSupabaseConfig,
  clearSupabaseConfig,
  authenticateAdmin,
  signOutAdmin,
  getActiveAdminSession
} from './supabaseClient.js';

import {
  loadProducts,
  saveProductToSupabase,
  deleteProductFromSupabase,
  uploadImageToStorage,
  submitCustomerOrder,
  loadOrdersFromSupabase,
  setOrderStatusInSupabase,
  subscribeToRealtimeOrders,
  loadDeliveryZones,
  normalizeProduct,
  DEMO_SEED_PRODUCTS,
  CATEGORY_CARDS,
  DEFAULT_DELIVERY_ZONES
} from './dataService.js';

import {
  playHapticClick,
  playOrderSuccessSound,
  playWarningSound
} from './audioEffects.js';

import {
  getLanguage,
  setLanguage,
  toggleLanguage as toggleLangCore,
  applyLanguageToDOM,
  t
} from './i18n.js';

// ----------------------------------------------------------------------------
// GLOBAL APPLICATION STATE
// ----------------------------------------------------------------------------
let catalog = [];
let cart = [];
let wishlist = [];
let recentlyViewed = [];
let stagedOrders = [];
let inventoryMovements = [];
let deliveryZones = [...DEFAULT_DELIVERY_ZONES];
let activeDeliveryZone = DEFAULT_DELIVERY_ZONES[0];
let adminAuthenticated = false;
let adminDateFilter = '30d';
let editorImagesDraft = [];
let editorVariantsDraft = [];
let productReviews = {};
let currentCurrency = 'USD';
let activePromoDiscount = 0;
let appliedPromoCode = '';

const currencyRates = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.92 },
  GBP: { symbol: '£', rate: 0.79 },
  JPY: { symbol: '¥', rate: 154 },
  JOD: { symbol: 'JD ', rate: 0.71 },
  SAR: { symbol: 'SAR ', rate: 3.75 },
  AED: { symbol: 'AED ', rate: 3.67 }
};

// Three.js State Handles
let heroScene, heroCamera, heroRenderer, heroSculptureGroup, heroClothMesh;
let heroRings = [];
let isHeroDragging = false, prevHeroX = 0, prevHeroY = 0, heroMouseX = 0, heroMouseY = 0;

let showcaseScene, showcaseCamera, showcaseRenderer, showcaseGarmentGroup;
let showcaseAutoRotate = true, showcaseWireframe = false;
let currentShowcaseProduct = null, currentShowcaseColorIndex = 0, currentShowcaseSize = 'L';

let pdpScene, pdpCamera, pdpRenderer, pdpGarmentGroup, pdpLightKey, pdpLightAcid;
let pdpWireframe = false;
let currentPDPProduct = null, currentPDPColorIndex = 0, currentPDPSize = 'L', currentPDPQty = 1;

let fitScene, fitCamera, fitRenderer, fitAvatarGroup, fitGarmentMesh, fitHeatmapActive = false;

// ----------------------------------------------------------------------------
// UTILITY FUNCTIONS
// ----------------------------------------------------------------------------
function getEffectivePrice(p) {
  if (!p) return 0;
  if (p.salePrice !== null && typeof p.salePrice !== 'undefined' && !isNaN(p.salePrice)) {
    return Number(p.salePrice);
  }
  return Number(p.price || 0);
}

function formatPrice(amountUSD) {
  const info = currencyRates[currentCurrency] || currencyRates.USD;
  const converted = Number(amountUSD) * info.rate;
  if (currentCurrency === 'JPY') return `${info.symbol}${Math.round(converted).toLocaleString()}`;
  return `${info.symbol}${converted.toFixed(2)}`;
}

function getPublishedCatalog() {
  return catalog.filter(p => p.published !== false);
}

function getVariantStock(prod, colorName, size) {
  if (!prod) return 0;
  if (Array.isArray(prod.variants) && prod.variants.length > 0) {
    const v = prod.variants.find(
      x => x.color.toLowerCase() === colorName.toLowerCase() && x.size.toLowerCase() === size.toLowerCase()
    );
    return v ? Number(v.stock || 0) : 0;
  }
  return Number(prod.stock || 0);
}

function saveLocalState() {
  localStorage.setItem('aether_central_products_v5', JSON.stringify(catalog));
  localStorage.setItem('aether_cart_v5', JSON.stringify(cart));
  localStorage.setItem('aether_wishlist_v5', JSON.stringify(wishlist));
  localStorage.setItem('aether_recent_v5', JSON.stringify(recentlyViewed));
  localStorage.setItem('aether_central_orders_v5', JSON.stringify(stagedOrders));
  localStorage.setItem('aether_currency_pref', currentCurrency);
}

function showToast(msg) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const t = document.createElement('div');
  t.className = 'px-4 py-3 bg-charcoal border-l-4 border-acid text-alabaster font-mono text-xs shadow-2xl flex items-center justify-between space-x-4 animate-bounce pointer-events-auto';
  t.innerHTML = `
    <div class="flex items-center space-x-2">
      <span class="w-1.5 h-1.5 bg-acid"></span>
      <span>${msg}</span>
    </div>
    <button onclick="this.parentElement.remove()" class="text-concrete hover:text-alabaster text-[10px]">✕</button>
  `;
  container.appendChild(t);
  setTimeout(() => {
    t.classList.add('opacity-0', 'transition-opacity', 'duration-500');
    setTimeout(() => t.remove(), 500);
  }, 4200);
}

// ----------------------------------------------------------------------------
// THREE.JS PROCEDURAL GARMENT & 3D WEBGL ENGINE
// ----------------------------------------------------------------------------
function createProceduralGarmentMesh(meshType, hexColor = '#181818', isWireframe = false) {
  const group = new THREE.Group();
  const baseColor = new THREE.Color(hexColor);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.35,
    metalness: 0.45,
    wireframe: isWireframe,
    side: THREE.DoubleSide
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xD4FF00,
    roughness: 0.2,
    metalness: 0.8,
    wireframe: isWireframe
  });

  const hardwareMat = new THREE.MeshStandardMaterial({
    color: 0xD8D8D8,
    roughness: 0.15,
    metalness: 0.9,
    wireframe: isWireframe
  });

  if (meshType === 'jacket' || meshType === 'hoodie' || meshType === 'tshirt') {
    const torsoGeo = new THREE.CylinderGeometry(0.88, 0.76, 2.2, 36, 24, true);
    const pos = torsoGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const fold = Math.sin(angle * 6 + y * 2.5) * 0.045 + Math.cos(y * 4) * 0.025;
      const chestTaper = y > 0.2 ? 1.08 : 1.0;
      pos.setXYZ(i, (x + fold) * chestTaper, y, (z + fold) * 0.72);
    }
    torsoGeo.computeVertexNormals();
    const torso = new THREE.Mesh(torsoGeo, primaryMat);
    group.add(torso);

    if (meshType !== 'tshirt') {
      const sleeveGeo = new THREE.CylinderGeometry(0.32, 0.23, 1.85, 24, 12);
      const leftSleeve = new THREE.Mesh(sleeveGeo, primaryMat);
      leftSleeve.position.set(-1.12, 0.12, 0);
      leftSleeve.rotation.z = 0.28;
      group.add(leftSleeve);

      const rightSleeve = new THREE.Mesh(sleeveGeo, primaryMat);
      rightSleeve.position.set(1.12, 0.12, 0);
      rightSleeve.rotation.z = -0.28;
      group.add(rightSleeve);
    } else {
      const shortSleeveGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.75, 24, 6);
      const leftS = new THREE.Mesh(shortSleeveGeo, primaryMat);
      leftS.position.set(-1.05, 0.55, 0);
      leftS.rotation.z = 0.42;
      group.add(leftS);

      const rightS = new THREE.Mesh(shortSleeveGeo, primaryMat);
      rightS.position.set(1.05, 0.55, 0);
      rightS.rotation.z = -0.42;
      group.add(rightS);
    }

    const collarGeo = new THREE.CylinderGeometry(0.55, 0.62, meshType === 'hoodie' ? 0.75 : 0.48, 32, 8, true);
    const collar = new THREE.Mesh(collarGeo, primaryMat);
    collar.position.set(0, 1.25, 0);
    group.add(collar);

    const seamGeo = new THREE.BoxGeometry(0.04, 2.22, 0.04);
    const seam = new THREE.Mesh(seamGeo, accentMat);
    seam.position.set(0, 0, 0.62);
    group.add(seam);

    const buckleGeo = new THREE.TorusGeometry(0.14, 0.025, 12, 32);
    const buckle = new THREE.Mesh(buckleGeo, hardwareMat);
    buckle.position.set(0.35, 0.45, 0.63);
    group.add(buckle);
  } else if (meshType === 'sneaker') {
    const soleGeo = new THREE.BoxGeometry(1.15, 0.42, 2.65, 16, 6, 24);
    const sPos = soleGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const z = sPos.getZ(i);
      const y = sPos.getY(i);
      const x = sPos.getX(i);
      const flare = y < 0 ? 1.18 : 0.95;
      const rocker = z > 0.6 ? Math.pow(z - 0.6, 2) * 0.25 : 0;
      sPos.setXYZ(i, x * flare, y + rocker, z);
    }
    soleGeo.computeVertexNormals();
    const sole = new THREE.Mesh(soleGeo, hardwareMat);
    sole.position.y = -0.5;
    group.add(sole);

    const upperGeo = new THREE.ConeGeometry(0.85, 1.6, 28, 12);
    upperGeo.rotateX(Math.PI / 2.4);
    const upper = new THREE.Mesh(upperGeo, primaryMat);
    upper.position.set(0, 0.15, -0.15);
    group.add(upper);

    const plateGeo = new THREE.TorusGeometry(0.58, 0.04, 12, 32);
    plateGeo.rotateX(Math.PI / 2);
    const plate = new THREE.Mesh(plateGeo, accentMat);
    plate.position.set(0, -0.25, 0);
    group.add(plate);
  } else if (meshType === 'pants') {
    const waistGeo = new THREE.CylinderGeometry(0.75, 0.78, 0.35, 32);
    const waist = new THREE.Mesh(waistGeo, primaryMat);
    waist.position.y = 1.25;
    group.add(waist);

    const legGeo = new THREE.CylinderGeometry(0.38, 0.29, 2.35, 24, 16);
    const leftLeg = new THREE.Mesh(legGeo, primaryMat);
    leftLeg.position.set(-0.42, -0.05, 0);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, primaryMat);
    rightLeg.position.set(0.42, -0.05, 0);
    group.add(rightLeg);

    const pocketGeo = new THREE.BoxGeometry(0.22, 0.55, 0.38);
    const pLeft = new THREE.Mesh(pocketGeo, hardwareMat);
    pLeft.position.set(-0.75, 0.2, 0.1);
    group.add(pLeft);

    const pRight = new THREE.Mesh(pocketGeo, accentMat);
    pRight.position.set(0.75, 0.2, 0.1);
    group.add(pRight);
  } else {
    const bodyGeo = new THREE.OctahedronGeometry(1.15, 2);
    bodyGeo.scale(1, 0.75, 0.45);
    const bagBody = new THREE.Mesh(bodyGeo, primaryMat);
    group.add(bagBody);

    const strapGeo = new THREE.TorusGeometry(1.25, 0.06, 16, 48);
    const strap = new THREE.Mesh(strapGeo, accentMat);
    strap.rotation.z = Math.PI / 4;
    group.add(strap);
  }

  return group;
}

function initHero3D() {
  const container = document.getElementById('hero-canvas-container');
  if (!container || typeof THREE === 'undefined') return;

  heroScene = new THREE.Scene();
  heroCamera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
  heroCamera.position.set(0, 0.2, 6.2);

  heroRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  heroRenderer.setSize(container.clientWidth, container.clientHeight);
  heroRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.innerHTML = '';
  container.appendChild(heroRenderer.domElement);

  const ambient = new THREE.AmbientLight(0xffffff, 0.45);
  heroScene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xf5f3ef, 1.4);
  keyLight.position.set(4, 6, 4);
  heroScene.add(keyLight);

  const acidRim = new THREE.PointLight(0xD4FF00, 2.8, 12);
  acidRim.position.set(-3.5, 2.0, -2.0);
  heroScene.add(acidRim);

  const coolRim = new THREE.PointLight(0x90a4ae, 1.8, 12);
  coolRim.position.set(3.5, -2.5, 2.5);
  heroScene.add(coolRim);

  heroSculptureGroup = new THREE.Group();
  heroSculptureGroup.position.set(1.25, 0, 0);

  const clothGeo = new THREE.TorusKnotGeometry(1.18, 0.36, 180, 32, 2, 3);
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.28, metalness: 0.68 });
  heroClothMesh = new THREE.Mesh(clothGeo, clothMat);
  heroSculptureGroup.add(heroClothMesh);

  for (let i = 0; i < 3; i++) {
    const ringGeo = new THREE.TorusGeometry(1.85 + i * 0.38, 0.015, 16, 100);
    const ringMat = new THREE.MeshStandardMaterial({ color: i === 1 ? 0xD4FF00 : 0xD8D8D8, metalness: 0.9, roughness: 0.1 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.set(i * 0.8, i * 0.5, 0);
    heroRings.push(ring);
    heroSculptureGroup.add(ring);
  }

  heroScene.add(heroSculptureGroup);

  container.addEventListener('mousedown', (e) => { isHeroDragging = true; prevHeroX = e.clientX; prevHeroY = e.clientY; });
  window.addEventListener('mouseup', () => { isHeroDragging = false; });
  window.addEventListener('mousemove', (e) => {
    heroMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    heroMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    if (isHeroDragging && heroSculptureGroup) {
      const dx = e.clientX - prevHeroX;
      const dy = e.clientY - prevHeroY;
      heroSculptureGroup.rotation.y += dx * 0.008;
      heroSculptureGroup.rotation.x += dy * 0.008;
      prevHeroX = e.clientX;
      prevHeroY = e.clientY;
    }
  });
}

function setHeroShaderMode(mode) {
  if (!heroClothMesh) return;
  ['solid', 'wire', 'chrome'].forEach(m => {
    const btn = document.getElementById(`btn-hero-${m}`);
    if (btn) btn.className = 'px-3 py-1.5 font-mono text-[10px] uppercase transition-all ' + (mode === (m === 'wire' ? 'wireframe' : m) ? 'bg-acid text-obsidian font-bold' : 'bg-surface text-concrete');
  });

  if (mode === 'wireframe') {
    heroClothMesh.material.wireframe = true;
    heroClothMesh.material.color.setHex(0xD4FF00);
  } else if (mode === 'chrome') {
    heroClothMesh.material.wireframe = false;
    heroClothMesh.material.color.setHex(0xE0E0E0);
    heroClothMesh.material.metalness = 0.95;
    heroClothMesh.material.roughness = 0.08;
  } else {
    heroClothMesh.material.wireframe = false;
    heroClothMesh.material.color.setHex(0x141414);
    heroClothMesh.material.metalness = 0.68;
    heroClothMesh.material.roughness = 0.28;
  }
}

function initShowcase3D() {
  const container = document.getElementById('showcase-canvas-container');
  if (!container || typeof THREE === 'undefined') return;

  showcaseScene = new THREE.Scene();
  showcaseCamera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 100);
  showcaseCamera.position.set(0, 0.2, 4.8);

  showcaseRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  showcaseRenderer.setSize(container.clientWidth, container.clientHeight);
  showcaseRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.innerHTML = '';
  container.appendChild(showcaseRenderer.domElement);

  const amb = new THREE.AmbientLight(0xffffff, 0.6);
  showcaseScene.add(amb);
  const dir1 = new THREE.DirectionalLight(0xffffff, 1.3);
  dir1.position.set(3, 5, 4);
  showcaseScene.add(dir1);
  const dir2 = new THREE.PointLight(0xD4FF00, 1.6, 10);
  dir2.position.set(-3, 2, -2);
  showcaseScene.add(dir2);

  const pedGeo = new THREE.RingGeometry(1.3, 1.33, 64);
  pedGeo.rotateX(-Math.PI / 2);
  const pedMat = new THREE.MeshBasicMaterial({ color: 0xD4FF00, side: THREE.DoubleSide });
  const ped = new THREE.Mesh(pedGeo, pedMat);
  ped.position.y = -1.25;
  showcaseScene.add(ped);

  rebuildShowcaseMesh();
}

function rebuildShowcaseMesh() {
  if (!showcaseScene || !currentShowcaseProduct) return;
  if (showcaseGarmentGroup) showcaseScene.remove(showcaseGarmentGroup);

  const colorHex = currentShowcaseProduct.colors[currentShowcaseColorIndex]?.hex || '#181818';
  showcaseGarmentGroup = createProceduralGarmentMesh(currentShowcaseProduct.meshType, colorHex, showcaseWireframe);
  showcaseScene.add(showcaseGarmentGroup);
}

function toggleShowcaseWireframe() {
  showcaseWireframe = !showcaseWireframe;
  rebuildShowcaseMesh();
  document.getElementById('btn-showcase-wire').classList.toggle('text-acid', showcaseWireframe);
}

function toggleShowcaseAutoRotate() {
  showcaseAutoRotate = !showcaseAutoRotate;
  document.getElementById('btn-showcase-rotate').classList.toggle('text-acid', showcaseAutoRotate);
}

function zoomShowcase(delta) {
  if (!showcaseCamera) return;
  showcaseCamera.position.z = Math.max(2.6, Math.min(6.8, showcaseCamera.position.z + delta));
}

function initFittingRoom3D() {
  const container = document.getElementById('fitting-canvas-container');
  if (!container || typeof THREE === 'undefined') return;

  const sel = document.getElementById('fit-garment-select');
  if (sel) {
    sel.innerHTML = catalog.map(p => `<option value="${p.id}">${p.sku} — ${p.title}</option>`).join('');
  }

  fitScene = new THREE.Scene();
  fitCamera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
  fitCamera.position.set(0, 0.3, 4.8);

  fitRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  fitRenderer.setSize(container.clientWidth, container.clientHeight);
  container.innerHTML = '';
  container.appendChild(fitRenderer.domElement);

  const amb = new THREE.AmbientLight(0xffffff, 0.6);
  fitScene.add(amb);
  const dir = new THREE.DirectionalLight(0xD4FF00, 1.5);
  dir.position.set(2, 4, 3);
  fitScene.add(dir);

  fitAvatarGroup = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x262626, wireframe: true });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.55, 2.0, 20, 12), bodyMat);
  fitAvatarGroup.add(torso);

  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 2), bodyMat);
  head.position.y = 1.42;
  fitAvatarGroup.add(head);

  fitGarmentMesh = createProceduralGarmentMesh('jacket', '#181818', false);
  fitAvatarGroup.add(fitGarmentMesh);
  fitScene.add(fitAvatarGroup);
}

function updateFittingAvatar(param, val) {
  if (!fitAvatarGroup) return;
  if (param === 'height') {
    document.getElementById('fit-val-height').textContent = `${val} CM`;
    fitAvatarGroup.scale.y = val / 180;
  } else if (param === 'chest') {
    document.getElementById('fit-val-chest').textContent = `${val} CM`;
    fitAvatarGroup.scale.x = val / 100;
    fitAvatarGroup.scale.z = val / 100;
  } else if (param === 'shoulder') {
    document.getElementById('fit-val-shoulder').textContent = `${val} CM`;
  }

  const c = parseInt(document.getElementById('fit-val-chest')?.textContent || '100');
  const h = parseInt(document.getElementById('fit-val-height')?.textContent || '184');
  let size = 'L';
  if (c < 93) size = 'S';
  else if (c < 101) size = 'M';
  else if (c < 109) size = 'L';
  else size = 'XL';

  const badge = document.getElementById('fit-computed-badge');
  if (badge) badge.textContent = `SIZE ${size} — ARCHITECTURAL DRAPE (${h}CM / ${c}CM CHEST)`;
  const readout = document.getElementById('fit-tension-readout');
  if (readout) readout.textContent = `SHOULDER TENSION: OPTIMAL (${Math.max(6, 115 - c)}% EASE ALLOWANCE)`;
}

function updateFittingGarment(prodId) {
  const p = catalog.find(item => item.id === prodId);
  if (!p || !fitAvatarGroup) return;
  if (fitGarmentMesh) fitAvatarGroup.remove(fitGarmentMesh);
  fitGarmentMesh = createProceduralGarmentMesh(p.meshType, fitHeatmapActive ? '#D4FF00' : p.colors[0].hex, fitHeatmapActive);
  fitAvatarGroup.add(fitGarmentMesh);
}

function toggleFitHeatmap() {
  fitHeatmapActive = !fitHeatmapActive;
  const prodId = document.getElementById('fit-garment-select')?.value || 'prod-1';
  updateFittingGarment(prodId);
}

function animateWebGL() {
  requestAnimationFrame(animateWebGL);

  if (heroRenderer && heroScene && heroCamera && heroSculptureGroup) {
    if (!isHeroDragging) {
      heroSculptureGroup.rotation.y += 0.0035;
      heroSculptureGroup.rotation.x += (heroMouseY * 0.25 - heroSculptureGroup.rotation.x) * 0.05;
    }
    heroRings.forEach((r, idx) => {
      r.rotation.z += 0.004 * (idx % 2 === 0 ? 1 : -1);
      r.rotation.x += 0.002;
    });
    heroSculptureGroup.position.x = window.innerWidth < 1024 ? 0 : 1.35;
    heroRenderer.render(heroScene, heroCamera);
  }

  if (showcaseRenderer && showcaseScene && showcaseCamera && showcaseGarmentGroup) {
    if (showcaseAutoRotate) showcaseGarmentGroup.rotation.y += 0.006;
    showcaseRenderer.render(showcaseScene, showcaseCamera);
  }

  if (pdpRenderer && pdpScene && pdpCamera && pdpGarmentGroup) {
    pdpGarmentGroup.rotation.y += 0.0045;
    pdpRenderer.render(pdpScene, pdpCamera);
  }

  if (fitRenderer && fitScene && fitCamera && fitAvatarGroup) {
    fitAvatarGroup.rotation.y += 0.005;
    fitRenderer.render(fitScene, fitCamera);
  }
}

// ----------------------------------------------------------------------------
// STOREFRONT RENDERING
// ----------------------------------------------------------------------------
function renderAllStorefrontSections() {
  renderShowcaseSelector();
  renderProductGrid('All');
  renderCategories();
  renderBestSellers();
  renderRecentlyViewed();
  updateSupabaseStatusBadge();
}

function updateSupabaseStatusBadge() {
  const isConn = isSupabaseConnected();
  const badges = document.querySelectorAll('#auth-backend-badge, #live-db-badge, #sidebar-db-mode');
  badges.forEach(b => {
    if (b) {
      b.textContent = isConn ? 'SUPABASE POSTGRES LIVE' : 'DEMO SEED / CENTRALIZED DB';
      b.className = isConn 
        ? 'px-2 py-0.5 bg-acid/20 border border-acid text-acid text-[10px] font-bold tracking-widest' 
        : 'px-2 py-0.5 bg-obsidian border border-borderDark text-[10px] text-concrete tracking-widest';
    }
  });
}

function renderShowcaseSelector() {
  const listEl = document.getElementById('showcase-selector-list');
  if (!listEl) return;

  const pub = getPublishedCatalog();
  if (!currentShowcaseProduct || !pub.find(x => x.id === currentShowcaseProduct.id)) {
    currentShowcaseProduct = pub[0] || catalog[0];
  }

  listEl.innerHTML = pub.slice(0, 5).map((p) => {
    const active = currentShowcaseProduct && currentShowcaseProduct.id === p.id;
    return `
      <button onclick="selectShowcaseProduct('${p.id}')" class="w-full text-left p-2 sm:p-3 border transition-all flex items-center justify-between font-mono ${active ? 'border-acid bg-obsidian text-alabaster' : 'border-borderDark bg-surface/50 text-concrete hover:text-alabaster'}">
        <div class="truncate pr-2">
          <div class="text-[9px] sm:text-[10px] ${active ? 'text-acid' : 'text-concrete'}">${p.sku}</div>
          <div class="font-bold truncate text-[11px] sm:text-xs">${p.title}</div>
        </div>
        <span class="font-mono text-[11px] sm:text-xs shrink-0">${formatPrice(getEffectivePrice(p))}</span>
      </button>
    `;
  }).join('');

  updateShowcaseDetailsUI();
}

function selectShowcaseProduct(prodId) {
  playHapticClick();
  const found = catalog.find(p => p.id === prodId);
  if (!found) return;
  currentShowcaseProduct = found;
  currentShowcaseColorIndex = 0;
  currentShowcaseSize = found.sizes.includes('L') ? 'L' : found.sizes[0];
  renderShowcaseSelector();
  rebuildShowcaseMesh();
}

function updateShowcaseDetailsUI() {
  const p = currentShowcaseProduct;
  if (!p) return;

  const gsmEl = document.getElementById('spec-gsm');
  const waterEl = document.getElementById('spec-water');
  const seamEl = document.getElementById('spec-seam');
  if (gsmEl) gsmEl.textContent = p.gsm;
  if (waterEl) waterEl.textContent = p.waterproof;
  if (seamEl) seamEl.textContent = p.seam;

  const skuEl = document.getElementById('showcase-sku-badge');
  const catEl = document.getElementById('showcase-category');
  const titleEl = document.getElementById('showcase-title');
  const priceEl = document.getElementById('showcase-price');
  const descEl = document.getElementById('showcase-desc');
  if (skuEl) skuEl.textContent = `SKU: ${p.sku}`;
  if (catEl) catEl.textContent = `${p.gender} // ${p.category}`;
  if (titleEl) titleEl.textContent = p.title;
  if (priceEl) priceEl.textContent = formatPrice(getEffectivePrice(p));
  if (descEl) descEl.textContent = p.description;

  const selectedColor = p.colors[currentShowcaseColorIndex] || p.colors[0];
  const colorNameEl = document.getElementById('showcase-color-name');
  if (colorNameEl) colorNameEl.textContent = selectedColor.name.toUpperCase();

  const colorsEl = document.getElementById('showcase-colors');
  if (colorsEl) {
    colorsEl.innerHTML = p.colors.map((c, idx) => `
      <button onclick="selectShowcaseColor(${idx})" class="w-8 h-8 border-2 transition-transform ${idx === currentShowcaseColorIndex ? 'border-acid scale-110' : 'border-borderDark'}" style="background-color: ${c.hex}" title="${c.name}"></button>
    `).join('');
  }

  const sizesEl = document.getElementById('showcase-sizes');
  if (sizesEl) {
    sizesEl.innerHTML = p.sizes.map(s => `
      <button onclick="selectShowcaseSize('${s}')" class="py-2 border text-center transition-colors ${s === currentShowcaseSize ? 'bg-alabaster text-obsidian border-alabaster font-bold' : 'bg-obsidian border-borderDark text-concrete hover:border-alabaster'}">${s}</button>
    `).join('');
  }
}

function selectShowcaseColor(idx) {
  playHapticClick();
  currentShowcaseColorIndex = idx;
  updateShowcaseDetailsUI();
  rebuildShowcaseMesh();
}

function selectShowcaseSize(size) {
  playHapticClick();
  currentShowcaseSize = size;
  updateShowcaseDetailsUI();
}

function addShowcaseProductToCart() {
  if (!currentShowcaseProduct) return;
  const colorName = currentShowcaseProduct.colors[currentShowcaseColorIndex]?.name || 'Obsidian';
  addToCart(currentShowcaseProduct.id, currentShowcaseSize, colorName, 1);
}

function openCurrentShowcasePDP() {
  if (currentShowcaseProduct) openProductPDP(currentShowcaseProduct.id);
}

function createProductCardHTML(p) {
  const secondaryImg = p.images[1] || p.images[0];
  const inWish = wishlist.includes(p.id);
  const effectivePrice = getEffectivePrice(p);
  const hasSale = effectivePrice < Number(p.price);
  const outOfStock = Number(p.stock) <= 0;

  const isAr = getLanguage() === 'ar';
  const quickScanLabel = t('btn_quick_scan') || 'QUICK SCAN';
  const allocateLabel = outOfStock ? (t('status_depleted') || 'DEPLETED') : (t('btn_allocate') || '+ ALLOCATE');

  return `
    <div class="product-card group border border-borderDark bg-charcoal flex flex-col justify-between relative overflow-hidden transition-colors hover:border-alabaster/40">
      <div class="relative w-full aspect-[3/4] overflow-hidden bg-obsidian cursor-pointer" onclick="openProductPDP('${p.id}')">
        <img src="${p.images[0]}" alt="${p.title}" class="product-card-img product-card-img-primary absolute inset-0 w-full h-full object-cover" loading="lazy" />
        <img src="${secondaryImg}" alt="${p.title} alternate" class="product-card-img product-card-img-secondary absolute inset-0 w-full h-full object-cover opacity-0" loading="lazy" />

        <div class="absolute top-2 sm:top-3 ${isAr ? 'right-2 sm:right-3' : 'left-2 sm:left-3'} flex flex-col gap-1 font-mono text-[8px] sm:text-[9px] uppercase z-10">
          ${p.isNew ? `<span class="bg-acid text-obsidian px-1.5 sm:px-2 py-0.5 font-bold">${isAr ? 'جديد' : 'NEW'}</span>` : ''}
          ${hasSale ? `<span class="bg-red-500 text-alabaster px-1.5 sm:px-2 py-0.5 font-bold">${isAr ? 'خصم' : 'SALE'}</span>` : ''}
          ${p.isBestSeller ? `<span class="bg-obsidian/90 border border-borderDark text-silver px-1.5 sm:px-2 py-0.5 hidden sm:inline">${isAr ? 'الأكثر طلباً' : 'BEST SELLER'}</span>` : ''}
        </div>

        <button onclick="event.stopPropagation(); toggleWishlist('${p.id}')" class="absolute top-2 sm:top-3 ${isAr ? 'left-2 sm:left-3' : 'right-2 sm:right-3'} w-7 h-7 sm:w-8 sm:h-8 bg-obsidian/80 backdrop-blur-sm border border-borderDark flex items-center justify-center text-xs transition-colors hover:border-acid z-10">
          <span class="${inWish ? 'text-acid' : 'text-concrete hover:text-alabaster'}">★</span>
        </button>

        <div class="hidden md:flex absolute bottom-3 left-3 right-3 items-center justify-between text-[10px] font-mono opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <span class="bg-obsidian/90 px-2 py-1 border border-borderDark text-concrete">${p.gsm}</span>
          <button onclick="event.stopPropagation(); openQuickView('${p.id}')" class="bg-alabaster text-obsidian px-3 py-1 font-bold uppercase hover:bg-acid">${quickScanLabel}</button>
        </div>
      </div>

      <div class="p-2.5 sm:p-5 flex flex-col justify-between flex-grow space-y-2 sm:space-y-3 font-mono">
        <div class="space-y-0.5 sm:space-y-1">
          <div class="text-[9px] sm:text-[10px] text-concrete uppercase tracking-widest truncate">${p.gender} // ${p.category}</div>
          <h3 onclick="openProductPDP('${p.id}')" class="font-sans font-bold text-xs sm:text-base text-alabaster uppercase line-clamp-1 cursor-pointer hover:text-acid">${p.title}</h3>
          <div class="text-[10px] sm:text-[11px] text-concrete font-mono truncate">${p.sku}</div>
        </div>

        <div class="pt-2 border-t border-borderDark flex items-center justify-between gap-1">
          <div>
            ${hasSale ? `
              <div class="flex items-baseline space-x-1 sm:space-x-2">
                <span class="text-acid font-bold text-xs sm:text-sm">${formatPrice(effectivePrice)}</span>
                <span class="text-concrete line-through text-[10px] sm:text-xs">${formatPrice(p.price)}</span>
              </div>
            ` : `
              <span class="text-alabaster font-bold text-xs sm:text-sm">${formatPrice(p.price)}</span>
            `}
          </div>

          <button onclick="quickAddToCart('${p.id}')" ${outOfStock ? 'disabled' : ''} class="px-2 py-1 sm:px-3 sm:py-1.5 border text-[10px] sm:text-xs font-bold uppercase transition-colors whitespace-nowrap ${outOfStock ? 'border-borderDark text-concrete cursor-not-allowed' : 'border-acid bg-acid text-obsidian hover:bg-alabaster'}">
            ${allocateLabel}
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderProductGrid(filter = 'All') {
  const grid = document.getElementById('storefront-product-grid') || document.getElementById('product-grid');
  if (!grid) return;

  const pub = getPublishedCatalog();
  const filtered = filter === 'All' ? pub : pub.filter(p => p.category.toLowerCase() === filter.toLowerCase());

  if (filtered.length === 0) {
    const emptyMsg = getLanguage() === 'ar' ? 'لا توجد قطع معمارية مطابقة للتصنيف المحدد.' : 'NO ARCHIVAL SPECIMENS MATCHING CURRENT FILTER.';
    grid.innerHTML = `<div class="col-span-full py-16 text-center font-mono text-xs text-concrete">${emptyMsg}</div>`;
    return;
  }
  grid.innerHTML = filtered.map(createProductCardHTML).join('');
}

function filterCatalog(filter) {
  playHapticClick();
  const buttons = document.querySelectorAll('.catalog-filter-btn, .filter-btn');
  buttons.forEach(btn => {
    const isMatch = btn.getAttribute('data-filter') === filter;
    btn.classList.toggle('border-acid', isMatch);
    btn.classList.toggle('text-acid', isMatch);
    btn.classList.toggle('bg-alabaster', isMatch);
    btn.classList.toggle('text-obsidian', isMatch);
  });
  renderProductGrid(filter);
}

function filterAndScroll(filter) {
  navigateTo('home');
  filterCatalog(filter);
  setTimeout(() => {
    const el = document.getElementById('specimens-section') || document.getElementById('new-arrivals-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, 100);
}

function renderCategories() {
  const grid = document.getElementById('category-grid') || document.getElementById('categories-grid');
  if (!grid) return;

  const isAr = getLanguage() === 'ar';

  grid.innerHTML = CATEGORY_CARDS.map(c => {
    let title = c.name;
    let sub = c.subtitle;
    if (isAr) {
      if (c.name.toLowerCase().includes('outerwear')) { title = 'معاطف وسترات'; sub = 'دروع باليستية متقدمة'; }
      else if (c.name.toLowerCase().includes('mid-layer')) { title = 'طبقات وسطى'; sub = 'عزل حراري حركي'; }
      else if (c.name.toLowerCase().includes('pants')) { title = 'بناطيل تكتيكية'; sub = 'هندسة المفاصل المرنة'; }
      else if (c.name.toLowerCase().includes('accessories')) { title = 'إكسسوارات ومعدات'; sub = 'أنظمة حمل مدمجة'; }
    }

    return `
      <div onclick="filterAndScroll('${c.name}')" class="group relative aspect-[3/4] sm:aspect-[4/5] overflow-hidden border border-borderDark bg-obsidian cursor-pointer">
        <img src="${c.img}" alt="${title}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
        <div class="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/40 to-transparent"></div>
        <div class="absolute bottom-2.5 sm:bottom-4 left-2.5 sm:left-4 right-2.5 sm:right-4 font-mono">
          <div class="text-[8px] sm:text-[10px] text-acid font-bold tracking-widest uppercase">${sub}</div>
          <div class="font-display font-extrabold text-sm sm:text-xl text-alabaster uppercase">${title}</div>
          <div class="text-[9px] sm:text-[10px] text-concrete mt-0.5 sm:mt-1">${c.count}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderBestSellers() {
  const container = document.getElementById('bestsellers-grid');
  if (!container) return;
  const best = getPublishedCatalog().filter(p => p.isBestSeller).slice(0, 4);
  container.innerHTML = best.map(createProductCardHTML).join('');
}

// ----------------------------------------------------------------------------
// PRODUCT DETAILS PAGE (PDP)
// ----------------------------------------------------------------------------
function openProductPDP(productId) {
  playHapticClick();
  const p = catalog.find(item => item.id === productId || item.sku === productId || String(item.id) === String(productId));
  if (!p) {
    console.warn('[PDP] Product not found in catalog for id:', productId);
    return;
  }

  currentPDPProduct = p;
  currentPDPColorIndex = 0;
  const sizes = Array.isArray(p.sizes) && p.sizes.length > 0 ? p.sizes : ['S', 'M', 'L', 'XL'];
  currentPDPSize = sizes.includes('L') ? 'L' : sizes[0];
  currentPDPQty = 1;

  if (!recentlyViewed.includes(p.id)) {
    recentlyViewed.unshift(p.id);
    if (recentlyViewed.length > 8) recentlyViewed.pop();
    saveLocalState();
    renderRecentlyViewed();
  }

  renderPDP(p.id);
  navigateTo('pdp');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderPDP(productId) {
  const p = currentPDPProduct || catalog.find(item => item.id === productId || String(item.id) === String(productId));
  if (!p) return;
  currentPDPProduct = p;

  const colors = Array.isArray(p.colors) && p.colors.length > 0 ? p.colors : [{ name: 'Obsidian', hex: '#141414' }];
  const activeColor = colors[currentPDPColorIndex] || colors[0];
  const sizes = Array.isArray(p.sizes) && p.sizes.length > 0 ? p.sizes : ['S', 'M', 'L', 'XL'];
  if (!sizes.includes(currentPDPSize)) currentPDPSize = sizes[0];

  const variantStock = getVariantStock(p, activeColor.name, currentPDPSize);
  const effPrice = getEffectivePrice(p);
  const hasSale = effPrice < Number(p.price);

  const bCat = document.getElementById('pdp-breadcrumb-cat');
  if (bCat) bCat.textContent = (p.category || 'ARCHIVE').toUpperCase();

  const bTitle = document.getElementById('pdp-breadcrumb-title');
  if (bTitle) bTitle.textContent = p.title || '';

  const skuEl = document.getElementById('pdp-sku');
  if (skuEl) skuEl.textContent = `SKU: ${p.sku || ''} // ${p.gsm || '3L GORE-SHELL'}`;

  const stockBadge = document.getElementById('pdp-stock-badge');
  if (stockBadge) {
    if (variantStock > 0) {
      stockBadge.textContent = `VARIANT STOCK [${activeColor.name.toUpperCase()} / ${currentPDPSize}]: ${variantStock} UNITS READY`;
      stockBadge.className = 'text-acid bg-acid/10 border border-acid/30 px-2 py-0.5';
    } else {
      stockBadge.textContent = `VARIANT [${activeColor.name.toUpperCase()} / ${currentPDPSize}] EXHAUSTED — SELECT ANOTHER SIZE`;
      stockBadge.className = 'text-red-400 bg-red-400/10 border border-red-400/30 px-2 py-0.5';
    }
  }

  const titleEl = document.getElementById('pdp-title');
  if (titleEl) titleEl.textContent = p.title || '';

  const priceEl = document.getElementById('pdp-price');
  if (priceEl) {
    priceEl.innerHTML = hasSale 
      ? `<span class="text-acid font-bold">${formatPrice(effPrice)}</span> <span class="text-concrete line-through text-base ml-2">${formatPrice(p.price)}</span>`
      : `<span>${formatPrice(p.price)}</span>`;
  }

  const descEl = document.getElementById('pdp-description');
  if (descEl) descEl.textContent = p.description || '';

  const qtyEl = document.getElementById('pdp-qty');
  if (qtyEl) qtyEl.textContent = currentPDPQty;

  const images = Array.isArray(p.images) && p.images.length > 0 ? p.images : ['https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=1000&q=80'];
  setPDPMainImage(images[0]);

  const thumbs = document.getElementById('pdp-thumbnails');
  if (thumbs) {
    thumbs.innerHTML = images.map((imgUrl, idx) => `
      <button onclick="setPDPMainImage('${imgUrl}')" class="border border-borderDark hover:border-acid overflow-hidden h-20 w-20 sm:w-full shrink-0">
        <img src="${imgUrl}" class="w-full h-full object-cover" alt="Thumbnail ${idx + 1}" />
      </button>
    `).join('');
  }

  const selColor = document.getElementById('pdp-selected-color');
  if (selColor) selColor.textContent = activeColor.name.toUpperCase();

  const colorSwatches = document.getElementById('pdp-color-swatches');
  if (colorSwatches) {
    colorSwatches.innerHTML = colors.map((c, idx) => `
      <button onclick="selectPDPColor(${idx})" class="w-9 h-9 border-2 transition-all ${idx === currentPDPColorIndex ? 'border-acid scale-110' : 'border-borderDark'}" style="background:${c.hex}" title="${c.name}"></button>
    `).join('');
  }

  const selSize = document.getElementById('pdp-selected-size');
  if (selSize) selSize.textContent = currentPDPSize;

  const sizeBtns = document.getElementById('pdp-size-buttons');
  if (sizeBtns) {
    sizeBtns.innerHTML = sizes.map(s => {
      const stock = getVariantStock(p, activeColor.name, s);
      return `
        <button onclick="selectPDPSize('${s}')" class="py-3 border text-center transition-all relative ${s === currentPDPSize ? 'bg-alabaster text-obsidian border-alabaster font-bold' : 'bg-charcoal border-borderDark text-concrete hover:border-alabaster'}">
          <span>${s}</span>
          ${stock <= 3 && stock > 0 ? '<span class="absolute top-1 right-1 w-1.5 h-1.5 bg-red-400"></span>' : ''}
        </button>
      `;
    }).join('');
  }

  const specsContent = document.getElementById('pdp-specs-content');
  if (specsContent) {
    const specsList = Array.isArray(p.specs) && p.specs.length > 0 ? p.specs : [
      `${p.gsm || '640 GSM'} Ballistic Weave Construction`,
      `${p.waterproof || '28,000 MM'} Hydrostatic Resistance`,
      `${p.seam || 'Ultrasonic Taped'} Engineered Seam Welds`,
      'Laser-cut ventilating channels with Aquaguard YKK zippers'
    ];
    specsContent.innerHTML = specsList.map(spec => `
      <div class="flex items-center space-x-2"><span class="text-acid">■</span><span>${spec}</span></div>
    `).join('');
  }

  const compLook = document.getElementById('pdp-complete-look-grid');
  if (compLook) {
    const complementary = catalog.filter(item => item.id !== p.id).slice(0, 3);
    compLook.innerHTML = complementary.map(createProductCardHTML).join('');
  }

  renderPDPReviews(p.id);

  // If 3D view is currently displayed, rebuild 3D viewer
  const v3d = document.getElementById('pdp-3d-container');
  if (v3d && !v3d.classList.contains('hidden')) {
    initPDP3DViewer();
  }
}

function setPDPMainImage(url) {
  const img = document.getElementById('pdp-main-image');
  if (img) img.src = url;
}

function handleImageZoom(e) {
  const container = e.currentTarget;
  const img = container.querySelector('.zoom-image');
  if (!img) return;
  const rect = container.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  img.style.transformOrigin = `${x}% ${y}%`;
  img.style.transform = 'scale(2.0)';
}

function resetImageZoom(e) {
  const img = e.currentTarget.querySelector('.zoom-image');
  if (img) img.style.transform = 'scale(1)';
}

function switchPDPViewMode(mode) {
  playHapticClick();
  const gal = document.getElementById('pdp-gallery-container');
  const v3d = document.getElementById('pdp-3d-container');
  const btnGal = document.getElementById('pdp-mode-gallery');
  const btn3d = document.getElementById('pdp-mode-3d');

  if (mode === '3d') {
    if (gal) gal.classList.add('hidden');
    if (v3d) v3d.classList.remove('hidden');
    if (btn3d) btn3d.className = 'px-4 py-2 font-mono text-xs uppercase bg-acid text-obsidian font-bold transition-all flex items-center space-x-2';
    if (btnGal) btnGal.className = 'px-4 py-2 font-mono text-xs uppercase bg-obsidian text-concrete border border-borderDark transition-all';
    initPDP3DViewer();
  } else {
    if (v3d) v3d.classList.add('hidden');
    if (gal) gal.classList.remove('hidden');
    if (btnGal) btnGal.className = 'px-4 py-2 font-mono text-xs uppercase bg-acid text-obsidian font-bold transition-all';
    if (btn3d) btn3d.className = 'px-4 py-2 font-mono text-xs uppercase bg-obsidian text-alabaster border border-borderDark hover:border-acid transition-all flex items-center space-x-2';
  }
}

function initPDP3DViewer() {
  const holder = document.getElementById('pdp-canvas-holder');
  if (!holder || !currentPDPProduct) return;

  if (!pdpScene) {
    pdpScene = new THREE.Scene();
    pdpCamera = new THREE.PerspectiveCamera(40, holder.clientWidth / holder.clientHeight, 0.1, 100);
    pdpCamera.position.set(0, 0.2, 4.6);

    pdpRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    pdpRenderer.setSize(holder.clientWidth, holder.clientHeight);
    pdpRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    holder.innerHTML = '';
    holder.appendChild(pdpRenderer.domElement);

    const amb = new THREE.AmbientLight(0xffffff, 0.55);
    pdpScene.add(amb);

    pdpLightKey = new THREE.DirectionalLight(0xffffff, 1.4);
    pdpLightKey.position.set(3, 5, 4);
    pdpScene.add(pdpLightKey);

    pdpLightAcid = new THREE.PointLight(0xD4FF00, 1.8, 12);
    pdpLightAcid.position.set(-3, 2, -2);
    pdpScene.add(pdpLightAcid);

    let dragging = false, px = 0, py = 0;
    holder.addEventListener('mousedown', (e) => { dragging = true; px = e.clientX; py = e.clientY; });
    window.addEventListener('mouseup', () => { dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (dragging && pdpGarmentGroup) {
        pdpGarmentGroup.rotation.y += (e.clientX - px) * 0.01;
        pdpGarmentGroup.rotation.x += (e.clientY - py) * 0.006;
        px = e.clientX;
        py = e.clientY;
      }
    });
  } else {
    if (holder.clientWidth > 0 && holder.clientHeight > 0) {
      pdpCamera.aspect = holder.clientWidth / holder.clientHeight;
      pdpCamera.updateProjectionMatrix();
      pdpRenderer.setSize(holder.clientWidth, holder.clientHeight);
    }
  }

  if (pdpGarmentGroup) {
    pdpScene.remove(pdpGarmentGroup);
  }

  const colorHex = currentPDPProduct.colors[currentPDPColorIndex]?.hex || '#141414';
  pdpGarmentGroup = createProceduralGarmentMesh(currentPDPProduct.meshType || 'jacket', colorHex, pdpWireframe);
  pdpScene.add(pdpGarmentGroup);
}

function setPDPLighting(preset) {
  playHapticClick();
  if (!pdpLightKey || !pdpLightAcid) return;
  if (preset === 'acid') {
    pdpLightAcid.intensity = 4.0;
    pdpLightKey.intensity = 0.5;
  } else if (preset === 'contrast') {
    pdpLightAcid.intensity = 0.2;
    pdpLightKey.intensity = 2.6;
  } else {
    pdpLightAcid.intensity = 1.8;
    pdpLightKey.intensity = 1.4;
  }
}

function togglePDPWireframe() {
  playHapticClick();
  pdpWireframe = !pdpWireframe;
  initPDP3DViewer();
}

function selectPDPColor(idx) {
  playHapticClick();
  currentPDPColorIndex = idx;
  if (currentPDPProduct) renderPDP(currentPDPProduct.id);
}

function selectPDPSize(s) {
  playHapticClick();
  currentPDPSize = s;
  if (currentPDPProduct) renderPDP(currentPDPProduct.id);
}

function adjustPDPQty(delta) {
  playHapticClick();
  currentPDPQty = Math.max(1, currentPDPQty + delta);
  const qtyEl = document.getElementById('pdp-qty');
  if (qtyEl) qtyEl.textContent = currentPDPQty;
}

function toggleAISizeCalculator() {
  playHapticClick();
  const box = document.getElementById('ai-size-box');
  if (box) box.classList.toggle('hidden');
}

function calculateBiometricSize() {
  playHapticClick();
  const h = parseInt(document.getElementById('ai-height')?.value) || 180;
  const w = parseInt(document.getElementById('ai-weight')?.value) || 75;
  const fit = document.getElementById('ai-fit')?.value || 'standard';

  let rec = 'M';
  const score = h * 0.4 + w * 0.8;
  if (score < 120) rec = 'XS';
  else if (score < 130) rec = 'S';
  else if (score < 142) rec = 'M';
  else if (score < 155) rec = 'L';
  else rec = 'XL';

  if (fit === 'oversized' && rec === 'M') rec = 'L';
  if (fit === 'tailored' && rec === 'L') rec = 'M';

  currentPDPSize = rec;
  if (currentPDPProduct) renderPDP(currentPDPProduct.id);

  const resEl = document.getElementById('ai-size-result');
  if (resEl) {
    resEl.classList.remove('hidden');
    resEl.innerHTML = `OPTIMAL MATCH: <strong class="text-acid">SIZE ${rec}</strong> (98.6% PROPORTIONAL CONFIDENCE FOR ${h}CM / ${w}KG)`;
  }
}

function handlePDPAddToCart() {
  if (!currentPDPProduct) return;
  const color = currentPDPProduct.colors[currentPDPColorIndex]?.name || 'Obsidian';
  addToCart(currentPDPProduct.id, currentPDPSize, color, currentPDPQty, true);
}

function handlePDPBuyNow() {
  if (!currentPDPProduct) return;
  const color = currentPDPProduct.colors[currentPDPColorIndex]?.name || 'Obsidian';
  addToCart(currentPDPProduct.id, currentPDPSize, color, currentPDPQty, false);
  proceedToCheckout();
}

function handlePDPWishlist() {
  if (currentPDPProduct) toggleWishlist(currentPDPProduct.id);
}

function bundleCompleteLook() {
  if (!currentPDPProduct) return;
  const comp = catalog.filter(item => item.id !== currentPDPProduct.id).slice(0, 2);
  addToCart(currentPDPProduct.id, currentPDPSize, currentPDPProduct.colors[0]?.name || 'Obsidian', 1, false);
  comp.forEach(item => {
    addToCart(item.id, item.sizes[Math.min(2, item.sizes.length - 1)], item.colors[0]?.name || 'Obsidian', 1, false);
  });
  updateCartUI();
  toggleDrawer('cartDrawer');
  showToast('COMPLETE 3-PIECE ARCHITECTURAL LOOK ADDED TO BAG');
}

function renderPDPReviews(prodId) {
  const list = document.getElementById('pdp-reviews-list');
  if (!list) return;
  const revs = productReviews[prodId] || [
    { name: 'S. KOWALSKI [BERLIN]', size: 'L', date: '2026-10-12', text: 'Uncompromising fabric density and seam engineering. Stands up to daily architectural commuter abuse effortlessly.' }
  ];

  list.innerHTML = revs.map(r => `
    <div class="border border-borderDark bg-charcoal p-6 space-y-2">
      <div class="flex items-center justify-between font-mono text-xs">
        <span class="text-alabaster font-bold">${r.name}</span>
        <span class="text-acid">★★★★★ // VERIFIED ACQUISITION [SIZE ${r.size}]</span>
      </div>
      <p class="text-sm text-concrete leading-relaxed">${r.text}</p>
      <div class="font-mono text-[10px] text-concrete pt-1">LOGGED: ${r.date}</div>
    </div>
  `).join('');
}

function submitProductReview(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (!currentPDPProduct) return;
  const nameInput = document.getElementById('rev-name');
  const sizeInput = document.getElementById('rev-size');
  const textInput = document.getElementById('rev-text');
  if (!nameInput || !textInput) return;

  const name = nameInput.value.trim().toUpperCase() || 'ANONYMOUS OPERATIVE';
  const size = sizeInput ? sizeInput.value : 'L';
  const text = textInput.value.trim();

  if (!productReviews[currentPDPProduct.id]) productReviews[currentPDPProduct.id] = [];
  productReviews[currentPDPProduct.id].unshift({
    name,
    size,
    date: new Date().toISOString().split('T')[0],
    text
  });

  renderPDPReviews(currentPDPProduct.id);
  if (e && e.target && e.target.reset) e.target.reset();
  showToast('FIELD REPORT LOGGED TO ARCHIVE');
}

// ----------------------------------------------------------------------------
// CART & WISHLIST ENGINE
// ----------------------------------------------------------------------------
function addToCart(productId, size = 'L', color = 'Obsidian', qty = 1, openDrawerAfter = true) {
  playHapticClick();
  const prod = catalog.find(p => p.id === productId);
  if (!prod || prod.published === false) {
    showToast('SPECIMEN UNAVAILABLE IN PUBLIC CATALOG');
    playWarningSound();
    return;
  }

  const available = getVariantStock(prod, color, size);
  const existing = cart.find(item => item.productId === productId && item.size === size && item.color === color);
  const desiredQty = (existing ? existing.qty : 0) + qty;

  if (available <= 0 || desiredQty > available) {
    showToast(`INSUFFICIENT STOCK: ONLY ${available} UNITS AVAILABLE FOR ${size} / ${color.toUpperCase()}`);
    playWarningSound();
    return;
  }

  if (existing) {
    existing.qty = desiredQty;
  } else {
    cart.push({ productId, size, color, qty });
  }

  playOrderSuccessSound();
  saveLocalState();
  updateCartUI();
  if (openDrawerAfter) toggleDrawer('cartDrawer', true);
  showToast(`ADDED TO BAG [${size} // ${color.toUpperCase()}]`);
}

function quickAddToCart(productId) {
  const p = catalog.find(item => item.id === productId);
  if (!p) return;
  const availVariant = (p.variants || []).find(v => Number(v.stock) > 0);
  const defaultSize = availVariant ? availVariant.size : (p.sizes.includes('L') ? 'L' : p.sizes[0]);
  const defaultColor = availVariant ? availVariant.color : p.colors[0].name;
  addToCart(p.id, defaultSize, defaultColor, 1, true);
}

function removeFromCart(index) {
  playHapticClick();
  cart.splice(index, 1);
  saveLocalState();
  updateCartUI();
}

function updateCartItemQty(index, delta) {
  playHapticClick();
  if (!cart[index]) return;
  const item = cart[index];
  const prod = catalog.find(p => p.id === item.productId);
  const avail = getVariantStock(prod, item.color, item.size);
  const next = item.qty + delta;

  if (next <= 0) {
    removeFromCart(index);
    return;
  }
  if (next > avail) {
    showToast(`MAX AVAILABLE UNITS REACHED (${avail})`);
    playWarningSound();
    return;
  }
  item.qty = next;
  saveLocalState();
  updateCartUI();
}

function updateCartUI() {
  const countEls = document.querySelectorAll('#nav-cart-count, #drawer-cart-count');
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  countEls.forEach(el => el.textContent = `[${totalItems}]`);

  const list = document.getElementById('cart-items-container');
  if (!list) return;

  if (cart.length === 0) {
    const isAr = getLanguage() === 'ar';
    list.innerHTML = `
      <div class="py-20 text-center font-mono space-y-4">
        <div class="text-acid text-2xl font-bold">${isAr ? 'حقيبة المقتنيات فارغة' : 'EMPTY ALLOCATION BAG'}</div>
        <p class="text-concrete text-xs max-w-xs mx-auto">${isAr ? 'لم يتم اختيار أي قطع معمارية من الأرشيف بعد.' : 'NO ARCHIVAL SPECIMENS CURRENTLY STAGED FOR CHECKOUT.'}</p>
        <button onclick="toggleDrawer('cartDrawer'); navigateTo('home')" class="px-6 py-2 border border-acid text-acid hover:bg-acid hover:text-obsidian text-xs font-bold uppercase">${isAr ? 'تصفح الكتالوج' : 'EXPLORE CATALOG'}</button>
      </div>
    `;
    const subtotalEl = document.getElementById('cart-subtotal');
    if (subtotalEl) subtotalEl.textContent = formatPrice(0);
    renderCheckoutSummary(0, 0);
    return;
  }

  let subtotal = 0;
  list.innerHTML = cart.map((item, idx) => {
    const p = catalog.find(prod => prod.id === item.productId);
    if (!p) return '';
    const unitPrice = getEffectivePrice(p);
    const lineTotal = unitPrice * item.qty;
    subtotal += lineTotal;

    return `
      <div class="border border-borderDark bg-obsidian p-4 flex gap-4 font-mono relative">
        <img src="${p.images[0]}" class="w-16 h-20 object-cover border border-borderDark shrink-0" />
        <div class="flex-grow space-y-1">
          <div class="flex justify-between items-start">
            <div>
              <div class="text-alabaster font-bold text-xs uppercase line-clamp-1">${p.title}</div>
              <div class="text-[10px] text-concrete">${p.sku}</div>
            </div>
            <button onclick="removeFromCart(${idx})" class="text-concrete hover:text-red-400 text-xs">✕</button>
          </div>

          <div class="text-[10px] text-concrete pt-1">${item.size} // ${item.color}</div>

          <div class="flex justify-between items-center pt-2">
            <div class="flex items-center border border-borderDark">
              <button onclick="updateCartItemQty(${idx}, -1)" class="px-2 py-0.5 text-concrete hover:text-alabaster">-</button>
              <span class="px-2 py-0.5 text-xs text-alabaster font-bold">${item.qty}</span>
              <button onclick="updateCartItemQty(${idx}, 1)" class="px-2 py-0.5 text-concrete hover:text-alabaster">+</button>
            </div>
            <span class="text-acid font-bold text-xs">${formatPrice(lineTotal)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('cart-subtotal').textContent = formatPrice(subtotal);

  // Free shipping meter (threshold: $350)
  const threshold = 350;
  const progress = Math.min(100, Math.round((subtotal / threshold) * 100));
  const bar = document.getElementById('free-shipping-progress');
  const txt = document.getElementById('free-shipping-text');
  if (bar) bar.style.width = `${progress}%`;
  if (txt) {
    if (subtotal >= threshold) {
      txt.textContent = 'FREE COURIER SHIPPING UNLOCKED';
      txt.classList.add('text-acid');
    } else {
      txt.textContent = `ADD ${formatPrice(threshold - subtotal)} MORE FOR COMPLIMENTARY SHIPPING`;
      txt.classList.remove('text-acid');
    }
  }

  const shippingUSD = subtotal >= threshold ? 0 : (activeDeliveryZone?.cost || 25);
  renderCheckoutSummary(subtotal, shippingUSD);
}

function toggleWishlist(productId) {
  playHapticClick();
  const idx = wishlist.indexOf(productId);
  if (idx > -1) {
    wishlist.splice(idx, 1);
    showToast('REMOVED FROM SAVED ARCHIVE');
  } else {
    wishlist.push(productId);
    showToast('SAVED TO ARCHIVE WISHLIST');
  }
  saveLocalState();
  renderWishlistUI();
  renderProductGrid();
}

function renderWishlistUI() {
  const container = document.getElementById('wishlist-items-container');
  if (!container) return;

  const countEls = document.querySelectorAll('#nav-wishlist-count, #drawer-wishlist-count, #wishlist-counter');
  countEls.forEach(el => el.textContent = `${wishlist.length}`);

  const isAr = getLanguage() === 'ar';
  if (wishlist.length === 0) {
    container.innerHTML = `<div class="py-16 text-center font-mono text-xs text-concrete">${isAr ? 'لا توجد قطع محفوظة في الأرشيف حالياً.' : 'NO SAVED SPECIMENS IN WISHLIST.'}</div>`;
    return;
  }

  container.innerHTML = wishlist.map((id) => {
    const p = catalog.find(item => item.id === id);
    if (!p) return '';
    return `
      <div class="border border-borderDark bg-obsidian p-4 flex gap-4 font-mono">
        <img src="${p.images[0]}" class="w-16 h-20 object-cover border border-borderDark shrink-0" />
        <div class="flex-grow space-y-1">
          <div class="flex justify-between items-start">
            <div class="text-alabaster font-bold text-xs uppercase line-clamp-1">${p.title}</div>
            <button onclick="toggleWishlist('${p.id}')" class="text-concrete hover:text-red-400 text-xs">✕</button>
          </div>
          <div class="text-[10px] text-acid font-bold">${formatPrice(getEffectivePrice(p))}</div>
          <button onclick="quickAddToCart('${p.id}'); toggleDrawer('wishlistDrawer')" class="mt-2 w-full py-1.5 bg-acid text-obsidian text-[10px] font-bold uppercase">${isAr ? 'نقل إلى الحقيبة' : 'MOVE TO BAG'}</button>
        </div>
      </div>
    `;
  }).join('');
}

// ----------------------------------------------------------------------------
// CHECKOUT & ATOMIC ORDER SUBMISSION
// ----------------------------------------------------------------------------
function proceedToCheckout() {
  playHapticClick();
  toggleDrawer('cartDrawer', false);
  navigateTo('checkout');
  updateCartUI();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function applyPromoCode() {
  playHapticClick();
  const input = document.getElementById('promo-input');
  const code = (input?.value || '').trim().toUpperCase();
  if (code === 'ARCHIVE15') {
    activePromoDiscount = 0.15;
    appliedPromoCode = 'ARCHIVE15';
    updateCartUI();
    showToast('PROMO CODE ARCHIVE15 APPLIED (15% REDUCTION)');
    playOrderSuccessSound();
  } else {
    activePromoDiscount = 0;
    appliedPromoCode = '';
    showToast('INVALID PROMO CODE');
    playWarningSound();
  }
}

function renderCheckoutSummary(subtotalUSD, shippingUSD) {
  const list = document.getElementById('checkout-items-list');
  if (!list) return;

  list.innerHTML = cart.map(item => {
    const p = catalog.find(prod => prod.id === item.productId);
    if (!p) return '';
    const unitPrice = getEffectivePrice(p);
    return `
      <div class="flex justify-between items-center font-mono text-xs border-b border-borderDark pb-2">
        <div>
          <div class="text-alabaster font-bold">${p.title}</div>
          <div class="text-[10px] text-concrete">QTY: ${item.qty} // SIZE: ${item.size} // ${item.color}</div>
        </div>
        <span class="text-alabaster">${formatPrice(unitPrice * item.qty)}</span>
      </div>
    `;
  }).join('');

  const discountUSD = subtotalUSD * activePromoDiscount;
  const totalUSD = Math.max(0, subtotalUSD - discountUSD + shippingUSD);

  const subEl = document.getElementById('chk-subtotal');
  const shipEl = document.getElementById('chk-shipping');
  const discEl = document.getElementById('chk-discount');
  const totEl = document.getElementById('chk-total');

  if (subEl) subEl.textContent = formatPrice(subtotalUSD);
  if (shipEl) shipEl.textContent = shippingUSD === 0 ? 'FREE' : formatPrice(shippingUSD);
  if (discEl) discEl.textContent = `-${formatPrice(discountUSD)}`;
  if (totEl) totEl.textContent = formatPrice(totalUSD);
}

function toggleStripeKeyField(method) {
  const box = document.getElementById('stripe-key-container');
  if (box) box.classList.toggle('hidden', method !== 'STRIPE');
}

async function handleCheckoutValidation(e) {
  e.preventDefault();
  playHapticClick();

  if (cart.length === 0) {
    showToast('YOUR BAG IS EMPTY');
    playWarningSound();
    return;
  }

  const name = document.getElementById('chk-name').value.trim();
  const phone = document.getElementById('chk-phone').value.trim();
  const email = document.getElementById('chk-email').value.trim();
  const address = document.getElementById('chk-address').value.trim();
  const city = document.getElementById('chk-city').value.trim();
  const zip = document.getElementById('chk-zip')?.value.trim() || '';
  const country = document.getElementById('chk-country').value;
  const notes = document.getElementById('chk-notes')?.value.trim() || '';
  const paymentMethod = document.getElementById('chk-method').value;

  // 1. Calculate & Verify Items
  let serverSubtotal = 0;
  const verifiedItems = [];

  for (const item of cart) {
    const prod = catalog.find(p => p.id === item.productId && p.published !== false);
    if (!prod) {
      showToast(`ORDER REJECTED: ITEM IS NO LONGER AVAILABLE`);
      playWarningSound();
      return;
    }
    const avail = getVariantStock(prod, item.color, item.size);
    if (avail < item.qty) {
      showToast(`STOCK LOCK FAILED: ${prod.title} ONLY HAS ${avail} REMAINING`);
      playWarningSound();
      return;
    }
    const unitPrice = getEffectivePrice(prod);
    serverSubtotal += unitPrice * item.qty;
    verifiedItems.push({
      productId: prod.id,
      sku: prod.sku,
      title: prod.title,
      image: prod.images[0],
      size: item.size,
      color: item.color,
      qty: item.qty,
      unitPrice,
      lineTotal: unitPrice * item.qty
    });
  }

  const shippingUSD = serverSubtotal >= 350 ? 0 : (activeDeliveryZone?.cost || 25);
  const discountUSD = serverSubtotal * activePromoDiscount;
  const totalUSD = Math.max(0, serverSubtotal - discountUSD + shippingUSD);

  const orderPayload = {
    customerName: name,
    customerPhone: phone,
    customerEmail: email,
    country,
    city,
    address: `${address}${zip ? ', ' + zip : ''}`,
    notes,
    paymentMethod,
    promoCode: appliedPromoCode,
    subtotal: serverSubtotal,
    shippingCost: shippingUSD,
    discountAmount: discountUSD,
    total: totalUSD,
    items: verifiedItems
  };

  // Submit to Supabase / Backend
  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'TRANSMITTING ORDER TO CENTRAL TERMINAL...';
  }

  try {
    const result = await submitCustomerOrder(orderPayload);
    playOrderSuccessSound();

    // Deduct stock locally
    verifiedItems.forEach(vi => {
      const prod = catalog.find(p => p.id === vi.productId);
      if (prod && Array.isArray(prod.variants)) {
        const variant = prod.variants.find(
          v => v.color.toLowerCase() === vi.color.toLowerCase() && v.size.toLowerCase() === vi.size.toLowerCase()
        );
        if (variant) variant.stock = Math.max(0, Number(variant.stock) - vi.qty);
        prod.stock = prod.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
      }
    });

    const stagedRecord = {
      orderId: result.orderId,
      customerName: name,
      customerPhone: phone,
      customerEmail: email,
      country,
      city,
      address,
      notes,
      items: verifiedItems,
      itemsCount: verifiedItems.reduce((a, b) => a + b.qty, 0),
      subtotalUSD: serverSubtotal,
      shippingUSD,
      discountUSD,
      totalUSD,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'Pending (Cash on Delivery)' : 'Paid',
      status: 'Confirmed',
      date: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString()
    };

    stagedOrders.unshift(stagedRecord);
    cart = [];
    activePromoDiscount = 0;
    appliedPromoCode = '';
    saveLocalState();
    updateCartUI();
    renderAllStorefrontSections();

    showToast(`ORDER ${result.orderId} CONFIRMED VIA ${result.method.toUpperCase()}`);
    inspectOrderInvoice(result.orderId);
    e.target.reset();
  } catch (err) {
    showToast(`ORDER ERROR: ${err.message}`);
    playWarningSound();
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'SUBMIT ORDER FOR ARCHIVAL DISPATCH';
    }
  }
}

// ----------------------------------------------------------------------------
// ADMIN CMS DASHBOARD & SUPABASE AUTH
// ----------------------------------------------------------------------------
function syncAdminAuthUI() {
  const gate = document.getElementById('admin-auth-gate');
  const shell = document.getElementById('admin-authenticated-shell');
  if (!gate || !shell) return;

  if (adminAuthenticated) {
    gate.classList.add('hidden');
    shell.classList.remove('hidden');
    renderAdminDashboard();
  } else {
    gate.classList.remove('hidden');
    shell.classList.add('hidden');
  }
}

async function handleAdminLogin(e) {
  e.preventDefault();
  playHapticClick();

  const email = document.getElementById('admin-login-email').value.trim();
  const password = document.getElementById('admin-login-password').value.trim();
  const errBox = document.getElementById('admin-login-error');
  errBox.classList.add('hidden');

  try {
    const authResult = await authenticateAdmin(email, password);
    adminAuthenticated = true;
    document.getElementById('sidebar-admin-email').textContent = authResult.email;
    syncAdminAuthUI();
    playOrderSuccessSound();
    showToast(`ADMIN ACCESS GRANTED [${authResult.method.toUpperCase()}]`);

    // Load live orders from Supabase upon login
    stagedOrders = await loadOrdersFromSupabase();
    renderAdminDashboard();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
    playWarningSound();
  }
}

async function handleAdminLogout() {
  playHapticClick();
  await signOutAdmin();
  adminAuthenticated = false;
  syncAdminAuthUI();
  showToast('ADMIN TERMINAL LOCKED');
}

function switchAdminTab(tabName) {
  playHapticClick();
  const tabs = ['overview', 'products', 'orders', 'customers', 'inventory', 'architecture'];
  tabs.forEach(t => {
    const panel = document.getElementById(`admin-panel-${t}`);
    const btn = document.getElementById(`adm-tab-${t}`);
    if (panel) panel.classList.toggle('hidden', t !== tabName);
    if (btn) {
      btn.className = t === tabName
        ? 'adm-nav-btn w-full text-left px-4 py-3 bg-acid text-obsidian font-bold uppercase tracking-wider flex items-center justify-between'
        : 'adm-nav-btn w-full text-left px-4 py-3 bg-obsidian text-concrete hover:text-alabaster border border-borderDark uppercase tracking-wider flex items-center justify-between';
    }
  });
  if (tabName === 'architecture') showArchitectureCode('sql');
  renderAdminDashboard();
}

function setAdminDateFilter(range) {
  playHapticClick();
  adminDateFilter = range;
  ['today', '7d', '30d', 'all'].forEach(r => {
    const btn = document.getElementById(`date-btn-${r}`);
    if (btn) {
      btn.className = r === range
        ? 'px-3 py-1.5 border border-acid bg-acid text-obsidian font-bold uppercase'
        : 'px-3 py-1.5 border border-borderDark bg-surface text-concrete hover:text-alabaster uppercase';
    }
  });
  renderAdminDashboard();
}

function getFilteredOrdersByDate() {
  const now = new Date();
  return stagedOrders.filter(o => {
    if (adminDateFilter === 'all') return true;
    const created = new Date(o.createdAt || o.date);
    const diffDays = (now - created) / (1000 * 60 * 60 * 24);
    if (adminDateFilter === 'today') return diffDays <= 1;
    if (adminDateFilter === '7d') return diffDays <= 7;
    if (adminDateFilter === '30d') return diffDays <= 30;
    return true;
  });
}

function renderAdminDashboard() {
  if (!adminAuthenticated) return;

  const filteredOrders = getFilteredOrdersByDate();
  const activeOrders = filteredOrders.filter(o => o.status !== 'Cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.totalUSD || 0), 0);
  const pendingOrders = filteredOrders.filter(o => ['New', 'Confirmed', 'Processing'].includes(o.status)).length;
  const completedOrders = filteredOrders.filter(o => ['Shipped', 'Delivered'].includes(o.status)).length;
  const pubProducts = getPublishedCatalog().length;

  let lowStockCount = 0;
  catalog.forEach(p => {
    (p.variants || []).forEach(v => {
      if (Number(v.stock) <= 5) lowStockCount++;
    });
  });

  // Sidebar badges
  const bProd = document.getElementById('adm-badge-products');
  const bOrd = document.getElementById('adm-badge-orders');
  const bLow = document.getElementById('adm-badge-lowstock');
  if (bProd) bProd.textContent = catalog.length;
  if (bOrd) bOrd.textContent = stagedOrders.length;
  if (bLow) bLow.textContent = `${lowStockCount} LOW`;

  // Overview KPIs
  const kRev = document.getElementById('ov-kpi-revenue');
  const kOrd = document.getElementById('ov-kpi-orders');
  const kPen = document.getElementById('ov-kpi-pending');
  const kCom = document.getElementById('ov-kpi-completed');
  const kPub = document.getElementById('ov-kpi-products');
  const kSkus = document.getElementById('ov-kpi-total-skus');
  const kLow = document.getElementById('ov-kpi-lowstock');

  if (kRev) kRev.textContent = formatPrice(totalRevenue);
  if (kOrd) kOrd.textContent = filteredOrders.length;
  if (kPen) kPen.textContent = pendingOrders;
  if (kCom) kCom.textContent = completedOrders;
  if (kPub) kPub.textContent = pubProducts;
  if (kSkus) kSkus.textContent = `${catalog.length} IN CLOUD/LOCAL`;
  if (kLow) kLow.textContent = lowStockCount;

  renderOverviewRecentOrders(filteredOrders);
  renderAdminProductsTable();
  renderAdminOrdersTable();
  renderAdminCustomersTable();
  renderAdminInventoryModule();
  updateSupabaseStatusBadge();
}

function renderOverviewRecentOrders(orders) {
  const tbody = document.getElementById('ov-recent-orders-tbody');
  if (!tbody) return;
  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-concrete">NO ORDERS SUBMITTED YET.</td></tr>`;
    return;
  }
  tbody.innerHTML = orders.slice(0, 5).map(o => `
    <tr class="hover:bg-obsidian/60">
      <td class="py-3 px-2 font-bold text-acid">${o.orderId}</td>
      <td class="py-3 px-2 text-alabaster">${o.customerName}</td>
      <td class="py-3 px-2 text-concrete">${o.itemsCount} UNITS</td>
      <td class="py-3 px-2 font-bold text-alabaster">${formatPrice(o.totalUSD || 0)}</td>
      <td class="py-3 px-2 text-silver">${o.paymentMethod || 'COD'}</td>
      <td class="py-3 px-2"><span class="px-2 py-0.5 bg-surface border border-borderDark text-[10px] text-acid">${o.status}</span></td>
      <td class="py-3 px-2 text-right text-concrete">${o.date}</td>
    </tr>
  `).join('');
}

function renderAdminProductsTable() {
  const tbody = document.getElementById('admin-products-tbody');
  if (!tbody) return;

  const q = (document.getElementById('adm-prod-search')?.value || '').trim().toLowerCase();
  const catFilter = document.getElementById('adm-prod-cat-filter')?.value || 'ALL';
  const statusFilter = document.getElementById('adm-prod-status-filter')?.value || 'ALL';
  const originFilter = document.getElementById('adm-prod-origin-filter')?.value || 'ALL';

  const filtered = catalog.filter(p => {
    if (q && !p.title.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
    if (catFilter !== 'ALL' && p.category !== catFilter) return false;
    if (statusFilter === 'PUBLISHED' && p.published === false) return false;
    if (statusFilter === 'UNPUBLISHED' && p.published !== false) return false;
    if (originFilter === 'MERCHANT CUSTOM' && p.originType === 'DEMO SEED') return false;
    if (originFilter === 'DEMO SEED' && p.originType !== 'DEMO SEED') return false;
    return true;
  });

  tbody.innerHTML = filtered.map(p => {
    const isPub = p.published !== false;
    return `
      <tr class="hover:bg-obsidian/60">
        <td class="py-3.5 px-4 flex items-center space-x-3">
          <img src="${(p.images && p.images[0]) || 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85'}" class="w-12 h-14 object-cover border border-borderDark shrink-0" />
          <div>
            <div class="font-bold text-alabaster">${p.title}</div>
            <div class="text-[10px] text-concrete">${p.sku} // ${(p.images || []).length} IMAGES</div>
          </div>
        </td>
        <td class="py-3.5 px-3">
          <button onclick="toggleProductPublish('${p.id}')" class="px-2.5 py-1 text-[10px] font-bold uppercase border transition-colors ${isPub ? 'bg-acid/15 border-acid text-acid' : 'bg-surface border-borderDark text-concrete'}">
            ${isPub ? '● PUBLISHED' : '○ UNPUBLISHED'}
          </button>
        </td>
        <td class="py-3.5 px-3">
          <span class="px-2 py-0.5 text-[10px] ${p.originType === 'CLOUD POSTGRES' ? 'bg-acid text-obsidian font-bold' : 'bg-surface border border-borderDark text-silver'}">${p.originType || 'CUSTOM'}</span>
        </td>
        <td class="py-3.5 px-3 text-concrete">${p.category} // ${p.gender}</td>
        <td class="py-3.5 px-3">
          <div class="font-bold text-alabaster">${formatPrice(p.price)}</div>
          ${p.salePrice ? `<div class="text-[10px] text-acid">SALE: ${formatPrice(p.salePrice)}</div>` : ''}
        </td>
        <td class="py-3.5 px-3">
          <span class="font-bold ${p.stock <= 5 ? 'text-red-400' : 'text-acid'}">${p.stock} UNITS</span>
          <div class="text-[10px] text-concrete">${(p.variants || []).length} VARIANTS</div>
        </td>
        <td class="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
          <button onclick="openProductEditorModal('${p.id}')" class="px-2.5 py-1 border border-borderDark hover:border-acid text-alabaster hover:text-acid">EDIT</button>
          <button onclick="adminDeleteProduct('${p.id}')" class="px-2.5 py-1 border border-borderDark hover:border-red-500 text-concrete hover:text-red-400">DELETE</button>
        </td>
      </tr>
    `;
  }).join('');
}

function toggleProductPublish(productId) {
  playHapticClick();
  const p = catalog.find(item => String(item.id) === String(productId) || item.sku === productId);
  if (!p) return;
  p.published = p.published === false;
  saveLocalState();
  saveProductToSupabase(p).catch(console.warn);
  renderAdminDashboard();
  renderAllStorefrontSections();
  showToast(`${p.sku} ${p.published ? 'PUBLISHED TO STOREFRONT' : 'UNPUBLISHED'}`);
}

function openProductEditorModal(productId = null) {
  playHapticClick();
  const modal = document.getElementById('productEditorModal');
  if (!modal) return;

  const titleEl = document.getElementById('editor-modal-title') || document.getElementById('prod-editor-heading');
  const p = productId ? catalog.find(item => String(item.id) === String(productId) || item.sku === productId) : null;

  if (titleEl) {
    titleEl.textContent = p ? `[EDIT SPECIMEN // ${p.sku}]` : '[CREATE NEW ARCHIVAL SPECIMEN]';
  }

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };
  const setChecked = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.checked = Boolean(val);
  };

  setVal('edit-prod-id', p ? p.id : '');
  setVal('edit-prod-title', p ? p.title : '');
  setVal('edit-prod-sku', p ? p.sku : 'AE-026-');
  setVal('edit-prod-price', p ? p.price : 450);
  setVal('edit-prod-sale', p && p.salePrice ? p.salePrice : '');
  setVal('edit-prod-cat', p ? p.category : 'Jackets');
  setVal('edit-prod-gender', p ? p.gender : 'Unisex');
  setVal('edit-prod-gsm', p ? (p.gsm || '500 GSM RIPSTOP') : '500 GSM RIPSTOP');
  setVal('edit-prod-water', p ? (p.waterproof || '20,000 MM') : '20,000 MM');
  setVal('edit-prod-seam', p ? (p.seam || 'ULTRASONIC TAPED') : 'ULTRASONIC TAPED');
  setChecked('edit-prod-published', p ? p.published !== false : true);
  setChecked('edit-prod-new', p ? Boolean(p.isNew) : true);
  setChecked('edit-prod-best', p ? Boolean(p.isBestSeller) : false);
  setVal('edit-prod-desc', p ? (p.description || '') : '');
  setVal('edit-prod-specs', p && Array.isArray(p.specs) ? p.specs.join('\n') : '');

  setVal('edit-prod-sizes', p && Array.isArray(p.sizes) ? p.sizes.join(', ') : 'S, M, L, XL');
  setVal('edit-prod-colors', p && Array.isArray(p.colors)
    ? p.colors.map(c => `${c.name}:${c.hex}`).join(', ')
    : 'Obsidian:#121212, Concrete:#8C8C8C');

  editorImagesDraft = p && Array.isArray(p.images) && p.images.length
    ? [...p.images]
    : ['https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85'];
  editorVariantsDraft = p && Array.isArray(p.variants) && p.variants.length
    ? JSON.parse(JSON.stringify(p.variants))
    : [];

  renderEditorImagesPreview();
  if (!editorVariantsDraft.length) rebuildVariantMatrixFromInputs();
  else renderEditorVariantsMatrix();

  openModal('productEditorModal');
}

async function handleAdminImageFilesUpload(e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;
  showToast(`UPLOADING ${files.length} IMAGE(S) TO SUPABASE STORAGE...`);

  for (const file of files) {
    try {
      const { url } = await uploadImageToStorage(file);
      editorImagesDraft.push(url);
    } catch (err) {
      console.warn('Image upload error:', err);
    }
  }

  renderEditorImagesPreview();
  showToast('IMAGES STAGED IN SPECIMEN DRAFT');
}

function addExternalImageToEditor() {
  const input = document.getElementById('edit-prod-image-url-input');
  const url = input.value.trim();
  if (!url) return;
  editorImagesDraft.push(url);
  input.value = '';
  renderEditorImagesPreview();
}

function removeEditorImage(idx) {
  if (editorImagesDraft.length <= 1) {
    showToast('AT LEAST 1 IMAGE IS REQUIRED');
    return;
  }
  editorImagesDraft.splice(idx, 1);
  renderEditorImagesPreview();
}

function renderEditorImagesPreview() {
  const box = document.getElementById('editor-images-preview-list');
  if (!box) return;
  box.innerHTML = editorImagesDraft.map((img, idx) => `
    <div class="border ${idx === 0 ? 'border-acid' : 'border-borderDark'} bg-charcoal p-2 space-y-2 relative">
      <img src="${img}" class="w-full h-28 object-cover" />
      <div class="flex items-center justify-between text-[10px]">
        <span class="${idx === 0 ? 'text-acid font-bold' : 'text-concrete'}">${idx === 0 ? '★ PRIMARY' : `IMG #${idx + 1}`}</span>
        <button type="button" onclick="removeEditorImage(${idx})" class="px-1.5 py-0.5 bg-obsidian border border-borderDark text-red-400">✕</button>
      </div>
    </div>
  `).join('');
}

function parseEditorSizesAndColors() {
  const sizes = document.getElementById('edit-prod-sizes').value.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
  const colors = document.getElementById('edit-prod-colors').value.split(',').map(item => {
    const [name, hex] = item.split(':').map(x => x?.trim());
    return name ? { name, hex: hex || '#141414' } : null;
  }).filter(Boolean);
  return {
    sizes: sizes.length ? sizes : ['S', 'M', 'L'],
    colors: colors.length ? colors : [{ name: 'Obsidian', hex: '#141414' }]
  };
}

function rebuildVariantMatrixFromInputs() {
  const { sizes, colors } = parseEditorSizesAndColors();
  const next = [];
  colors.forEach(c => {
    sizes.forEach(s => {
      const existing = editorVariantsDraft.find(v => v.color.toLowerCase() === c.name.toLowerCase() && v.size.toLowerCase() === s.toLowerCase());
      next.push({
        id: `${c.name}-${s}`.replace(/\s+/g, '-').toLowerCase(),
        color: c.name,
        colorHex: c.hex,
        size: s,
        stock: existing ? Number(existing.stock) : 6
      });
    });
  });
  editorVariantsDraft = next;
  renderEditorVariantsMatrix();
}

function renderEditorVariantsMatrix() {
  const container = document.getElementById('editor-variants-matrix');
  if (!container) return;
  container.innerHTML = editorVariantsDraft.map((v, idx) => `
    <div class="bg-charcoal border border-borderDark p-2 flex items-center justify-between gap-2">
      <div class="truncate">
        <span class="inline-block w-2.5 h-2.5 border border-borderDark mr-1" style="background:${v.colorHex || '#141414'}"></span>
        <span class="text-alabaster font-bold">${v.size}</span>
        <div class="text-[10px] text-concrete truncate">${v.color}</div>
      </div>
      <input type="number" min="0" value="${v.stock}" onchange="updateEditorVariantStock(${idx}, this.value)" class="w-16 bg-obsidian border border-borderDark p-1 text-acid text-right font-bold" />
    </div>
  `).join('');
}

function updateEditorVariantStock(idx, val) {
  if (editorVariantsDraft && editorVariantsDraft[idx]) {
    editorVariantsDraft[idx].stock = Math.max(0, parseInt(val, 10) || 0);
  }
}

async function saveProductFromEditor(e) {
  e.preventDefault();
  playHapticClick();

  const id = document.getElementById('edit-prod-id').value;
  const title = document.getElementById('edit-prod-title').value.trim().toUpperCase();
  const sku = document.getElementById('edit-prod-sku').value.trim().toUpperCase();
  const price = Number(document.getElementById('edit-prod-price').value);
  const saleRaw = document.getElementById('edit-prod-sale').value;
  const salePrice = saleRaw ? Number(saleRaw) : null;
  const category = document.getElementById('edit-prod-cat').value;
  const gender = document.getElementById('edit-prod-gender').value;
  const gsm = document.getElementById('edit-prod-gsm').value.trim().toUpperCase();
  const waterproof = document.getElementById('edit-prod-water').value.trim().toUpperCase();
  const seam = document.getElementById('edit-prod-seam').value.trim().toUpperCase();
  const published = document.getElementById('edit-prod-published').checked;
  const isNew = document.getElementById('edit-prod-new').checked;
  const isBestSeller = document.getElementById('edit-prod-best').checked;
  const description = document.getElementById('edit-prod-desc').value.trim();
  const specs = document.getElementById('edit-prod-specs').value.split('\n').map(s => s.trim()).filter(Boolean);

  const { sizes, colors } = parseEditorSizesAndColors();
  const meshMap = { Jackets: 'jacket', Hoodies: 'hoodie', 'T-Shirts': 'tshirt', Pants: 'pants', Sneakers: 'sneaker', Accessories: 'bag' };
  const totalStock = editorVariantsDraft.reduce((sum, v) => sum + Number(v.stock || 0), 0);

  const productData = {
    id: id || 'prod-cust-' + Date.now(),
    sku,
    title,
    price,
    salePrice,
    category,
    gender,
    gsm,
    waterproof,
    seam,
    published,
    isNew,
    isBestSeller,
    sizes,
    colors,
    variants: editorVariantsDraft,
    stock: totalStock,
    images: editorImagesDraft,
    description,
    specs: specs.length ? specs : [`Fabric: ${gsm}`, `Seam: ${seam}`],
    meshType: meshMap[category] || 'jacket',
    originType: isSupabaseConnected() ? 'CLOUD POSTGRES' : 'MERCHANT CUSTOM'
  };

  const btn = e.target.querySelector('button[type="submit"]');
  const defaultText = 'SAVE SPECIMEN TO CENTRAL DATABASE →';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'SAVING TO CENTRAL DATABASE...';
  }

  // 1. Immediately persist to local catalog so merchant never loses data & storefront updates instantly
  const existingIdx = catalog.findIndex(p => p.id === productData.id || p.sku === productData.sku);
  if (existingIdx !== -1) catalog[existingIdx] = productData;
  else catalog.unshift(productData);

  saveLocalState();
  renderAdminDashboard();
  renderAllStorefrontSections();

  try {
    const res = await saveProductToSupabase(productData);
    if (res?.productId && res.productId !== productData.id) {
      productData.id = res.productId;
      saveLocalState();
      renderAdminDashboard();
      renderAllStorefrontSections();
    }

    closeModal('productEditorModal');
    playOrderSuccessSound();
    showToast(`SPECIMEN ${sku} SYNCHRONIZED`);
  } catch (err) {
    closeModal('productEditorModal');
    playWarningSound();
    console.warn('[Supabase Sync Error]:', err);
    if (err.message && err.message.includes('row-level security')) {
      showToast('SAVED LOCALLY // RUN SQL 004 IN SUPABASE TO ENABLE CLUSTER SYNC');
    } else {
      showToast(`SAVED LOCALLY (SUPABASE SYNC: ${err.message})`);
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = defaultText;
    }
  }
}

async function adminDeleteProduct(id) {
  if (!confirm('CONFIRM ARCHIVAL REMOVAL: Delete this product from database?')) return;
  playHapticClick();

  catalog = catalog.filter(p => String(p.id) !== String(id) && p.sku !== id);
  saveLocalState();
  renderAdminDashboard();
  renderAllStorefrontSections();
  showToast('SPECIMEN REMOVED');

  try {
    await deleteProductFromSupabase(id);
  } catch (err) {
    console.warn('[Supabase Delete Warning]:', err);
  }
}

async function resetDemoCatalog() {
  playHapticClick();
  catalog = DEMO_SEED_PRODUCTS.map(normalizeProduct);
  saveLocalState();
  renderAdminDashboard();
  renderAllStorefrontSections();
  showToast('DEMO CATALOG RESTORED & SEEDED');

  if (isSupabaseConnected()) {
    try {
      showToast('SYNCING DEMO CATALOG TO SUPABASE...');
      for (const p of catalog) {
        await saveProductToSupabase(p).catch(console.warn);
      }
      showToast('SUPABASE DEMO CATALOG SYNCED');
    } catch (e) {
      console.warn('Sync demo catalog error:', e);
    }
  }
}

function clearRecentlyViewed() {
  recentlyViewed = [];
  saveLocalState();
  renderRecentlyViewed();
  showToast('RECENTLY VIEWED HISTORY CLEARED');
}

function submitDropRSVP() {
  const el = document.getElementById('drop-rsvp-email');
  const email = (el?.value || '').trim();
  if (!email || !email.includes('@')) {
    showToast('ENTER A VALID OPERATIVE EMAIL ADDRESS');
    return;
  }
  if (el) el.value = '';
  showToast('DROP 009 ENCRYPTED ACCESS KEY RESERVED');
}

function handleNewsletterSubmit(e) {
  if (e && e.preventDefault) e.preventDefault();
  const el = document.getElementById('newsletter-email');
  if (el) el.value = '';
  showToast('REGISTERED FOR ARCHIVE TRANSMISSIONS');
}

function handleFittingPhotoUpload(e) {
  const file = e?.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    const img = document.getElementById('fitting-uploaded-photo');
    if (img) {
      img.src = evt.target.result;
      img.classList.remove('hidden');
    }
    showToast('CUSTOMER REFERENCE PHOTO ALIGNED BEHIND 3D MESH');
  };
  reader.readAsDataURL(file);
}

function applyFittingRoomSelection() {
  const prodId = document.getElementById('fit-garment-select')?.value || 'prod-1';
  closeModal('fittingRoomModal');
  openProductPDP(prodId);
}

// ----------------------------------------------------------------------------
// ORDERS MANAGEMENT
// ----------------------------------------------------------------------------
function renderAdminOrdersTable() {
  const tbody = document.getElementById('admin-orders-tbody');
  if (!tbody) return;

  const q = (document.getElementById('adm-order-search')?.value || '').trim().toLowerCase();
  const statusFilter = document.getElementById('adm-order-status-filter')?.value || 'ALL';
  const payFilter = document.getElementById('adm-order-payment-filter')?.value || 'ALL';

  const filtered = stagedOrders.filter(o => {
    const matchQ = !q || (o.orderId || '').toLowerCase().includes(q) || (o.customerName || '').toLowerCase().includes(q) || (o.customerPhone || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'ALL' || o.status === statusFilter;
    const matchPay = payFilter === 'ALL' || (o.paymentMethod || 'COD') === payFilter;
    return matchQ && matchStatus && matchPay;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-10 text-center text-concrete">NO MATCHING ORDERS FOUND.</td></tr>`;
    return;
  }

  const statuses = ['New', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  tbody.innerHTML = filtered.map(o => `
    <tr class="hover:bg-obsidian/60">
      <td class="py-3.5 px-4">
        <div class="font-bold text-acid">${o.orderId}</div>
        <div class="text-[10px] text-concrete">${o.date}</div>
      </td>
      <td class="py-3.5 px-3">
        <div class="font-bold text-alabaster">${o.customerName}</div>
        <div class="text-[10px] text-concrete">${o.customerPhone || 'N/A'} // ${o.customerEmail}</div>
      </td>
      <td class="py-3.5 px-3 text-concrete max-w-xs truncate">${o.address || o.city || 'N/A'}</td>
      <td class="py-3.5 px-3">
        <span class="text-alabaster font-bold">${o.itemsCount} UNITS</span>
      </td>
      <td class="py-3.5 px-3 font-bold text-acid">${formatPrice(o.totalUSD || 0)}</td>
      <td class="py-3.5 px-3">
        <div class="text-alabaster">${o.paymentMethod || 'COD'}</div>
        <div class="text-[10px] text-concrete">${o.paymentStatus || 'Pending'}</div>
      </td>
      <td class="py-3.5 px-3">
        <select onchange="updateAdminOrderStatus('${o.orderId}', this.value)" class="bg-obsidian border border-borderDark px-2.5 py-1.5 text-alabaster font-mono text-xs focus:border-acid">
          ${statuses.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </td>
      <td class="py-3.5 px-4 text-right">
        <button onclick="inspectOrderInvoice('${o.orderId}')" class="px-3 py-1.5 bg-alabaster text-obsidian hover:bg-acid font-bold uppercase text-[10px]">INVOICE</button>
      </td>
    </tr>
  `).join('');
}

async function updateAdminOrderStatus(orderId, newStatus) {
  playHapticClick();
  const order = stagedOrders.find(o => o.orderId === orderId);
  if (!order) return;

  const prev = order.status;
  order.status = newStatus;
  if (newStatus === 'Delivered' && order.paymentMethod === 'COD') {
    order.paymentStatus = 'Paid (COD Collected)';
  }

  saveLocalState();
  await setOrderStatusInSupabase(orderId, newStatus);
  renderAdminDashboard();
  playOrderSuccessSound();
  showToast(`ORDER ${orderId}: ${prev.toUpperCase()} → ${newStatus.toUpperCase()}`);
}

function inspectOrderInvoice(orderId) {
  playHapticClick();
  const o = stagedOrders.find(item => item.orderId === orderId);
  if (!o) return;

  const body = document.getElementById('invoice-modal-body');
  if (!body) return;

  body.innerHTML = `
    <div class="flex flex-col sm:flex-row justify-between gap-4 border-b border-borderDark pb-6">
      <div>
        <div class="font-display font-extrabold text-2xl uppercase">AETHER // STUDIO [ARCHIVE 04]</div>
        <div class="text-concrete text-[11px]">CENTRAL LOGISTICS DISPATCH TERMINAL</div>
      </div>
      <div class="text-left sm:text-right">
        <div class="text-acid font-bold text-lg">INVOICE #${o.orderId}</div>
        <div class="text-concrete">DATE: ${o.date}</div>
        <div class="text-alabaster uppercase">STATUS: ${o.status}</div>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <div class="bg-obsidian border border-borderDark p-4 space-y-1">
        <div class="text-acid text-[10px] uppercase">CLIENT RECIPIENT</div>
        <div class="font-bold text-alabaster text-sm">${o.customerName}</div>
        <div class="text-concrete">PHONE: ${o.customerPhone || 'N/A'}</div>
        <div class="text-concrete">EMAIL: ${o.customerEmail}</div>
      </div>
      <div class="bg-obsidian border border-borderDark p-4 space-y-1">
        <div class="text-acid text-[10px] uppercase">DISPATCH DESTINATION</div>
        <div class="text-alabaster">${o.address}</div>
        <div class="text-concrete">${o.city}, ${o.country}</div>
        ${o.notes ? `<div class="text-silver text-[10px] pt-1">NOTES: ${o.notes}</div>` : ''}
      </div>
    </div>

    <table class="w-full text-left border-collapse font-mono text-xs">
      <thead>
        <tr class="border-b border-borderDark text-concrete text-[10px]">
          <th class="py-2">SPECIMEN / SKU</th>
          <th class="py-2">VARIANT</th>
          <th class="py-2">QTY</th>
          <th class="py-2">UNIT PRICE</th>
          <th class="py-2 text-right">LINE TOTAL</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-borderDark/40">
        ${(o.items || []).map(i => `
          <tr>
            <td class="py-3 font-bold text-alabaster">${i.title || i.product_title || i.sku}</td>
            <td class="py-3 text-concrete">${i.color || i.color_name} / ${i.size}</td>
            <td class="py-3">${i.qty || i.quantity}</td>
            <td class="py-3">${formatPrice(i.unitPrice || i.unit_price)}</td>
            <td class="py-3 text-right font-bold text-acid">${formatPrice(i.lineTotal || i.line_total)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="border-t border-borderDark pt-4 flex justify-between items-center font-mono">
      <div class="text-concrete text-xs">PAYMENT: <span class="text-alabaster font-bold">${o.paymentMethod}</span> (${o.paymentStatus})</div>
      <div class="text-right">
        <div class="text-concrete text-xs">TOTAL ALLOCATION SETTLEMENT</div>
        <div class="text-2xl font-bold text-acid">${formatPrice(o.totalUSD)}</div>
      </div>
    </div>
  `;

  openModal('invoiceModal');
}

function renderAdminCustomersTable() {
  const tbody = document.getElementById('admin-customers-tbody');
  if (!tbody) return;

  const customersMap = {};
  stagedOrders.forEach(o => {
    const key = o.customerPhone || o.customerEmail;
    if (!customersMap[key]) {
      customersMap[key] = {
        name: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone || 'N/A',
        orders: 0,
        spend: 0,
        lastDate: o.date
      };
    }
    customersMap[key].orders++;
    customersMap[key].spend += Number(o.totalUSD || 0);
  });

  const list = Object.values(customersMap);
  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-concrete">NO REGISTERED CLIENTS YET.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(c => `
    <tr class="hover:bg-obsidian/60">
      <td class="py-3 px-4 font-bold text-alabaster">${c.name}</td>
      <td class="py-3 px-3 text-concrete">${c.email}</td>
      <td class="py-3 px-3 text-silver">${c.phone}</td>
      <td class="py-3 px-3 font-bold text-acid">${c.orders} ORDERS</td>
      <td class="py-3 px-4 text-right font-bold text-alabaster">${formatPrice(c.spend)}</td>
    </tr>
  `).join('');
}

function renderAdminInventoryModule() {
  const tbody = document.getElementById('admin-inventory-tbody');
  if (!tbody) return;

  const rows = [];
  catalog.forEach(p => {
    (p.variants || []).forEach((v, vIdx) => {
      rows.push({
        productId: p.id,
        sku: p.sku,
        title: p.title,
        color: v.color,
        colorHex: v.colorHex,
        size: v.size,
        stock: v.stock,
        variantIdx: vIdx
      });
    });
  });

  tbody.innerHTML = rows.map(r => `
    <tr class="hover:bg-obsidian/60">
      <td class="py-2.5 px-4 font-bold text-acid">${r.sku}</td>
      <td class="py-2.5 px-3 text-alabaster">${r.title}</td>
      <td class="py-2.5 px-3 text-concrete">${r.size}</td>
      <td class="py-2.5 px-3 flex items-center space-x-2">
        <span class="w-2.5 h-2.5 inline-block border border-borderDark" style="background:${r.colorHex}"></span>
        <span class="text-silver">${r.color}</span>
      </td>
      <td class="py-2.5 px-3">
        <span class="font-bold ${r.stock <= 4 ? 'text-red-400' : 'text-acid'}">${r.stock}</span>
      </td>
      <td class="py-2.5 px-4 text-right space-x-1">
        <button onclick="updateVariantStockDirect('${r.productId}', ${r.variantIdx}, ${r.stock - 1})" class="px-2 py-0.5 border border-borderDark hover:border-acid">-</button>
        <button onclick="updateVariantStockDirect('${r.productId}', ${r.variantIdx}, ${r.stock + 1})" class="px-2 py-0.5 border border-borderDark hover:border-acid">+</button>
      </td>
    </tr>
  `).join('');
}

function updateVariantStockDirect(productId, variantIdx, newVal) {
  playHapticClick();
  const prod = catalog.find(p => p.id === productId);
  if (!prod || !prod.variants[variantIdx]) return;
  prod.variants[variantIdx].stock = Math.max(0, newVal);
  prod.stock = prod.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
  saveLocalState();
  saveProductToSupabase(prod).catch(console.warn);
  renderAdminDashboard();
  renderAllStorefrontSections();
}

// ----------------------------------------------------------------------------
// NAVIGATION & MODAL CONTROLLERS
// ----------------------------------------------------------------------------
function navigateTo(view) {
  playHapticClick();
  const views = ['home', 'pdp', 'checkout', 'admin'];
  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.toggle('hidden', v !== view);
  });
  if (view === 'admin') syncAdminAuthUI();
}

function scrollToSection(id) {
  playHapticClick();
  navigateTo('home');
  setTimeout(() => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, 50);
}

function toggleMobileMenu() {
  const m = document.getElementById('mobile-menu');
  if (m) m.classList.toggle('hidden');
}

function toggleDrawer(id, forceOpen = false) {
  playHapticClick();
  const el = document.getElementById(id);
  if (!el) return;
  if (forceOpen) el.classList.remove('hidden');
  else el.classList.toggle('hidden');
}

function openModal(id) {
  playHapticClick();
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  if (id === 'fittingRoomModal') setTimeout(initFittingRoom3D, 60);
  if (id === 'searchModal') setTimeout(() => document.getElementById('smart-search-input')?.focus(), 60);
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

function openQuickView(prodId) {
  playHapticClick();
  const p = catalog.find(item => item.id === prodId || item.sku === prodId || String(item.id) === String(prodId));
  if (!p) return;
  const box = document.getElementById('quick-view-content');
  if (!box) return;

  const effPrice = getEffectivePrice(p);
  const hasSale = effPrice < Number(p.price);

  box.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2">
      <img src="${p.images[0]}" class="w-full h-96 object-cover" alt="${p.title}" />
      <div class="p-6 flex flex-col justify-between font-mono text-xs space-y-4">
        <div class="space-y-2">
          <div class="flex justify-between text-concrete">
            <span>${p.sku}</span>
            <button onclick="closeModal('quickViewModal')" class="hover:text-acid">CLOSE [✕]</button>
          </div>
          <h3 class="font-display font-bold text-2xl uppercase text-alabaster">${p.title}</h3>
          <div class="text-lg text-acid font-bold">
            ${hasSale ? `${formatPrice(effPrice)} <span class="text-concrete line-through text-xs ml-2">${formatPrice(p.price)}</span>` : formatPrice(p.price)}
          </div>
          <p class="font-sans text-concrete text-sm leading-relaxed">${p.description}</p>
        </div>
        <div class="space-y-2">
          <button onclick="closeModal('quickViewModal'); quickAddToCart('${p.id}')" class="w-full py-3.5 bg-alabaster text-obsidian hover:bg-acid font-bold uppercase">QUICK ADD TO BAG</button>
          <button onclick="closeModal('quickViewModal'); openProductPDP('${p.id}')" class="w-full py-3 border border-borderDark hover:border-alabaster text-alabaster uppercase">OPEN FULL 360° DOSSIER →</button>
        </div>
      </div>
    </div>
  `;
  openModal('quickViewModal');
}

function renderRecentlyViewed() {
  const box = document.getElementById('recently-viewed-grid');
  if (!box) return;
  const list = recentlyViewed.map(id => catalog.find(p => p.id === id)).filter(Boolean);
  if (!list.length) {
    document.getElementById('recently-viewed-section')?.classList.add('hidden');
    return;
  }
  document.getElementById('recently-viewed-section')?.classList.remove('hidden');
  box.innerHTML = list.map(createProductCardHTML).join('');
}

function changeCurrency(curr) {
  playHapticClick();
  currentCurrency = curr;
  saveLocalState();
  renderAllStorefrontSections();
  updateCartUI();
  if (adminAuthenticated) renderAdminDashboard();
  showToast(`CURRENCY SWITCHED TO ${curr}`);
}

function executeSmartSearch(query) {
  const q = query.trim().toLowerCase();
  const grid = document.getElementById('search-results-grid');
  if (!grid) return;

  const matches = catalog.filter(p => p.title.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  if (!matches.length) {
    grid.innerHTML = `<div class="col-span-full py-8 text-center text-concrete font-mono text-xs">NO SPECIMENS FOUND MATCHING "${query.toUpperCase()}".</div>`;
    return;
  }
  grid.innerHTML = matches.map(createProductCardHTML).join('');
}

function copyArchitectureCode() {
  playHapticClick();
  const text = document.getElementById('arch-code-viewer')?.textContent || '';
  navigator.clipboard.writeText(text);
  showToast('CODE COPIED TO CLIPBOARD');
}

function showArchitectureCode(key) {
  const titles = {
    sql: '/supabase/migrations/001_schema.sql',
    nextjs: '/src/js/dataService.js & /src/js/supabaseClient.js',
    env: '.env.local & Deployment Guide'
  };
  const titleEl = document.getElementById('arch-code-title');
  const viewerEl = document.getElementById('arch-code-viewer');
  if (titleEl) titleEl.textContent = titles[key] || titles.sql;
  if (viewerEl) {
    if (key === 'env') {
      viewerEl.textContent = `VITE_SUPABASE_URL=https://your-ref.supabase.co\nVITE_SUPABASE_ANON_KEY=eyJhbGciOi...`;
    } else {
      viewerEl.textContent = `-- Run /supabase/migrations/001_schema.sql in Supabase SQL Editor\n-- Run /supabase/migrations/002_seed.sql to populate all 8 products`;
    }
  }
}

// ----------------------------------------------------------------------------
// SUPABASE MODAL ACTIONS
// ----------------------------------------------------------------------------
function saveSupabaseCredentials(e) {
  e.preventDefault();
  playHapticClick();

  const url = document.getElementById('cfg-sb-url').value.trim();
  const key = document.getElementById('cfg-sb-key').value.trim();
  if (!url || !key) {
    showToast('ENTER BOTH SUPABASE URL & KEY');
    return;
  }

  try {
    saveSupabaseConfig(url, key);
    closeModal('supabaseConfigModal');
    showToast('CONNECTING TO SUPABASE CLOUD...');
    playOrderSuccessSound();

    // Reload products from live cloud
    loadProducts().then(({ products, source }) => {
      catalog = products;
      renderAllStorefrontSections();
      if (adminAuthenticated) renderAdminDashboard();
      showToast(`SYNCHRONIZED WITH ${source.toUpperCase()}`);
    });
  } catch (err) {
    showToast(err.message);
    playWarningSound();
  }
}

function disconnectSupabaseCredentials() {
  playHapticClick();
  clearSupabaseConfig();
  closeModal('supabaseConfigModal');
  showToast('DISCONNECTED FROM SUPABASE (RUNNING IN LOCAL MODE)');
  renderAllStorefrontSections();
  if (adminAuthenticated) renderAdminDashboard();
}

// ----------------------------------------------------------------------------
// EXPOSE FUNCTIONS ON WINDOW FOR INLINE HTML COMPATIBILITY
// ----------------------------------------------------------------------------
window.navigateTo = navigateTo;
window.scrollToSection = scrollToSection;
window.toggleMobileMenu = toggleMobileMenu;
window.toggleDrawer = toggleDrawer;
window.openModal = openModal;
window.closeModal = closeModal;
window.openProductPDP = openProductPDP;
window.renderPDP = renderPDP;
window.setPDPMainImage = setPDPMainImage;
window.handleImageZoom = handleImageZoom;
window.resetImageZoom = resetImageZoom;
window.switchPDPViewMode = switchPDPViewMode;
window.initPDP3DViewer = initPDP3DViewer;
window.setPDPLighting = setPDPLighting;
window.togglePDPWireframe = togglePDPWireframe;
window.selectPDPColor = selectPDPColor;
window.selectPDPSize = selectPDPSize;
window.adjustPDPQty = adjustPDPQty;
window.toggleAISizeCalculator = toggleAISizeCalculator;
window.calculateBiometricSize = calculateBiometricSize;
window.handlePDPAddToCart = handlePDPAddToCart;
window.handlePDPBuyNow = handlePDPBuyNow;
window.handlePDPWishlist = handlePDPWishlist;
window.bundleCompleteLook = bundleCompleteLook;
window.submitProductReview = submitProductReview;
window.addToCart = addToCart;
window.quickAddToCart = quickAddToCart;
window.removeFromCart = removeFromCart;
window.updateCartItemQty = updateCartItemQty;
window.toggleWishlist = toggleWishlist;
window.proceedToCheckout = proceedToCheckout;
window.applyPromoCode = applyPromoCode;
window.handleCheckoutValidation = handleCheckoutValidation;
window.toggleStripeKeyField = toggleStripeKeyField;
window.handleAdminLogin = handleAdminLogin;
window.handleAdminLogout = handleAdminLogout;
window.switchAdminTab = switchAdminTab;
window.setAdminDateFilter = setAdminDateFilter;
window.toggleProductPublish = toggleProductPublish;
window.openProductEditorModal = openProductEditorModal;
window.handleAdminImageFilesUpload = handleAdminImageFilesUpload;
window.addExternalImageToEditor = addExternalImageToEditor;
window.removeEditorImage = removeEditorImage;
window.rebuildVariantMatrixFromInputs = rebuildVariantMatrixFromInputs;
window.saveProductFromEditor = saveProductFromEditor;
window.adminDeleteProduct = adminDeleteProduct;
window.updateAdminOrderStatus = updateAdminOrderStatus;
window.inspectOrderInvoice = inspectOrderInvoice;
window.updateVariantStockDirect = updateVariantStockDirect;
window.showArchitectureCode = showArchitectureCode;
window.copyArchitectureCode = copyArchitectureCode;
window.saveSupabaseCredentials = saveSupabaseCredentials;
window.disconnectSupabaseCredentials = disconnectSupabaseCredentials;
window.changeCurrency = changeCurrency;
window.filterCatalog = filterCatalog;
window.filterAndScroll = filterAndScroll;
window.selectShowcaseProduct = selectShowcaseProduct;
window.selectShowcaseColor = selectShowcaseColor;
window.selectShowcaseSize = selectShowcaseSize;
window.addShowcaseProductToCart = addShowcaseProductToCart;
window.openCurrentShowcasePDP = openCurrentShowcasePDP;
window.toggleShowcaseWireframe = toggleShowcaseWireframe;
window.toggleShowcaseAutoRotate = toggleShowcaseAutoRotate;
window.zoomShowcase = zoomShowcase;
window.setHeroShaderMode = setHeroShaderMode;
window.updateFittingAvatar = updateFittingAvatar;
window.updateFittingGarment = updateFittingGarment;
window.toggleFitHeatmap = toggleFitHeatmap;
window.executeSmartSearch = executeSmartSearch;
window.openQuickView = openQuickView;
window.toggleLanguage = handleToggleLanguage;
window.setLanguage = setLanguage;
window.getLanguage = getLanguage;
window.t = t;
window.resetDemoCatalog = resetDemoCatalog;
window.renderAdminDashboard = renderAdminDashboard;
window.renderAdminProductsTable = renderAdminProductsTable;
window.renderAdminOrdersTable = renderAdminOrdersTable;
window.renderAdminCustomersTable = renderAdminCustomersTable;
window.renderAdminInventoryModule = renderAdminInventoryModule;
window.updateEditorVariantStock = updateEditorVariantStock;
window.clearRecentlyViewed = clearRecentlyViewed;
window.submitDropRSVP = submitDropRSVP;
window.handleNewsletterSubmit = handleNewsletterSubmit;
window.applyFittingRoomSelection = applyFittingRoomSelection;
window.handleFittingPhotoUpload = handleFittingPhotoUpload;
window.showToast = showToast;

function handleToggleLanguage() {
  playHapticClick();
  const nextLang = toggleLangCore();
  const isAr = nextLang === 'ar';
  showToast(isAr ? 'تم تحويل لغة المتجر إلى العربية' : 'INTERFACE SWITCHED TO ENGLISH');
  renderAllStorefrontSections();
  updateShowcaseDetailsUI();
  updateCartUI();
  renderWishlistUI();
  if (currentPDPProduct) {
    renderPDP(currentPDPProduct.id);
  }
}

// ----------------------------------------------------------------------------
// BOOTSTRAP INITIALIZATION
// ----------------------------------------------------------------------------
async function bootstrap() {
  console.log('[AETHER] Bootstrapping Full-Stack Architecture...');

  // Initialize Supabase from Env / LocalStorage
  initSupabaseClient();

  // Initialize Language & Translations
  applyLanguageToDOM();

  // Populate config modal inputs if stored
  const { url: storedUrl, key: storedKey } = getStoredCredentials();
  const inputUrl = document.getElementById('cfg-sb-url');
  const inputKey = document.getElementById('cfg-sb-key');
  if (inputUrl && storedUrl) inputUrl.value = storedUrl;
  if (inputKey && storedKey) inputKey.value = storedKey;

  // Restore Admin Session
  const activeSession = getActiveAdminSession();
  if (activeSession) {
    adminAuthenticated = true;
    const emailEl = document.getElementById('sidebar-admin-email');
    if (emailEl) emailEl.textContent = activeSession.email;
  }

  // Restore Wishlist & Cart from Local Storage
  try {
    const savedCart = localStorage.getItem('aether_cart_v5');
    if (savedCart) cart = JSON.parse(savedCart);
    const savedWish = localStorage.getItem('aether_wishlist_v5');
    if (savedWish) wishlist = JSON.parse(savedWish);
    const savedRecent = localStorage.getItem('aether_recent_v5');
    if (savedRecent) recentlyViewed = JSON.parse(savedRecent);
    const savedCurrency = localStorage.getItem('aether_currency_pref');
    if (savedCurrency && currencyRates[savedCurrency]) currentCurrency = savedCurrency;
  } catch {}

  // Fetch Delivery Zones
  deliveryZones = await loadDeliveryZones();

  // Load Products (Supabase Postgres or Fallback Seed)
  const { products, source } = await loadProducts();
  catalog = products;

  // Load Orders (for admin)
  stagedOrders = await loadOrdersFromSupabase();

  // Render UI
  renderAllStorefrontSections();
  updateCartUI();
  renderWishlistUI();

  // Setup Realtime Orders Listener
  if (isSupabaseConnected()) {
    subscribeToRealtimeOrders((newOrder) => {
      playOrderSuccessSound();
      showToast(`NEW CLOUD ORDER RECEIVED: ${newOrder.order_number}`);
      loadOrdersFromSupabase().then(freshOrders => {
        stagedOrders = freshOrders;
        if (adminAuthenticated) renderAdminDashboard();
      });
    });
  }

  // Initialize 3D WebGL Canvases
  initHero3D();
  initShowcase3D();
  animateWebGL();

  // Window resize handler
  window.addEventListener('resize', () => {
    const hc = document.getElementById('hero-canvas-container');
    if (hc && heroRenderer && heroCamera) {
      heroCamera.aspect = hc.clientWidth / hc.clientHeight;
      heroCamera.updateProjectionMatrix();
      heroRenderer.setSize(hc.clientWidth, hc.clientHeight);
    }
    const sc = document.getElementById('showcase-canvas-container');
    if (sc && showcaseRenderer && showcaseCamera) {
      showcaseCamera.aspect = sc.clientWidth / sc.clientHeight;
      showcaseCamera.updateProjectionMatrix();
      showcaseRenderer.setSize(sc.clientWidth, sc.clientHeight);
    }
  });

  // Custom Cursor
  const cursor = document.getElementById('custom-cursor');
  if (cursor && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('mousemove', (e) => {
      cursor.style.transform = `translate3d(${e.clientX - 10}px, ${e.clientY - 10}px, 0)`;
    });
  }

  // Smart Animated Header (Hide on scroll down, Reveal on scroll up with fluid animation)
  const header = document.getElementById('main-header');
  let lastScrollY = window.scrollY;

  window.addEventListener('scroll', () => {
    if (!header) return;
    const currentScrollY = window.scrollY;

    // Apply dark glassmorphic styling when scrolled down
    if (currentScrollY > 20) {
      header.classList.add('bg-obsidian/95', 'backdrop-blur-md', 'border-borderDark/80', 'shadow-2xl');
      header.classList.remove('border-transparent');
    } else {
      header.classList.remove('border-borderDark/80', 'shadow-2xl');
      header.classList.add('border-transparent');
    }

    // Scroll Down -> Hide smoothly
    if (currentScrollY > lastScrollY && currentScrollY > 100) {
      header.style.transform = 'translateY(-100%)';
    } 
    // Scroll Up -> Reveal smoothly
    else if (currentScrollY < lastScrollY) {
      header.style.transform = 'translateY(0)';
    }

    lastScrollY = currentScrollY;
  }, { passive: true });

  console.log(`[AETHER] Online. Catalog: ${catalog.length} specimens [${source.toUpperCase()}]. Orders: ${stagedOrders.length}.`);
}

// Start on DOMContentLoaded or Load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
