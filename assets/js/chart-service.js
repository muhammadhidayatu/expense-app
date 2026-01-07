// Chart Service - Handles all chart rendering
class ChartService {
    constructor() {
        this.charts = new Map();
        this.colors = {
            primary: '#16A34A',
            primaryLight: '#22C55E',
            primaryDark: '#15803D',
            success: '#10B981',
            warning: '#F59E0B',
            error: '#EF4444',
            info: '#3B82F6',
            gray: '#6B7280'
        };
    }

    // Render monthly expense chart
    renderMonthlyChart(canvasId, labels, data) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        // Destroy existing chart if exists
        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Pengeluaran Harian',
                    data: data,
                    backgroundColor: this.generateGradient(ctx, this.colors.primary),
                    borderColor: this.colors.primaryDark,
                    borderWidth: 1,
                    borderRadius: 6,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const value = context.raw;
                                return `Rp ${value.toLocaleString('id-ID')}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            callback: (value) => {
                                if (value >= 1000000) return `Rp${(value / 1000000).toFixed(1)}jt`;
                                if (value >= 1000) return `Rp${(value / 1000).toFixed(0)}rb`;
                                return `Rp${value}`;
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });

        this.charts.set(canvasId, chart);
        return chart;
    }

    // Render category pie chart
    renderCategoryChart(canvasId, categories, amounts) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        const backgroundColors = this.generateColors(categories.length);

        const chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: categories,
                datasets: [{
                    data: amounts,
                    backgroundColor: backgroundColors,
                    borderWidth: 2,
                    borderColor: '#ffffff',
                    hoverOffset: 15
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: 'circle',
                            font: {
                                family: 'Poppins, sans-serif',
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((value / total) * 100);
                                return `${label}: Rp ${value.toLocaleString('id-ID')} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        this.charts.set(canvasId, chart);
        return chart;
    }

    // Render line chart for trends
    renderTrendChart(canvasId, labels, data, label = 'Trend') {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        const chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: label,
                    data: data,
                    borderColor: this.colors.primary,
                    backgroundColor: this.hexToRgba(this.colors.primary, 0.1),
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: this.colors.primary,
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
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
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    }
                }
            }
        });

        this.charts.set(canvasId, chart);
        return chart;
    }

    // Render comparison chart
    renderComparisonChart(canvasId, currentData, previousData, labels) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Bulan Ini',
                        data: currentData,
                        backgroundColor: this.colors.primary,
                        borderRadius: 6
                    },
                    {
                        label: 'Bulan Lalu',
                        data: previousData,
                        backgroundColor: this.colors.gray,
                        borderRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: {
                            display: false
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top'
                    }
                }
            }
        });

        this.charts.set(canvasId, chart);
        return chart;
    }

    // Generate gradient for charts
    generateGradient(ctx, color) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, this.hexToRgba(color, 0.8));
        gradient.addColorStop(1, this.hexToRgba(color, 0.2));
        return gradient;
    }

    // Generate distinct colors for categories
    generateColors(count) {
        const colors = [
            '#16A34A', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6',
            '#EC4899', '#14B8A6', '#84CC16', '#F97316', '#6366F1'
        ];
        
        if (count <= colors.length) {
            return colors.slice(0, count);
        }
        
        // Generate additional colors if needed
        const additionalColors = [];
        for (let i = colors.length; i < count; i++) {
            const hue = (i * 137.508) % 360; // Golden angle approximation
            additionalColors.push(`hsl(${hue}, 70%, 60%)`);
        }
        
        return [...colors, ...additionalColors];
    }

    // Convert hex to rgba
    hexToRgba(hex, alpha = 1) {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    // Format currency for tooltips
    formatCurrency(value) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(value);
    }

    // Destroy all charts
    destroyAllCharts() {
        this.charts.forEach(chart => {
            chart.destroy();
        });
        this.charts.clear();
    }

    // Update chart data
    updateChartData(canvasId, newData, datasetIndex = 0) {
        const chart = this.charts.get(canvasId);
        if (chart) {
            chart.data.datasets[datasetIndex].data = newData;
            chart.update();
        }
    }

    // Update chart labels
    updateChartLabels(canvasId, newLabels) {
        const chart = this.charts.get(canvasId);
        if (chart) {
            chart.data.labels = newLabels;
            chart.update();
        }
    }

    // Export chart as image
    exportChartAsImage(canvasId, fileName = 'chart') {
        const chart = this.charts.get(canvasId);
        if (!chart) return null;

        const image = chart.toBase64Image();
        const link = document.createElement('a');
        link.href = image;
        link.download = `${fileName}-${new Date().toISOString().split('T')[0]}.png`;
        link.click();
        
        return image;
    }

    // Get chart data as JSON
    getChartData(canvasId) {
        const chart = this.charts.get(canvasId);
        if (!chart) return null;

        return {
            labels: chart.data.labels,
            datasets: chart.data.datasets.map(dataset => ({
                label: dataset.label,
                data: dataset.data
            }))
        };
    }
}

// Make ChartService available globally
window.ChartService = new ChartService();