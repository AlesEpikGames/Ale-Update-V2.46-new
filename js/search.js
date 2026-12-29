const GEOGRAPHY_PROXY_URL = '/proxy/';

const proxyFrame = document.querySelector('#search-frame');
const adCloseButton = document.querySelector('#search-ad-close');

if (!(proxyFrame instanceof HTMLIFrameElement)) {
    console.error('Search page is missing the proxy frame.');
} else {
    proxyFrame.src = GEOGRAPHY_PROXY_URL;
}

if (!(adCloseButton instanceof HTMLButtonElement)) {
    console.error('Search page is missing the ad close button.');
} else {
    let adsClosed = false;
    const bannerFrames = new Set();
    const adLayers = new Set();
    const watchedFrames = new WeakSet();
    const frameObservers = new WeakMap();

    const showAdCloseButton = () => {
        adCloseButton.hidden = false;
        if (document.body.lastElementChild !== adCloseButton) {
            document.body.append(adCloseButton);
        }
    };

    const isAdClickLayer = element => {
        if (!(element instanceof HTMLDivElement)) return false;

        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.position === 'fixed'
            && style.zIndex === '2147483647'
            && Number(style.opacity) <= 0.05
            && rect.width >= innerWidth
            && rect.height >= innerHeight
            && Boolean(element.querySelector('a[href]'));
    };

    const handleAdLayer = element => {
        if (!isAdClickLayer(element)) return;
        if (adsClosed) {
            element.remove();
            return;
        }

        adLayers.add(element);
        showAdCloseButton();
    };

    const watchBannerFrame = frame => {
        if (frame === proxyFrame || watchedFrames.has(frame)) return;
        const src = frame.getAttribute('src');
        if (src && src !== 'about:blank') return;

        watchedFrames.add(frame);
        const inspectBanner = () => {
            const currentSrc = frame.getAttribute('src');
            if (currentSrc && currentSrc !== 'about:blank') {
                frameObservers.get(frame)?.disconnect();
                frame.removeEventListener('load', inspectBanner);
                return;
            }

            const adDocument = frame.contentDocument;
            if (!adDocument?.querySelector('a img[width="320"][height="50"]')) return;

            frameObservers.get(frame)?.disconnect();
            frame.removeEventListener('load', inspectBanner);
            if (adsClosed) {
                frame.remove();
                return;
            }

            frame.classList.add('search-ad-banner');
            bannerFrames.add(frame);
            showAdCloseButton();
        };

        const observer = new MutationObserver(inspectBanner);
        frameObservers.set(frame, observer);
        frame.addEventListener('load', inspectBanner);
        const adDocument = frame.contentDocument;
        if (adDocument?.documentElement) {
            observer.observe(adDocument.documentElement, {
                childList: true,
                subtree: true
            });
        }
        inspectBanner();
    };

    const inspectNode = node => {
        if (!(node instanceof Element)) return;

        for (let current = node; current && current !== document.body; current = current.parentElement) {
            handleAdLayer(current);
        }
        node.querySelectorAll('div').forEach(handleAdLayer);

        if (node instanceof HTMLIFrameElement) watchBannerFrame(node);
        node.querySelectorAll('iframe').forEach(watchBannerFrame);
    };

    adCloseButton.addEventListener('click', () => {
        adsClosed = true;
        bannerFrames.forEach(frame => {
            frameObservers.get(frame)?.disconnect();
            frame.remove();
        });
        adLayers.forEach(layer => layer.remove());
        bannerFrames.clear();
        adLayers.clear();
        adCloseButton.hidden = true;
    });

    const adObserver = new MutationObserver(records => {
        records.forEach(record => {
            record.addedNodes.forEach(inspectNode);
        });
    });
    adObserver.observe(document.body, { childList: true, subtree: true });

    document.body.querySelectorAll('div, iframe').forEach(inspectNode);
}
