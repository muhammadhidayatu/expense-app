// expense-service.js - VERSION WITH DUPLICATION PROTECTION
// ========================================================

// WRAP ENTIRE FILE IN IIFE (Immediately Invoked Function Expression)
(function() {
    'use strict';
    
    // CEK: Jika ExpenseService sudah ada di window, HENTIKAN eksekusi
    if (typeof window !== 'undefined' && window.ExpenseService) {
        console.warn('ExpenseService already loaded. Skipping re-declaration.');
        return; // KELUAR dari fungsi sepenuhnya
    }
    
    // Expense Service - Handles all expense data operations
    class ExpenseService {
        constructor() {
            this.storageKey = 'expensave-expenses'; // Changed to avoid conflicts
            this.categories = ['Makan', 'Transportasi', 'Hiburan', 'Belanja', 'Kesehatan', 'Lainnya'];
            this.init();
        }
        
        // Initialize with sample data if empty
        init() {
            const data = this.getAllExpenses();
            if (data.length === 0) {
                this.addSampleData();
            }
        }
        
        // Add sample data for demo
        addSampleData() {
            const sampleExpenses = [
                {
                    id: '1',
                    amount: 25000,
                    category: 'Makan',
                    note: 'Beli nasi goreng',
                    date: new Date().toISOString().split('T')[0],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: '2',
                    amount: 15000,
                    category: 'Makan',
                    note: 'Kopi susu',
                    date: new Date().toISOString().split('T')[0],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: '3',
                    amount: 50000,
                    category: 'Transportasi',
                    note: 'Bensin motor',
                    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
                    createdAt: new Date(Date.now() - 86400000).toISOString(),
                    updatedAt: new Date(Date.now() - 86400000).toISOString()
                }
            ];
            
            localStorage.setItem(this.storageKey, JSON.stringify(sampleExpenses));
        }
        
        // Get all expenses
        getAllExpenses() {
            try {
                const data = localStorage.getItem(this.storageKey);
                return data ? JSON.parse(data) : [];
            } catch (error) {
                console.error('Error reading from localStorage:', error);
                return [];
            }
        }
        
        // Save all expenses
        saveAllExpenses(expenses) {
            try {
                localStorage.setItem(this.storageKey, JSON.stringify(expenses));
                return true;
            } catch (error) {
                console.error('Error saving to localStorage:', error);
                return false;
            }
        }
        
        // Add new expense
        async addExpense(expenseData) {
            try {
                const expenses = this.getAllExpenses();
                
                const newExpense = {
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                    amount: Number(expenseData.amount) || 0,
                    category: expenseData.category || 'Lainnya',
                    note: expenseData.note || '',
                    date: expenseData.date || new Date().toISOString().split('T')[0],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                
                // Validate amount
                if (newExpense.amount <= 0) {
                    throw new Error('Jumlah harus lebih dari 0');
                }
                
                // Validate date
                if (!newExpense.date) {
                    throw new Error('Tanggal tidak valid');
                }
                
                expenses.unshift(newExpense);
                const saved = this.saveAllExpenses(expenses);
                
                if (!saved) {
                    throw new Error('Gagal menyimpan ke localStorage');
                }
                
                console.log('Expense saved:', newExpense);
                return newExpense;
                
            } catch (error) {
                console.error('Error in addExpense:', error);
                throw error;
            }
        }
        
        // Update expense
        async updateExpense(id, updates) {
            try {
                const expenses = this.getAllExpenses();
                const index = expenses.findIndex(exp => exp.id === id);
                
                if (index === -1) {
                    throw new Error('Pengeluaran tidak ditemukan');
                }
                
                expenses[index] = {
                    ...expenses[index],
                    ...updates,
                    updatedAt: new Date().toISOString()
                };
                
                const saved = this.saveAllExpenses(expenses);
                if (!saved) {
                    throw new Error('Gagal menyimpan perubahan');
                }
                
                return expenses[index];
                
            } catch (error) {
                console.error('Error in updateExpense:', error);
                throw error;
            }
        }
        
        // Delete expense
        async deleteExpense(id) {
            try {
                const expenses = this.getAllExpenses();
                const filtered = expenses.filter(exp => exp.id !== id);
                
                if (filtered.length === expenses.length) {
                    throw new Error('Pengeluaran tidak ditemukan');
                }
                
                const saved = this.saveAllExpenses(filtered);
                if (!saved) {
                    throw new Error('Gagal menghapus pengeluaran');
                }
                
                return true;
                
            } catch (error) {
                console.error('Error in deleteExpense:', error);
                throw error;
            }
        }
        
        // Get expense by ID
        getExpenseById(id) {
            const expenses = this.getAllExpenses();
            return expenses.find(exp => exp.id === id);
        }
        
        // Get today's expenses
        async getTodayExpenses() {
            try {
                const today = new Date().toISOString().split('T')[0];
                const expenses = this.getAllExpenses();
                return expenses.filter(exp => exp.date === today);
            } catch (error) {
                console.error('Error in getTodayExpenses:', error);
                return [];
            }
        }
        
        // Get expenses by date range
        async getExpensesByDateRange(startDate, endDate) {
            try {
                const expenses = this.getAllExpenses();
                const start = new Date(startDate);
                const end = new Date(endDate);
                
                return expenses.filter(expense => {
                    const expenseDate = new Date(expense.date);
                    return expenseDate >= start && expenseDate <= end;
                });
            } catch (error) {
                console.error('Error in getExpensesByDateRange:', error);
                return [];
            }
        }
        
        // Get monthly expenses
        async getMonthlyExpenses(year, month) {
            try {
                const startDate = new Date(year, month - 1, 1);
                const endDate = new Date(year, month, 0);
                
                return await this.getExpensesByDateRange(startDate, endDate);
            } catch (error) {
                console.error('Error in getMonthlyExpenses:', error);
                return [];
            }
        }
        
        // Get expenses by category
        getExpensesByCategory(category) {
            try {
                const expenses = this.getAllExpenses();
                return expenses.filter(exp => exp.category === category);
            } catch (error) {
                console.error('Error in getExpensesByCategory:', error);
                return [];
            }
        }
        
        // Get total spent
        async getTotalSpent(expenses = null) {
            try {
                const exp = expenses || this.getAllExpenses();
                return exp.reduce((total, expense) => total + (expense.amount || 0), 0);
            } catch (error) {
                console.error('Error in getTotalSpent:', error);
                return 0;
            }
        }
        
        // Get category breakdown
        async getCategoryBreakdown() {
            try {
                const expenses = this.getAllExpenses();
                const breakdown = {};
                
                expenses.forEach(expense => {
                    const category = expense.category || 'Lainnya';
                    if (!breakdown[category]) {
                        breakdown[category] = {
                            total: 0,
                            count: 0,
                            percentage: 0
                        };
                    }
                    breakdown[category].total += expense.amount || 0;
                    breakdown[category].count++;
                });
                
                // Calculate percentages
                const total = Object.values(breakdown).reduce((sum, cat) => sum + cat.total, 0);
                Object.keys(breakdown).forEach(category => {
                    breakdown[category].percentage = total > 0 ? 
                        Math.round((breakdown[category].total / total) * 100) : 0;
                });
                
                return breakdown;
            } catch (error) {
                console.error('Error in getCategoryBreakdown:', error);
                return {};
            }
        }
        
        // Get daily averages
        async getDailyAverages() {
            try {
                const expenses = this.getAllExpenses();
                
                if (expenses.length === 0) {
                    return {
                        daily: 0,
                        weekly: 0,
                        monthly: 0
                    };
                }
                
                // Group by date
                const dailyTotals = {};
                expenses.forEach(exp => {
                    if (exp.date) {
                        dailyTotals[exp.date] = (dailyTotals[exp.date] || 0) + (exp.amount || 0);
                    }
                });
                
                const daysWithExpenses = Object.keys(dailyTotals).length;
                const totalAmount = Object.values(dailyTotals).reduce((a, b) => a + b, 0);
                const dailyAverage = daysWithExpenses > 0 ? totalAmount / daysWithExpenses : 0;
                
                return {
                    daily: Math.round(dailyAverage),
                    weekly: Math.round(dailyAverage * 7),
                    monthly: Math.round(dailyAverage * 30)
                };
            } catch (error) {
                console.error('Error in getDailyAverages:', error);
                return {
                    daily: 0,
                    weekly: 0,
                    monthly: 0
                };
            }
        }
        
        // Export to CSV
        async exportToCSV() {
            try {
                const expenses = this.getAllExpenses();
                
                if (expenses.length === 0) {
                    return 'Tanggal,Kategori,Jumlah,Catatan\n';
                }
                
                const headers = ['Tanggal', 'Kategori', 'Jumlah', 'Catatan'];
                const rows = expenses.map(exp => [
                    exp.date || '',
                    exp.category || '',
                    exp.amount || 0,
                    exp.note || ''
                ]);
                
                const csvContent = [
                    headers.join(','),
                    ...rows.map(row => 
                        row.map(cell => 
                            `"${cell.toString().replace(/"/g, '""')}"`
                        ).join(',')
                    )
                ].join('\n');
                
                return csvContent;
            } catch (error) {
                console.error('Error in exportToCSV:', error);
                return 'Tanggal,Kategori,Jumlah,Catatan\n';
            }
        }
        
        // Clear all data
        clearAllData() {
            try {
                localStorage.removeItem(this.storageKey);
                return true;
            } catch (error) {
                console.error('Error in clearAllData:', error);
                return false;
            }
        }
        
        // Get statistics
        async getStatistics() {
            try {
                const expenses = this.getAllExpenses();
                const total = await this.getTotalSpent(expenses);
                const breakdown = await this.getCategoryBreakdown();
                const averages = await this.getDailyAverages();
                
                // Get largest expense
                const largestExpense = expenses.length > 0 ? 
                    expenses.reduce((max, exp) => (exp.amount || 0) > (max.amount || 0) ? exp : max, expenses[0]) : 
                    null;
                
                // Get most frequent category
                const categoryCounts = {};
                expenses.forEach(exp => {
                    const cat = exp.category || 'Lainnya';
                    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
                });
                
                const mostFrequentCategory = Object.entries(categoryCounts)
                    .sort((a, b) => b[1] - a[1])[0] || ['Tidak ada', 0];
                
                return {
                    totalExpenses: expenses.length,
                    totalAmount: total,
                    averagePerDay: averages.daily,
                    largestExpense: largestExpense,
                    mostFrequentCategory: mostFrequentCategory[0],
                    categoryBreakdown: breakdown,
                    startDate: expenses.length > 0 ? 
                        expenses[expenses.length - 1].date : null,
                    endDate: expenses.length > 0 ? 
                        expenses[0].date : null
                };
            } catch (error) {
                console.error('Error in getStatistics:', error);
                return {
                    totalExpenses: 0,
                    totalAmount: 0,
                    averagePerDay: 0,
                    largestExpense: null,
                    mostFrequentCategory: 'Tidak ada',
                    categoryBreakdown: {},
                    startDate: null,
                    endDate: null
                };
            }
        }
        
        // Search expenses
        searchExpenses(query) {
            try {
                const expenses = this.getAllExpenses();
                const lowerQuery = query.toLowerCase();
                
                return expenses.filter(exp => 
                    (exp.note && exp.note.toLowerCase().includes(lowerQuery)) ||
                    (exp.category && exp.category.toLowerCase().includes(lowerQuery)) ||
                    (exp.amount && exp.amount.toString().includes(query))
                );
            } catch (error) {
                console.error('Error in searchExpenses:', error);
                return [];
            }
        }
        
        // Get expenses grouped by date
        getExpensesGroupedByDate() {
            try {
                const expenses = this.getAllExpenses();
                const grouped = {};
                
                expenses.forEach(expense => {
                    const date = expense.date;
                    if (date) {
                        if (!grouped[date]) {
                            grouped[date] = {
                                date,
                                total: 0,
                                expenses: []
                            };
                        }
                        grouped[date].total += expense.amount || 0;
                        grouped[date].expenses.push(expense);
                    }
                });
                
                // Convert to array and sort by date descending
                return Object.values(grouped)
                    .sort((a, b) => new Date(b.date) - new Date(a.date));
            } catch (error) {
                console.error('Error in getExpensesGroupedByDate:', error);
                return [];
            }
        }
        
        // Get recent expenses (for dashboard)
        getRecentExpenses(limit = 5) {
            try {
                const expenses = this.getAllExpenses();
                return expenses.slice(0, limit);
            } catch (error) {
                console.error('Error in getRecentExpenses:', error);
                return [];
            }
        }
        
        // Get categories with totals (for charts)
        getCategoriesWithTotals() {
            try {
                const expenses = this.getAllExpenses();
                const categoryTotals = {};
                
                // Initialize all categories
                this.categories.forEach(category => {
                    categoryTotals[category] = 0;
                });
                
                // Add custom categories from expenses
                expenses.forEach(expense => {
                    const category = expense.category || 'Lainnya';
                    if (!categoryTotals[category]) {
                        categoryTotals[category] = 0;
                    }
                    categoryTotals[category] += expense.amount || 0;
                });
                
                // Convert to array for chart.js
                return {
                    labels: Object.keys(categoryTotals),
                    data: Object.values(categoryTotals),
                    colors: [
                        '#16A34A', // Makan - green
                        '#3B82F6', // Transportasi - blue
                        '#F59E0B', // Hiburan - orange
                        '#EC4899', // Belanja - pink
                        '#10B981', // Kesehatan - teal
                        '#6B7280'  // Lainnya - gray
                    ]
                };
            } catch (error) {
                console.error('Error in getCategoriesWithTotals:', error);
                return {
                    labels: this.categories,
                    data: this.categories.map(() => 0),
                    colors: ['#16A34A', '#3B82F6', '#F59E0B', '#EC4899', '#10B981', '#6B7280']
                };
            }
        }
    }
    
    // Assign to global window object (ONLY IF NOT ALREADY DEFINED)
    if (typeof window !== 'undefined' && !window.ExpenseService) {
        window.ExpenseService = ExpenseService;
        console.log('ExpenseService loaded successfully');
    }
    
})(); // END OF IIFE