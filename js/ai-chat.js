(() => {
    const script = document.currentScript;
    if (!script) return;

    const endpoint = 'https://epik-ai.alessandro-abril.workers.dev/';
    const isChatPage = document.body.classList.contains('ai-chat-page');
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('../css/ai-chat.css', script.src).href;
    document.head.appendChild(stylesheet);
    if (window.isMenuPreview) return;

    const panel = document.createElement('section');
    panel.className = `ai-chat-panel${isChatPage ? ' ai-chat-panel--page' : ''}`;
    panel.id = 'ai-chat-panel';
    panel.hidden = !isChatPage;
    panel.setAttribute('role', isChatPage ? 'main' : 'dialog');
    panel.setAttribute('aria-labelledby', 'ai-chat-title');
    panel.innerHTML = `
        <header class="ai-chat-header">
            <div class="ai-chat-header__intro">
                <h2 id="ai-chat-title">Ask Epik AI</h2>
                <button class="ai-chat-face-button" type="button" aria-label="Make the Epik face wobble; drag a corner to stretch it">
                    <img class="ai-chat-face-image" src="https://www.pngmart.com/files/23/Epic-Face-PNG-Clipart.png" alt="">
                </button>
            </div>
        </header>
        <div class="ai-chat-messages" role="log" aria-live="polite" aria-relevant="additions"></div>
        <form class="ai-chat-form">
            <label class="ai-chat-label" for="ai-chat-input">Your Message</label>
            <p class="ai-chat-disclaimer">AI can be wrong. Passwords are like toothbrushes, don't share 'em!</p>
            <textarea id="ai-chat-input" rows="2" maxlength="4000" required></textarea>
            <button class="ai-chat-send" type="submit">Send</button>
        </form>
    `;
    document.body.appendChild(panel);

    const messages = panel.querySelector('.ai-chat-messages');
    const input = panel.querySelector('#ai-chat-input');
    const form = panel.querySelector('.ai-chat-form');
    const faceButton = panel.querySelector('.ai-chat-face-button');
    const faceImage = panel.querySelector('.ai-chat-face-image');
    const triggers = new Set();
    let cornerDrag = null;
    let ignoreNextFaceClick = false;

    faceButton.addEventListener('click', event => {
        if (ignoreNextFaceClick) {
            ignoreNextFaceClick = false;
            return;
        }
        const bounds = faceButton.getBoundingClientRect();
        const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
        const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
        const horizontalSide = x < 0.5 ? -1 : 1;
        const verticalSide = y < 0.5 ? -1 : 1;
        const angle = horizontalSide === verticalSide ? 2.5 : -2.5;
        faceImage.style.transformOrigin = `${x * 100}% ${y * 100}%`;
        faceImage.style.setProperty('--face-wobble-angle', `${angle}deg`);
        faceImage.style.setProperty('--face-wobble-rebound', `${angle * -0.4}deg`);
        faceImage.style.setProperty('--face-wobble-settle', `${angle * 0.15}deg`);
        faceImage.classList.remove('jelly');
        void faceImage.offsetWidth;
        faceImage.classList.add('jelly');
    });

    faceImage.addEventListener('animationend', event => {
        if (event.animationName === 'aiFaceJelly') {
            faceImage.classList.remove('jelly');
            faceImage.style.transformOrigin = '';
            faceImage.style.removeProperty('--face-wobble-angle');
            faceImage.style.removeProperty('--face-wobble-rebound');
            faceImage.style.removeProperty('--face-wobble-settle');
        }
        if (event.animationName === 'aiFaceRelease') {
            faceImage.classList.remove('released');
            faceImage.style.removeProperty('--release-scale-x');
            faceImage.style.removeProperty('--release-scale-y');
            faceImage.style.removeProperty('--release-rotate-a');
            faceImage.style.removeProperty('--release-rotate-b');
            faceImage.style.removeProperty('--release-rotate-c');
            faceImage.style.transformOrigin = '';
        }
    });
    faceImage.addEventListener('dragstart', event => event.preventDefault());

    faceButton.addEventListener('pointerdown', event => {
        const bounds = faceButton.getBoundingClientRect();
        const fromLeft = event.clientX <= bounds.left + bounds.width * 0.28;
        const fromRight = event.clientX >= bounds.right - bounds.width * 0.28;
        const fromTop = event.clientY <= bounds.top + bounds.height * 0.28;
        const fromBottom = event.clientY >= bounds.bottom - bounds.height * 0.28;
        if (!(fromLeft || fromRight) || !(fromTop || fromBottom)) return;

        faceImage.classList.remove('jelly', 'released');
        faceImage.style.transform = '';
        faceImage.style.removeProperty('--release-scale-x');
        faceImage.style.removeProperty('--release-scale-y');
        faceImage.style.removeProperty('--release-rotate-a');
        faceImage.style.removeProperty('--release-rotate-b');
        faceImage.style.removeProperty('--release-rotate-c');
        faceImage.style.removeProperty('--face-wobble-angle');
        faceImage.style.removeProperty('--face-wobble-rebound');
        faceImage.style.removeProperty('--face-wobble-settle');
        cornerDrag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            width: bounds.width,
            height: bounds.height,
            fromLeft,
            fromTop,
            scaleX: 1,
            scaleY: 1,
            moved: false
        };
        faceImage.style.transformOrigin = `${fromLeft ? 'right' : 'left'} ${fromTop ? 'bottom' : 'top'}`;
        faceButton.setPointerCapture(event.pointerId);
    });

    faceButton.addEventListener('pointermove', event => {
        if (!cornerDrag || event.pointerId !== cornerDrag.pointerId) return;
        const deltaX = cornerDrag.fromLeft ? cornerDrag.startX - event.clientX : event.clientX - cornerDrag.startX;
        const deltaY = cornerDrag.fromTop ? cornerDrag.startY - event.clientY : event.clientY - cornerDrag.startY;
        if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) cornerDrag.moved = true;
        const scaleX = Math.min(1.6, Math.max(1, 1 + deltaX / cornerDrag.width * 1.2));
        const scaleY = Math.min(1.6, Math.max(1, 1 + deltaY / cornerDrag.height * 1.2));
        cornerDrag.scaleX = scaleX;
        cornerDrag.scaleY = scaleY;
        faceImage.style.transform = `scale(${scaleX}, ${scaleY})`;
    });

    function finishFaceDrag(event) {
        if (!cornerDrag || event.pointerId !== cornerDrag.pointerId) return;
        const completedDrag = cornerDrag;
        ignoreNextFaceClick = completedDrag.moved;
        if (ignoreNextFaceClick) window.setTimeout(() => { ignoreNextFaceClick = false; }, 0);
        cornerDrag = null;
        faceImage.style.transform = '';
        if (completedDrag.moved) {
            faceImage.style.setProperty('--release-scale-x', completedDrag.scaleX);
            faceImage.style.setProperty('--release-scale-y', completedDrag.scaleY);
            const direction = completedDrag.fromLeft === completedDrag.fromTop ? 1 : -1;
            const amount = Math.min(6, Math.max(1.5, ((completedDrag.scaleX - 1) + (completedDrag.scaleY - 1)) * 10));
            const angle = direction * amount;
            faceImage.style.setProperty('--release-rotate-a', `${angle}deg`);
            faceImage.style.setProperty('--release-rotate-b', `${angle * -0.42}deg`);
            faceImage.style.setProperty('--release-rotate-c', `${angle * 0.15}deg`);
            void faceImage.offsetWidth;
            faceImage.classList.add('released');
        } else {
            faceImage.style.transformOrigin = '';
        }
    }

    faceButton.addEventListener('pointerup', finishFaceDrag);
    faceButton.addEventListener('pointercancel', finishFaceDrag);

    function addTrigger(button) {
        if (triggers.has(button)) return;
        triggers.add(button);
        if (isChatPage) {
            button.setAttribute('aria-controls', panel.id);
            button.setAttribute('aria-expanded', 'true');
        }
        button.addEventListener('click', () => {
            if (isChatPage) {
                input.focus();
            } else {
                window.location.href = new URL('../ai.html', script.src).href;
            }
        });
    }

    function addSidebarTrigger() {
        const sidebarPanel = document.querySelector('.overlay-sidebar .overlay-panel');
        if (!sidebarPanel || sidebarPanel.querySelector('.ai-chat-sidebar-trigger')) return;

        const button = document.createElement('button');
        button.className = 'ai-chat-sidebar-trigger';
        button.type = 'button';
        button.title = 'Ask Epik AI';
        button.setAttribute('aria-label', 'Ask Epik AI');
        button.innerHTML = '<span class="ai-chat-sidebar-icon" aria-hidden="true">AI</span><span>Ask Epik AI</span>';
        sidebarPanel.appendChild(button);
        addTrigger(button);
    }

    const homeButton = document.querySelector('#ai-chat-home-button');
    if (homeButton) addTrigger(homeButton);
    addSidebarTrigger();

    if (!document.querySelector('.overlay-sidebar') && document.body.classList.contains('home-page')) {
        const sidebarObserver = new MutationObserver(() => {
            if (document.querySelector('.overlay-sidebar')) {
                addSidebarTrigger();
                sidebarObserver.disconnect();
            }
        });
        sidebarObserver.observe(document.body, { childList: true, subtree: true });
    }

    function appendMessage(text, kind, makePlayLinks = false) {
        const message = document.createElement('p');
        message.className = `ai-chat-message ai-chat-message--${kind}`;

        if (!makePlayLinks) {
            message.textContent = text;
        } else {
            const gamePath = /\/gameiframecontain\/[A-Za-z0-9_-]+\.html/g;
            let lastIndex = 0;
            for (const match of text.matchAll(gamePath)) {
                message.append(document.createTextNode(text.slice(lastIndex, match.index)));
                const link = document.createElement('a');
                link.href = match[0];
                link.className = 'ai-chat-play-link';
                link.textContent = 'Play';
                message.append(link);
                lastIndex = match.index + match[0].length;
            }
            message.append(document.createTextNode(text.slice(lastIndex)));
        }

        messages.appendChild(message);
        messages.scrollTop = messages.scrollHeight;
        return message;
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const content = input.value.trim();
        if (!content) return;

        panel.classList.add('has-started');
        faceButton.hidden = true;
        appendMessage(content, 'user');
        input.value = '';
        const pendingMessage = appendMessage('Thinking…', 'assistant');
        const sendButton = form.querySelector('.ai-chat-send');
        sendButton.disabled = true;

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [{ role: 'user', content }]
                })
            });
            if (!response.ok) {
                throw new Error(`The AI service returned HTTP ${response.status}.`);
            }

            const data = await response.json();
            if (typeof data.reply !== 'string') {
                throw new Error('The AI service did not return a reply.');
            }
            pendingMessage.remove();
            appendMessage(data.reply, 'assistant', true);
        } catch (error) {
            pendingMessage.textContent = error instanceof Error
                ? `Sorry, I couldn't get a reply. ${error.message}`
                : "Sorry, I couldn't get a reply. Please try again.";
        } finally {
            sendButton.disabled = false;
            input.focus();
        }
    });

    if (isChatPage) input.focus();
})();
