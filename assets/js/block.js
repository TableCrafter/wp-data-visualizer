/**
 * ChartCrafter Gutenberg Block
 */
(function (blocks, editor, components, serverSideRender, element) {
    const el = element.createElement;
    const { InspectorControls } = editor;
    const { PanelBody, TextControl, SelectControl, ExternalLink } = components;

    blocks.registerBlockType('chartcrafter/visualizer', {
        title: 'ChartCrafter',
        description: 'Transform JSON data into stunning, interactive charts.',
        icon: el('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' },
            el('path', { d: 'M4 20H20', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
            el('path', { d: 'M7 16V10', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
            el('path', { d: 'M12 16V4', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
            el('path', { d: 'M17 16V8', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
            el('circle', { cx: 12, cy: 4, r: 2, fill: '#3498db' })
        ),
        category: 'widgets',

        attributes: {
            source: { type: 'string', default: '' },
            type: { type: 'string', default: 'bar' },
            height: { type: 'number', default: 400 },
            title: { type: 'string', default: '' },
            id: { type: 'string', default: '' }
        },

        edit: function (props) {
            const { attributes, setAttributes } = props;

            const updateSource = (value) => setAttributes({ source: value });
            const updateType = (value) => setAttributes({ type: value });
            const updateHeight = (value) => setAttributes({ height: parseInt(value) || 400 });
            const updateTitle = (value) => setAttributes({ title: value });

            return [
                el(InspectorControls, { key: 'controls' },
                    el(PanelBody, { title: 'Chart Settings', initialOpen: true },
                        el(TextControl, {
                            label: 'JSON Source URL',
                            value: attributes.source,
                            onChange: updateSource,
                            help: 'The URL of your JSON data source.'
                        }),
                        el(SelectControl, {
                            label: 'Quick Demo',
                            value: attributes.source,
                            options: window.chartcrafterData ? window.chartcrafterData.demoUrls : [],
                            onChange: updateSource,
                            help: 'Select a demo dataset to see it in action.'
                        }),
                        el(SelectControl, {
                            label: 'Chart Type',
                            value: attributes.type,
                            options: [
                                { label: 'Bar', value: 'bar' },
                                { label: 'Line', value: 'line' },
                                { label: 'Pie', value: 'pie' },
                                { label: 'Doughnut', value: 'doughnut' },
                                { label: 'Radar', value: 'radar' },
                                { label: 'Polar Area', value: 'polarArea' }
                            ],
                            onChange: updateType
                        }),
                        el(TextControl, {
                            label: 'Chart Title',
                            value: attributes.title,
                            onChange: updateTitle
                        }),
                        el(TextControl, {
                            label: 'Chart Height (px)',
                            value: attributes.height,
                            type: 'number',
                            onChange: updateHeight
                        }),
                        el('div', { className: 'chc-block-help', style: { marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '15px' } },
                            el('p', null, 'Powered by ChartCrafter Engine'),
                            el(ExternalLink, { href: 'https://github.com/TableCrafter/wp-data-visualizer' }, 'Documentation')
                        )
                    )
                ),
                el('div', { className: props.className, key: 'preview' },
                    el(serverSideRender, {
                        block: 'chartcrafter/visualizer',
                        attributes: attributes
                    })
                )
            ];
        },

        save: function () {
            return null;
        },
    });

    /**
     * Editor Preview Initialization
     */
    /**
     * Editor Preview Initialization
     */
    const initPreview = (container) => {
        if (!container) return;

        const configStr = container.getAttribute('data-config');
        if (!configStr) return;

        // Check if config has changed to avoid unnecessary re-renders
        // We store the hash of the current config to detect changes
        const currentConfigHash = btoa(configStr); // Simple base64 hash
        
        // If already initialized and config matches, skip
        if (container.dataset.chcInitialized === 'true' && container.dataset.chcHash === currentConfigHash) {
            return;
        }

        // Library check
        if (typeof window.ChartCrafter === 'undefined') {
            // Retry once if library is missing (race condition)
            if (!container.dataset.retrying) {
                container.dataset.retrying = 'true';
                setTimeout(() => initPreview(container), 500);
            }
            return;
        }

        try {
            const config = JSON.parse(configStr);
            console.log('ChartCrafter Block: Initializing', { type: config.type, source: config.source });

            // If we have an existing instance stored, try to destroy it cleanly
            if (container.chartCrafterInstance) {
                if (typeof container.chartCrafterInstance.destroy === 'function') {
                    container.chartCrafterInstance.destroy();
                }
                container.chartCrafterInstance = null;
            }

            // Clean container before re-init to ensure fresh canvas
            // ChartCrafter.init() does this, but being explicit helps avoid ghosts
            container.innerHTML = '';

            const instance = new window.ChartCrafter('#' + container.id, {
                source: config.source,
                type: config.type,
                height: config.height,
                title: config.title,
                fields: config.fields,
                api: {
                    proxy: {
                        url: chartcrafterData.ajaxUrl,
                        nonce: chartcrafterData.nonce
                    }
                }
            });

            // Store instance on DOM element for future cleanup
            container.chartCrafterInstance = instance;
            
            // Mark as initialized with current hash
            container.dataset.chcInitialized = 'true';
            container.dataset.chcHash = currentConfigHash;
            delete container.dataset.retrying;

        } catch (e) {
            console.error('ChartCrafter: Failed to parse block config', e);
            container.innerHTML = '<div class="chc-error"><p>Error initializing chart preview</p></div>';
        }
    };

    // Use MutationObserver to detect when SSR content is added to the DOM
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === 1) { // Element
                    if (node.classList.contains('chartcrafter-container')) {
                        initPreview(node);
                    } else {
                        const containers = node.querySelectorAll('.chartcrafter-container');
                        containers.forEach(initPreview);
                    }
                }
            });
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

})(
    window.wp.blocks,
    window.wp.blockEditor || window.wp.editor,
    window.wp.components,
    window.wp.serverSideRender,
    window.wp.element
);
