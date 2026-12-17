'use strict';

const CONTACT_KEY = 'pintura-clara-contact-v1';
const PROJECTS_KEY = 'pintura-clara-projects-v1';
const SERVICES_KEY = 'pintura-clara-services-v1';
const HERO_IMAGE_KEY = 'pintura-clara-hero-image-v1';
const ADMIN_KEY = 'pintura-clara-admin-v1';
const MAX_IMAGE_SIZE = 600 * 1024;
const MAX_IMAGE_DIMENSION = 1600;

const defaultContact = {
  brand: 'Clear Painting',
  email: 'temastian.jal@gamail.com',
  phone: '+1 (555) 010-2020',
  area: 'Your city and nearby areas',
  instagram: '',
};

const defaultHeroImage = 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=1400&q=85';

const defaultProjects = [
  {
    id: 'project-sala-luminosa',
    title: 'A light-filled living room',
    category: 'Residential interior',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'project-hogar-natural',
    title: 'Calm in every corner',
    category: 'Walls and finishes',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'project-exterior-claro',
    title: 'A warm welcome',
    category: 'Residential exterior',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
  },
];

const defaultServices = [
  {
    id: 'service-residential-painting',
    icon: '⌂',
    category: 'AT HOME',
    title: 'Residential painting',
    description: 'Interiors, exteriors, and spaces ready for a fresh start. We prepare and protect everything before painting.',
  },
  {
    id: 'service-commercial-painting',
    icon: '▤',
    category: 'AT YOUR BUSINESS',
    title: 'Commercial painting',
    description: 'Refresh your shop or office with thoughtful planning that keeps your business running.',
  },
  {
    id: 'service-color-finishes',
    icon: '◉',
    category: 'THE FINISHING TOUCH',
    title: 'Color and finishes',
    description: 'We help you choose colors, textures, and details that feel like you and work with your space.',
  },
];

function readStoredValue(key, fallback) {
  try {
    const storedValue = localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveStoredValue(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function safeImageSource(source) {
  if (typeof source !== 'string') {
    return '';
  }

  if (/^data:image\/(?:jpeg|png|webp);base64,/i.test(source)) {
    return source;
  }

  try {
    const url = new URL(source);
    return url.protocol === 'https:' ? url.href : '';
  } catch (error) {
    return '';
  }
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.addEventListener('load', () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    }, { once: true });
    image.addEventListener('error', () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the image.'));
    }, { once: true });
    image.src = objectUrl;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Could not compress the image.'));
      }
    }, type, quality);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result), { once: true });
    reader.addEventListener('error', () => reject(new Error('Could not prepare the image.')), { once: true });
    reader.readAsDataURL(blob);
  });
}

async function compressImage(file) {
  const image = await loadImageFile(file);
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  let width = Math.max(1, Math.round(image.naturalWidth * scale));
  let height = Math.max(1, Math.round(image.naturalHeight * scale));
  let outputType = 'image/webp';
  const canvas = document.createElement('canvas');

  function drawImage() {
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not prepare the image canvas.');
    }
    if (outputType === 'image/jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
  }

  async function encode(quality) {
    let blob = await canvasToBlob(canvas, outputType, quality);
    if (blob.type !== outputType) {
      outputType = 'image/jpeg';
      drawImage();
      blob = await canvasToBlob(canvas, outputType, quality);
    }
    return blob;
  }

  drawImage();
  while (true) {
    for (const quality of [0.82, 0.7, 0.58]) {
      const blob = await encode(quality);
      if (blob.size <= MAX_IMAGE_SIZE) {
        return blobToDataUrl(blob);
      }
    }

    if (Math.max(width, height) <= 320) {
      throw new Error('Could not reduce the image to the allowed size.');
    }
    width = Math.max(1, Math.round(width * 0.8));
    height = Math.max(1, Math.round(height * 0.8));
    drawImage();
  }
}

let contact = { ...defaultContact, ...readStoredValue(CONTACT_KEY, {}) };
let projects = readStoredValue(PROJECTS_KEY, defaultProjects);
if (!Array.isArray(projects)) {
  projects = defaultProjects;
}
let services = readStoredValue(SERVICES_KEY, defaultServices);
if (!Array.isArray(services)) {
  services = defaultServices;
}
let heroImage = safeImageSource(readStoredValue(HERO_IMAGE_KEY, defaultHeroImage)) || defaultHeroImage;

const contactForm = document.getElementById('contact-form');
const projectList = document.getElementById('project-list');
const serviceList = document.getElementById('service-list');
const adminDialog = document.getElementById('admin-dialog');
const loginPanel = document.getElementById('admin-login');
const editorPanel = document.getElementById('admin-editor');
const adminAccessForm = document.getElementById('admin-access-form');
const adminUserInput = document.getElementById('admin-user');
const adminPasswordInput = document.getElementById('admin-password');
const adminPasswordConfirm = document.getElementById('admin-password-confirm');
const adminPasswordConfirmLabel = document.getElementById('admin-password-confirm-label');
let adminCredentials = readStoredValue(ADMIN_KEY, null);
let isAdminLoggedIn = false;

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('is-error', isError);
}

function renderContact() {
  document.querySelectorAll('[data-brand]').forEach((element) => {
    element.textContent = contact.brand;
  });
  document.title = `${contact.brand} | Color that transforms your space`;

  document.getElementById('contact-email').textContent = contact.email;
  document.getElementById('contact-email-link').href = `mailto:${contact.email}`;
  document.getElementById('contact-phone').textContent = contact.phone;
  const phoneNumber = contact.phone.replace(/[^\d+]/g, '');
  document.getElementById('contact-phone-link').href = `tel:${phoneNumber}`;
  document.getElementById('contact-area').textContent = contact.area;

  const instagramLink = document.getElementById('contact-instagram-link');
  try {
    const instagramUrl = new URL(contact.instagram);
    if (instagramUrl.protocol === 'https:') {
      instagramLink.href = instagramUrl.href;
      instagramLink.hidden = false;
    } else {
      instagramLink.hidden = true;
    }
  } catch (error) {
    instagramLink.hidden = true;
  }
}

function renderHeroImage() {
  const image = safeImageSource(heroImage) || defaultHeroImage;
  document.getElementById('hero-image').src = image;
  document.getElementById('hero-image-preview').src = image;
}

function renderProjects() {
  projectList.innerHTML = projects.map((project) => {
    const image = safeImageSource(project.image);
    const title = escapeHtml(project.title || 'Painting project');
    const category = escapeHtml(project.category || 'Project');
    const imageMarkup = image
      ? `<img src="${escapeHtml(image)}" alt="${title} — ${category}" loading="lazy" decoding="async">`
      : '';

    return `<article class="project-card">
      <div class="project-image">${imageMarkup}</div>
      <span class="project-category">${category}</span>
      <h3>${title}</h3>
    </article>`;
  }).join('');
}

function renderServices() {
  if (services.length === 0) {
    serviceList.innerHTML = '<p class="services-empty">Contact us to learn about our services.</p>';
    return;
  }

  serviceList.innerHTML = services.map((service, index) => {
    const icon = escapeHtml(service.icon || '✦');
    const category = escapeHtml(service.category || 'SERVICE');
    const title = escapeHtml(service.title || 'Painting service');
    const description = escapeHtml(service.description || 'Contact us to learn more about this service.');
    const serviceNumber = String(index + 1).padStart(2, '0');
    const accentClass = index % 2 === 1 ? ' service-card-accent' : '';

    return `<article class="service-card${accentClass}">
      <span class="service-icon" aria-hidden="true">${icon}</span>
      <p class="card-index">${serviceNumber} / ${category}</p>
      <h3>${title}</h3>
      <p>${description}</p>
      <a href="#contacto" class="arrow-link" aria-label="Ask about ${title}">↗</a>
    </article>`;
  }).join('');
}

function fillSettingsForm() {
  const form = document.getElementById('contact-settings-form');
  form.elements.brand.value = contact.brand;
  form.elements.email.value = contact.email;
  form.elements.phone.value = contact.phone;
  form.elements.area.value = contact.area;
  form.elements.instagram.value = contact.instagram;
}

function renderManageProjects() {
  const manageProjects = document.getElementById('manage-projects');
  if (projects.length === 0) {
    manageProjects.innerHTML = '<p class="manage-projects-empty">There are no photos in the gallery yet.</p>';
    return;
  }

  manageProjects.innerHTML = projects.map((project) => {
    const image = safeImageSource(project.image);
    const title = escapeHtml(project.title || 'Project');
    const category = escapeHtml(project.category || 'Project');
    const imagePreview = image
      ? `<img class="manage-project-thumb" src="${escapeHtml(image)}" alt="" loading="lazy">`
      : '<div class="manage-project-thumb manage-project-thumb-empty" aria-hidden="true">No photo</div>';

    return `<article class="manage-project-row">
      ${imagePreview}
      <div class="manage-project-info"><span>${title}</span><small>${category}</small></div>
      <div class="manage-project-actions">
        <label class="replace-project">Replace photo<input type="file" accept="image/jpeg,image/png,image/webp" data-replace-project="${escapeHtml(project.id)}" aria-label="Replace photo for ${title}"></label>
        <button class="remove-project" type="button" data-remove-project="${escapeHtml(project.id)}">Remove</button>
      </div>
    </article>`;
  }).join('');
}

function renderManageServices() {
  const manageServices = document.getElementById('manage-services');
  if (services.length === 0) {
    manageServices.innerHTML = '<p class="manage-projects-empty">There are no services yet.</p>';
    return;
  }

  manageServices.innerHTML = services.map((service) => {
    const icon = escapeHtml(service.icon || '✦');
    const title = escapeHtml(service.title || 'Painting service');
    const category = escapeHtml(service.category || 'Service');

    return `<article class="manage-service-row">
      <span class="manage-service-icon" aria-hidden="true">${icon}</span>
      <div class="manage-project-info"><span>${title}</span><small>${category}</small></div>
      <button class="remove-project" type="button" data-remove-service="${escapeHtml(service.id)}">Remove</button>
    </article>`;
  }).join('');
}

function setLoginMode() {
  const isFirstSetup = !adminCredentials;
  document.getElementById('login-explainer').textContent = isFirstSetup
    ? 'Create the local account you will use to edit this website in this browser.'
    : 'Log in to edit this website in your browser.';
  document.getElementById('admin-access-submit').innerHTML = isFirstSetup
    ? 'Create local account <span aria-hidden="true">↗</span>'
    : 'Log in to dashboard <span aria-hidden="true">↗</span>';
  adminPasswordConfirm.hidden = !isFirstSetup;
  adminPasswordConfirm.required = isFirstSetup;
  adminPasswordConfirmLabel.hidden = !isFirstSetup;
  adminPasswordInput.autocomplete = isFirstSetup ? 'new-password' : 'current-password';
  setStatus(document.getElementById('login-status'), '');
}

async function hashPassword(password) {
  const encodedPassword = new TextEncoder().encode(password);
  const digest = await window.crypto.subtle.digest('SHA-256', encodedPassword);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function showAdminEditor() {
  isAdminLoggedIn = true;
  loginPanel.hidden = true;
  editorPanel.hidden = false;
  fillSettingsForm();
  document.getElementById('new-admin-user').value = adminCredentials.username;
  renderHeroImage();
  renderManageServices();
  renderManageProjects();
}

document.getElementById('current-year').textContent = new Date().getFullYear();
renderContact();
renderHeroImage();
renderProjects();
renderServices();

contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(contactForm);
  const visitorName = String(formData.get('name')).trim();
  const visitorEmail = String(formData.get('email')).trim();
  const visitorPhone = String(formData.get('phone')).trim() || 'Not provided';
  const visitorMessage = String(formData.get('message')).trim();
  const subject = `Inquiry for ${contact.brand}: ${visitorName}`;
  const body = [
    `Name: ${visitorName}`,
    `Email: ${visitorEmail}`,
    `Phone: ${visitorPhone}`,
    '',
    'Project:',
    visitorMessage,
  ].join('\n');
  const mailto = `mailto:${encodeURIComponent(contact.email).replace(/%40/gi, '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  document.getElementById('form-status').textContent = 'Your message is ready. Send it from your email app to complete your inquiry.';
  window.location.href = mailto;
});

document.getElementById('open-admin').addEventListener('click', () => {
  adminCredentials = readStoredValue(ADMIN_KEY, null);
  setLoginMode();
  loginPanel.hidden = false;
  editorPanel.hidden = true;
  adminDialog.showModal();
  adminUserInput.focus();
});

document.getElementById('close-admin').addEventListener('click', () => adminDialog.close());
adminDialog.addEventListener('click', (event) => {
  if (event.target === adminDialog) {
    adminDialog.close();
  }
});

adminAccessForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const username = adminUserInput.value.trim();
  const password = adminPasswordInput.value;
  const status = document.getElementById('login-status');

  if (!window.crypto || !window.crypto.subtle) {
    setStatus(status, 'This browser cannot create a local account. Use the website over HTTPS or localhost.', true);
    return;
  }

  try {
    const passwordHash = await hashPassword(password);
    if (!adminCredentials) {
      if (password !== adminPasswordConfirm.value) {
        setStatus(status, 'The passwords do not match.', true);
        return;
      }

      const newCredentials = { username, passwordHash };
      if (!saveStoredValue(ADMIN_KEY, newCredentials)) {
        setStatus(status, 'Could not save the local account in this browser.', true);
        return;
      }
      adminCredentials = newCredentials;
      showAdminEditor();
      return;
    }

    if (username !== adminCredentials.username || passwordHash !== adminCredentials.passwordHash) {
      setStatus(status, 'Incorrect username or password.', true);
      return;
    }

    showAdminEditor();
  } catch (error) {
    setStatus(status, 'Could not verify the account in this browser.', true);
  }
});

document.getElementById('admin-logout').addEventListener('click', () => {
  isAdminLoggedIn = false;
  adminAccessForm.reset();
  document.getElementById('credentials-form').reset();
  loginPanel.hidden = false;
  editorPanel.hidden = true;
  setLoginMode();
});

document.getElementById('credentials-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!isAdminLoggedIn) {
    return;
  }

  const form = event.currentTarget;
  const formData = new FormData(form);
  const currentPassword = String(formData.get('currentPassword'));
  const username = String(formData.get('username')).trim();
  const newPassword = String(formData.get('newPassword'));
  const passwordConfirm = String(formData.get('passwordConfirm'));
  const status = document.getElementById('credentials-status');

  if (!window.crypto || !window.crypto.subtle) {
    setStatus(status, 'This browser cannot update the local account. Use the website over HTTPS or localhost.', true);
    return;
  }

  try {
    if (await hashPassword(currentPassword) !== adminCredentials.passwordHash) {
      setStatus(status, 'The current password is incorrect.', true);
      return;
    }
    if (!username) {
      setStatus(status, 'Enter a username.', true);
      return;
    }
    if (newPassword !== passwordConfirm) {
      setStatus(status, 'The new passwords do not match.', true);
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setStatus(status, 'The new password must be at least 6 characters.', true);
      return;
    }

    const updatedCredentials = {
      username,
      passwordHash: newPassword ? await hashPassword(newPassword) : adminCredentials.passwordHash,
    };
    if (!saveStoredValue(ADMIN_KEY, updatedCredentials)) {
      setStatus(status, 'Could not save the login details in this browser.', true);
      return;
    }

    adminCredentials = updatedCredentials;
    form.reset();
    document.getElementById('new-admin-user').value = adminCredentials.username;
    setStatus(status, 'Login details updated in this browser.');
  } catch (error) {
    setStatus(status, 'Could not update the local account.', true);
  }
});

document.getElementById('contact-settings-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!isAdminLoggedIn) {
    return;
  }

  const formData = new FormData(event.currentTarget);
  const instagram = String(formData.get('instagram')).trim();
  if (instagram) {
    try {
      if (new URL(instagram).protocol !== 'https:') {
        throw new Error('Instagram URL must use HTTPS.');
      }
    } catch (error) {
      setStatus(document.getElementById('settings-status'), 'The Instagram link must be a valid HTTPS URL.', true);
      return;
    }
  }

  const updatedContact = {
    brand: String(formData.get('brand')).trim(),
    email: String(formData.get('email')).trim(),
    phone: String(formData.get('phone')).trim(),
    area: String(formData.get('area')).trim(),
    instagram,
  };

  if (!saveStoredValue(CONTACT_KEY, updatedContact)) {
    setStatus(document.getElementById('settings-status'), 'Could not save changes in this browser.', true);
    return;
  }

  contact = updatedContact;
  renderContact();
  setStatus(document.getElementById('settings-status'), 'Information saved in this browser.');
});

document.getElementById('service-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!isAdminLoggedIn) {
    return;
  }

  const form = event.currentTarget;
  const formData = new FormData(form);
  const title = String(formData.get('title')).trim();
  const category = String(formData.get('category')).trim();
  const description = String(formData.get('description')).trim();
  const status = document.getElementById('service-status');
  if (!title || !category || !description) {
    setStatus(status, 'Complete all service fields before adding it.', true);
    return;
  }

  const newService = {
    id: `service-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    icon: '✦',
    category,
    title,
    description,
  };
  const updatedServices = [...services, newService];
  if (!saveStoredValue(SERVICES_KEY, updatedServices)) {
    setStatus(status, 'Could not save this service in the browser.', true);
    return;
  }

  services = updatedServices;
  renderServices();
  renderManageServices();
  form.reset();
  setStatus(status, 'Service added and saved in this browser.');
});

document.getElementById('manage-services').addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-service]');
  if (!removeButton || !isAdminLoggedIn) {
    return;
  }

  const service = services.find((item) => item.id === removeButton.dataset.removeService);
  if (!service || !window.confirm(`Remove “${service.title}” from the services?`)) {
    return;
  }

  const updatedServices = services.filter((item) => item.id !== service.id);
  if (!saveStoredValue(SERVICES_KEY, updatedServices)) {
    setStatus(document.getElementById('service-status'), 'Could not save changes.', true);
    return;
  }

  services = updatedServices;
  renderServices();
  renderManageServices();
  setStatus(document.getElementById('service-status'), 'Service removed from the website.');
});

document.getElementById('project-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!isAdminLoggedIn) {
    return;
  }

  const form = event.currentTarget;
  const formData = new FormData(form);
  const file = formData.get('image');
  const status = document.getElementById('project-status');

  if (!(file instanceof File) || file.size === 0) {
    setStatus(status, 'Select a photo to add the project.', true);
    return;
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    setStatus(status, 'Choose a JPG, PNG, or WebP image.', true);
    return;
  }
  setStatus(status, 'Compressing photo…');
  try {
    const compressedImage = await compressImage(file);
    const newProject = {
      id: `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: String(formData.get('title')).trim(),
      category: String(formData.get('category')).trim(),
      image: compressedImage,
    };
    const updatedProjects = [...projects, newProject];

    if (!saveStoredValue(PROJECTS_KEY, updatedProjects)) {
      setStatus(status, 'There is not enough browser storage. Remove a photo and try again.', true);
      return;
    }

    projects = updatedProjects;
    renderProjects();
    renderManageProjects();
    form.reset();
    setStatus(status, 'Project added and saved in this browser.');
  } catch (error) {
    setStatus(status, 'Could not compress the photo. Try another image.', true);
  }
});

document.getElementById('manage-projects').addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-project]');
  if (!removeButton || !isAdminLoggedIn) {
    return;
  }

  const project = projects.find((item) => item.id === removeButton.dataset.removeProject);
  if (!project || !window.confirm(`Remove “${project.title}” from the gallery?`)) {
    return;
  }

  const updatedProjects = projects.filter((item) => item.id !== project.id);
  if (!saveStoredValue(PROJECTS_KEY, updatedProjects)) {
    setStatus(document.getElementById('project-status'), 'Could not save changes.', true);
    return;
  }

  projects = updatedProjects;
  renderProjects();
  renderManageProjects();
  setStatus(document.getElementById('project-status'), 'Project removed from the gallery.');
});

document.getElementById('manage-projects').addEventListener('change', async (event) => {
  const fileInput = event.target.closest('[data-replace-project]');
  if (!fileInput || !isAdminLoggedIn) {
    return;
  }

  const file = fileInput.files[0];
  const projectId = fileInput.dataset.replaceProject;
  if (!file) {
    return;
  }
  fileInput.value = '';

  const status = document.getElementById('project-status');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    setStatus(status, 'Choose a JPG, PNG, or WebP image.', true);
    return;
  }
  setStatus(status, 'Compressing photo…');
  try {
    const compressedImage = await compressImage(file);
    if (!projects.some((project) => project.id === projectId)) {
      setStatus(status, 'This project is no longer in the gallery.', true);
      return;
    }

    const updatedProjects = projects.map((project) => project.id === projectId
      ? { ...project, image: compressedImage }
      : project);
    if (!saveStoredValue(PROJECTS_KEY, updatedProjects)) {
      setStatus(status, 'There is not enough browser storage to save this photo.', true);
      return;
    }

    projects = updatedProjects;
    renderProjects();
    renderManageProjects();
    setStatus(status, 'Photo updated and saved in this browser.');
  } catch (error) {
    setStatus(status, 'Could not compress the photo. Try another image.', true);
  }
});

document.getElementById('hero-image-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!isAdminLoggedIn) {
    return;
  }

  const form = event.currentTarget;
  const file = new FormData(form).get('image');
  const status = document.getElementById('hero-image-status');
  if (!(file instanceof File) || file.size === 0) {
    setStatus(status, 'Choose a photo for the main page image.', true);
    return;
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    setStatus(status, 'Choose a JPG, PNG, or WebP image.', true);
    return;
  }

  setStatus(status, 'Compressing photo…');
  try {
    const compressedImage = await compressImage(file);
    if (!saveStoredValue(HERO_IMAGE_KEY, compressedImage)) {
      setStatus(status, 'There is not enough browser storage to save this photo.', true);
      return;
    }

    heroImage = compressedImage;
    renderHeroImage();
    form.reset();
    setStatus(status, 'Main page image updated and saved in this browser.');
  } catch (error) {
    setStatus(status, 'Could not compress the photo. Try another image.', true);
  }
});
