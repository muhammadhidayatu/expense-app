// dark-mode.js - Simplified Universal Dark Mode
// File: assets/js/dark-mode.js

(function() {
    'use strict';
    
    // CEGAH INISIALISASI GANDA
    if (window.darkModeManager) {
        console.log('DarkModeManager already initialized');
        return;
    }
    
    class DarkModeManager {
        constructor() {
            this.isDarkMode = this.loadDarkMode();
            console.log('DarkModeManager initialized. Dark mode:', this.isDarkMode);
            this.init();
        }
        
        loadDarkMode() {
            const saved = localStorage.getItem('expensave_dark_mode');
            if (saved !== null) {
                return saved === 'true';
            }
            
            // Cek preferensi sistem
            if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                return true;
            }
            
            return false;
        }
        
        init() {
            // Terapkan tema
            this.applyTheme();
            
            // Tambahkan styles
            this.addPopupStyles();
            
            // Setup interval untuk check popup
            this.setupPopupChecker();
            
            // Listen untuk perubahan tema
            document.addEventListener('expensave:themeChanged', () => {
                this.applyTheme();
                this.fixAllPopups();
            });
        }
        
        applyTheme() {
            const html = document.documentElement;
            const body = document.body;
            
            if (this.isDarkMode) {
                html.setAttribute('data-theme', 'dark');
                html.classList.add('dark-mode');
                body.classList.add('dark-mode');
                body.style.backgroundColor = '#121212';
                body.style.color = '#ffffff';
            } else {
                html.setAttribute('data-theme', 'light');
                html.classList.remove('dark-mode');
                body.classList.remove('dark-mode');
                body.style.backgroundColor = '#ffffff';
                body.style.color = '#333333';
            }
            
            // Fix popup setelah tema berubah
            setTimeout(() => this.fixAllPopups(), 100);
        }
        
        addPopupStyles() {
            const styleId = 'dark-mode-popup-fix';
            let style = document.getElementById(styleId);
            
            if (!style) {
                style = document.createElement('style');
                style.id = styleId;
                style.textContent = `
                    /* === DARK MODE POPUP FIX === */
                    body.dark-mode .modal,
                    body[data-theme="dark"] .modal,
                    body.dark-mode .popup,
                    body[data-theme="dark"] .popup {
                        background-color: rgba(0, 0, 0, 0.7) !important;
                    }
                    
                    body.dark-mode .modal-content,
                    body[data-theme="dark"] .modal-content,
                    body.dark-mode .popup-content,
                    body[data-theme="dark"] .popup-content {
                        background-color: #2d2d2d !important;
                        color: #ffffff !important;
                        border-color: #404040 !important;
                    }
                    
                    body.dark-mode .modal-header,
                    body[data-theme="dark"] .modal-header,
                    body.dark-mode .popup-header,
                    body[data-theme="dark"] .popup-header {
                        background-color: #1e1e1e !important;
                        color: #ffffff !important;
                        border-bottom-color: #404040 !important;
                    }
                    
                    body.dark-mode .modal-body,
                    body[data-theme="dark"] .modal-body,
                    body.dark-mode .popup-body,
                    body[data-theme="dark"] .popup-body {
                        background-color: #2d2d2d !important;
                        color: #ffffff !important;
                    }
                    
                    body.dark-mode .modal-body h1,
                    body.dark-mode .modal-body h2,
                    body.dark-mode .modal-body h3,
                    body.dark-mode .modal-body h4,
                    body.dark-mode .modal-body p,
                    body.dark-mode .modal-body span,
                    body.dark-mode .modal-body div,
                    body[data-theme="dark"] .modal-body h1,
                    body[data-theme="dark"] .modal-body h2,
                    body[data-theme="dark"] .modal-body h3,
                    body[data-theme="dark"] .modal-body h4,
                    body[data-theme="dark"] .modal-body p,
                    body[data-theme="dark"] .modal-body span,
                    body[data-theme="dark"] .modal-body div {
                        color: #ffffff !important;
                    }
                    
                    /* Expense detail khusus */
                    body.dark-mode .expense-detail,
                    body[data-theme="dark"] .expense-detail,
                    body.dark-mode .detail-modal,
                    body[data-theme="dark"] .detail-modal {
                        background-color: #2d2d2d !important;
                        color: #ffffff !important;
                    }
                    
                    body.dark-mode .detail-item,
                    body[data-theme="dark"] .detail-item {
                        color: #ffffff !important;
                        border-bottom-color: #404040 !important;
                    }
                    
                    body.dark-mode .detail-label,
                    body[data-theme="dark"] .detail-label {
                        color: #b0b0b0 !important;
                    }
                    
                    body.dark-mode .detail-value,
                    body[data-theme="dark"] .detail-value {
                        color: #ffffff !important;
                    }
                    
                    /* Force semua text dalam modal/popup */
                    body.dark-mode .modal *,
                    body[data-theme="dark"] .modal *,
                    body.dark-mode .popup *,
                    body[data-theme="dark"] .popup * {
                        color: inherit !important;
                    }
                `;
                document.head.appendChild(style);
            }
        }
        
        setupPopupChecker() {
            // Check popup setiap 500ms
            setInterval(() => {
                if (this.isDarkMode) {
                    this.fixAllPopups();
                }
            }, 500);
            
            // Juga check saat mouse click (biasanya untuk buka popup)
            document.addEventListener('click', () => {
                setTimeout(() => {
                    if (this.isDarkMode) {
                        this.fixAllPopups();
                    }
                }, 300);
            });
        }
        
        fixAllPopups() {
            if (!this.isDarkMode) return;
            
            // Cari semua modal dan popup
            const popups = document.querySelectorAll('.modal, .popup, .dialog, [class*="detail"], [class*="Detail"]');
            
            popups.forEach(popup => {
                this.fixPopup(popup);
            });
            
            // Juga cari elemen dengan position fixed/absolute (biasanya popup)
            const fixedElements = document.querySelectorAll('[style*="position: fixed"], [style*="position: absolute"]');
            fixedElements.forEach(el => {
                if (el.style.zIndex > 900) { // Hanya yang kemungkinan popup
                    this.fixPopup(el);
                }
            });
        }
        
        fixPopup(popup) {
            if (!popup || !this.isDarkMode) return;
            
            // Terapkan dark mode class
            popup.classList.add('dark-mode');
            
            // Cari content area
            let content = popup;
            if (popup.querySelector('.modal-content, .popup-content, .dialog-content')) {
                content = popup.querySelector('.modal-content, .popup-content, .dialog-content');
            }
            
            // Apply styles
            content.style.backgroundColor = '#2d2d2d';
            content.style.color = '#ffffff';
            
            // Apply ke semua text elements di dalam
            const textElements = content.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, div, label, li, td, th');
            textElements.forEach(el => {
                el.style.color = '#ffffff';
            });
            
            // Apply ke inputs
            const inputs = content.querySelectorAll('input, textarea, select');
            inputs.forEach(input => {
                input.style.backgroundColor = '#2d2d2d';
                input.style.color = '#ffffff';
                input.style.borderColor = '#404040';
            });
            
            // Apply ke buttons
            const buttons = content.querySelectorAll('button');
            buttons.forEach(button => {
                if (button.classList.contains('btn-primary')) {
                    button.style.backgroundColor = '#22c55e';
                    button.style.color = '#ffffff';
                } else if (button.classList.contains('btn-secondary')) {
                    button.style.backgroundColor = '#404040';
                    button.style.color = '#ffffff';
                } else if (button.classList.contains('btn-danger')) {
                    button.style.backgroundColor = '#ef4444';
                    button.style.color = '#ffffff';
                }
            });
        }
        
        toggle() {
            this.isDarkMode = !this.isDarkMode;
            localStorage.setItem('expensave_dark_mode', this.isDarkMode);
            this.applyTheme();
            
            // Dispatch event
            const event = new CustomEvent('expensave:themeChanged', {
                detail: { isDarkMode: this.isDarkMode }
            });
            document.dispatchEvent(event);
            
            this.showToast(`Mode ${this.isDarkMode ? 'gelap' : 'terang'} diaktifkan`);
            
            return this.isDarkMode;
        }
        
        getMode() {
            return this.isDarkMode ? 'dark' : 'light';
        }
        
        createToggleSwitch(container) {
            if (!container) return null;
            
            container.innerHTML = '';
            
            const toggle = document.createElement('label');
            toggle.className = 'dark-mode-toggle';
            toggle.innerHTML = `
                <input type="checkbox" ${this.isDarkMode ? 'checked' : ''}>
                <span class="slider"></span>
                <span class="toggle-icons">
                    <span class="sun">☀️</span>
                    <span class="moon">🌙</span>
                </span>
            `;
            
            toggle.querySelector('input').addEventListener('change', () => {
                this.toggle();
            });
            
            container.appendChild(toggle);
            return toggle;
        }
        
        showToast(message) {
            const toast = document.createElement('div');
            toast.className = 'expensave-toast';
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: #22c55e;
                color: white;
                padding: 12px 20px;
                border-radius: 8px;
                z-index: 99999;
                animation: fadeInOut 3s;
                font-family: 'Poppins', sans-serif;
            `;
            
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
        }
    }
    
    // Initialize
    function initialize() {
        if (!window.darkModeManager) {
            window.darkModeManager = new DarkModeManager();
        }
    }
    
    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }
    
})();