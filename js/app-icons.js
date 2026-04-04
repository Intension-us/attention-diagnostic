// === APP ICONS — app-icons.js ===
// SVG icon registry for Mac desktop emulator.
// Exposes window.AppIcons with get(name) and getAsDataURL(name).

'use strict';

(function() {
  // Each icon: 32x32 SVG, rounded rect bg in brand color, white symbol
  const ICONS = {
    mail: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#1B73E8"/>
      <rect x="6" y="10" width="20" height="14" rx="2" fill="none" stroke="white" stroke-width="1.5"/>
      <polyline points="6,11 16,18 26,11" fill="none" stroke="white" stroke-width="1.5"/>
    </svg>`,

    slack: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#4A154B"/>
      <g fill="white">
        <rect x="10" y="7" width="3.5" height="3.5" rx="1.75"/>
        <rect x="10" y="12" width="3.5" height="8" rx="1.75"/>
        <rect x="7" y="12" width="3.5" height="3.5" rx="1.75" opacity="0.6"/>
        <rect x="18.5" y="16.5" width="3.5" height="3.5" rx="1.75"/>
        <rect x="18.5" y="12" width="3.5" height="8" rx="1.75" transform="rotate(180 20.25 16)"/>
        <rect x="21.5" y="16.5" width="3.5" height="3.5" rx="1.75" opacity="0.6"/>
        <rect x="7" y="18.5" width="8" height="3.5" rx="1.75"/>
        <rect x="7" y="21.5" width="3.5" height="3.5" rx="1.75" opacity="0.6"/>
        <rect x="17" y="7" width="8" height="3.5" rx="1.75"/>
        <rect x="21" y="7" width="3.5" height="3.5" rx="1.75" opacity="0.6"/>
      </g>
    </svg>`,

    calendar: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#EA4335"/>
      <rect x="6" y="9" width="20" height="16" rx="2" fill="none" stroke="white" stroke-width="1.5"/>
      <line x1="6" y1="14" x2="26" y2="14" stroke="white" stroke-width="1.5"/>
      <line x1="11" y1="7" x2="11" y2="12" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="21" y1="7" x2="21" y2="12" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      <text x="16" y="23" font-family="Arial" font-size="7" font-weight="700" fill="white" text-anchor="middle">4</text>
    </svg>`,

    docs: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#4285F4"/>
      <rect x="9" y="6" width="14" height="18" rx="1.5" fill="white"/>
      <rect x="12" y="10" width="8" height="1.5" rx="0.75" fill="#4285F4"/>
      <rect x="12" y="13" width="8" height="1.5" rx="0.75" fill="#4285F4"/>
      <rect x="12" y="16" width="5" height="1.5" rx="0.75" fill="#4285F4"/>
    </svg>`,

    messages: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#34C759"/>
      <path d="M6 10 Q6 7 9 7 H23 Q26 7 26 10 V19 Q26 22 23 22 H18 L13 26 V22 H9 Q6 22 6 19 Z" fill="white"/>
    </svg>`,

    instagram: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <defs>
        <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#F58529"/>
          <stop offset="50%" stop-color="#DD2A7B"/>
          <stop offset="100%" stop-color="#8134AF"/>
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="7" fill="url(#ig-grad)"/>
      <rect x="8" y="8" width="16" height="16" rx="4" fill="none" stroke="white" stroke-width="1.5"/>
      <circle cx="16" cy="16" r="4" fill="none" stroke="white" stroke-width="1.5"/>
      <circle cx="21" cy="11" r="1" fill="white"/>
    </svg>`,

    tiktok: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#010101"/>
      <path d="M21 8 C21 11 23 13 26 13 V16 C23.5 16 21.5 15 20 14 V21 C20 24.3 17.3 27 14 27 C10.7 27 8 24.3 8 21 C8 17.7 10.7 15 14 15 V18 C12.3 18 11 19.3 11 21 C11 22.7 12.3 24 14 24 C15.7 24 17 22.7 17 21 V8 H21Z" fill="white"/>
    </svg>`,

    youtube: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#FF0000"/>
      <rect x="5" y="10" width="22" height="14" rx="3" fill="white"/>
      <polygon points="13,13 13,21 21,17" fill="#FF0000"/>
    </svg>`,

    spotify: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#1DB954"/>
      <circle cx="16" cy="16" r="9" fill="black"/>
      <path d="M10 13 Q16 11 22 13" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M11 16.5 Q16 14.5 21 16.5" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M12 20 Q16 18 20 20" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`,

    snapchat: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#FFFC00"/>
      <path d="M16 6 C11 6 8 9 8 13 V18 L6 19 L7 20 L8 20 C9 22 11 23 13 23.5 L13 24 C13 24.5 13.5 25 14 25 H18 C18.5 25 19 24.5 19 24 L19 23.5 C21 23 23 22 24 20 L25 20 L26 19 L24 18 V13 C24 9 21 6 16 6Z" fill="#010101"/>
    </svg>`,

    linkedin: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#0A66C2"/>
      <rect x="7" y="13" width="4" height="12" fill="white"/>
      <circle cx="9" cy="10" r="2.5" fill="white"/>
      <path d="M15 13 H19 V15 C19.5 13.5 21 13 22.5 13 C25 13 26 14.5 26 17 V25 H22 V18 C22 17 21.5 16 20.5 16 C19.5 16 19 17 19 18 V25 H15 Z" fill="white"/>
    </svg>`,

    doordash: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#FF3008"/>
      <path d="M8 16 C8 11 11.5 8 16.5 8 C20 8 23 9.5 24.5 12 H19 C18.5 11 17.5 10.5 16.5 10.5 C14 10.5 12 12 12 15 C12 18 14 19.5 16.5 19.5 C17.5 19.5 18.5 19 19 18 H24.5 C23 20.5 20 22 16.5 22 C11.5 22 8 19 8 16Z" fill="white"/>
    </svg>`,

    uber: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#000000"/>
      <text x="16" y="22" font-family="Arial" font-size="14" font-weight="900" fill="white" text-anchor="middle">U</text>
    </svg>`,

    figma: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#1E1E1E"/>
      <rect x="11" y="6" width="10" height="10" rx="2" fill="#FF7262"/>
      <rect x="11" y="16" width="10" height="10" rx="2" fill="#0ACF83"/>
      <rect x="11" y="6" width="5" height="10" rx="2" fill="#F24E1E"/>
      <circle cx="21" cy="16" r="5" fill="#1ABCFE"/>
      <rect x="11" y="16" width="5" height="10" rx="2" fill="#A259FF"/>
    </svg>`,

    pinterest: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#E60023"/>
      <path d="M16 6 C10.5 6 6 10.5 6 16 C6 20.3 8.6 24 12.4 25.5 C12.3 24.8 12.2 23.8 12.4 23 L13.8 17 C13.8 17 13.4 16.2 13.4 15 C13.4 13.1 14.5 11.7 15.9 11.7 C17.1 11.7 17.7 12.6 17.7 13.7 C17.7 14.9 16.9 16.7 16.5 18.4 C16.2 19.8 17.2 21 18.6 21 C21.1 21 23 18.2 23 14.2 C23 10.7 20.5 8.3 16.9 8.3 C12.7 8.3 10.2 11.4 10.2 14.7 C10.2 15.9 10.7 17.2 11.2 17.8 C11.3 18 11.3 18.1 11.3 18.2 L10.9 20 C10.9 20 10.6 21.1 10.4 21.6 C12.4 22.5 13.4 26 16 26 C21.5 26 26 21.5 26 16 C26 10.5 21.5 6 16 6Z" fill="white"/>
    </svg>`,

    discord: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#5865F2"/>
      <path d="M22 9 C20.5 8.3 18.9 7.8 17.2 7.5 L17 7.9 C18.5 8.2 19.9 8.7 21.2 9.4 C19.5 8.5 17.8 8 16 8 C14.2 8 12.5 8.5 10.8 9.4 C12.1 8.7 13.5 8.2 15 7.9 L14.8 7.5 C13.1 7.8 11.5 8.3 10 9 C7.7 12.6 6.7 16.8 7 21 C8.6 22.3 10.3 23.3 12.1 23.9 L12.7 23 C11.7 22.6 10.7 22 9.9 21.3 C10.6 21.7 11.6 22.2 12.8 22.5 L12.8 22.5 C13.8 22.8 14.9 23 16 23 C17.1 23 18.2 22.8 19.2 22.5 C20.4 22.2 21.4 21.7 22.1 21.3 C21.3 22 20.3 22.6 19.3 23 L19.9 23.9 C21.7 23.3 23.4 22.3 25 21 C25.3 16.8 24.3 12.6 22 9Z M13 18.5 C12 18.5 11.2 17.6 11.2 16.5 C11.2 15.4 12 14.5 13 14.5 C14 14.5 14.8 15.4 14.8 16.5 C14.8 17.6 14 18.5 13 18.5Z M19 18.5 C18 18.5 17.2 17.6 17.2 16.5 C17.2 15.4 18 14.5 19 14.5 C20 14.5 20.8 15.4 20.8 16.5 C20.8 17.6 20 18.5 19 18.5Z" fill="white"/>
    </svg>`,

    news: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#FF3A30"/>
      <rect x="7" y="8" width="18" height="16" rx="1.5" fill="white"/>
      <rect x="10" y="11" width="12" height="3" rx="0.75" fill="#FF3A30"/>
      <rect x="10" y="16" width="5" height="1.5" rx="0.75" fill="#666"/>
      <rect x="10" y="19" width="5" height="1.5" rx="0.75" fill="#666"/>
      <rect x="17" y="16" width="5" height="4.5" rx="0.75" fill="#ddd"/>
    </svg>`,

    notes: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#FFD60A"/>
      <rect x="7" y="8" width="18" height="18" rx="1.5" fill="white"/>
      <rect x="10" y="12" width="12" height="1.5" rx="0.75" fill="#999"/>
      <rect x="10" y="15" width="12" height="1.5" rx="0.75" fill="#999"/>
      <rect x="10" y="18" width="8" height="1.5" rx="0.75" fill="#999"/>
    </svg>`,

    maps: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#34C759"/>
      <path d="M16 7 C13 7 10 9.5 10 13 C10 17.5 16 25 16 25 C16 25 22 17.5 22 13 C22 9.5 19 7 16 7Z" fill="white"/>
      <circle cx="16" cy="13" r="3" fill="#34C759"/>
    </svg>`,

    spreadsheet: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#0F9D58"/>
      <rect x="9" y="6" width="14" height="18" rx="1.5" fill="white"/>
      <line x1="9" y1="12" x2="23" y2="12" stroke="#0F9D58" stroke-width="0.75"/>
      <line x1="9" y1="16" x2="23" y2="16" stroke="#0F9D58" stroke-width="0.75"/>
      <line x1="9" y1="20" x2="23" y2="20" stroke="#0F9D58" stroke-width="0.75"/>
      <line x1="15" y1="6" x2="15" y2="24" stroke="#0F9D58" stroke-width="0.75"/>
    </svg>`,

    browser: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#1C73E8"/>
      <circle cx="16" cy="16" r="9" fill="none" stroke="white" stroke-width="1.5"/>
      <line x1="7" y1="16" x2="25" y2="16" stroke="white" stroke-width="1.5"/>
      <path d="M16 7 Q13 11.5 13 16 Q13 20.5 16 25" fill="none" stroke="white" stroke-width="1.5"/>
      <path d="M16 7 Q19 11.5 19 16 Q19 20.5 16 25" fill="none" stroke="white" stroke-width="1.5"/>
    </svg>`,

    portal: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#00D4AA"/>
      <circle cx="16" cy="16" r="7" fill="none" stroke="white" stroke-width="2"/>
      <circle cx="16" cy="16" r="3" fill="white"/>
      <line x1="16" y1="6" x2="16" y2="9" stroke="white" stroke-width="2" stroke-linecap="round"/>
      <line x1="16" y1="23" x2="16" y2="26" stroke="white" stroke-width="2" stroke-linecap="round"/>
      <line x1="6" y1="16" x2="9" y2="16" stroke="white" stroke-width="2" stroke-linecap="round"/>
      <line x1="23" y1="16" x2="26" y2="16" stroke="white" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    facetime: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#34C759"/>
      <rect x="6" y="11" width="14" height="11" rx="2" fill="white"/>
      <path d="M20 14 L26 11 L26 21 L20 18 Z" fill="white"/>
    </svg>`
  };

  window.AppIcons = {
    get(name) {
      return ICONS[name] || ICONS.browser;
    },

    getAsDataURL(name) {
      const svg = this.get(name);
      const encoded = encodeURIComponent(svg);
      return `data:image/svg+xml,${encoded}`;
    },

    list() {
      return Object.keys(ICONS);
    }
  };
})();
