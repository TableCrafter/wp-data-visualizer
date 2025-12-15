/**
 * ChartCrafter - JSON to Beautiful Charts
 * A wrapper around Chart.js for easy JSON-to-chart rendering.
 * 
 * @version 1.0.0
 * @license GPLv2 or later
 */

(function (global) {
    'use strict';

    // Default color palette
    var defaultColors = [
        'rgba(59, 130, 246, 0.8)',   // Blue
        'rgba(16, 185, 129, 0.8)',   // Green
        'rgba(245, 158, 11, 0.8)',   // Amber
        'rgba(239, 68, 68, 0.8)',    // Red
        'rgba(139, 92, 246, 0.8)',   // Purple
        'rgba(236, 72, 153, 0.8)',   // Pink
        'rgba(20, 184, 166, 0.8)',   // Teal
        'rgba(251, 146, 60, 0.8)',   // Orange
        'rgba(34, 197, 94, 0.8)',    // Emerald
        'rgba(99, 102, 241, 0.8)'    // Indigo
    ];

    var borderColors = defaultColors.map(function (c) {
        return c.replace('0.8', '1');
    });

    /**
     * ChartCrafter Constructor
     * @param {Object} options - Configuration options
     */
    function ChartCrafter(options) {
        this.options = Object.assign({
            selector: null,
            source: null,
            type: 'bar',
            height: 400,
            title: '',
            fields: {
                labels: 'labels',
                data: 'data',
                datasets: 'datasets'
            }
        }, options);

        if (!this.options.selector || !this.options.source) {
            console.error('ChartCrafter: selector and source are required');
            return;
        }

        this.container = document.querySelector(this.options.selector);
        if (!this.container) {
            console.error('ChartCrafter: Container not found:', this.options.selector);
            return;
        }

        this.chart = null;
        this.init();
    }

    /**
     * Initialize the chart
     */
    ChartCrafter.prototype.init = function () {
        this.container.innerHTML = '<div class="chc-loading"><div class="chc-spinner"></div><p>Loading chart...</p></div>';
        this.fetchData();
    };

    /**
     * Fetch JSON data from source
     */
    ChartCrafter.prototype.fetchData = function () {
        var self = this;

        fetch(this.options.source)
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('Network response was not ok: ' + response.status);
                }
                return response.json();
            })
            .then(function (data) {
                self.renderChart(data);
            })
            .catch(function (error) {
                console.error('ChartCrafter fetch error:', error);
                self.container.innerHTML = '<div class="chc-error"><p>Error loading data: ' + error.message + '</p></div>';
            });
    };

    /**
     * Get nested value from object using dot notation
     */
    ChartCrafter.prototype.getNestedValue = function (obj, path) {
        if (!path) return null;
        var keys = path.split('.');
        var value = obj;
        for (var i = 0; i < keys.length; i++) {
            if (value && typeof value === 'object' && keys[i] in value) {
                value = value[keys[i]];
            } else {
                return null;
            }
        }
        return value;
    };

    /**
     * Parse data into Chart.js format
     */
    ChartCrafter.prototype.parseData = function (data) {
        var fields = this.options.fields;
        var chartData = {
            labels: [],
            datasets: []
        };

        // Try to get labels
        var labels = this.getNestedValue(data, fields.labels);
        if (labels && Array.isArray(labels)) {
            chartData.labels = labels;
        }

        // Check for datasets array (multi-series data)
        var datasets = this.getNestedValue(data, fields.datasets);
        if (datasets && Array.isArray(datasets)) {
            chartData.datasets = datasets.map(function (ds, index) {
                return {
                    label: ds.label || 'Dataset ' + (index + 1),
                    data: ds.data || [],
                    backgroundColor: ds.backgroundColor || defaultColors[index % defaultColors.length],
                    borderColor: ds.borderColor || borderColors[index % borderColors.length],
                    borderWidth: ds.borderWidth || 2,
                    fill: ds.fill !== undefined ? ds.fill : false,
                    tension: ds.tension || 0.4
                };
            });
        } else {
            // Single dataset format
            var dataValues = this.getNestedValue(data, fields.data);
            if (dataValues && Array.isArray(dataValues)) {
                var isPieType = ['pie', 'doughnut', 'polarArea'].indexOf(this.options.type) !== -1;

                chartData.datasets.push({
                    label: this.options.title || 'Data',
                    data: dataValues,
                    backgroundColor: isPieType ? defaultColors.slice(0, dataValues.length) : defaultColors[0],
                    borderColor: isPieType ? borderColors.slice(0, dataValues.length) : borderColors[0],
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4
                });
            }
        }

        // If still no labels, try to extract from array of objects
        if (chartData.labels.length === 0 && Array.isArray(data)) {
            chartData.labels = data.map(function (item, index) {
                return item.label || item.name || item.month || item.date || 'Item ' + (index + 1);
            });

            // Extract values
            var values = data.map(function (item) {
                return item.value || item.count || item.amount || item.total || 0;
            });

            var isPieType = ['pie', 'doughnut', 'polarArea'].indexOf(this.options.type) !== -1;

            chartData.datasets = [{
                label: this.options.title || 'Data',
                data: values,
                backgroundColor: isPieType ? defaultColors.slice(0, values.length) : defaultColors[0],
                borderColor: isPieType ? borderColors.slice(0, values.length) : borderColors[0],
                borderWidth: 2,
                fill: false,
                tension: 0.4
            }];
        }

        return chartData;
    };

    /**
     * Render the chart
     */
    ChartCrafter.prototype.renderChart = function (data) {
        var self = this;
        var chartData = this.parseData(data);

        if (!chartData.labels.length && !chartData.datasets.length) {
            this.container.innerHTML = '<div class="chc-error"><p>No valid chart data found</p></div>';
            return;
        }

        // Create canvas
        this.container.innerHTML = '';
        var canvas = document.createElement('canvas');
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        this.container.appendChild(canvas);

        // Chart configuration
        var config = {
            type: this.options.type,
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 12
                            }
                        }
                    },
                    title: {
                        display: !!this.options.title,
                        text: this.options.title,
                        font: {
                            size: 16,
                            weight: 'bold'
                        },
                        padding: {
                            bottom: 20
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        cornerRadius: 8,
                        titleFont: {
                            size: 14
                        },
                        bodyFont: {
                            size: 13
                        }
                    }
                },
                scales: this.getScalesConfig()
            }
        };

        // Create chart
        this.chart = new Chart(canvas.getContext('2d'), config);
    };

    /**
     * Get scales configuration based on chart type
     */
    ChartCrafter.prototype.getScalesConfig = function () {
        var hiddenScaleTypes = ['pie', 'doughnut', 'polarArea', 'radar'];

        if (hiddenScaleTypes.indexOf(this.options.type) !== -1) {
            return {};
        }

        return {
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    font: {
                        size: 11
                    }
                }
            },
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(0, 0, 0, 0.05)'
                },
                ticks: {
                    font: {
                        size: 11
                    }
                }
            }
        };
    };

    /**
     * Destroy the chart
     */
    ChartCrafter.prototype.destroy = function () {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
    };

    // Expose to global scope
    global.ChartCrafter = ChartCrafter;

})(typeof window !== 'undefined' ? window : this);
