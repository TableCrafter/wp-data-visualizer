document.addEventListener('DOMContentLoaded', function () {
    const urlInput = document.getElementById('chc-preview-url');
    const typeSelect = document.getElementById('chc-type');
    const heightSelect = document.getElementById('chc-height');
    const previewBtn = document.getElementById('chc-preview-btn');
    const copyBtn = document.getElementById('chc-copy-shortcode');
    const shortcodeDisplay = document.getElementById('chc-shortcode-display');
    const container = document.getElementById('chc-preview-container');
    const demoLinks = document.querySelectorAll('.chc-demo-links a');

    if (!urlInput) return;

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
        link.addEventListener('click', function (e) {
            e.preventDefault();
            urlInput.value = this.dataset.url;
            typeSelect.value = this.dataset.type;
            updateShortcode();
            previewBtn.click();
        });
    });

    previewBtn.addEventListener('click', function () {
        const url = urlInput.value.trim();
        if (!url) {
            alert(chartcrafterAdmin.i18n.validUrl);
            return;
        }

        container.innerHTML = '';
        container.style.display = 'block';

        if (typeof ChartCrafter !== 'undefined') {
            const chartId = 'chc-preview-' + Date.now();
            container.innerHTML = `<div id="${chartId}" class="chartcrafter-container" style="height: ${heightSelect.value}px;">${chartcrafterAdmin.i18n.loading}</div>`;

            new ChartCrafter('#' + chartId, {
                source: url,
                type: typeSelect.value,
                height: parseInt(heightSelect.value),
                api: {
                    proxy: {
                        url: chartcrafterAdmin.ajaxUrl,
                        nonce: chartcrafterAdmin.nonce
                    }
                }
            });
        } else {
            container.innerHTML = `<div class="notice notice-error inline"><p>${chartcrafterAdmin.i18n.libNotLoaded}</p></div>`;
        }
    });

    copyBtn.addEventListener('click', function () {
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
                    alert(chartcrafterAdmin.i18n.copyFailed);
                    return;
                }
            }

            const originalText = copyBtn.innerText;
            copyBtn.innerText = chartcrafterAdmin.i18n.copied;
            setTimeout(() => copyBtn.innerText = originalText, 2000);
        };

        copyToClipboard(text);
    });
});
