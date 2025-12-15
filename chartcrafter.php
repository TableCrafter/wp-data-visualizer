<?php
/**
 * Plugin Name: ChartCrafter – JSON to Beautiful Charts
 * Plugin URI: https://github.com/fahdi/chartcrafter
 * Description: Transform JSON data into stunning, interactive charts. Supports line, bar, pie, doughnut, and more chart types.
 * Version: 1.0.0
 * Author: Fahd Murtaza
 * Author URI: https://github.com/fahdi
 * License: GPLv2 or later
 * Text Domain: chartcrafter
 */

if (!defined('ABSPATH')) {
    exit;
}

define('CHARTCRAFTER_VERSION', '1.0.0');
define('CHARTCRAFTER_URL', plugin_dir_url(__FILE__));
define('CHARTCRAFTER_PATH', plugin_dir_path(__FILE__));

class ChartCrafter {
    
    private static $instance = null;
    
    /**
     * Get singleton instance.
     * 
     * @return ChartCrafter
     */
    public static function get_instance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    /**
     * Constructor.
     */
    private function __construct() {
        add_action('wp_enqueue_scripts', array($this, 'register_assets'));
        add_action('admin_enqueue_scripts', array($this, 'register_assets'));
        add_shortcode('chartcrafter', array($this, 'render_chart'));
        add_action('admin_menu', array($this, 'add_admin_menu'));
    }

    /**
     * Add admin menu page.
     */
    public function add_admin_menu() {
        add_menu_page(
            __('ChartCrafter', 'chartcrafter'),
            __('ChartCrafter', 'chartcrafter'),
            'manage_options',
            'chartcrafter',
            array($this, 'render_admin_page'),
            'dashicons-chart-area',
            22
        );
    }

    /**
     * Render the admin dashboard page.
     */
    public function render_admin_page() {
        wp_enqueue_script('chartjs');
        wp_enqueue_script('chartcrafter-lib');
        wp_enqueue_style('chartcrafter-style');
        
        $sales_url = CHARTCRAFTER_URL . 'demo-data/sales.json';
        $traffic_url = CHARTCRAFTER_URL . 'demo-data/traffic.json';
        $revenue_url = CHARTCRAFTER_URL . 'demo-data/revenue.json';
        ?>
        <div class="wrap">
            <h1 class="wp-heading-inline"><?php esc_html_e('ChartCrafter', 'chartcrafter'); ?></h1>
            <p><?php esc_html_e('Transform JSON data into beautiful, interactive charts.', 'chartcrafter'); ?></p>
            <hr class="wp-header-end">

            <div class="chc-admin-layout" style="display: flex; gap: 20px; margin-top: 20px; align-items: flex-start;">
                
                <!-- Sidebar Controls -->
                <div class="chc-sidebar" style="flex: 0 0 350px;">
                    <!-- Configuration Card -->
                    <div class="card" style="margin: 0 0 20px 0; max-width: none;">
                        <h2><?php esc_html_e('Settings', 'chartcrafter'); ?></h2>
                        <div style="margin-bottom: 15px;">
                            <label for="chc-preview-url" style="font-weight: 600; display: block; margin-bottom: 5px;"><?php esc_html_e('Data Source URL', 'chartcrafter'); ?></label>
                            <input type="text" id="chc-preview-url" class="widefat" placeholder="https://api.example.com/data.json">
                            <p class="description"><?php esc_html_e('Must be a publicly accessible JSON endpoint.', 'chartcrafter'); ?></p>
                        </div>

                        <div style="margin-bottom: 15px;">
                            <label for="chc-type" style="font-weight: 600; display: block; margin-bottom: 5px;"><?php esc_html_e('Chart Type', 'chartcrafter'); ?></label>
                            <select id="chc-type" class="widefat">
                                <option value="line"><?php esc_html_e('Line Chart', 'chartcrafter'); ?></option>
                                <option value="bar"><?php esc_html_e('Bar Chart', 'chartcrafter'); ?></option>
                                <option value="pie"><?php esc_html_e('Pie Chart', 'chartcrafter'); ?></option>
                                <option value="doughnut"><?php esc_html_e('Doughnut Chart', 'chartcrafter'); ?></option>
                                <option value="radar"><?php esc_html_e('Radar Chart', 'chartcrafter'); ?></option>
                                <option value="polarArea"><?php esc_html_e('Polar Area Chart', 'chartcrafter'); ?></option>
                            </select>
                        </div>

                        <div style="margin-bottom: 15px;">
                            <label for="chc-height" style="font-weight: 600; display: block; margin-bottom: 5px;"><?php esc_html_e('Chart Height', 'chartcrafter'); ?></label>
                            <select id="chc-height" class="widefat">
                                <option value="300">300px</option>
                                <option value="400" selected>400px</option>
                                <option value="500">500px</option>
                                <option value="600">600px</option>
                            </select>
                        </div>
                        
                        <div style="display: flex; gap: 10px; margin-top: 15px;">
                            <button id="chc-preview-btn" class="button button-primary button-large" style="flex: 1;"><?php esc_html_e('Preview Chart', 'chartcrafter'); ?></button>
                        </div>
                    </div>

                    <!-- Usage info -->
                    <div class="card" style="margin: 0 0 20px 0; max-width: none;">
                        <h2><?php esc_html_e('Usage', 'chartcrafter'); ?></h2>
                        <p><?php esc_html_e('Copy the shortcode below:', 'chartcrafter'); ?></p>
                        <code id="chc-shortcode-display" style="display: block; padding: 10px; background: #f0f0f1; margin: 10px 0; font-size: 12px; word-break: break-all;">[chartcrafter source="..."]</code>
                        <button id="chc-copy-shortcode" class="button button-secondary" style="width: 100%;"><?php esc_html_e('Copy Shortcode', 'chartcrafter'); ?></button>
                    </div>

                    <!-- Demos -->
                    <div class="card" style="margin: 0; max-width: none;">
                        <h2><?php esc_html_e('Quick Demos', 'chartcrafter'); ?></h2>
                        <p><?php esc_html_e('Click a dataset to load:', 'chartcrafter'); ?></p>
                        <ul class="chc-demo-links" style="margin: 0;">
                            <li style="margin-bottom: 8px;"><a href="#" class="button" style="width: 100%; text-align: left;" data-url="<?php echo esc_url($sales_url); ?>" data-type="bar">📊 <?php esc_html_e('Monthly Sales (Bar)', 'chartcrafter'); ?></a></li>
                            <li style="margin-bottom: 8px;"><a href="#" class="button" style="width: 100%; text-align: left;" data-url="<?php echo esc_url($traffic_url); ?>" data-type="line">📈 <?php esc_html_e('Website Traffic (Line)', 'chartcrafter'); ?></a></li>
                            <li style="margin-bottom: 0;"><a href="#" class="button" style="width: 100%; text-align: left;" data-url="<?php echo esc_url($revenue_url); ?>" data-type="doughnut">🍩 <?php esc_html_e('Revenue Sources (Doughnut)', 'chartcrafter'); ?></a></li>
                        </ul>
                    </div>
                </div>

                <!-- Main Preview Area -->
                <div class="chc-preview-area" style="flex: 1; min-width: 0;">
                    <div class="card" style="margin: 0; max-width: none; min-height: 500px; display: flex; flex-direction: column;">
                        <h2 style="border-bottom: 1px solid #f0f0f1; padding-bottom: 15px; margin-bottom: 15px; margin-top: 0;"><?php esc_html_e('Live Preview', 'chartcrafter'); ?></h2>
                        
                        <div id="chc-preview-wrap" style="flex: 1; overflow: auto; background: #fff; padding: 20px;">
                            <div id="chc-preview-container" style="display: flex; align-items: center; justify-content: center; height: 100%; color: #666;">
                                <div style="text-align: center;">
                                    <span class="dashicons dashicons-chart-area" style="font-size: 48px; width: 48px; height: 48px; color: #ddd;"></span>
                                    <p><?php esc_html_e('Select a demo or enter a URL to generate a chart.', 'chartcrafter'); ?></p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <script>
            document.addEventListener('DOMContentLoaded', function() {
                const urlInput = document.getElementById('chc-preview-url');
                const typeSelect = document.getElementById('chc-type');
                const heightSelect = document.getElementById('chc-height');
                const previewBtn = document.getElementById('chc-preview-btn');
                const copyBtn = document.getElementById('chc-copy-shortcode');
                const shortcodeDisplay = document.getElementById('chc-shortcode-display');
                const container = document.getElementById('chc-preview-container');
                const demoLinks = document.querySelectorAll('.chc-demo-links a');

                function updateShortcode() {
                    const url = urlInput.value.trim() || 'URL';
                    const type = typeSelect.value;
                    const height = heightSelect.value;
                    shortcodeDisplay.innerText = `[chartcrafter source="${url}" type="${type}" height="${height}"]`;
                }

                urlInput.addEventListener('input', updateShortcode);
                typeSelect.addEventListener('change', updateShortcode);
                heightSelect.addEventListener('change', updateShortcode);

                demoLinks.forEach(link => {
                    link.addEventListener('click', function(e) {
                        e.preventDefault();
                        urlInput.value = this.dataset.url;
                        typeSelect.value = this.dataset.type;
                        updateShortcode();
                        previewBtn.click();
                    });
                });

                previewBtn.addEventListener('click', function() {
                    const url = urlInput.value.trim();
                    if (!url) {
                        alert('<?php echo esc_js(__('Please enter a valid URL', 'chartcrafter')); ?>');
                        return;
                    }

                    container.innerHTML = '';
                    container.style.display = 'block';
                    
                    if (typeof ChartCrafter !== 'undefined') {
                        const chartId = 'chc-preview-' + Date.now();
                        container.innerHTML = `<div id="${chartId}" class="chartcrafter-container" style="height: ${heightSelect.value}px;"><?php esc_html_e('Loading chart...', 'chartcrafter'); ?></div>`;
                        
                        new ChartCrafter({
                            selector: '#' + chartId,
                            source: url,
                            type: typeSelect.value,
                            height: parseInt(heightSelect.value)
                        });
                    } else {
                        container.innerHTML = '<div class="notice notice-error inline"><p><?php esc_html_e('ChartCrafter library not loaded.', 'chartcrafter'); ?></p></div>';
                    }
                });

                copyBtn.addEventListener('click', function() {
                    const text = shortcodeDisplay.innerText;
                    
                    const copyToClipboard = async (text) => {
                        try {
                            if (navigator.clipboard && window.isSecureContext) {
                                await navigator.clipboard.writeText(text);
                            } else {
                                throw new Error('Clipboard API unavailable');
                            }
                        } catch (err) {
                            const textArea = document.createElement("textarea");
                            textArea.value = text;
                            textArea.style.position = "fixed";
                            textArea.style.left = "-9999px";
                            document.body.appendChild(textArea);
                            textArea.focus();
                            textArea.select();
                            try {
                                document.execCommand('copy');
                                textArea.remove();
                            } catch (e) {
                                textArea.remove();
                                alert('<?php echo esc_js(__('Failed to copy. Please copy manually.', 'chartcrafter')); ?>');
                                return;
                            }
                        }
                        
                        const originalText = copyBtn.innerText;
                        copyBtn.innerText = '<?php echo esc_js(__('Copied!', 'chartcrafter')); ?>';
                        setTimeout(() => copyBtn.innerText = originalText, 2000);
                    };

                    copyToClipboard(text);
                });
            });
            </script>
        </div>
        <?php
    }
    
    /**
     * Register assets.
     */
    public function register_assets() {
        // Chart.js from CDN
        wp_register_script(
            'chartjs',
            'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
            array(),
            '4.4.1',
            true
        );
        
        wp_register_script(
            'chartcrafter-lib',
            CHARTCRAFTER_URL . 'assets/js/chartcrafter.js',
            array('chartjs'),
            CHARTCRAFTER_VERSION,
            true
        );
        
        wp_register_style(
            'chartcrafter-style',
            CHARTCRAFTER_URL . 'assets/css/chartcrafter.css',
            array(),
            CHARTCRAFTER_VERSION
        );
    }
    
    /**
     * Shortcode to render the chart container.
     * 
     * @param array $atts Shortcode attributes.
     * @return string HTML output.
     */
    public function render_chart($atts) {
        $atts = shortcode_atts(array(
            'source' => '',
            'id' => 'chc-' . uniqid(),
            'type' => 'bar',
            'height' => 400,
            'title' => '',
            'labels_field' => 'labels',
            'data_field' => 'data',
            'datasets_field' => 'datasets'
        ), $atts, 'chartcrafter');
        
        $atts['source'] = esc_url_raw($atts['source']);
        $atts['type'] = sanitize_key($atts['type']);
        $atts['height'] = absint($atts['height']);
        
        if (empty($atts['source'])) {
            return '<p>' . esc_html__('Error: ChartCrafter requires a "source" attribute.', 'chartcrafter') . '</p>';
        }
        
        wp_enqueue_script('chartjs');
        wp_enqueue_script('chartcrafter-lib');
        wp_enqueue_style('chartcrafter-style');
        
        $config = array(
            'source' => $atts['source'],
            'type' => $atts['type'],
            'height' => $atts['height'],
            'title' => sanitize_text_field($atts['title']),
            'fields' => array(
                'labels' => sanitize_key($atts['labels_field']),
                'data' => sanitize_key($atts['data_field']),
                'datasets' => sanitize_key($atts['datasets_field'])
            )
        );
        
        ob_start();
        ?>
        <div id="<?php echo esc_attr($atts['id']); ?>" class="chartcrafter-container" style="height: <?php echo esc_attr($atts['height']); ?>px;">
            <?php esc_html_e('Loading ChartCrafter...', 'chartcrafter'); ?>
        </div>
        <script>
            document.addEventListener('DOMContentLoaded', function() {
                if (typeof ChartCrafter !== 'undefined') {
                    new ChartCrafter({
                        selector: '#<?php echo esc_js($atts['id']); ?>',
                        source: '<?php echo esc_js($atts['source']); ?>',
                        type: '<?php echo esc_js($atts['type']); ?>',
                        height: <?php echo esc_js($atts['height']); ?>,
                        title: '<?php echo esc_js($config['title']); ?>',
                        fields: <?php echo wp_json_encode($config['fields']); ?>
                    });
                }
            });
        </script>
        <?php
        return ob_get_clean();
    }
}

ChartCrafter::get_instance();
