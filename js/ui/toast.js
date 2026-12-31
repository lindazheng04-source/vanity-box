// Minimalist Toast Feedback

export function showToast(message, duration = 2600) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  region.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, duration);
}
