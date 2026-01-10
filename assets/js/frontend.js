document.addEventListener('DOMContentLoaded', function () {
    const containers = document.querySelectorAll('.chartcrafter-container');

    containers.forEach(container => {
        if (typeof ChartCrafter !== 'undefined') {
            const config = JSON.parse(container.dataset.config || '{}');

            new ChartCrafter('#' + container.id, {
                source: config.source,
                type: config.type,
                height: parseInt(config.height),
                title: config.title,
                fields: config.fields,
                api: {
                    proxy: {
                        url: chartcrafterData.ajaxUrl,
                        nonce: chartcrafterData.nonce
                    }
                }
            });
        }
    });
});
