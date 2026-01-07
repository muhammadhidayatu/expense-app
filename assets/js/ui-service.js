// UI Service - Handles UI components and interactions
class UIService {
    constructor() {
        this.toastTimeout = null;
        this.modalStack = [];
    }
    
    // Show toast notification
    showToast(message, type = 'info', duration = 3000) {
        const toast = document.getElementById('toast');
        const toastMessage = toast.querySelector('.toast-message');
        const toastIcon = toast.querySelector('.toast-icon');
        
        // Clear existing timeout
        if (this.toastTimeout) {
            clearTimeout(this.toastTimeout);
        }
        
        // Set message and type
        toastMessage.textContent = message;
        toast.className = 'toast';
        toast.classList.add(type);
        
        // Set icon based on type
        let iconClass = '';
        switch (type) {
            case 'success':
                iconClass = 'fas fa-check-circle';
                break;
            case 'error':
                iconClass = 'fas fa-exclamation-circle';
                break;
            case 'warning':
                iconClass = 'fas fa-exclamation-triangle';
                break;
            case 'info':
                iconClass = 'fas fa-info-circle';
                break;
            default:
                iconClass = 'fas fa-info-circle';
        }
        toastIcon.className = `toast-icon ${iconClass}`;
        
        // Show toast
        toast.classList.add('show');
        
        // Auto hide
        this.toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, duration);
        
        // Haptic feedback for important messages
        if (type === 'success' || type === 'error') {
            this.vibrate([50]);
        }
    }
    
    // Show loading indicator
    showLoading(containerId = null) {
        if (containerId) {
            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = `
                    <div class="loading-spinner">
                        <div class="spinner"></div>
                        <p>Memuat...</p>
                    </div>
                `;
            }
        } else {
            // Show global loading overlay
            let overlay = document.getElementById('loading-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'loading-overlay';
                overlay.style.cssText = `
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 9999;
                    backdrop-filter: blur(4px);
                `;
                overlay.innerHTML = `
                    <div class="loading-content" style="
                        background: var(--surface);
                        padding: 32px;
                        border-radius: 20px;
                        text-align: center;
                        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                    ">
                        <div class="spinner" style="
                            width: 50px;
                            height: 50px;
                            border: 4px solid var(--border);
                            border-top-color: var(--primary);
                            border-radius: 50%;
                            animation: spin 1s linear infinite;
                            margin: 0 auto 16px;
                        "></div>
                        <p style="color: var(--text-primary); font-weight: 500;">Memuat...</p>
                    </div>
                `;
                document.body.appendChild(overlay);
            }
            overlay.style.display = 'flex';
        }
    }
    
    // Hide loading indicator
    hideLoading(containerId = null) {
        if (containerId) {
            const container = document.getElementById(containerId);
            if (container && container.querySelector('.loading-spinner')) {
                container.querySelector('.loading-spinner').remove();
            }
        } else {
            const overlay = document.getElementById('loading-overlay');
            if (overlay) {
                overlay.style.display = 'none';
            }
        }
    }
    
    // Show modal
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            this.modalStack.push(modalId);
            document.body.style.overflow = 'hidden';
        }
    }
    
    // Hide modal
    hideModal(modalId = null) {
        if (modalId) {
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.classList.remove('active');
                this.modalStack = this.modalStack.filter(id => id !== modalId);
            }
        } else if (this.modalStack.length > 0) {
            const lastModalId = this.modalStack.pop();
            const modal = document.getElementById(lastModalId);
            if (modal) {
                modal.classList.remove('active');
            }
        }
        
        if (this.modalStack.length === 0) {
            document.body.style.overflow = 'auto';
        }
    }
    
    // Hide all modals
    hideAllModals() {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        this.modalStack = [];
        document.body.style.overflow = 'auto';
    }
    
    // Show confirmation dialog
    showConfirm(options) {
        return new Promise((resolve) => {
            const {
                title = 'Konfirmasi',
                message = 'Apakah Anda yakin?',
                confirmText = 'Ya',
                cancelText = 'Batal',
                type = 'warning'
            } = options;
            
            const modalId = 'confirm-modal';
            let modal = document.getElementById(modalId);
            
            if (!modal) {
                modal = document.createElement('div');
                modal.id = modalId;
                modal.className = 'modal';
                modal.innerHTML = `
                    <div class="modal-content" style="max-width: 400px;">
                        <div class="modal-header">
                            <h3>${title}</h3>
                            <button class="modal-close" onclick="UIService.hideModal('${modalId}')">&times;</button>
                        </div>
                        <div class="modal-body">
                            <p>${message}</p>
                            <div class="modal-actions" style="display: flex; gap: 12px; margin-top: 24px;">
                                <button class="btn-secondary" id="confirmCancel" style="flex: 1;">${cancelText}</button>
                                <button class="btn-primary" id="confirmOk" style="flex: 1;">${confirmText}</button>
                            </div>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);
            }
            
            // Update modal content
            modal.querySelector('h3').textContent = title;
            modal.querySelector('.modal-body p').textContent = message;
            modal.querySelector('#confirmOk').textContent = confirmText;
            modal.querySelector('#confirmCancel').textContent = cancelText;
            
            // Set button color based on type
            const confirmBtn = modal.querySelector('#confirmOk');
            confirmBtn.className = 'btn-primary';
            if (type === 'danger') {
                confirmBtn.style.background = 'var(--error)';
            } else if (type === 'warning') {
                confirmBtn.style.background = 'var(--warning)';
            }
            
            // Add event listeners
            const handleConfirm = () => {
                this.hideModal(modalId);
                resolve(true);
            };
            
            const handleCancel = () => {
                this.hideModal(modalId);
                resolve(false);
            };
            
            // Remove old listeners
            modal.querySelector('#confirmOk').onclick = handleConfirm;
            modal.querySelector('#confirmCancel').onclick = handleCancel;
            modal.querySelector('.modal-close').onclick = handleCancel;
            
            // Show modal
            this.showModal(modalId);
        });
    }
    
    // Show input dialog
    showInput(options) {
        return new Promise((resolve) => {
            const {
                title = 'Input',
                message = 'Masukkan nilai:',
                placeholder = '',
                defaultValue = '',
                type = 'text',
                confirmText = 'OK',
                cancelText = 'Batal'
            } = options;
            
            const modalId = 'input-modal';
            let modal = document.getElementById(modalId);
            
            if (!modal) {
                modal = document.createElement('div');
                modal.id = modalId;
                modal.className = 'modal';
                modal.innerHTML = `
                    <div class="modal-content" style="max-width: 400px;">
                        <div class="modal-header">
                            <h3>${title}</h3>
                            <button class="modal-close">&times;</button>
                        </div>
                        <div class="modal-body">
                            <p>${message}</p>
                            <input type="${type}" id="inputField" 
                                   placeholder="${placeholder}" 
                                   value="${defaultValue}"
                                   class="form-input" 
                                   style="margin-top: 16px; width: 100%;">
                            <div class="modal-actions" style="display: flex; gap: 12px; margin-top: 24px;">
                                <button class="btn-secondary" id="inputCancel" style="flex: 1;">${cancelText}</button>
                                <button class="btn-primary" id="inputOk" style="flex: 1;">${confirmText}</button>
                            </div>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);
            }
            
            const inputField = modal.querySelector('#inputField');
            inputField.value = defaultValue;
            inputField.type = type;
            inputField.placeholder = placeholder;
            
            // Add event listeners
            const handleConfirm = () => {
                const value = inputField.value;
                this.hideModal(modalId);
                resolve(value);
            };
            
            const handleCancel = () => {
                this.hideModal(modalId);
                resolve(null);
            };
            
            const handleKeyPress = (e) => {
                if (e.key === 'Enter') {
                    handleConfirm();
                }
            };
            
            inputField.onkeypress = handleKeyPress;
            modal.querySelector('#inputOk').onclick = handleConfirm;
            modal.querySelector('#inputCancel').onclick = handleCancel;
            modal.querySelector('.modal-close').onclick = handleCancel;
            
            // Show modal and focus input
            this.showModal(modalId);
            setTimeout(() => inputField.focus(), 100);
        });
    }
    
    // Create skeleton loading
    createSkeleton(count = 3, type = 'expense') {
        const skeletons = [];
        
        for (let i = 0; i < count; i++) {
            const skeleton = document.createElement('div');
            skeleton.className = 'skeleton';
            
            switch (type) {
                case 'expense':
                    skeleton.style.height = '80px';
                    skeleton.style.marginBottom = '12px';
                    skeleton.style.borderRadius = '16px';
                    break;
                case 'card':
                    skeleton.style.height = '120px';
                    skeleton.style.marginBottom = '16px';
                    skeleton.style.borderRadius = '20px';
                    break;
                case 'line':
                    skeleton.style.height = '20px';
                    skeleton.style.marginBottom = '8px';
                    skeleton.style.borderRadius = '8px';
                    break;
            }
            
            skeletons.push(skeleton);
        }
        
        return skeletons;
    }
    
    // Update badge counter
    updateBadge(elementId, count) {
        const element = document.getElementById(elementId);
        if (element) {
            if (count > 0) {
                element.textContent = count > 99 ? '99+' : count;
                element.style.display = 'flex';
            } else {
                element.style.display = 'none';
            }
        }
    }
    
    // Toggle element visibility
    toggleElement(elementId, show = null) {
        const element = document.getElementById(elementId);
        if (element) {
            if (show === null) {
                // Toggle current state
                element.classList.toggle('hidden');
            } else {
                // Set specific state
                if (show) {
                    element.classList.remove('hidden');
                } else {
                    element.classList.add('hidden');
                }
            }
        }
    }
    
    // Add swipe functionality to element
    addSwipe(element, onSwipeLeft, onSwipeRight) {
        let startX, startY;
        let isSwiping = false;
        
        element.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            isSwiping = false;
        });
        
        element.addEventListener('touchmove', (e) => {
            if (!startX || !startY) return;
            
            const currentX = e.touches[0].clientX;
            const currentY = e.touches[0].clientY;
            
            const diffX = startX - currentX;
            const diffY = startY - currentY;
            
            // Only horizontal swipe
            if (Math.abs(diffX) > Math.abs(diffY)) {
                e.preventDefault();
                isSwiping = true;
            }
        });
        
        element.addEventListener('touchend', (e) => {
            if (!isSwiping || !startX) return;
            
            const endX = e.changedTouches[0].clientX;
            const diffX = startX - endX;
            
            // Swipe threshold (50px)
            if (Math.abs(diffX) > 50) {
                if (diffX > 0) {
                    // Swipe left
                    if (onSwipeLeft) onSwipeLeft();
                } else {
                    // Swipe right
                    if (onSwipeRight) onSwipeRight();
                }
                
                // Haptic feedback
                this.vibrate([30]);
            }
            
            startX = null;
            startY = null;
            isSwiping = false;
        });
    }
    
    // Vibrate device (if supported)
    vibrate(pattern) {
        if (navigator.vibrate) {
            navigator.vibrate(pattern);
        }
    }
    
    // Copy to clipboard
    copyToClipboard(text) {
        return new Promise((resolve, reject) => {
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text)
                    .then(() => {
                        this.showToast('Berhasil disalin ke clipboard', 'success');
                        resolve(true);
                    })
                    .catch(err => {
                        console.error('Failed to copy:', err);
                        reject(err);
                    });
            } else {
                // Fallback for older browsers
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                
                try {
                    const successful = document.execCommand('copy');
                    document.body.removeChild(textarea);
                    
                    if (successful) {
                        this.showToast('Berhasil disalin ke clipboard', 'success');
                        resolve(true);
                    } else {
                        reject(new Error('Copy failed'));
                    }
                } catch (err) {
                    document.body.removeChild(textarea);
                    reject(err);
                }
            }
        });
    }
    
    // Format date
    formatDate(date, format = 'relative') {
        const d = new Date(date);
        const now = new Date();
        const diffTime = Math.abs(now - d);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (format === 'relative') {
            if (diffDays === 0) return 'Hari ini';
            if (diffDays === 1) return 'Kemarin';
            if (diffDays < 7) return `${diffDays} hari lalu`;
            if (diffDays < 30) return `${Math.floor(diffDays / 7)} minggu lalu`;
            
            return d.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        } else {
            return d.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
        }
    }
    
    // Format currency
    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    }
    
    // Create category icon
    createCategoryIcon(category, size = 'medium') {
        const icons = {
            'Makan': 'fas fa-utensils',
            'Transportasi': 'fas fa-car',
            'Hiburan': 'fas fa-film',
            'Belanja': 'fas fa-shopping-bag',
            'Kesehatan': 'fas fa-heart-pulse',
            'Pendidikan': 'fas fa-graduation-cap',
            'Tagihan': 'fas fa-file-invoice',
            'Lainnya': 'fas fa-circle'
        };
        
        const iconClass = icons[category] || icons['Lainnya'];
        const sizeClass = {
            'small': '16px',
            'medium': '24px',
            'large': '32px'
        }[size] || '24px';
        
        const icon = document.createElement('i');
        icon.className = iconClass;
        icon.style.fontSize = sizeClass;
        
        return icon;
    }
    
    // Create progress bar
    createProgressBar(percentage, color = 'primary') {
        const colors = {
            'primary': 'var(--primary)',
            'success': 'var(--success)',
            'warning': 'var(--warning)',
            'error': 'var(--error)'
        };
        
        const bar = document.createElement('div');
        bar.style.cssText = `
            width: 100%;
            height: 8px;
            background: var(--border);
            border-radius: 4px;
            overflow: hidden;
            margin: 8px 0;
        `;
        
        const fill = document.createElement('div');
        fill.style.cssText = `
            width: ${Math.min(100, Math.max(0, percentage))}%;
            height: 100%;
            background: ${colors[color] || colors.primary};
            border-radius: 4px;
            transition: width 0.3s ease;
        `;
        
        bar.appendChild(fill);
        return bar;
    }
}

// Make UIService available globally
window.UIService = new UIService();