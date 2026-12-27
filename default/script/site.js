var circleContainer = [];
var circleInitialize = false;
var lastTime = 0;
var lagCounter = 0;
var animationBackground;

var show_fps     = false;
var oldtime = +new Date;
var fps = 0;
var stats = new Stats();
var showStats = false;
var backgroundThemeStorageKey = "backgroundTheme";

function getStoredBackgroundTheme() {
	try {
		var storedTheme = window.localStorage.getItem(backgroundThemeStorageKey);
		return storedTheme === "sea" || storedTheme === "sky" ? storedTheme : null;
	} catch (error) {
		return null;
	}
}

function storeBackgroundTheme(themeName) {
	try {
		window.localStorage.setItem(backgroundThemeStorageKey, themeName);
	} catch (error) {
		// Theme switching remains available when browser storage is unavailable.
	}
}

function webglAvailable() {
	try {
		var canvas = document.createElement( 'canvas' );
		return !!( window.WebGLRenderingContext && (
			canvas.getContext( 'webgl' ) ||
			canvas.getContext( 'experimental-webgl' ) )
		);
	} catch ( e ) {
		return false;
	}
}

$( document ).ready(function() {
	// This site's older jQuery does not recognize async functions as callbacks.
	initializeSite().catch(function(error) {
		console.error("Unable to initialize the site:", error);
	});
	async function initializeSite() {
	var storedBackgroundTheme = getStoredBackgroundTheme();
	if (storedBackgroundTheme === "sky" && window.legacySky) {
		window.sky = window.legacySky;
	} else if (storedBackgroundTheme === "sea" && window.sea) {
		window.sky = window.sea;
	}

	if (showStats) {
		stats.setMode(0);
		stats.domElement.style.position = 'absolute';
		stats.domElement.style.left = '0px';
		stats.domElement.style.top = '0px';

		document.body.appendChild( stats.domElement );
	}

	var header = document.getElementById("header");
	var themeContainer = null;
	var themeContainerClickCount = 0;
	var backgroundThemeSwitching = false;
	var reducedMotionQuery = window.matchMedia
		? window.matchMedia("(prefers-reduced-motion: reduce)")
		: null;
	var performanceMonitor = null;
	var performanceBadge = null;

	function getActiveThemeName() {
		if (!window.sky) return "sky";
		return window.sky === window.sea ? "sea" : "sky";
	}

	function goClassic() {
		try {
			window.sessionStorage.setItem("performanceAutoSwitched", "true");
			window.sessionStorage.setItem("classicReturnPath", window.location.pathname);
		} catch (error) {
			// Storage may be unavailable; fallback still proceeds.
		}
		window.location.href = window.location.href
			.replace(window.location.hostname, "classic.richardorilla.website")
			.replace("default", "classic");
	}

	function waitForBackgroundFade(canvas) {
		if (!canvas || (reducedMotionQuery && reducedMotionQuery.matches)) {
			return Promise.resolve();
		}
		return new Promise(function(resolve) {
			var resolved = false;
			var timeout;
			var finish = function() {
				if (resolved) return;
				resolved = true;
				clearTimeout(timeout);
				canvas.removeEventListener("transitionend", handleTransitionEnd);
				resolve();
			};
			var handleTransitionEnd = function(event) {
				if (event.propertyName === "opacity") finish();
			};
			canvas.addEventListener("transitionend", handleTransitionEnd);
			timeout = setTimeout(finish, 650);
		});
	}

	function waitForPaint() {
		return new Promise(function(resolve) {
			requestAnimationFrame(function() {
				requestAnimationFrame(resolve);
			});
		});
	}

	async function setBackgroundTheme(targetName) {
		if (backgroundThemeSwitching) return;
		var currentTheme = window.sky;
		var currentName = getActiveThemeName();
		if (targetName === currentName) return;

		var nextTheme = null;
		if (targetName === "sea" && window.sea) nextTheme = window.sea;
		else if (targetName === "sky" && window.legacySky) nextTheme = window.legacySky;
		else if (targetName === "classic") {
			goClassic();
			return;
		}

		if (!nextTheme || nextTheme === currentTheme) return;

		backgroundThemeSwitching = true;
		if (performanceMonitor) performanceMonitor.ignoreNextSwitch();
		var root = document.documentElement;
		var currentCanvas = document.getElementById("threejsmain");
		root.classList.add("background-theme-is-switching");
		try {
			await waitForBackgroundFade(currentCanvas);
			if (typeof currentTheme.destroy === "function") currentTheme.destroy();
			window.sky = nextTheme;
			await Promise.resolve(nextTheme.init());
			document.documentElement.dataset.backgroundTheme = targetName;
			storeBackgroundTheme(targetName);
			await waitForPaint();
			root.classList.remove("background-theme-is-switching");
			await waitForBackgroundFade(document.getElementById("threejsmain"));
		} catch (error) {
			console.error("Unable to switch background themes:", error);
			if (typeof nextTheme.destroy === "function") nextTheme.destroy();
			window.sky = currentTheme;
			await Promise.resolve(currentTheme.init());
			document.documentElement.dataset.backgroundTheme = currentName;
			storeBackgroundTheme(currentName);
			await waitForPaint();
			root.classList.remove("background-theme-is-switching");
			await waitForBackgroundFade(document.getElementById("threejsmain"));
		} finally {
			root.classList.remove("background-theme-is-switching");
			backgroundThemeSwitching = false;
			updatePerformanceBadge();
		}
	}

	async function handlePerformanceDecision(decision, theme, frameTimeMs, reason) {
		var currentName = getActiveThemeName();
		console.info("Performance monitor:", decision, "on", theme, "(" + (reason || "unknown") + ")", "frame time", frameTimeMs, "ms");

		if (decision === "degraded") {
			if (currentName === "sea") {
				await setBackgroundTheme("sky");
			} else if (currentName === "sky") {
				goClassic();
			}
		}
	}

	function createPerformanceBadge() {
		var badge = document.createElement("button");
		badge.className = "perf-badge";
		badge.type = "button";
		badge.setAttribute("aria-live", "polite");
		badge.title = "Performance mode";
		badge.addEventListener("click", function() {
			var current = getActiveThemeName();
			if (current === "sea") {
				setBackgroundTheme("sky");
			} else if (current === "sky") {
				setBackgroundTheme("sea");
			}
		});
		return badge;
	}

	function updatePerformanceBadge() {
		if (!performanceBadge) return;
		var current = getActiveThemeName();
		var fps = performanceMonitor ? Math.round(performanceMonitor.getLastFps()) : 0;
		performanceBadge.dataset.theme = current;
		performanceBadge.textContent = (current === "sea" ? "🌊" : "☁️") + (fps > 0 ? " " + fps : "");
		performanceBadge.title = current === "sea"
			? "Sea theme (heavy). FPS: " + fps + ". Click to switch to sky."
			: "Sky theme (light). FPS: " + fps + ". Click to switch to sea.";
	}

	function initPerformanceMonitor() {
		if (typeof PerformanceMonitor !== "function") {
			console.warn("PerformanceMonitor not available; skipping monitor.");
			return;
		}
		performanceBadge = createPerformanceBadge();
		document.body.appendChild(performanceBadge);
		updatePerformanceBadge();
		console.info("Performance monitor initialized. Theme:", getActiveThemeName());

		performanceMonitor = new PerformanceMonitor(getActiveThemeName, handlePerformanceDecision, updatePerformanceBadge);
		performanceMonitor.start();
	}

	try {
		await Promise.resolve(window.sky.init());
	}
	catch (ex) {
		if (window.sky === window.sea && window.legacySky) {
			// FFT needs float render targets; older GPUs can still use the sky.
			window.sea.destroy();
			window.sky = window.legacySky;
			try {
				await Promise.resolve(window.sky.init());
				storeBackgroundTheme("sky");
			} catch (fallbackError) {
				goClassic();
				return;
			}
		} else {
			goClassic();
			return;
		}
	}

	initPerformanceMonitor();

	header.innerHTML = sky.header;
	document.documentElement.dataset.backgroundTheme = window.sky === window.sea ? "sea" : "sky";

	themeContainer = header.querySelector(".themeContainer");

	function onThemeContainerClick(event) {
		if (event && event.type === "touchend") {
			event.preventDefault();
		}
		if (backgroundThemeSwitching) return;
		themeContainerClickCount++;
		if (themeContainerClickCount < 5) return;
		themeContainerClickCount = 0;

		var currentName = getActiveThemeName();
		var nextName = currentName === "sea" ? "sky" : "sea";
		setBackgroundTheme(nextName);
	}

	themeContainer.addEventListener("click", onThemeContainerClick);
	themeContainer.addEventListener("touchend", onThemeContainerClick, { passive: false });

	var menu = document.getElementById("menu");
	for (var i = 0; i < menus.length; i++) {
		var menuLink = document.createElement("a");
		menuLink.id = "siteMenu_entry_" + (i + 1);
		menuLink.className = "menuButton";
		menuLink.href = menus[i].url;
		menuLink.textContent = menus[i].name;
		if (window.location.pathname.split("/").pop() === menus[i].url ||
			(window.location.pathname.endsWith("/") && menus[i].url === "about.html") ||
			(window.location.pathname.endsWith("index.html") && menus[i].url === "about.html")) {
			menuLink.classList.add("is-active");
			menuLink.setAttribute("aria-current", "page");
		}
		menu.appendChild(menuLink);
	}
	menu.setAttribute("aria-label", "Primary navigation");
	menu.setAttribute("role", "navigation");

	// Project articles share the publisher's headings. Follow their footer back to Projects.
	if (!menu.querySelector(".is-active") &&
		(document.getElementById("headingBlog") || document.getElementById("tableContents"))) {
		var projectReturn = document.querySelector('#content h4 > a[href="project.html"]');
		var sectionLink = menu.querySelector(projectReturn ? 'a[href="project.html"]' : 'a[href="blog.html"]');
		if (sectionLink) {
			sectionLink.classList.add("is-active");
			sectionLink.setAttribute("aria-current", "page");
		}
	}
	document.getElementById("mainLabel").style.display = "none";
	document.getElementById("backgroundLabel").style.display = "none";

	var codeBlocks = document.querySelectorAll('pre > code');
	for (var i = 0; i < codeBlocks.length; i++) {
		var pre = codeBlocks[i].parentNode;
		pre.style.position = 'relative';

		var btn = document.createElement('button');
		btn.className = 'copy-btn';
		btn.textContent = 'Copy';
		btn.type = 'button';

		btn.addEventListener('click', function(block, button) {
			return function() {
				navigator.clipboard.writeText(block.textContent).then(function() {
					button.textContent = 'Copied!';
					button.classList.add('copied');
					setTimeout(function() {
						button.textContent = 'Copy';
						button.classList.remove('copied');
					}, 2000);
				});
			};
		}(codeBlocks[i], btn));

		pre.appendChild(btn);
	}
	}
});
