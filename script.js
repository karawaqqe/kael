const book = document.querySelector("#book");
const sheets = [...document.querySelectorAll(".sheet")];
const lensButton = document.querySelector("#lensButton");
const magnifier = document.querySelector("#magnifier");
const pageSound = document.querySelector("#pageSound");

let step = 0;
let locked = false;
let lensEnabled = false;
let magnifierFrame = 0;
let pointerEvent = null;
let swipeStartX = 0;
let ignoreClick = false;

pageSound.volume = 0.32;

function renderBook() {
    book.dataset.step = step;
    book.classList.toggle("is-open", step > 0);

    sheets.forEach((sheet, index) => {
        const flipped = index < step;
        sheet.classList.toggle("is-flipped", flipped);
        sheet.style.zIndex = flipped ? index + 1 : sheets.length * 2 - index;
    });

    hideMagnifier();
    preloadNextPage();
}

function preloadNextPage() {
    const nextImage = sheets[Math.min(step + 1, sheets.length - 1)].querySelector("img");
    if (nextImage && nextImage.loading === "lazy") {
        nextImage.loading = "eager";
    }
}

function playPageSound() {
    pageSound.currentTime = 0;
    pageSound.play().catch(() => {});
}

function goTo(nextStep) {
    if (locked || nextStep < 0 || nextStep >= sheets.length || nextStep === step) return;

    playPageSound();
    locked = true;
    step = nextStep;
    renderBook();

    window.setTimeout(() => {
        locked = false;
    }, 760);
}

function hideMagnifier() {
    magnifier.classList.remove("is-visible");
}

function paintMagnifier() {
    magnifierFrame = 0;
    if (!lensEnabled || !pointerEvent) return;

    const activeImage = sheets[step].querySelector(".sheet__face--front img");
    if (!activeImage) {
        hideMagnifier();
        return;
    }

    const bounds = activeImage.getBoundingClientRect();
    const { clientX, clientY } = pointerEvent;
    const inside = clientX >= bounds.left
        && clientX <= bounds.right
        && clientY >= bounds.top
        && clientY <= bounds.bottom;

    if (!inside) {
        hideMagnifier();
        return;
    }

    const zoom = 1.75;
    const lensSize = magnifier.offsetWidth;
    const x = clientX - bounds.left;
    const y = clientY - bounds.top;

    magnifier.style.left = `${clientX}px`;
    magnifier.style.top = `${clientY}px`;
    magnifier.style.backgroundImage = `url("${activeImage.currentSrc || activeImage.src}")`;
    magnifier.style.backgroundRepeat = "no-repeat";
    magnifier.style.backgroundSize = `${bounds.width * zoom}px ${bounds.height * zoom}px`;
    magnifier.style.backgroundPosition = `${lensSize / 2 - x * zoom}px ${lensSize / 2 - y * zoom}px`;
    magnifier.classList.add("is-visible");
}

function queueMagnifier(event) {
    if (!lensEnabled) return;
    pointerEvent = event;

    if (!magnifierFrame) {
        magnifierFrame = requestAnimationFrame(paintMagnifier);
    }
}

function toggleLens() {
    lensEnabled = !lensEnabled;
    book.classList.toggle("lens-active", lensEnabled);
    lensButton.setAttribute("aria-pressed", String(lensEnabled));
    lensButton.setAttribute("aria-label", lensEnabled ? "Убрать линзу" : "Взять линзу");
    lensButton.querySelector(".lens-shelf__text").textContent = lensEnabled ? "Убрать линзу" : "Взять линзу";

    if (!lensEnabled) hideMagnifier();
}

book.addEventListener("click", (event) => {
    if (lensEnabled || locked || ignoreClick) {
        ignoreClick = false;
        return;
    }

    const bounds = book.getBoundingClientRect();
    const clickedLeftPage = event.clientX < bounds.left;

    if (book.classList.contains("is-open") && clickedLeftPage) {
        goTo(step - 1);
    } else {
        goTo(step + 1);
    }
});

book.addEventListener("pointerdown", (event) => {
    swipeStartX = event.clientX;
});

book.addEventListener("pointerup", (event) => {
    const distance = event.clientX - swipeStartX;
    if (Math.abs(distance) < 45 || lensEnabled) return;

    ignoreClick = true;
    goTo(distance < 0 ? step + 1 : step - 1);
});

lensButton.addEventListener("click", toggleLens);

document.addEventListener("pointermove", queueMagnifier, { passive: true });
document.addEventListener("pointerleave", hideMagnifier);

document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") goTo(step - 1);
    if (event.key === "ArrowRight") goTo(step + 1);
    if (event.key.toLowerCase() === "m") toggleLens();
});

renderBook();
