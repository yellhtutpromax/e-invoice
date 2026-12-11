// const TOAST_CONTENT = {
//   success: { title: 'Changes saved', message: 'Your data has been saved successfully.' },
//   error:   { title: 'Something went wrong', message: 'Request failed. Please try again.' },
//   warning: { title: 'Heads up', message: 'This action cannot be undone.' },
//   info:    { title: 'New update available', message: 'Refresh to get the latest version.' },
//   neutral: { title: 'Reminder', message: 'Your session will expire in 5 minutes.' },
// };
// const ICONS = {
//   success: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//                 <circle cx="12" cy="12" r="9"/>
//                 <path d="M9 12l2 2 4-4"/>
//               </svg>`,
//   error:   `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//   <circle cx="12" cy="12" r="9"/>
//   <path d="M10 10l4 4"/>
//   <path d="M14 10l-4 4"/>
// </svg>`,
//   warning: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//   <path d="M12 3l9 16H3z"/>
//   <path d="M12 9v4"/>
//   <path d="M12 17h.01"/>
// </svg>`,
//   info:    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//   <circle cx="12" cy="12" r="9"/>
//   <path d="M12 8h.01"/>
//   <path d="M11 12h1v4h1"/>
// </svg>`,
//   neutral: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//   <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
//   <path d="M10 21a2 2 0 0 0 4 0"/>
// </svg>`,
// };
// let currentPos = 'br';
//
// function setPos(pos='br') {
//   currentPos = pos;
//   const container = document.getElementById('toast-container');
//   container.className = 'pos-' + pos;
//   document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
//   event.currentTarget.classList.add('active');
// }
//
// function showToast({
//                      type = 'info',
//                      title = 'Toast Title',
//                      message = 'This is a toast message.',
//                      position = 'br',
//                      duration = 5000,
//                    }) {
//   const container = document.getElementById('toast-container');
//
//   // Set position
//   container.className = 'pos-' + position;
//
//   const icon = ICONS[type] || '';
//
//   const toast = document.createElement('div');
//   toast.className = 'toast ' + type;
//
//   toast.innerHTML = `
//       ${icon}
//       <div class="toast-body">
//         <div class="toast-title">${title}</div>
//         <div class="toast-msg">${message}</div>
//       </div>
//       <button class="toast-close">X</button>
//       <div class="toast-progress"></div>
//     `;
//
//   const timer = setTimeout(() => dismiss(toast), duration);
//
//   toast.querySelector('.toast-close').addEventListener('click', () => {
//     clearTimeout(timer);
//     dismiss(toast);
//   });
//
//   container.appendChild(toast);
// }
//
// function dismiss(toast) {
//   toast.classList.add('leaving');
//   toast.addEventListener('animationend', () => toast.remove(), { once: true });
// }
//
//
