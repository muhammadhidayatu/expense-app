// app.js - di bagian paling atas
(function() {
    // Nonaktifkan warning khusus untuk ExpenseService
    const originalWarn = console.warn;
    console.warn = function(...args) {
        if (typeof args[0] === 'string' && 
            args[0].includes('ExpenseService already loaded')) {
            // Skip warning ini
            return;
        }
        originalWarn.apply(console, args);
    };
})();

// Main Application Controller
const ExpenseTrackerApp = {
    // Initialize the application
    init() {
        console.log('Initializing Expense Tracker App...');
        
        // Initialize services
        this.expenseService = new ExpenseService();
        this.speechService = new SpeechService();
        this.uiService = window.UIService || new UIService();
        
        // Load initial data
        this.loadDashboardData();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Initialize theme
        this.initTheme();
        
        // Check for notifications
        this.checkNotifications();
    },
    
    // Load dashboard data
    async loadDashboardData() {
        try {
            // Show loading state
            this.uiService.showLoading();
            
            // Load today's expenses
            const todayExpenses = await this.expenseService.getTodayExpenses();
            const todayTotal = todayExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            
            // Load this month's expenses
            const now = new Date();
            const monthExpenses = await this.expenseService.getMonthlyExpenses(now.getFullYear(), now.getMonth() + 1);
            const monthTotal = monthExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            
            // Update UI
            this.updateStats(todayTotal, monthTotal);
            
            // Load recent expenses
            this.updateRecentExpenses(todayExpenses.slice(0, 5));
            
            // Update chart
            await this.updateChart();
            
            // Generate insights
            this.generateInsights(todayExpenses, monthExpenses);
            
            // Hide loading
            this.uiService.hideLoading();
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.uiService.showToast('Error loading data: ' + error.message, 'error');
        }
    },
    
    // Update statistics
    updateStats(todayTotal, monthTotal) {
        // Format currency
        const todayFormatted = this.formatCurrency(todayTotal);
        const monthFormatted = this.formatCurrency(monthTotal);
        
        // Update DOM
        document.getElementById('todayExpense').textContent = todayFormatted;
        document.getElementById('monthlyExpense').textContent = monthFormatted;
        
        // Calculate changes (mock data for now)
        const todayChange = '+5%';
        const monthlyChange = '-12%';
        
        document.getElementById('todayChange').textContent = `${todayChange} dari kemarin`;
        document.getElementById('monthlyChange').textContent = `${monthlyChange} dari bulan lalu`;
    },
    
    // Update recent expenses list
    updateRecentExpenses(expenses) {
        const container = document.getElementById('recentExpenses');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (expenses.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px 20px; color: var(--text-tertiary);">
                    <i class="fas fa-receipt" style="font-size: 48px; margin-bottom: 16px; opacity: 0.5;"></i>
                    <p style="margin-bottom: 20px;">Belum ada pengeluaran hari ini</p>
                    <button class="btn-primary" onclick="window.location.href='add-expense.html'">
                        <i class="fas fa-plus"></i> Tambah Pengeluaran
                    </button>
                </div>
            `;
            return;
        }
        
        expenses.forEach(expense => {
            const item = this.createExpenseItem(expense);
            container.appendChild(item);
        });
    },
    
    // Create expense item element
    createExpenseItem(expense) {
        const div = document.createElement('div');
        div.className = 'expense-item';
        div.setAttribute('data-id', expense.id);
        
        const icon = this.getCategoryIcon(expense.category);
        const formattedAmount = this.formatCurrency(expense.amount || 0);
        const formattedDate = this.formatDate(expense.date);
        
        div.innerHTML = `
            <div class="expense-icon">
                <i class="${icon}"></i>
            </div>
            <div class="expense-content">
                <div class="expense-title">${expense.note || 'Tanpa catatan'}</div>
                <div class="expense-category">${expense.category || 'Lainnya'}</div>
            </div>
            <div class="expense-right">
                <div class="expense-amount">${formattedAmount}</div>
                <div class="expense-date">${formattedDate}</div>
            </div>
        `;
        
        // Add click event
        div.addEventListener('click', () => {
            this.viewExpenseDetail(expense.id);
        });
        
        return div;
    },
    
    // Update chart
    async updateChart() {
        try {
            const chartElement = document.getElementById('expenseChart');
            if (!chartElement) return;
            
            const now = new Date();
            const monthExpenses = await this.expenseService.getMonthlyExpenses(now.getFullYear(), now.getMonth() + 1);
            
            // Group by day
            const dailyData = {};
            monthExpenses.forEach(expense => {
                if (expense.date) {
                    const date = new Date(expense.date);
                    const day = date.getDate();
                    dailyData[day] = (dailyData[day] || 0) + (expense.amount || 0);
                }
            });
            
            // Create chart data
            const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
            const labels = Array.from({length: daysInMonth}, (_, i) => i + 1);
            const data = labels.map(day => dailyData[day] || 0);
            
            // Render chart if we have data
            if (monthExpenses.length > 0) {
                this.renderChart(labels, data);
            }
            
        } catch (error) {
            console.error('Error updating chart:', error);
        }
    },
    
    // Render chart
    renderChart(labels, data) {
        const ctx = document.getElementById('expenseChart').getContext('2d');
        
        // Destroy existing chart if exists
        if (this.currentChart) {
            this.currentChart.destroy();
        }
        
        this.currentChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Pengeluaran Harian',
                    data: data,
                    backgroundColor: 'rgba(22, 163, 74, 0.6)',
                    borderColor: 'rgba(22, 163, 74, 1)',
                    borderWidth: 1,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                if (value >= 1000000) {
                                    return 'Rp' + (value / 1000000).toFixed(1) + 'jt';
                                } else if (value >= 1000) {
                                    return 'Rp' + (value / 1000).toFixed(0) + 'rb';
                                }
                                return 'Rp' + value;
                            }
                        }
                    }
                }
            }
        });
    },
    
    // Generate insights
    generateInsights(todayExpenses, monthExpenses) {
        const insightElement = document.getElementById('insightText');
        if (!insightElement) return;
        
        if (monthExpenses.length === 0) {
            insightElement.textContent = 'Mulai tambahkan pengeluaran untuk mendapatkan insight';
            return;
        }
        
        // Calculate insights
        const totalMonthly = monthExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
        const avgDaily = totalMonthly / monthExpenses.length;
        const todayTotal = todayExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
        
        // Find largest category
        const categoryTotals = {};
        monthExpenses.forEach(exp => {
            const cat = exp.category || 'Lainnya';
            categoryTotals[cat] = (categoryTotals[cat] || 0) + (exp.amount || 0);
        });
        
        const largestCategory = Object.entries(categoryTotals)
            .sort((a, b) => b[1] - a[1])[0];
        
        // Generate insight message
        let insight = '';
        
        if (todayTotal > avgDaily * 1.5) {
            insight = `Hari ini Anda sudah menghabiskan ${this.formatCurrency(todayTotal)}, lebih tinggi dari rata-rata harian.`;
        } else if (todayTotal === 0) {
            insight = 'Hari ini belum ada pengeluaran. Pertahankan!';
        } else {
            insight = `Pengeluaran hari ini terkendali: ${this.formatCurrency(todayTotal)}`;
        }
        
        if (largestCategory) {
            insight += ` Pengeluaran terbesar bulan ini adalah ${largestCategory[0]} (${this.formatCurrency(largestCategory[1])}).`;
        }
        
        insightElement.textContent = insight;
    },
    
    // Initialize theme
    initTheme() {
        const themeToggle = document.getElementById('themeToggle');
        if (!themeToggle) return;
        
        const savedTheme = localStorage.getItem('theme') || 'light';
        
        // Apply saved theme
        document.documentElement.className = savedTheme;
        
        // Update toggle button icon
        const icon = themeToggle.querySelector('i');
        if (icon) {
            icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
        
        // Toggle theme event
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.className;
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            
            // Update HTML class
            document.documentElement.className = newTheme;
            
            // Update button icon
            if (icon) {
                icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
            }
            
            // Save preference
            localStorage.setItem('theme', newTheme);
            
            // Show toast
            this.uiService.showToast(`Tema ${newTheme === 'dark' ? 'gelap' : 'terang'} diaktifkan`, 'success');
        });
    },
    
    // Setup event listeners
    setupEventListeners() {
        // Voice input button
        const voiceBtn = document.getElementById('voiceInputBtn');
        if (voiceBtn) {
            voiceBtn.addEventListener('click', () => this.openVoiceModal());
        }
        
        // Manual input button
        const manualBtn = document.getElementById('manualInputBtn');
        if (manualBtn) {
            manualBtn.addEventListener('click', () => {
                window.location.href = 'add-expense.html';
            });
        }
        
        // Quick add FAB
        const fab = document.getElementById('quickAddFab');
        if (fab) {
            fab.addEventListener('click', () => {
                window.location.href = 'add-expense.html';
            });
        }
        
        // Export button
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportData());
        }
        
        // Insight refresh button
        const refreshInsight = document.getElementById('refreshInsight');
        if (refreshInsight) {
            refreshInsight.addEventListener('click', () => {
                this.loadDashboardData();
                this.uiService.showToast('Insight diperbarui', 'success');
            });
        }
        
        // Chart period selector
        const chartPeriod = document.getElementById('chartPeriod');
        if (chartPeriod) {
            chartPeriod.addEventListener('change', (e) => {
                this.onChartPeriodChange(e.target.value);
            });
        }
        
        // Voice modal events
        const closeVoiceModal = document.getElementById('closeVoiceModal');
        if (closeVoiceModal) {
            closeVoiceModal.addEventListener('click', () => this.closeVoiceModal());
        }
        
        // Mic button
        const micButton = document.getElementById('micButton');
        if (micButton) {
            micButton.addEventListener('click', () => this.toggleVoiceRecording());
        }
        
        // Cancel voice
        const cancelVoice = document.getElementById('cancelVoice');
        if (cancelVoice) {
            cancelVoice.addEventListener('click', () => this.cancelVoiceInput());
        }
        
        // Save voice
        const saveVoice = document.getElementById('saveVoice');
        if (saveVoice) {
            saveVoice.addEventListener('click', () => this.saveVoiceInput());
        }
    },
    
    // Voice recording methods
    openVoiceModal() {
        const modal = document.getElementById('voiceModal');
        if (modal) {
            modal.classList.add('active');
            this.uiService.showToast('Tekan tombol mic untuk mulai merekam', 'info');
        }
    },
    
    closeVoiceModal() {
        const modal = document.getElementById('voiceModal');
        if (modal) {
            modal.classList.remove('active');
        }
        if (this.speechService) {
            this.speechService.stopRecording();
        }
    },
    
    async toggleVoiceRecording() {
        const micButton = document.getElementById('micButton');
        const waveAnimation = document.getElementById('waveAnimation');
        const voiceActions = document.getElementById('voiceActions');
        const voiceResult = document.getElementById('voiceResult');
        
        if (!micButton || !this.speechService) return;
        
        if (!this.speechService.isRecording) {
            // Start recording
            micButton.classList.add('listening');
            if (waveAnimation) waveAnimation.style.display = 'inline-block';
            if (voiceActions) voiceActions.style.display = 'none';
            if (voiceResult) voiceResult.innerHTML = '<p>Mendengarkan...</p>';
            
            try {
                const transcript = await this.speechService.startRecording();
                if (voiceResult) {
                    voiceResult.innerHTML = `<p><strong>Hasil:</strong> ${transcript}</p>`;
                    
                    // Parse the transcript
                    const parsedExpense = this.parseVoiceInput(transcript);
                    if (parsedExpense) {
                        voiceResult.innerHTML += `
                            <p><strong>Parsed:</strong> ${parsedExpense.note} - ${this.formatCurrency(parsedExpense.amount)}</p>
                        `;
                        this.currentVoiceExpense = parsedExpense;
                    }
                    
                    if (voiceActions) voiceActions.style.display = 'flex';
                }
                
            } catch (error) {
                if (voiceResult) {
                    voiceResult.innerHTML = `<p style="color: var(--error);">Error: ${error.message}</p>`;
                }
            }
            
            micButton.classList.remove('listening');
            if (waveAnimation) waveAnimation.style.display = 'none';
            
        } else {
            // Stop recording
            this.speechService.stopRecording();
            micButton.classList.remove('listening');
            if (waveAnimation) waveAnimation.style.display = 'none';
        }
    },
    
    parseVoiceInput(transcript) {
        // Simple parser for Indonesian voice input
        const patterns = [
            // Pattern: "beli [item] [amount] ribu"
            { regex: /beli\s+(.+?)\s+(\d+)\s*ribu/i, group: 2, multiplier: 1000 },
            // Pattern: "[amount] ribu untuk [item]"
            { regex: /(\d+)\s*ribu\s+untuk\s+(.+)/i, group: 1, multiplier: 1000 },
            // Pattern: "[amount] rupiah [item]"
            { regex: /(\d+)\s*rupiah\s+(.+)/i, group: 1, multiplier: 1 },
            // Pattern: "[item] [amount]"
            { regex: /(.+?)\s+(\d+)$/i, group: 2, multiplier: 1 }
        ];
        
        for (const pattern of patterns) {
            const match = transcript.match(pattern.regex);
            if (match) {
                const amount = parseInt(match[pattern.group]) * pattern.multiplier;
                const note = match[pattern.group === 1 ? 2 : 1].trim();
                
                // Try to detect category from note
                const category = this.detectCategory(note);
                
                return {
                    amount,
                    note,
                    category,
                    date: new Date().toISOString().split('T')[0]
                };
            }
        }
        
        return null;
    },
    
    detectCategory(note) {
        const keywords = {
            'Makan': ['makan', 'restoran', 'warung', 'kopi', 'minum', 'snack'],
            'Transportasi': ['transport', 'bensin', 'gojek', 'grab', 'taksi', 'angkot'],
            'Belanja': ['belanja', 'mall', 'supermarket', 'market', 'swalayan'],
            'Hiburan': ['hiburan', 'nonton', 'film', 'game', 'konser'],
            'Kesehatan': ['kesehatan', 'obat', 'dokter', 'rumah sakit', 'apotek']
        };
        
        const lowerNote = note.toLowerCase();
        for (const [category, words] of Object.entries(keywords)) {
            if (words.some(word => lowerNote.includes(word))) {
                return category;
            }
        }
        
        return 'Lainnya';
    },
    
    cancelVoiceInput() {
        const voiceResult = document.getElementById('voiceResult');
        const voiceActions = document.getElementById('voiceActions');
        
        if (voiceResult) voiceResult.innerHTML = '<p>Contoh: "Beli kopi dua puluh ribu"</p>';
        if (voiceActions) voiceActions.style.display = 'none';
        delete this.currentVoiceExpense;
    },
    
    async saveVoiceInput() {
        if (!this.currentVoiceExpense) {
            this.uiService.showToast('Tidak ada data untuk disimpan', 'error');
            return;
        }
        
        try {
            await this.expenseService.addExpense(this.currentVoiceExpense);
            this.uiService.showToast('Pengeluaran berhasil disimpan!', 'success');
            
            // Close modal and refresh data
            this.closeVoiceModal();
            this.loadDashboardData();
            
            // Haptic feedback
            if (navigator.vibrate) {
                navigator.vibrate(50);
            }
            
        } catch (error) {
            this.uiService.showToast('Gagal menyimpan pengeluaran: ' + error.message, 'error');
        }
    },
    
    // Export data
    async exportData() {
        try {
            const csv = await this.expenseService.exportToCSV();
            
            // Create download link
            const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `pengeluaran-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.uiService.showToast('Data berhasil diexport ke CSV', 'success');
            
        } catch (error) {
            this.uiService.showToast('Gagal export data: ' + error.message, 'error');
        }
    },
    
    // View expense detail
    viewExpenseDetail(id) {
        // For now, just show a simple alert
        this.uiService.showToast(`Melihat detail pengeluaran ${id}`, 'info');
        // In a full implementation, this would open a detail modal
    },
    
    // Chart period change handler
    async onChartPeriodChange(period) {
        this.uiService.showToast(`Mengubah tampilan grafik ke ${period}`, 'info');
        // Implement different chart views based on period
    },
    
    // Check notifications
    checkNotifications() {
        // Mock notifications for demo
        const today = new Date();
        const hour = today.getHours();
        
        if (hour >= 20) {
            this.uiService.showToast('Jangan lupa catat pengeluaran hari ini!', 'info');
        }
    },
    
    // Utility methods
    formatCurrency(amount) {
        try {
            return new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                minimumFractionDigits: 0
            }).format(amount);
        } catch (error) {
            return 'Rp 0';
        }
    },
    
    formatDate(dateString) {
        try {
            if (!dateString) return '';
            
            const date = new Date(dateString);
            const now = new Date();
            
            if (date.toDateString() === now.toDateString()) {
                return 'Hari ini';
            }
            
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            if (date.toDateString() === yesterday.toDateString()) {
                return 'Kemarin';
            }
            
            return date.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short'
            });
        } catch (error) {
            return '';
        }
    },
    
    getCategoryIcon(category) {
        const icons = {
            'Makan': 'fas fa-utensils',
            'Transportasi': 'fas fa-car',
            'Hiburan': 'fas fa-film',
            'Belanja': 'fas fa-shopping-bag',
            'Kesehatan': 'fas fa-heart-pulse',
            'Lainnya': 'fas fa-circle'
        };
        return icons[category] || icons['Lainnya'];
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    ExpenseTrackerApp.init();
});