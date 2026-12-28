/* Iris homepage flavor interaction only. Browser geometry and console timing
   alone cannot distinguish DevTools from zoom, sidebars or rendering load. */
window.addEventListener("load", () => {
    const touchDevice = (navigator.maxTouchPoints || 0) > 0 && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const mobileAgent = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    if (touchDevice || mobileAgent) return;

    // A web page cannot query DevTools directly. Prefer a shortcut, but some
    // browsers consume it and send only a dock resize and a focus transfer.
    const measure = () => ({
        width: window.innerWidth, height: window.innerHeight,
        outerW: window.outerWidth, outerH: window.outerHeight,
        scale: window.devicePixelRatio, zoom: window.visualViewport?.scale
    });
    let lastReaction = -Infinity;
    let pending, previous = measure(), shortcut, dock, blurredAt = -Infinity;
    function docked(before, panelOnly = false) {
        const now = measure();
        if (document.hidden || before.scale !== now.scale || before.zoom !== now.zoom ||
            before.outerW !== now.outerW || before.outerH !== now.outerH) return false;
        const dw = before.width - now.width, dh = before.height - now.height;
        // Without a shortcut, exclude ordinary narrow sidebars and small toolbars.
        const width = panelOnly ? Math.max(400, before.width * .25) : 220;
        const height = panelOnly ? Math.max(220, before.height * .23) : 150;
        return (dw >= width && Math.abs(dh) <= 24) || (dh >= height && Math.abs(dw) <= 24);
    }
    function reset(){
        clearTimeout(pending);
        shortcut = dock = null;
        blurredAt = -Infinity;
        previous = measure();
    }
    const checkDevTools = () => {
        const now = performance.now();
        if (!dock || now - lastReaction < 5000) return;
        const before = dock.before;
        const key = shortcut && dock.time - shortcut.time >= 0 && dock.time - shortcut.time <= 2500
            ? shortcut.event : null;
        const confirmed = () => {
            if (!docked(before, !key)) return false;
            if (key) return !key.defaultPrevented;
            return Math.abs(blurredAt - dock.time) <= 1200 && !document.hasFocus() &&
                document.activeElement?.tagName !== 'IFRAME';
        };
        if (!confirmed()) return;
        clearTimeout(pending);
        pending = setTimeout(() => {
            if (!confirmed()) return;
            if (window.IrisIdentity && window.IrisIdentity.mode === 'owner') return;
            lastReaction = performance.now();

            // Clear and print messages once
            console.clear();
            const logs = [
                "%cACCESS DENIED",
                "%cUnauthorized development access detected.\nTerminal access revoked.",
                "%c>>> IRIS: Oh, peeking under the hood? You sure you can handle what's under there? <<<"
            ];
            const styles = [
                "color:#ff0000;font-size:50px;font-weight:bold;text-shadow:2px 2px 0px #000000;",
                "color:#ff0000;font-size:16px;font-family:monospace;",
                "color:#00ff00;font-size:14px;font-family:'Courier New',monospace;background:#000;padding:5px;border:1px solid #00ff00;text-shadow:0 0 5px #00ff00;"
            ];
            logs.forEach((msg, i) => console.log(msg, styles[i]));

            // Spacer to keep message visible at bottom
            for (let i = 0; i < 20; i++) console.log(" ");

            // Trigger Iris chat
            pending = setTimeout(() => {
                if (!confirmed() || window.IrisIdentity?.mode === 'owner') return;
                const chatContainer = document.getElementById('chatContainer');
                if (chatContainer && chatContainer.style.display === 'none') {
                    toggleChat();
                }

                // Get varied greeting from backend
                fetch(`${window.IRIS_LEGACY_API_BASE ?? window.IRIS_API_BASE ?? ''}/api/chat/greeting`)
                    .then(response => response.json())
                    .then(data => {
                        setTimeout(() => {
                            addMessage(data.message, false);
                        }, 1000);
                    })
                    .catch(() => {
                        setTimeout(() => {
                            addMessage("Neural interface online. What brings you to the District today?", false);
                        }, 1000);
                    });

                // Get devtools message from backend
                fetch(`${window.IRIS_LEGACY_API_BASE ?? window.IRIS_API_BASE ?? ''}/api/devtools/message`)
                    .then(response => response.json())
                    .then(data => {
                        setTimeout(() => {
                            addMessage(data.message, false);
                        }, 3000);
                    })
                    .catch(() => {
                        setTimeout(() => {
                            addMessage("I see you've opened the dev console. Curious minds make dangerous allies.", false);
                        }, 3000);
                    });
            }, 650);
        }, 850);
    };

    window.addEventListener('keydown', event => {
        if (!event.isTrusted || event.repeat || event.defaultPrevented || document.hidden) return;
        if (window.IrisIdentity && window.IrisIdentity.mode === 'owner') return;
        const f12 = event.key === 'F12' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
        const inspect = ['KeyI','KeyJ','KeyC'].includes(event.code) &&
            ((event.ctrlKey && event.shiftKey && !event.metaKey && !event.altKey) ||
             (event.metaKey && event.altKey && !event.ctrlKey && !event.shiftKey));
        if (f12 || inspect) shortcut = {event, time: performance.now()};
    });
    window.addEventListener('resize', event => {
        if (!event.isTrusted) return;
        const before = previous;
        previous = measure();
        if (dock && docked(dock.before)) return;
        clearTimeout(pending);
        dock = docked(before) ? {before, time: performance.now()} : null;
        checkDevTools();
    });
    window.addEventListener('blur', event => {
        if (!event.isTrusted || document.hidden) return;
        blurredAt = performance.now();
        checkDevTools();
    });
    window.addEventListener('focus', () => { blurredAt = -Infinity; });
    window.addEventListener('pagehide', reset);
    window.addEventListener('pageshow', reset);
    document.addEventListener('visibilitychange', reset);
});
