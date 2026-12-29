(() => {
    const tabCloaks = {
        classroom: {
            title: 'Home - Classroom',
            icon: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Google_Classroom_Logo.svg/3840px-Google_Classroom_Logo.svg.png'
        },
        drive: {
            title: 'Home - Google Drive',
            icon: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Google_Drive_icon_(2026).svg/1280px-Google_Drive_icon_(2026).svg.png'
        },
        clever: {
            title: 'Resources',
            icon: 'https://support.highlandschools.org/wp-content/uploads/2020/11/clever1.png'
        },
        iready: {
            title: 'Math Home Page, i-Ready',
            icon: 'https://image.winudf.com/v2/image1/Y29tLmJybmJ5LmlyZWFkeV9pY29uXzE1NzMyNTgzODRfMDAy/icon.png?w=340&fakeurl=1'
        }
    };
    const savedTabCloak = localStorage.getItem('homeTabCloak');
    const tabCloak = tabCloaks[savedTabCloak];

    if (tabCloak) {
        const applyTabCloak = () => {
            if (document.title !== tabCloak.title) {
                document.title = tabCloak.title;
            }

            let favicon = document.querySelector('link[rel~="icon"]');
            if (!favicon) {
                favicon = document.createElement('link');
                favicon.rel = 'icon';
                document.head.appendChild(favicon);
            }
            if (favicon.href !== tabCloak.icon) {
                favicon.href = tabCloak.icon;
            }
        };

        applyTabCloak();
        new MutationObserver(applyTabCloak).observe(document, {
            attributes: true,
            attributeFilter: ['href'],
            characterData: true,
            childList: true,
            subtree: true
        });
    }

    if (!document.getElementById('page-transition-script')) {
        const pageTransitionScript = document.createElement('script');
        pageTransitionScript.id = 'page-transition-script';
        pageTransitionScript.src = new URL('page-transition.js', document.currentScript.src).href;
        document.body.appendChild(pageTransitionScript);
    }

    const addAdScripts = () => {
        if (window.isMenuPreview
            || new URLSearchParams(window.location.search).get('menuPreview') === '1'
            || !document.body) {
            return;
        }

        [
            {
                id: 'site-ad-abscloud',
                src: 'https://abscloud.org/1/b4b373c6423dd3ba6e0288c477809d08'
            },
            {
                id: 'site-ad-bauval',
                src: 'https://bauval.org/14/5678d89fd563210c85b822386bc52274'
            },
            {
                id: 'site-ad-banner',
                src: 'https://bauval.org/22/28c7f214646fb93ed001e797783ac8d2',
                options: {
                    key: '28c7f214646fb93ed001e797783ac8d2',
                    format: 'iframe',
                    height: 50,
                    width: 320,
                    params: {}
                }
            }
        ].forEach(({ id, src, options }) => {
            if (document.getElementById(id)) return;

            if (options) {
                window.atOptions = options;
            }
            const adScript = document.createElement('script');
            adScript.id = id;
            adScript.setAttribute('data-cfasync', 'false');
            adScript.src = src;
            document.body.appendChild(adScript);
        });
    };

    if (document.body) {
        addAdScripts();
    } else {
        document.addEventListener('DOMContentLoaded', addAdScripts, { once: true });
    }
})();
