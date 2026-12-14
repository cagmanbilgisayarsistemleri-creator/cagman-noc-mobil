/* tema: ilk boyamadan önce uygulanır (yanıp sönme olmasın) */
(function () { var t = localStorage.getItem("noc.tema") || "oto"; document.documentElement.dataset.tema = t === "oto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "acik" : "koyu") : t; })();
