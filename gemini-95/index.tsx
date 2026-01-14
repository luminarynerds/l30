/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import '@tailwindcss/browser';

//Gemini 95 was fully vibe-coded by @ammaar and @olacombe, while we don't endorse code quality, we thought it was a fun demonstration of what's possible with the model when a Designer and PM jam.
//An homage to an OS that inspired so many of us!

// Define the dosInstances object to fix type errors
const dosInstances: Record<string, { initialized: boolean }> = {};

// --- DOM Element References ---
const desktop = document.getElementById('desktop') as HTMLDivElement;
const windows = document.querySelectorAll('.window') as NodeListOf<HTMLDivElement>;
const icons = document.querySelectorAll('.icon') as NodeListOf<HTMLDivElement>; // This is a NodeList
const startMenu = document.getElementById('start-menu') as HTMLDivElement;
const startButton = document.getElementById('start-button') as HTMLButtonElement;
const taskbarAppsContainer = document.getElementById('taskbar-apps') as HTMLDivElement;
const paintAssistant = document.getElementById('paint-assistant') as HTMLDivElement;
const assistantBubble = paintAssistant?.querySelector('.assistant-bubble') as HTMLDivElement;
const taskbarClock = document.getElementById('taskbar-clock') as HTMLDivElement;
const textIncreaseButton = document.getElementById('text-increase-button') as HTMLButtonElement;
const textDecreaseButton = document.getElementById('text-decrease-button') as HTMLButtonElement;
const highContrastButton = document.getElementById('high-contrast-button') as HTMLButtonElement;


// --- State Variables ---
let activeWindow: HTMLDivElement | null = null;
let highestZIndex: number = 20; // Start z-index for active windows
const openApps = new Map<string, { windowEl: HTMLDivElement; taskbarButton: HTMLButtonElement }>(); // Store open apps and their elements
let geminiInstance: any | null = null; // Store the initialized Gemini AI instance
let paintCritiqueIntervalId: number | null = null; // Timer for paint critiques

// Store ResizeObservers to disconnect them later
const paintResizeObserverMap = new Map<Element, ResizeObserver>();

// --- Minesweeper Game State Variables ---
let minesweeperTimerInterval: number | null = null;
let minesweeperTimeElapsed: number = 0;
let minesweeperFlagsPlaced: number = 0;
let minesweeperGameOver: boolean = false;
let minesweeperMineCount: number = 10; // Default for 9x9
let minesweeperGridSize: { rows: number, cols: number } = { rows: 9, cols: 9 }; // Default 9x9
let minesweeperFirstClick: boolean = true; // To ensure first click is never a mine

// --- YouTube Player State ---
// @ts-ignore: YT will be defined by the YouTube API script
const youtubePlayers: Record<string, YT.Player | null> = {};
let ytApiLoaded = false;
let ytApiLoadingPromise: Promise<void> | null = null;

const DEFAULT_YOUTUBE_VIDEO_ID = 'WXuK6gekU1Y'; // Default video for GemPlayer ("Never Gonna Give You Up")

// --- Accessibility State ---
const TEXT_SCALE_CLASSES = ['text-scale-default', 'text-scale-large', 'text-scale-xlarge', 'text-scale-xxlarge'];
let currentTextScaleIndex = 0;
const HIGH_CONTRAST_CLASS = 'high-contrast';

// --- Core Functions ---

/** Sets focus to a sensible element within an app window */
function focusAppWindow(windowElement: HTMLDivElement): void {
    const appName = windowElement.id;
    let focusTarget: HTMLElement | null = null;

    switch (appName) {
        case 'gemini':
            focusTarget = windowElement.querySelector('.gemini-chat-input');
            break;
        case 'geminiHelper':
            focusTarget = windowElement.querySelector('.gemini-helper-input');
            break;
        case 'notepad':
            focusTarget = windowElement.querySelector('.notepad-textarea');
            break;
        case 'chrome':
            focusTarget = windowElement.querySelector('.browser-address-bar');
            break;
        case 'minesweeper':
            focusTarget = windowElement.querySelector('#minesweeper-board .minesweeper-cell[tabindex="0"]') || windowElement.querySelector('.minesweeper-reset-button');
            break;
        case 'mediaPlayer':
            focusTarget = windowElement.querySelector('.media-player-input');
            break;
        case 'paint':
            focusTarget = windowElement.querySelector('#paint-canvas');
            break;
        case 'myComputer':
            focusTarget = windowElement.querySelector('#c-drive-icon[tabindex="0"]') || windowElement;
            break;
        default:
            // For windows like Doom, imageViewer, or if no specific target, focus the window itself.
            // Ensure the window has tabindex="-1" to be programmatically focusable.
            focusTarget = windowElement;
            break;
    }

    if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus();
    } else {
        // Fallback to window itself if it's focusable
        if (typeof windowElement.focus === 'function') {
            windowElement.focus();
        }
    }
}


/** Brings a window to the front and sets it as active */
function bringToFront(windowElement: HTMLDivElement): void {
    if (activeWindow === windowElement && !windowElement.classList.contains('maximized') && highestZIndex.toString() === windowElement.style.zIndex) {
        focusAppWindow(windowElement); // Ensure focus even if already active
        return;
    }


    if (activeWindow && activeWindow !== windowElement) {
        activeWindow.classList.remove('active');
        activeWindow.setAttribute('aria-hidden', 'true'); // Mark inactive window as hidden to AT
        const appName = activeWindow.id;
        if (openApps.has(appName)) {
            openApps.get(appName)?.taskbarButton.classList.remove('active');
            openApps.get(appName)?.taskbarButton.setAttribute('aria-pressed', 'false');
        }
    }

    highestZIndex++;
    windowElement.style.zIndex = highestZIndex.toString();
    windowElement.classList.add('active');
    windowElement.removeAttribute('aria-hidden'); // Mark active window as visible
    activeWindow = windowElement;

    const appNameRef = windowElement.id;
    if (openApps.has(appNameRef)) {
        openApps.get(appNameRef)?.taskbarButton.classList.add('active');
        openApps.get(appNameRef)?.taskbarButton.setAttribute('aria-pressed', 'true');
    }
     if ((appNameRef === 'doom' || appNameRef === 'wolf3d') && dosInstances[appNameRef]) {
        const container = document.getElementById(`${appNameRef}-container`); // This ID might need checking
        const canvas = container?.querySelector('canvas');
        canvas?.focus();
     } else {
        focusAppWindow(windowElement);
     }
}

/** Opens an application window */
async function openApp(appName: string): Promise<void> {
    const windowElement = document.getElementById(appName) as HTMLDivElement | null;
    if (!windowElement) {
        console.error(`Window element not found for app: ${appName}`);
        return;
    }

    if (openApps.has(appName)) {
        windowElement.style.display = 'flex';
        bringToFront(windowElement);
        return;
    }

    windowElement.style.display = 'flex';
    windowElement.setAttribute('tabindex', '-1'); // Make window programmatically focusable

    // Set ARIA labels for window controls
    const windowTitleSpan = windowElement.querySelector('.window-title') as HTMLSpanElement;
    const windowTitleText = windowTitleSpan ? windowTitleSpan.textContent || appName : appName;

    const minimizeButton = windowElement.querySelector('.window-minimize') as HTMLButtonElement;
    if (minimizeButton) minimizeButton.setAttribute('aria-label', `Minimize ${windowTitleText} window`);
    const maximizeButton = windowElement.querySelector('.window-maximize') as HTMLButtonElement;
    if (maximizeButton) maximizeButton.setAttribute('aria-label', `Maximize ${windowTitleText} window`);
    const closeButtonEl = windowElement.querySelector('.window-close') as HTMLButtonElement;
    if (closeButtonEl) closeButtonEl.setAttribute('aria-label', `Close ${windowTitleText} window`);


    bringToFront(windowElement);

    const taskbarButton = document.createElement('button');
    taskbarButton.classList.add('taskbar-app');
    taskbarButton.dataset.appName = appName;

    let iconSrc = '';
    let title = appName;
    const iconElement = findIconElement(appName);
    if (iconElement) {
        const img = iconElement.querySelector('img');
        const span = iconElement.querySelector('span');
        if(img) iconSrc = img.src;
        if(span) title = span.textContent || appName;
    } else { // Fallback for apps opened via start menu
         switch(appName) {
            case 'myComputer': iconSrc = 'https://storage.googleapis.com/gemini-95-icons/mycomputer.png'; title = 'My Gemtop'; break;
            case 'chrome': iconSrc = 'https://storage.googleapis.com/gemini-95-icons/chrome-icon-2.png'; title = 'Chrome'; break;
            case 'notepad': iconSrc = 'https://storage.googleapis.com/gemini-95-icons/GemNotes.png'; title = 'GemNotes'; break;
            case 'paint': iconSrc = 'https://storage.googleapis.com/gemini-95-icons/gempaint.png'; title = 'GemPaint'; break;
            case 'doom': iconSrc = 'https://64.media.tumblr.com/1d89dfa76381e5c14210a2149c83790d/7a15f84c681c1cf9-c1/s540x810/86985984be99d5591e0cbc0dea6f05ffa3136dac.png'; title = 'Doom II'; break;
            case 'gemini': iconSrc = 'https://storage.googleapis.com/gemini-95-icons/GeminiChatRetro.png'; title = 'Gemini App'; break;
            case 'minesweeper': iconSrc = 'https://storage.googleapis.com/gemini-95-icons/gemsweeper.png'; title = 'GemSweeper'; break;
            case 'imageViewer': iconSrc = 'https://win98icons.alexmeub.com/icons/png/display_properties-4.png'; title = 'Image Viewer'; break;
            case 'mediaPlayer': iconSrc = 'https://storage.googleapis.com/gemini-95-icons/ytmediaplayer.png'; title = 'GemPlayer'; break;
            case 'geminiHelper': iconSrc = 'https://win98icons.alexmeub.com/icons/png/help_book_computer-1.png'; title = 'Gemini Helper'; break;
         }
    }
    taskbarButton.setAttribute('aria-label', `${title} application`);
    taskbarButton.setAttribute('aria-pressed', 'true');


    if (iconSrc) {
        const img = document.createElement('img');
        img.src = iconSrc;
        img.alt = ''; // Alt text is on the button itself via aria-label
        taskbarButton.appendChild(img);
    }
    taskbarButton.appendChild(document.createTextNode(title));

    taskbarButton.addEventListener('click', () => {
        if (windowElement === activeWindow && windowElement.style.display !== 'none' && !windowElement.classList.contains('maximized')) {
             minimizeApp(appName);
        } else {
            windowElement.style.display = 'flex';
            bringToFront(windowElement);
        }
    });

    taskbarAppsContainer.appendChild(taskbarButton);
    openApps.set(appName, { windowEl: windowElement, taskbarButton: taskbarButton });

    if (appName === 'chrome') {
        await initAiBrowser(windowElement);
    }
    else if (appName === 'notepad') {
        await initNotepadStory(windowElement);
    }
    else if (appName === 'paint') {
        initSimplePaintApp(windowElement);
        if (paintAssistant) paintAssistant.classList.add('visible');
        if (assistantBubble) assistantBubble.textContent = 'Warming up my judging circuits...';
        if (paintCritiqueIntervalId) clearInterval(paintCritiqueIntervalId);
        paintCritiqueIntervalId = window.setInterval(critiquePaintDrawing, 15000);
    }
    else if (appName === 'doom' && !dosInstances['doom']) {
        const doomContainer = document.getElementById('doom-content') as HTMLDivElement;
        if (doomContainer) {
            doomContainer.innerHTML = '<iframe src="https://js-dos.com/games/doom.exe.html" width="100%" height="100%" frameborder="0" scrolling="no" allowfullscreen title="Doom II game"></iframe>';
            dosInstances['doom'] = { initialized: true };
        }
    } else if (appName === 'gemini') {
        await initGeminiChat(windowElement);
    } else if (appName === 'geminiHelper') {
        await initGeminiHelperApp(windowElement);
    }
    else if (appName === 'minesweeper') {
        initMinesweeperGame(windowElement);
    }
    else if (appName === 'myComputer') {
        initMyComputer(windowElement);
    }
    else if (appName === 'mediaPlayer') {
        await initMediaPlayer(windowElement);
    }
    focusAppWindow(windowElement);
}

/** Closes an application window */
function closeApp(appName: string): void {
    const appData = openApps.get(appName);
    if (!appData) return;

    const { windowEl, taskbarButton } = appData;

    windowEl.style.display = 'none';
    windowEl.classList.remove('active');
    windowEl.classList.remove('maximized'); // Ensure maximized state is cleared on close
    windowEl.setAttribute('aria-hidden', 'true');
    delete windowEl.dataset.originalRect;
    const maximizeButton = windowEl.querySelector('.window-maximize') as HTMLButtonElement;
    if (maximizeButton) {
      maximizeButton.innerHTML = '□';
      const windowTitleText = windowEl.querySelector('.window-title')?.textContent || appName;
      maximizeButton.setAttribute('aria-label', `Maximize ${windowTitleText} window`);
    }


    taskbarButton.remove();
    openApps.delete(appName);

    if (dosInstances[appName]) {
        const container = document.getElementById(`${appName}-content`);
        if (container) container.innerHTML = '';
        delete dosInstances[appName];
    }

    if (appName === 'paint') {
        if (paintCritiqueIntervalId) {
            clearInterval(paintCritiqueIntervalId);
            paintCritiqueIntervalId = null;
            if (paintAssistant) paintAssistant.classList.remove('visible');
        }
         const paintContent = appData.windowEl.querySelector('.window-content') as HTMLDivElement | null;
         if (paintContent && paintResizeObserverMap.has(paintContent)) {
             paintResizeObserverMap.get(paintContent)?.disconnect();
             paintResizeObserverMap.delete(paintContent);
         }
    }

    if (appName === 'minesweeper') {
        if (minesweeperTimerInterval) {
            clearInterval(minesweeperTimerInterval);
            minesweeperTimerInterval = null;
        }
    }

    if (appName === 'mediaPlayer') {
        const player = youtubePlayers[appName];
        if (player) {
            try {
                if (typeof player.stopVideo === 'function') player.stopVideo();
                if (typeof player.destroy === 'function') player.destroy();
            } catch (e) {
                console.warn("Error stopping/destroying media player:", e);
            }
            delete youtubePlayers[appName];
        }
        const playerDivId = `youtube-player-${appName}`;
        const playerDiv = document.getElementById(playerDivId) as HTMLDivElement | null;
        if (playerDiv) {
            playerDiv.innerHTML = `<p class="media-player-status-message">Player closed. Enter a YouTube URL to load.</p>`;
        }
        const mediaPlayerWindow = document.getElementById('mediaPlayer');
        if (mediaPlayerWindow) {
            const playBtn = mediaPlayerWindow.querySelector('#media-player-play') as HTMLButtonElement;
            const pauseBtn = mediaPlayerWindow.querySelector('#media-player-pause') as HTMLButtonElement;
            const stopBtn = mediaPlayerWindow.querySelector('#media-player-stop') as HTMLButtonElement;
            if (playBtn) playBtn.disabled = true;
            if (pauseBtn) pauseBtn.disabled = true;
            if (stopBtn) stopBtn.disabled = true;
        }
    }


    if (activeWindow === windowEl) {
        activeWindow = null;
        let nextAppToActivate: HTMLDivElement | null = null;
        let maxZ = -1;
        openApps.forEach((data) => {
             const z = parseInt(data.windowEl.style.zIndex || '0', 10);
             if (z > maxZ) {
                 maxZ = z;
                 nextAppToActivate = data.windowEl;
             }
        });
        if (nextAppToActivate) {
            bringToFront(nextAppToActivate);
        } else {
            // Focus desktop or start button if no other apps are open
            startButton.focus();
        }
    }
}

/** Minimizes an application window */
function minimizeApp(appName: string): void {
    const appData = openApps.get(appName);
    if (!appData) return;

    const { windowEl, taskbarButton } = appData;

    windowEl.style.display = 'none';
    windowEl.classList.remove('active');
    windowEl.setAttribute('aria-hidden', 'true');
    taskbarButton.classList.remove('active');
    taskbarButton.setAttribute('aria-pressed', 'false');


    if (activeWindow === windowEl) {
        activeWindow = null;
         let nextAppToActivateName: string | null = null;
         let maxZ = 0;
         openApps.forEach((data, name) => {
             if (data.windowEl.style.display !== 'none') {
                 const z = parseInt(data.windowEl.style.zIndex || '0', 10);
                 if (z > maxZ) {
                     maxZ = z;
                     nextAppToActivateName = name;
                 }
             }
         });
         if (nextAppToActivateName && openApps.has(nextAppToActivateName)) {
             bringToFront(openApps.get(nextAppToActivateName)!.windowEl);
         } else {
             startButton.focus(); // Focus start button if no other window to activate
         }
    }
}

/** Toggles the maximized state of an application window */
function toggleMaximizeApp(appName: string): void {
    const appData = openApps.get(appName);
    if (!appData) return;
    const { windowEl } = appData;
    const taskbarEl = document.getElementById('taskbar') as HTMLElement;
    const taskbarHeight = taskbarEl ? taskbarEl.offsetHeight : 36;
    const maximizeButton = windowEl.querySelector('.window-maximize') as HTMLButtonElement;
    const windowTitleText = windowEl.querySelector('.window-title')?.textContent || appName;


    if (windowEl.classList.contains('maximized')) {
        windowEl.classList.remove('maximized');
        const originalRect = JSON.parse(windowEl.dataset.originalRect || '{}');
        windowEl.style.top = originalRect.top || '50px';
        windowEl.style.left = originalRect.left || '100px';
        windowEl.style.width = originalRect.width || '320px';
        windowEl.style.height = originalRect.height || '240px';
        delete windowEl.dataset.originalRect;

        if (maximizeButton) {
            maximizeButton.innerHTML = '□';
            maximizeButton.setAttribute('aria-label', `Maximize ${windowTitleText} window`);
        }

    } else {
        windowEl.dataset.originalRect = JSON.stringify({
            top: windowEl.style.top,
            left: windowEl.style.left,
            width: windowEl.style.width || `${windowEl.offsetWidth}px`,
            height: windowEl.style.height || `${windowEl.offsetHeight}px`
        });

        windowEl.classList.add('maximized');
        windowEl.style.top = '0px';
        windowEl.style.left = '0px';
        windowEl.style.width = '100vw';
        windowEl.style.height = `calc(100vh - ${taskbarHeight}px)`;

        if (maximizeButton) {
            maximizeButton.innerHTML = '❐';
            maximizeButton.setAttribute('aria-label', `Restore ${windowTitleText} window`);
        }
    }
    bringToFront(windowEl);
}


// --- Gemini Chat Specific Functions ---
async function initGeminiChat(windowElement: HTMLDivElement): Promise<void> {
    const historyDiv = windowElement.querySelector('.gemini-chat-history') as HTMLDivElement;
    const inputEl = windowElement.querySelector('.gemini-chat-input') as HTMLInputElement;
    const sendButton = windowElement.querySelector('.gemini-chat-send') as HTMLButtonElement;

    if (!historyDiv || !inputEl || !sendButton) {
        console.error("Gemini chat elements not found in window:", windowElement.id);
        return;
    }

    function addChatMessageToHistory(container: HTMLDivElement, text: string, className: string = '') {
        const p = document.createElement('p');
        if (className) p.classList.add(className);
        p.textContent = text;
        container.appendChild(p);
        container.scrollTop = container.scrollHeight;
    }

    addChatMessageToHistory(historyDiv, "Initializing AI...", "system-message");

    const sendMessage = async () => {
        if (!geminiInstance) {
            const initSuccess = await initializeGeminiIfNeeded('initGeminiChat');
            if (!initSuccess) {
                addChatMessageToHistory(historyDiv, "Error: Failed to initialize AI.", "error-message");
                return;
            }
            const initMsg = Array.from(historyDiv.children).find(el => el.textContent?.includes("Initializing AI..."));
            if (initMsg) initMsg.remove();
            addChatMessageToHistory(historyDiv, "AI Ready.", "system-message");
        }

        const message = inputEl.value.trim();
        if (!message) return;

        addChatMessageToHistory(historyDiv, `You: ${message}`, "user-message");
        inputEl.value = '';
        inputEl.disabled = true;
        sendButton.disabled = true;

        try {
             // @ts-ignore
            const chat = geminiInstance.chats.create({ model: 'gemini-2.5-flash-preview-04-17' });
             // @ts-ignore
            const resultStream = await chat.sendMessageStream({message: message});
            let fullResponse = "";
            addChatMessageToHistory(historyDiv, "Gemini: ", "gemini-message");
            const lastMessageElement = historyDiv.lastElementChild as HTMLParagraphElement | null;
            for await (const chunk of resultStream) {
                 const chunkText = chunk.text || "";
                 fullResponse += chunkText;
                 if (lastMessageElement) {
                    lastMessageElement.textContent += chunkText;
                    historyDiv.scrollTop = historyDiv.scrollHeight;
                 }
            }
        } catch (error: any) {
            addChatMessageToHistory(historyDiv, `Error: ${error.message || 'Failed to get response.'}`, "error-message");
        } finally {
             inputEl.disabled = false; sendButton.disabled = false; inputEl.focus();
        }
    };
    sendButton.onclick = sendMessage;
    inputEl.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } };
    inputEl.disabled = false; sendButton.disabled = false;
    // focusAppWindow(windowElement); // Called by openApp
}

/** Handles Notepad story generation */
async function initNotepadStory(windowElement: HTMLDivElement): Promise<void> {
    const textarea = windowElement.querySelector('.notepad-textarea') as HTMLTextAreaElement;
    const storyButton = windowElement.querySelector('.notepad-story-button') as HTMLButtonElement;
    if (!textarea || !storyButton) return;

    storyButton.addEventListener('click', async () => {
        const currentText = textarea.value;
        textarea.value = currentText + "\n\nGenerating story... Please wait...\n\n";
        textarea.scrollTop = textarea.scrollHeight;
        storyButton.disabled = true; storyButton.textContent = "Working...";
        try {
            if (!geminiInstance) {
                if (!await initializeGeminiIfNeeded('initNotepadStory')) throw new Error("Failed to initialize Gemini API.");
            }
            const prompt = "Write me a short creative story (250-300 words) with an unexpected twist ending. Make it engaging and suitable for all ages.";
             // @ts-ignore
            const resultStream = await geminiInstance.models.generateContentStream({ model: 'gemini-2.5-flash-preview-04-17', contents: prompt });
            textarea.value = currentText + "\n\n";
            for await (const chunk of resultStream) {
                 textarea.value += chunk.text || "";
                 textarea.scrollTop = textarea.scrollHeight;
            }
            textarea.value += "\n\n";
        } catch (error: any) {
            textarea.value = currentText + "\n\nError: " + (error.message || "Failed to generate story.") + "\n\n";
        } finally {
            storyButton.disabled = false; storyButton.textContent = "Generate Story";
            textarea.scrollTop = textarea.scrollHeight;
            textarea.focus();
        }
    });
    // focusAppWindow(windowElement); // Called by openApp
}

/** Helper to parse JSON response from Gemini, handling potential markdown fences */
function parseGeminiJsonResponse(responseText: string): any {
    let jsonStr = responseText.trim();
    // Match optional language fence with multiline content without using the /s flag
    const fenceRegex = /^```(\w*)?\s*\n?([\s\S]*?)\n?\s*```$/;
    const match = jsonStr.match(fenceRegex);
    if (match && match[2]) {
        jsonStr = match[2].trim();
    }
    try {
        return JSON.parse(jsonStr);
    } catch (e) {
        console.error("Failed to parse JSON response:", jsonStr, e);
        throw new Error("AI returned invalid JSON data.");
    }
}


/** Initializes the AI Browser functionality with image generation */
async function initAiBrowser(windowElement: HTMLDivElement): Promise<void> {
    const addressBar = windowElement.querySelector('.browser-address-bar') as HTMLInputElement;
    const goButton = windowElement.querySelector('.browser-go-button') as HTMLButtonElement;
    const iframe = windowElement.querySelector('#browser-frame') as HTMLIFrameElement;
    const loadingEl = windowElement.querySelector('.browser-loading') as HTMLDivElement;
    const DIAL_UP_SOUND_URL = 'https://www.soundjay.com/communication/dial-up-modem-01.mp3';
    let dialUpAudio: HTMLAudioElement | null = null;

    if (!addressBar || !goButton || !iframe || !loadingEl) return;

    async function navigateToUrl(url: string): Promise<void> {
        if (!url.startsWith('http://') && !url.startsWith('https://') && url !== 'about:blank') url = 'https://' + url;
        let domain = "this website";
        if (url !== 'about:blank') {
            try {
                const urlObj = new URL(url);
                domain = urlObj.hostname;
            } catch (e) {
                console.warn("Invalid URL for domain extraction, using generic prompt:", url);
            }
        }


        loadingEl.innerHTML = `
            <style>
                .dialup-animation .dot { animation: dialup-blink 1.4s infinite both; }
                .dialup-animation .dot:nth-child(2) { animation-delay: 0.2s; }
                .dialup-animation .dot:nth-child(3) { animation-delay: 0.4s; }
                @keyframes dialup-blink { 0%, 80%, 100% { opacity: 0; } 40% { opacity: 1; } }
                .browser-loading p { margin: 5px 0; }
                .browser-loading .small-text { font-size: 0.8em; color: #aaa; }
            </style>
            <img src="https://d112y698adiu2z.cloudfront.net/photos/production/software_photos/000/948/341/datas/original.gif" alt="Dial-up modem animation"/>
            <p>Connecting to ${domain}<span class="dialup-animation"><span class="dot">.</span><span class="dot">.</span><span class="dot">.</span></span></p>
        `;
        loadingEl.style.display = 'flex';

        try {
            if (!dialUpAudio) { dialUpAudio = new Audio(DIAL_UP_SOUND_URL); dialUpAudio.loop = true; }
            await dialUpAudio.play();
        } catch (audioError) { console.error("Dial-up sound error:", audioError); }

        try {
            if (!geminiInstance) {
                if (!await initializeGeminiIfNeeded('initAiBrowser')) {
                    iframe.srcdoc = '<html><body>AI Initialization Error</body></html>';
                    loadingEl.style.display = 'none'; return;
                }
            }

            const websiteContentPrompt = `
            You are a 90s web designer. Your task is to create content for a website about "${domain}".
            Your response MUST be a valid JSON object with exactly two keys:
            1. "html_content": A string containing the full HTML code for a 90s-style webpage. This HTML MUST include:
               - Garish 90s styling (e.g., neon colors, system fonts like Arial or Times New Roman, maybe even Comic Sans if appropriate for the theme).
               - Use of tables for layout if it fits the retro feel.
               - Content specifically relevant to "${domain}".
               - At least one scrolling marquee element.
               - Some retro emojis, ASCII art, or small decorative GIFs (use placeholder text like "[GIF: dancing baby]" if actual GIFs are not possible).
               - Some blinking text effect (can be simulated with CSS or noted with a comment).
               - A visitor counter (e.g., a static number like "Visitor #9342").
               - An "Under Construction" banner or image placeholder comment (e.g., "<!-- UNDER_CONSTRUCTION_SIGN_HERE -->").
               - The overall feel should be fun, humorous, and reminiscent of a personal or small business website from around 1996.
               - The HTML should include a placeholder comment "<!-- MAIN_IMAGE_HERE -->" where a thematically relevant image will be inserted.
            2. "image_search_prompt": A concise string (5-10 words) that can be used to generate a relevant retro, pixelated, or 90s-style image for this website. Example: "pixel art computer monitor", "retro flaming logo for gaming website", "cheesy 90s graphic for business consultant".

            Ensure the JSON is well-formed and the HTML content is a complete, usable HTML document.
            `;
            // @ts-ignore
            const contentResponse = await geminiInstance.models.generateContent({
                model: 'gemini-2.5-flash-preview-04-17',
                contents: websiteContentPrompt,
                config: { temperature: 0.8, responseMimeType: "application/json" }
            });

            const parsedData = parseGeminiJsonResponse(contentResponse.text);
            let htmlContent = parsedData.html_content || `<html><body>Error: AI did not provide HTML for ${domain}.</body></html>`;
            const imagePrompt = parsedData.image_search_prompt || `retro ${domain} graphic`;

            // @ts-ignore
            const imageGenResponse = await geminiInstance.models.generateImages({
                model: 'imagen-3.0-generate-002',
                prompt: imagePrompt,
                config: { numberOfImages: 1, outputMimeType: 'image/png' },
            });

            let imageUrl = "https://win98icons.alexmeub.com/icons/png/offline_web_page-0.png";
            if (imageGenResponse.generatedImages && imageGenResponse.generatedImages.length > 0 && imageGenResponse.generatedImages[0].image.imageBytes) {
                 const base64ImageBytes = imageGenResponse.generatedImages[0].image.imageBytes;
                 imageUrl = `data:image/png;base64,${base64ImageBytes}`;
            }

            const imgTag = `<img src="${imageUrl}" alt="${imagePrompt}" style="max-width:80%; display:block; margin:10px auto; border: 3px ridge gray;">`;
            if (htmlContent.includes('<!-- MAIN_IMAGE_HERE -->')) {
                htmlContent = htmlContent.replace('<!-- MAIN_IMAGE_HERE -->', imgTag);
            } else {
                if (htmlContent.includes('</h1>')) {
                    htmlContent = htmlContent.replace(/(<\/h1>)/i, `$1\n${imgTag}`);
                } else {
                    htmlContent = htmlContent.replace(/(<body>)/i, `$1\n${imgTag}`);
                }
            }
            if (!htmlContent.toLowerCase().includes("<html")) {
                htmlContent = `<!DOCTYPE html><html><head><title>${domain}</title><style>body{font-family:"Comic Sans MS", "Arial", sans-serif;background:lime;color:blue;}marquee{background:yellow;color:red;}img{max-width:80%; display:block; margin:10px auto; border: 3px ridge gray;}</style></head><body><marquee>Welcome to ${domain}!</marquee><h1>${domain}</h1><div>${htmlContent}</div></body></html>`;
            }


            iframe.srcdoc = htmlContent;
            addressBar.value = url;

        } catch (e: any) {
            console.error("Error in navigateToUrl:", e);
            iframe.srcdoc = `<html><body><h1>Error Generating Site</h1><p>${e.message}</p><p>Please try a different URL or check your API key.</p></body></html>`;
        } finally {
            loadingEl.style.display = 'none';
            if (dialUpAudio) { dialUpAudio.pause(); dialUpAudio.currentTime = 0; }
            addressBar.focus();
        }
    }
    goButton.addEventListener('click', () => navigateToUrl(addressBar.value));
    addressBar.addEventListener('keydown', (e) => { if (e.key === 'Enter') navigateToUrl(addressBar.value); });
    addressBar.addEventListener('click', () => addressBar.select());

    if (addressBar.value && addressBar.value !== 'about:blank') {
        iframe.srcdoc = `<html><body style="font-family: 'Times New Roman', serif; text-align: center; padding-top: 50px; background-color: #c0c0c0;"><h2>Welcome to GemChrome!</h2><p>Enter a website URL above (e.g., puppies.com) and click "Go!" to see its 90s version.</p></body></html>`;
    } else {
        iframe.srcdoc = `<html><body style="font-family: 'Times New Roman', serif; text-align: center; padding-top: 50px; background-color: #c0c0c0;"><h2>Welcome to GemChrome!</h2><p>Enter a website URL above (e.g., puppies.com) and click "Go!" to see its 90s version.</p></body></html>`;
    }
    // focusAppWindow(windowElement); // Called by openApp
}

// --- Event Listeners Setup ---

icons.forEach(icon => {
    const appName = icon.getAttribute('data-app');
    const iconLabel = icon.querySelector('span')?.textContent || appName || 'Application';
    icon.setAttribute('aria-label', `Open ${iconLabel}`);

    icon.addEventListener('click', () => {
        if (appName) {
            openApp(appName);
            startMenu.classList.remove('active');
            startMenu.setAttribute('aria-hidden', 'true');
            startButton.setAttribute('aria-expanded', 'false');
        }
    });
    icon.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (appName) {
                openApp(appName);
                startMenu.classList.remove('active');
                startMenu.setAttribute('aria-hidden', 'true');
                startButton.setAttribute('aria-expanded', 'false');
            }
        }
    });
});

document.querySelectorAll('.start-menu-item').forEach(item => {
    item.addEventListener('click', () => { // Buttons handle Enter/Space by default
        const appName = (item as HTMLElement).getAttribute('data-app');
        if (appName) openApp(appName);
        startMenu.classList.remove('active');
        startMenu.setAttribute('aria-hidden', 'true');
        startButton.setAttribute('aria-expanded', 'false');
        startButton.focus(); // Return focus to start button
    });
});

startButton.addEventListener('click', (e) => {
    e.stopPropagation();
    const isActive = startMenu.classList.toggle('active');
    startButton.setAttribute('aria-expanded', isActive.toString());
    startMenu.setAttribute('aria-hidden', (!isActive).toString());

    if (isActive) {
        highestZIndex++;
        startMenu.style.zIndex = highestZIndex.toString();
        (startMenu.querySelector('.start-menu-item') as HTMLElement)?.focus(); // Focus first item
    }
});

windows.forEach(windowElement => {
    const titleBar = windowElement.querySelector('.window-titlebar') as HTMLDivElement | null;
    const closeButton = windowElement.querySelector('.window-close') as HTMLButtonElement | null;
    const minimizeButton = windowElement.querySelector('.window-minimize') as HTMLButtonElement | null;
    const maximizeButton = windowElement.querySelector('.window-maximize') as HTMLButtonElement | null;


    windowElement.addEventListener('mousedown', () => bringToFront(windowElement), true);

    if (closeButton) {
        closeButton.addEventListener('click', (e) => { e.stopPropagation(); closeApp(windowElement.id); });
    }
    if (minimizeButton) {
        minimizeButton.addEventListener('click', (e) => { e.stopPropagation(); minimizeApp(windowElement.id); });
    }
    if (maximizeButton) {
        maximizeButton.addEventListener('click', (e) => { e.stopPropagation(); toggleMaximizeApp(windowElement.id); });
    }


    if (titleBar) {
        let isDragging = false;
        let dragOffsetX: number, dragOffsetY: number;
        const startDragging = (e: MouseEvent) => {
             if (windowElement.classList.contains('maximized')) {
                 isDragging = false; return;
             }
             if (!(e.target === titleBar || (titleBar.contains(e.target as Node) && !(e.target as Element).closest('.window-control-button')))) {
                 isDragging = false; return;
            }
            isDragging = true; bringToFront(windowElement);
            const rect = windowElement.getBoundingClientRect();
            dragOffsetX = e.clientX - rect.left; dragOffsetY = e.clientY - rect.top;
            titleBar.style.cursor = 'grabbing';
            document.addEventListener('mousemove', dragWindow);
            document.addEventListener('mouseup', stopDragging, { once: true });
        };
        const dragWindow = (e: MouseEvent) => {
            if (!isDragging) return;
            let x = e.clientX - dragOffsetX; let y = e.clientY - dragOffsetY;
            const taskbarHeight = (document.getElementById('taskbar') as HTMLElement)?.offsetHeight ?? 36;
            const maxY = window.innerHeight - windowElement.offsetHeight - taskbarHeight;
            const minX = -(windowElement.offsetWidth - 40);
            const maxXAdjusted = window.innerWidth - 40;

            x = Math.max(minX, Math.min(x, maxXAdjusted));
            y = Math.max(0, Math.min(y, maxY));
            windowElement.style.left = `${x}px`; windowElement.style.top = `${y}px`;
        };
        const stopDragging = () => {
            if (!isDragging) return;
            isDragging = false;
            if (!windowElement.classList.contains('maximized')) {
                 titleBar.style.cursor = 'grab';
            }
            document.removeEventListener('mousemove', dragWindow);
        };
        titleBar.addEventListener('mousedown', startDragging);
    }

    if (!openApps.has(windowElement.id)) {
        const randomTop = Math.random() * (window.innerHeight / 4) + 20;
        const randomLeft = Math.random() * (window.innerWidth / 3) + 20;
        windowElement.style.top = `${randomTop}px`;
        windowElement.style.left = `${randomLeft}px`;
    }
});

document.addEventListener('click', (e) => {
    if (startMenu.classList.contains('active') && !startMenu.contains(e.target as Node) && !startButton.contains(e.target as Node)) {
        startMenu.classList.remove('active');
        startMenu.setAttribute('aria-hidden', 'true');
        startButton.setAttribute('aria-expanded', 'false');
    }
});

function findIconElement(appName: string): HTMLDivElement | undefined {
    return Array.from(icons).find(icon => icon.dataset.app === appName);
}

async function critiquePaintDrawing(): Promise<void> {
    const paintWindow = document.getElementById('paint') as HTMLDivElement | null;
    if (!paintWindow || paintWindow.style.display === 'none') return;
    const canvas = paintWindow.querySelector('#paint-canvas') as HTMLCanvasElement | null;
    if (!canvas) { if (assistantBubble) assistantBubble.textContent = 'Error: Canvas not found!'; return; }
    if (!geminiInstance) {
        if (!await initializeGeminiIfNeeded('critiquePaintDrawing')) {
            if (assistantBubble) assistantBubble.textContent = 'Error: AI init failed!'; return;
        }
    }
    try {
        if (assistantBubble) assistantBubble.textContent = 'Analyzing...';
        const imageDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64Data = imageDataUrl.split(',')[1];
        if (!base64Data) throw new Error("Failed to get base64 data.");
        const prompt = "Critique this drawing with witty sarcasm (1-2 sentences).";
        const imagePart = { inlineData: { data: base64Data, mimeType: "image/jpeg" } };
         // @ts-ignore
        const result = await geminiInstance.models.generateContent({ model: "gemini-2.5-flash-preview-04-17", contents: [{ role: "user", parts: [ { text: prompt }, imagePart] }] });
        const critique = result.text.trim() || "Is this art?";
        if (assistantBubble) assistantBubble.textContent = critique;
    } catch (error: any) {
        if (assistantBubble) assistantBubble.textContent = `Critique Error: ${error.message}`;
    }
}

function initSimplePaintApp(windowElement: HTMLDivElement): void {
    const canvas = windowElement.querySelector('#paint-canvas') as HTMLCanvasElement;
    const toolbar = windowElement.querySelector('.paint-toolbar') as HTMLDivElement;
    const contentArea = windowElement.querySelector('.window-content') as HTMLDivElement;
    const colorSwatches = windowElement.querySelectorAll('.paint-color-swatch') as NodeListOf<HTMLButtonElement>;
    const sizeButtons = windowElement.querySelectorAll('.paint-size-button') as NodeListOf<HTMLButtonElement>;
    const clearButton = windowElement.querySelector('.paint-clear-button') as HTMLButtonElement;

    if (!canvas || !toolbar || !contentArea || !clearButton) { return; }
    const ctx = canvas.getContext('2d');
    if (!ctx) { return; }

    let isDrawing = false; let lastX = 0; let lastY = 0;
    ctx.strokeStyle = 'black'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    let currentStrokeStyle = ctx.strokeStyle; let currentLineWidth = ctx.lineWidth;

    function resizeCanvas() {
        const context = ctx;
        if (!context) { return; }
        const rect = contentArea.getBoundingClientRect();
        const toolbarHeight = toolbar.offsetHeight;
        const newWidth = Math.floor(rect.width);
        const newHeight = Math.floor(rect.height - toolbarHeight);

        if (canvas.width === newWidth && canvas.height === newHeight && newWidth > 0 && newHeight > 0) return;

        let tempImageData: ImageData | null = null;
        if(canvas.width > 0 && canvas.height > 0) {
            try { tempImageData = context.getImageData(0, 0, canvas.width, canvas.height); }
            catch (e) { console.warn("Could not get image data for resize", e); }
        }


        canvas.width = newWidth > 0 ? newWidth : 1;
        canvas.height = newHeight > 0 ? newHeight : 1;

        context.fillStyle = 'white'; context.fillRect(0, 0, canvas.width, canvas.height);
        if (tempImageData) {
            try { context.putImageData(tempImageData, 0, 0); }
            catch (e) { console.warn("Could not put image data after resize", e); }
        }
        context.strokeStyle = currentStrokeStyle; context.lineWidth = currentLineWidth;
        context.lineJoin = 'round'; context.lineCap = 'round';
    }

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(contentArea);
    paintResizeObserverMap.set(contentArea, resizeObserver);
    resizeCanvas();

    function getMousePos(canvasDom: HTMLCanvasElement, event: MouseEvent | TouchEvent): { x: number, y: number } {
        const rect = canvasDom.getBoundingClientRect();
        let clientX, clientY;
        if (event instanceof MouseEvent) { clientX = event.clientX; clientY = event.clientY; }
        else { clientX = event.touches[0].clientX; clientY = event.touches[0].clientY; }
        return { x: clientX - rect.left, y: clientY - rect.top };
    }
    function startDrawing(e: MouseEvent | TouchEvent) {
        if (!ctx) return;
        isDrawing = true; const pos = getMousePos(canvas, e);
        [lastX, lastY] = [pos.x, pos.y]; ctx.beginPath(); ctx.moveTo(lastX, lastY);
    }
    function draw(e: MouseEvent | TouchEvent) {
        if (!isDrawing || !ctx) return; e.preventDefault();
        const pos = getMousePos(canvas, e);
        ctx.lineTo(pos.x, pos.y); ctx.stroke();
        [lastX, lastY] = [pos.x, pos.y];
    }
    function stopDrawing() { if (isDrawing) isDrawing = false; }

    canvas.addEventListener('mousedown', startDrawing); canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing); canvas.addEventListener('mouseleave', stopDrawing);
    canvas.addEventListener('touchstart', startDrawing, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', stopDrawing); canvas.addEventListener('touchcancel', stopDrawing);

    colorSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (!ctx) return;
            ctx.strokeStyle = swatch.dataset.color || 'black'; currentStrokeStyle = ctx.strokeStyle;
            colorSwatches.forEach(s => s.classList.remove('active')); swatch.classList.add('active');
            if (swatch.dataset.color === 'white') {
                const largeSizeButton = Array.from(sizeButtons).find(b => b.dataset.size === '10');
                if (largeSizeButton) {
                    ctx.lineWidth = parseInt(largeSizeButton.dataset.size || '10', 10); currentLineWidth = ctx.lineWidth;
                    sizeButtons.forEach(s => s.classList.remove('active')); largeSizeButton.classList.add('active');
                }
            } else {
                const activeSizeButton = Array.from(sizeButtons).find(b => b.classList.contains('active'));
                if (activeSizeButton) { ctx.lineWidth = parseInt(activeSizeButton.dataset.size || '2', 10); currentLineWidth = ctx.lineWidth; }
            }
        });
    });
    sizeButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (!ctx) return;
            ctx.lineWidth = parseInt(button.dataset.size || '2', 10); currentLineWidth = ctx.lineWidth;
            sizeButtons.forEach(s => s.classList.remove('active')); button.classList.add('active');
            const eraser = Array.from(colorSwatches).find(s => s.dataset.color === 'white');
            if (!eraser?.classList.contains('active')) {
                 if (!Array.from(colorSwatches).some(s => s.classList.contains('active') && s.dataset.color !== 'white')) {
                    const blackSwatch = Array.from(colorSwatches).find(s => s.dataset.color === 'black');
                    if (blackSwatch) {
                        blackSwatch.classList.add('active'); ctx.strokeStyle = 'black'; currentStrokeStyle = ctx.strokeStyle;
                    }
                 }
            }
        });
    });
    clearButton.addEventListener('click', () => {
        ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    });
    (windowElement.querySelector('.paint-color-swatch[data-color="black"]') as HTMLButtonElement)?.classList.add('active');
    (windowElement.querySelector('.paint-size-button[data-size="2"]') as HTMLButtonElement)?.classList.add('active');
    // focusAppWindow(windowElement); // Called by openApp
}

type MinesweeperCell = { isMine: boolean; isRevealed: boolean; isFlagged: boolean; adjacentMines: number; element: HTMLDivElement; row: number; col: number; };
function initMinesweeperGame(windowElement: HTMLDivElement): void {
    const boardElement = windowElement.querySelector('#minesweeper-board') as HTMLDivElement;
    const flagCountElement = windowElement.querySelector('.minesweeper-flag-count') as HTMLDivElement;
    const timerElement = windowElement.querySelector('.minesweeper-timer') as HTMLDivElement;
    const resetButton = windowElement.querySelector('.minesweeper-reset-button') as HTMLButtonElement;
    const hintButton = windowElement.querySelector('.minesweeper-hint-button') as HTMLButtonElement;
    const commentaryElement = windowElement.querySelector('.minesweeper-commentary') as HTMLDivElement;
    if (!boardElement || !flagCountElement || !timerElement || !resetButton || !hintButton || !commentaryElement) return;

    let grid: MinesweeperCell[][] = [];
    let currentFocusedCellCoords = { r: 0, c: 0 };


    function updateFocusableCell(r: number, c: number, shouldFocus: boolean = false) {
        if (!grid || r < 0 || r >= minesweeperGridSize.rows || c < 0 || c >= minesweeperGridSize.cols) return;
        if (!grid[currentFocusedCellCoords.r] || !grid[currentFocusedCellCoords.r][currentFocusedCellCoords.c]) {
             // This can happen if grid is reset and coords are stale. Default to 0,0
            currentFocusedCellCoords = { r: 0, c: 0 };
        }
        grid[currentFocusedCellCoords.r][currentFocusedCellCoords.c].element.tabIndex = -1;
        grid[r][c].element.tabIndex = 0;
        currentFocusedCellCoords = { r, c };
        if (shouldFocus) {
            grid[r][c].element.focus();
        }
    }


    function resetGame() {
        if (minesweeperTimerInterval) clearInterval(minesweeperTimerInterval);
        minesweeperTimerInterval = null; minesweeperTimeElapsed = 0; minesweeperFlagsPlaced = 0;
        minesweeperGameOver = false; minesweeperFirstClick = true; minesweeperMineCount = 10;
        minesweeperGridSize = { rows: 9, cols: 9 };
        timerElement.textContent = `⏱️ 0`; flagCountElement.textContent = `🚩 ${minesweeperMineCount}`;
        resetButton.textContent = '🙂'; commentaryElement.textContent = "Let's play! Click a square.";
        createGrid();
    }

    function createGrid() {
        boardElement.innerHTML = ''; grid = [];
        boardElement.style.gridTemplateColumns = `repeat(${minesweeperGridSize.cols}, 20px)`;
        boardElement.style.gridTemplateRows = `repeat(${minesweeperGridSize.rows}, 20px)`;

        currentFocusedCellCoords = { r: 0, c: 0 }; // Reset focus reference for new grid

        for (let r = 0; r < minesweeperGridSize.rows; r++) {
            const row: MinesweeperCell[] = [];
            for (let c = 0; c < minesweeperGridSize.cols; c++) {
                const cellElement = document.createElement('div');
                cellElement.classList.add('minesweeper-cell');
                cellElement.setAttribute('role', 'gridcell');
                cellElement.tabIndex = (r === currentFocusedCellCoords.r && c === currentFocusedCellCoords.c) ? 0 : -1;
                cellElement.setAttribute('aria-label', `Cell row ${r+1} column ${c+1}, covered`);
                const cellData: MinesweeperCell = { isMine: false, isRevealed: false, isFlagged: false, adjacentMines: 0, element: cellElement, row: r, col: c };

                cellElement.addEventListener('click', () => handleCellClick(cellData));
                cellElement.addEventListener('contextmenu', (e) => { e.preventDefault(); handleCellRightClick(cellData); });
                cellElement.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCellClick(cellData); }
                    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); handleCellRightClick(cellData); }
                });
                cellElement.addEventListener('focus', () => {
                    // When a cell gets focus (e.g. by click or programmatically), update our tracked focus.
                    updateFocusableCell(cellData.row, cellData.col);
                });
                row.push(cellData); boardElement.appendChild(cellElement);
            }
            grid.push(row);
        }
    }

    boardElement.addEventListener('keydown', (e: KeyboardEvent) => {
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            return;
        }
        e.preventDefault();
        let { r, c } = currentFocusedCellCoords;
        switch (e.key) {
            case 'ArrowUp':    r = Math.max(0, r - 1); break;
            case 'ArrowDown':  r = Math.min(minesweeperGridSize.rows - 1, r + 1); break;
            case 'ArrowLeft':  c = Math.max(0, c - 1); break;
            case 'ArrowRight': c = Math.min(minesweeperGridSize.cols - 1, c + 1); break;
        }
        if (r !== currentFocusedCellCoords.r || c !== currentFocusedCellCoords.c) {
            updateFocusableCell(r, c, true); // True to also call .focus()
        }
    });


    function placeMines(firstClickRow: number, firstClickCol: number) {
        let minesPlaced = 0;
        while (minesPlaced < minesweeperMineCount) {
            const r = Math.floor(Math.random() * minesweeperGridSize.rows);
            const c = Math.floor(Math.random() * minesweeperGridSize.cols);
            if ((r === firstClickRow && c === firstClickCol) || grid[r][c].isMine) continue;
            grid[r][c].isMine = true; minesPlaced++;
        }
        for (let r = 0; r < minesweeperGridSize.rows; r++) {
            for (let c = 0; c < minesweeperGridSize.cols; c++) {
                if (!grid[r][c].isMine) grid[r][c].adjacentMines = countAdjacentMines(r, c);
            }
        }
    }
    function countAdjacentMines(row: number, col: number): number {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = row + dr; const nc = col + dc;
                if (nr >= 0 && nr < minesweeperGridSize.rows && nc >= 0 && nc < minesweeperGridSize.cols && grid[nr][nc].isMine) count++;
            }
        }
        return count;
    }
    function handleCellClick(cell: MinesweeperCell) {
        if (minesweeperGameOver || cell.isRevealed || cell.isFlagged) return;

        updateFocusableCell(cell.row, cell.col, true); // Ensure clicked cell is focusable

        if (minesweeperFirstClick && !minesweeperTimerInterval) {
             placeMines(cell.row, cell.col); minesweeperFirstClick = false; startTimer();
        }
        if (cell.isMine) {
            gameOver(cell);
            cell.element.setAttribute('aria-label', `Cell row ${cell.row+1} column ${cell.col+1}, mine exploded`);
        } else {
            revealCell(cell);
            checkWinCondition();
        }
    }
    function handleCellRightClick(cell: MinesweeperCell) {
        if (minesweeperGameOver || cell.isRevealed || (minesweeperFirstClick && !minesweeperTimerInterval)) return;

        updateFocusableCell(cell.row, cell.col, true); // Ensure right-clicked cell is focusable

        cell.isFlagged = !cell.isFlagged;
        cell.element.textContent = cell.isFlagged ? '🚩' : '';
        cell.element.setAttribute('aria-label', `Cell row ${cell.row+1} column ${cell.col+1}, ${cell.isFlagged ? 'flagged' : 'covered'}`);
        minesweeperFlagsPlaced += cell.isFlagged ? 1 : -1;
        updateFlagCount(); checkWinCondition();
    }
    function revealCell(cell: MinesweeperCell) {
        if (cell.isRevealed || cell.isFlagged || cell.isMine) return;
        cell.isRevealed = true; cell.element.classList.add('revealed'); cell.element.textContent = '';
        cell.element.setAttribute('aria-disabled', 'true');
        if (cell.adjacentMines > 0) {
            cell.element.textContent = cell.adjacentMines.toString();
            cell.element.dataset.number = cell.adjacentMines.toString();
            cell.element.setAttribute('aria-label', `Cell row ${cell.row+1} column ${cell.col+1}, ${cell.adjacentMines} adjacent mines`);
        } else {
            cell.element.setAttribute('aria-label', `Cell row ${cell.row+1} column ${cell.col+1}, empty revealed`);
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr === 0 && dc === 0) continue;
                    const nr = cell.row + dr; const nc = cell.col + dc;
                    if (nr >= 0 && nr < minesweeperGridSize.rows && nc >= 0 && nc < minesweeperGridSize.cols) {
                        const neighbor = grid[nr][nc];
                        if (!neighbor.isRevealed && !neighbor.isFlagged) revealCell(neighbor);
                    }
                }
            }
        }
    }
    function startTimer() {
        if (minesweeperTimerInterval) return;
        minesweeperTimeElapsed = 0; timerElement.textContent = `⏱️ 0`;
        minesweeperTimerInterval = window.setInterval(() => {
            minesweeperTimeElapsed++; timerElement.textContent = `⏱️ ${minesweeperTimeElapsed}`;
        }, 1000);
    }
    function updateFlagCount() {
        flagCountElement.textContent = `🚩 ${minesweeperMineCount - minesweeperFlagsPlaced}`;
    }
    function gameOver(clickedMine: MinesweeperCell) {
        minesweeperGameOver = true;
        if (minesweeperTimerInterval) clearInterval(minesweeperTimerInterval);
        minesweeperTimerInterval = null; resetButton.textContent = '😵';
        commentaryElement.textContent = "Game Over! You hit a mine.";
        grid.forEach(row => row.forEach(cell => {
            cell.element.setAttribute('aria-disabled', 'true'); // Disable all cells
            if (cell.isMine) {
                cell.element.classList.add('mine', 'revealed'); cell.element.textContent = '💣';
                 cell.element.setAttribute('aria-label', `Cell row ${cell.row+1} column ${cell.col+1}, mine revealed`);
            }
            if (!cell.isMine && cell.isFlagged) {
                cell.element.textContent = '❌';
                cell.element.setAttribute('aria-label', `Cell row ${cell.row+1} column ${cell.col+1}, incorrectly flagged`);
            }
        }));
        clickedMine.element.classList.add('exploded'); clickedMine.element.textContent = '💥';
    }
    function checkWinCondition() {
        if (minesweeperGameOver) return;
        let revealedCount = 0; let correctlyFlaggedMines = 0;
        grid.forEach(row => row.forEach(cell => {
            if (cell.isRevealed && !cell.isMine) revealedCount++;
            if (cell.isFlagged && cell.isMine) correctlyFlaggedMines++;
        }));
        const totalNonMineCells = (minesweeperGridSize.rows * minesweeperGridSize.cols) - minesweeperMineCount;
        if (revealedCount === totalNonMineCells || (correctlyFlaggedMines === minesweeperMineCount && minesweeperFlagsPlaced === minesweeperMineCount)) {
            minesweeperGameOver = true;
            if (minesweeperTimerInterval) clearInterval(minesweeperTimerInterval);
            minesweeperTimerInterval = null; resetButton.textContent = '😎';
            commentaryElement.textContent = "Congratulations! You won!";
            grid.forEach(row => row.forEach(cell => cell.element.setAttribute('aria-disabled', 'true'))); // Disable all cells
            if (revealedCount === totalNonMineCells) {
                 grid.forEach(row => row.forEach(cell => {
                     if (cell.isMine && !cell.isFlagged) { cell.isFlagged = true; cell.element.textContent = '🚩'; minesweeperFlagsPlaced++; }
                 })); updateFlagCount();
            }
        }
    }
    function getBoardStateAsText(): string {
        let boardString = `Flags: ${minesweeperMineCount - minesweeperFlagsPlaced}, Time: ${minesweeperTimeElapsed}s\nGrid (H=Hidden,F=Flag,Num=Mines):\n`;
        grid.forEach(row => {
            row.forEach(cell => {
                if (cell.isFlagged) boardString += " F ";
                else if (!cell.isRevealed) boardString += " H ";
                else if (cell.adjacentMines > 0) boardString += ` ${cell.adjacentMines} `;
                else boardString += " _ ";
            });
            boardString += "\n";
        });
        return boardString;
    }
    async function getAiHint() {
        if (minesweeperGameOver || minesweeperFirstClick) { commentaryElement.textContent = "Click a square first!"; return; }
        hintButton.disabled = true; hintButton.textContent = '🤔'; commentaryElement.textContent = 'Thinking...';
        if (!geminiInstance) {
            if (!await initializeGeminiIfNeeded('getAiHint')) {
                commentaryElement.textContent = 'AI Init Error.'; hintButton.disabled = false; hintButton.textContent = '💡 Hint'; return;
            }
        }
        try {
            const boardState = getBoardStateAsText();
            const prompt = `Minesweeper state:\n${boardState}\nShort, witty hint (1-2 sentences) for a safe move or dangerous area. Don't reveal exact mines unless certain. Hint:`;
             // @ts-ignore
            const result = await geminiInstance.models.generateContent({ model: "gemini-2.5-flash-preview-04-17", contents: [{role:"user", parts:[{text:prompt}]}], config: {temperature: 0.7}});
            const hintText = result.text.trim() || "Try clicking somewhere?";
            commentaryElement.textContent = hintText;
        } catch (error: any) { commentaryElement.textContent = `Hint Error: ${error.message}`;
        } finally { hintButton.disabled = false; hintButton.textContent = '💡 Hint'; }
    }
    resetButton.addEventListener('click', resetGame);
    hintButton.addEventListener('click', getAiHint);
    resetGame(); // This calls createGrid which now sets up initial focus.
    // focusAppWindow(windowElement); // Called by openApp, which will now focus the active cell if present
}

function initMyComputer(windowElement: HTMLDivElement): void {
    const cDriveIcon = windowElement.querySelector('#c-drive-icon') as HTMLDivElement;
    const cDriveContent = windowElement.querySelector('#c-drive-content') as HTMLDivElement;
    const secretImageIcon = windowElement.querySelector('#secret-image-icon') as HTMLDivElement;
    if (!cDriveIcon || !cDriveContent || !secretImageIcon) return;

    const handleIconActivation = (iconElement: HTMLElement) => {
        if (iconElement === cDriveIcon) {
            cDriveIcon.style.display = 'none';
            cDriveContent.style.display = 'block';
            (cDriveContent.querySelector('.window-icon') as HTMLElement)?.focus(); // Focus first item in C drive
        } else if (iconElement === secretImageIcon) {
            const imageViewerWindow = document.getElementById('imageViewer') as HTMLDivElement | null;
            const imageViewerImg = document.getElementById('image-viewer-img') as HTMLImageElement | null;
            const imageViewerTitle = document.getElementById('image-viewer-title-span') as HTMLSpanElement | null;
            if (!imageViewerWindow || !imageViewerImg || !imageViewerTitle) { alert("Image Viewer corrupted!"); return; }
            imageViewerImg.src = 'https://storage.googleapis.com/gemini-95-icons/%40ammaar%2B%40olacombe.png';
            imageViewerImg.alt = 'dontshowthistoanyone.jpg';
            imageViewerTitle.textContent = 'dontshowthistoanyone.jpg - Image Viewer';
            openApp('imageViewer');
        }
    };

    [cDriveIcon, secretImageIcon].forEach(icon => {
        icon.addEventListener('click', () => handleIconActivation(icon));
        icon.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleIconActivation(icon);
            }
        });
    });

    cDriveIcon.style.display = 'inline-flex'; cDriveContent.style.display = 'none';
    // focusAppWindow(windowElement); // Called by openApp
}

// --- YouTube Player (GemPlayer) Logic ---
function loadYouTubeApi(): Promise<void> {
    if (ytApiLoaded) return Promise.resolve();
    if (ytApiLoadingPromise) return ytApiLoadingPromise;

    ytApiLoadingPromise = new Promise((resolve, reject) => {
        // @ts-ignore
        if (window.YT && window.YT.Player) {
            ytApiLoaded = true; resolve(); return;
        }
        const tag = document.createElement('script');
        tag.src = "https://www.youtube.com/iframe_api";
        tag.onerror = (err) => {
            console.error("Failed to load YouTube API script:", err);
            ytApiLoadingPromise = null;
            reject(new Error("YouTube API script load failed"));
        };
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode!.insertBefore(tag, firstScriptTag);

        // @ts-ignore
        window.onYouTubeIframeAPIReady = () => {
            ytApiLoaded = true; ytApiLoadingPromise = null; resolve();
        };
        setTimeout(() => {
            if (!ytApiLoaded) {
                 // @ts-ignore
                if (window.onYouTubeIframeAPIReady) window.onYouTubeIframeAPIReady = null;
                ytApiLoadingPromise = null;
                reject(new Error("YouTube API load timeout"));
            }
        }, 10000);
    });
    return ytApiLoadingPromise;
}

function getYouTubeVideoId(urlOrId: string): string | null {
    if (!urlOrId) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(urlOrId)) return urlOrId;
    const regExp = /^.*(?:youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]{11}).*/;
    const match = urlOrId.match(regExp);
    return (match && match[1]) ? match[1] : null;
}

async function initMediaPlayer(windowElement: HTMLDivElement): Promise<void> {
    const appName = windowElement.id;
    const urlInput = windowElement.querySelector('.media-player-input') as HTMLInputElement;
    const loadButton = windowElement.querySelector('.media-player-load-button') as HTMLButtonElement;
    const playerContainerDivId = `youtube-player-${appName}`;
    const playerDiv = windowElement.querySelector(`#${playerContainerDivId}`) as HTMLDivElement;
    const playButton = windowElement.querySelector('#media-player-play') as HTMLButtonElement;
    const pauseButton = windowElement.querySelector('#media-player-pause') as HTMLButtonElement;
    const stopButton = windowElement.querySelector('#media-player-stop') as HTMLButtonElement;

    if (!urlInput || !loadButton || !playerDiv || !playButton || !pauseButton || !stopButton) {
        console.error("Media Player elements not found for", appName);
        if (playerDiv) playerDiv.innerHTML = `<p class="media-player-status-message" style="color:red;">Error: Player UI missing.</p>`;
        return;
    }

    const updateButtonStates = (playerState?: number) => {
        // @ts-ignore
        const YTPlayerState = window.YT?.PlayerState;
        if (!YTPlayerState) {
             playButton.disabled = true; pauseButton.disabled = true; stopButton.disabled = true;
             return;
        }
        const state = playerState !== undefined ? playerState
            // @ts-ignore
            : (youtubePlayers[appName] && typeof youtubePlayers[appName].getPlayerState === 'function' ? youtubePlayers[appName].getPlayerState() : YTPlayerState.UNSTARTED);

        playButton.disabled = state === YTPlayerState.PLAYING || state === YTPlayerState.BUFFERING;
        pauseButton.disabled = state !== YTPlayerState.PLAYING && state !== YTPlayerState.BUFFERING;
        stopButton.disabled = state === YTPlayerState.ENDED || state === YTPlayerState.UNSTARTED || state === -1 ;
    };

    updateButtonStates(-1);

    const showPlayerMessage = (message: string, isError: boolean = false) => {
        const player = youtubePlayers[appName];
        if (player) {
            try { if (typeof player.destroy === 'function') player.destroy(); }
            catch(e) { console.warn("Minor error destroying player:", e); }
            delete youtubePlayers[appName];
        }
        playerDiv.innerHTML = `<p class="media-player-status-message" style="color:${isError ? 'red' : '#ccc'};">${message}</p>`;
        updateButtonStates(-1);
    };

    const initialStatusMessageEl = playerDiv.querySelector('.media-player-status-message');
    if (initialStatusMessageEl) initialStatusMessageEl.textContent = 'Connecting to YouTube...';

    try {
        await loadYouTubeApi();
        if (initialStatusMessageEl) initialStatusMessageEl.textContent = 'YouTube API Ready. Loading default video...';
    } catch (error: any) {
        showPlayerMessage(`Error: Could not load YouTube Player API. ${error.message}`, true);
        return;
    }

    const createPlayer = (videoId: string) => {
        const existingPlayer = youtubePlayers[appName];
        if (existingPlayer) {
            try { if (typeof existingPlayer.destroy === 'function') existingPlayer.destroy(); }
            catch(e) { console.warn("Minor error destroying previous player:", e); }
        }
        playerDiv.innerHTML = ''; // Clear previous content/messages

        try {
            // @ts-ignore
            youtubePlayers[appName] = new YT.Player(playerContainerDivId, {
                height: '100%', width: '100%', videoId: videoId,
                playerVars: { 'playsinline': 1, 'autoplay': 1, 'controls': 0, 'modestbranding': 1, 'rel': 0, 'fs': 0, 'origin': window.location.origin },
                events: {
                    'onReady': (event: any) => { updateButtonStates(event.target.getPlayerState()); event.target.getIframe().setAttribute('title', 'YouTube Video Player');},
                    'onError': (event: any) => {
                        const errorMessages: { [key: number]: string } = { 2: "Invalid video ID.", 5: "HTML5 Player error.", 100: "Video not found/private.", 101: "Playback disallowed.", 150: "Playback disallowed."};
                        showPlayerMessage(errorMessages[event.data] || `Playback Error (Code: ${event.data})`, true);
                    },
                    'onStateChange': (event: any) => { updateButtonStates(event.data); }
                }
            });
        } catch (error: any) {
             showPlayerMessage(`Failed to create video player: ${error.message}`, true);
        }
    };

    loadButton.addEventListener('click', () => {
        const videoUrlOrId = urlInput.value.trim();
        const videoId = getYouTubeVideoId(videoUrlOrId);
        if (videoId) {
             showPlayerMessage("Loading video...");
             createPlayer(videoId);
        } else {
            showPlayerMessage("Invalid YouTube URL or Video ID.", true);
        }
    });

    playButton.addEventListener('click', () => {
        const player = youtubePlayers[appName];
        // @ts-ignore
        if (player && typeof player.playVideo === 'function') player.playVideo();
    });
    pauseButton.addEventListener('click', () => {
        const player = youtubePlayers[appName];
        // @ts-ignore
        if (player && typeof player.pauseVideo === 'function') player.pauseVideo();
    });
    stopButton.addEventListener('click', () => {
        const player = youtubePlayers[appName];
        // @ts-ignore
        if (player && typeof player.stopVideo === 'function') {
            player.stopVideo();
            // @ts-ignore
            updateButtonStates(window.YT?.PlayerState?.ENDED);
        }
    });

    if (DEFAULT_YOUTUBE_VIDEO_ID) {
        if (initialStatusMessageEl) initialStatusMessageEl.textContent = `Loading default video...`;
        createPlayer(DEFAULT_YOUTUBE_VIDEO_ID);
    } else {
         if (initialStatusMessageEl) initialStatusMessageEl.textContent = "Enter a YouTube URL or Video ID and click 'Load'.";
    }
    // focusAppWindow(windowElement); // Called by openApp
}
// --- END YouTube Player Logic ---


// --- Gemini 95 Helper App Specific Functions ---
async function initGeminiHelperApp(windowElement: HTMLDivElement): Promise<void> {
    const historyDiv = windowElement.querySelector('.gemini-helper-history') as HTMLDivElement;
    const inputEl = windowElement.querySelector('.gemini-helper-input') as HTMLInputElement;
    const sendButton = windowElement.querySelector('.gemini-helper-send') as HTMLButtonElement;

    if (!historyDiv || !inputEl || !sendButton) {
        console.error("Gemini Helper elements not found in window:", windowElement.id);
        return;
    }

    function addHelperMessage(container: HTMLDivElement, text: string, className: string = '') {
        const p = document.createElement('p');
        if (className) p.classList.add(className);
        p.textContent = text;
        container.appendChild(p);
        container.scrollTop = container.scrollHeight;
    }

    addHelperMessage(historyDiv, "Initializing Helper AI...", "system-message");

    const sendMessageToHelper = async () => {
        if (!geminiInstance) {
            const initSuccess = await initializeGeminiIfNeeded('initGeminiHelperApp');
            if (!initSuccess) {
                addHelperMessage(historyDiv, "Error: Failed to initialize Helper AI.", "error-message");
                return;
            }
            const initMsg = Array.from(historyDiv.children).find(el => el.textContent?.includes("Initializing Helper AI..."));
            if (initMsg) initMsg.remove();
            addHelperMessage(historyDiv, "Helper AI Ready. How can I assist you with Gemini 95?", "system-message");
        }

        const message = inputEl.value.trim();
        if (!message) return;

        addHelperMessage(historyDiv, `You: ${message}`, "user-message");
        inputEl.value = '';
        inputEl.disabled = true;
        sendButton.disabled = true;

        try {
            const systemInstruction = "You are a friendly and patient assistant for 'Gemini 95', a retro Windows 95-like operating system simulator. Users, especially seniors, might ask for help on how to use its features (e.g., 'How do I open GemPaint?', 'How can I make text bigger?'), or general simple questions. Provide clear, concise, and easy-to-understand answers. If asked about a feature you know is implemented (like GemPaint, GemNotes, text scaling, high contrast), explain how to use it within Gemini 95. For general knowledge questions, provide a brief, helpful answer.";
            // @ts-ignore
            const result = await geminiInstance.models.generateContent({
                model: 'gemini-2.5-flash-preview-04-17',
                contents: message,
                config: { systemInstruction: systemInstruction, temperature: 0.5 }
            });
            addHelperMessage(historyDiv, `Helper: ${result.text}`, "helper-message");

        } catch (error: any) {
            addHelperMessage(historyDiv, `Error: ${error.message || 'Failed to get response from Helper.'}`, "error-message");
        } finally {
             inputEl.disabled = false; sendButton.disabled = false; inputEl.focus();
        }
    };
    sendButton.onclick = sendMessageToHelper;
    inputEl.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessageToHelper(); } };
    addHelperMessage(historyDiv, "Welcome to the Gemini 95 Helper! Ask me anything about using this retro OS.", "system-message");
    inputEl.disabled = false; sendButton.disabled = false;
    // focusAppWindow(windowElement); // Called by openApp
}


/** Updates the taskbar clock every second */
function updateTaskbarClock(): void {
    if (!taskbarClock) return;
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    taskbarClock.textContent = timeString;
}

// --- Accessibility Functions ---
function applyTextScale(index: number): void {
    TEXT_SCALE_CLASSES.forEach(cls => document.body.classList.remove(cls));
    document.body.classList.add(TEXT_SCALE_CLASSES[index]);
    currentTextScaleIndex = index;
    localStorage.setItem('gemini95_text_scale_index', index.toString());
}

function cycleTextScale(direction: 'increase' | 'decrease'): void {
    let newIndex = currentTextScaleIndex;
    if (direction === 'increase') {
        newIndex = Math.min(currentTextScaleIndex + 1, TEXT_SCALE_CLASSES.length - 1);
    } else {
        newIndex = Math.max(currentTextScaleIndex - 1, 0);
    }
    applyTextScale(newIndex);
}

function toggleHighContrast(): void {
    const isActive = document.body.classList.toggle(HIGH_CONTRAST_CLASS);
    localStorage.setItem('gemini95_high_contrast', isActive.toString());
    if (highContrastButton) {
        highContrastButton.classList.toggle('active', isActive);
        highContrastButton.setAttribute('aria-pressed', isActive.toString());
    }
}

function loadAccessibilitySettings(): void {
    const savedScaleIndex = localStorage.getItem('gemini95_text_scale_index');
    if (savedScaleIndex !== null) {
        applyTextScale(parseInt(savedScaleIndex, 10));
    } else {
        applyTextScale(0); // Default
    }

    const savedHighContrast = localStorage.getItem('gemini95_high_contrast');
    const wantsHighContrast = savedHighContrast === 'true';
    if (wantsHighContrast) {
        if (!document.body.classList.contains(HIGH_CONTRAST_CLASS)) {
            document.body.classList.add(HIGH_CONTRAST_CLASS);
        }
    } else {
        if (document.body.classList.contains(HIGH_CONTRAST_CLASS)) {
            document.body.classList.remove(HIGH_CONTRAST_CLASS);
        }
    }
    if (highContrastButton) {
        highContrastButton.classList.toggle('active', wantsHighContrast);
        highContrastButton.setAttribute('aria-pressed', wantsHighContrast.toString());
    }
}


async function initializeGeminiIfNeeded(context: string): Promise<boolean> {
    if (geminiInstance) return true;
    try {
        const module = await import('@google/genai');
        // @ts-ignore
        const GoogleAIClass = module.GoogleGenAI;
        if (typeof GoogleAIClass !== 'function') throw new Error("GoogleGenAI constructor not found in @google/genai module.");
        // @ts-ignore
        const apiKey = process.env.API_KEY;
        if (!apiKey) {
            alert("CRITICAL ERROR: Gemini API Key (process.env.API_KEY) is missing or not configured.");
            console.error("API Key is missing. Ensure process.env.API_KEY is set.");
            throw new Error("API Key is missing.");
        }
         // @ts-ignore
        geminiInstance = new GoogleAIClass({apiKey: apiKey});
        return true;
    } catch (error: any) {
        console.error(`Failed Gemini initialization in ${context}:`, error);
        alert(`CRITICAL ERROR: Gemini AI failed to initialize. ${error.message}. Check console for details and ensure API_KEY is correctly configured.`);
        return false;
    }
}

// --- Initializations ---
document.addEventListener('DOMContentLoaded', () => {
    console.log("Gemini 95 Simulator Initialized (TS)");

    loadAccessibilitySettings(); // Load saved accessibility settings

    if (textIncreaseButton) textIncreaseButton.addEventListener('click', () => cycleTextScale('increase'));
    if (textDecreaseButton) textDecreaseButton.addEventListener('click', () => cycleTextScale('decrease'));
    if (highContrastButton) highContrastButton.addEventListener('click', toggleHighContrast);

    // Initialize Taskbar Clock
    updateTaskbarClock();
    setInterval(updateTaskbarClock, 1000);

    // Make all windows initially hidden for AT
    windows.forEach(win => win.setAttribute('aria-hidden', 'true'));

    // Initial focus to the desktop or start button
    startButton.focus();
});
