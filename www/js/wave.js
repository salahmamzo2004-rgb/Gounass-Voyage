(function () {
  const WAVE_TARGET_URL = "https://pay.wave.com";
  const STORAGE_KEY = "gounass_wave_tickets_v1";

  let waveInitiated = false;

  function toastMsg(text) {
    const info = document.getElementById("waveInfo");
    if (info) info.textContent = text;
    const toast = document.getElementById("toast");
    if (toast) {
      toast.textContent = text;
      toast.classList.add("on");
      clearTimeout(window.__gvWaveToast);
      window.__gvWaveToast = setTimeout(() => toast.classList.remove("on"), 3200);
    }
  }

  function getAmount() {
    const sumEl = document.getElementById("sum");
    const waveAmountEl = document.getElementById("waveAmount");
    const digits = parseInt(String(sumEl ? sumEl.textContent : "0").replace(/[^0-9]/g, ""), 10) || 0;
    if (waveAmountEl) {
      waveAmountEl.textContent = digits.toLocaleString("fr-FR") + " F";
    }
    return digits;
  }

  function getSelectedSeatsText() {
    const selected = Array.from(document.querySelectorAll("#grid .seat.sel, #grid .seat.on, #grid [aria-pressed='true']"));
    const labels = selected
      .map((el) => (el.dataset.seat || el.textContent || "").trim())
      .filter(Boolean);
    if (labels.length) return labels.join(", ");
    const cntText = (document.getElementById("cnt")?.textContent || "").trim();
    return cntText || "Place(s)";
  }

  function makeCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "GX-";
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function renderQr(payloadText) {
    const box = document.getElementById("waveQrBox");
    if (!box) return;
    box.innerHTML = "";
    if (typeof window.QRCode === "function") {
      new window.QRCode(box, {
        text: payloadText,
        width: 148,
        height: 148
      });
    } else {
      box.textContent = payloadText;
    }
  }

  function saveTicket(ticket) {
    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      existing.unshift(ticket);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    } catch (_) {}
  }

  function onValidateWave() {
    const montant = getAmount();
    if (montant <= 0) {
      toastMsg("Choisis d'abord une place avant de valider vers Wave.");
      return;
    }
    waveInitiated = true;
    toastMsg("Validation Wave lancée (" + montant.toLocaleString("fr-FR") + " F). Effectue le dépôt puis appuie sur Confirmer.");
    if (WAVE_TARGET_URL) {
      window.open(WAVE_TARGET_URL, "_blank", "noopener");
    }
  }

  function onConfirmWave() {
    const montant = getAmount();
    if (montant <= 0) {
      toastMsg("Choisis d'abord une place avant de confirmer.");
      return;
    }

    const trajet = (document.getElementById("sTitle")?.textContent || "").trim() || "Départ Gounass";
    const passager = (document.getElementById("who")?.value || "").trim() || "Passager";
    const telephone = (document.getElementById("tel")?.value || "").trim() || "Non renseigné";
    const refWave = (document.getElementById("waveRef")?.value || "").trim();
    const places = getSelectedSeatsText();
    const code = makeCode();

    const ticket = {
      code,
      trajet,
      places,
      passager,
      telephone,
      montant,
      refWave: refWave || "Dépôt Wave",
      mode: waveInitiated ? "wave_valide" : "wave_confirme",
      date: new Date().toLocaleString("fr-FR")
    };

    saveTicket(ticket);

    const card = document.getElementById("waveQrCard");
    const codeEl = document.getElementById("waveTicketCode");
    const statusEl = document.getElementById("waveTicketStatus");
    const detailsEl = document.getElementById("waveTicketDetails");

    if (card) card.style.display = "block";
    if (codeEl) codeEl.textContent = code;
    if (statusEl) statusEl.textContent = refWave ? "DÉPÔT NOTÉ" : "CONFIRMÉ";
    if (detailsEl) {
      detailsEl.innerHTML =
        "<b>Trajet :</b> " + trajet + "<br>" +
        "<b>Passager :</b> " + passager + " (" + telephone + ")<br>" +
        "<b>Places :</b> " + places + "<br>" +
        "<b>Montant :</b> " + montant.toLocaleString("fr-FR") + " F" +
        (refWave ? "<br><b>Réf Wave :</b> " + refWave : "");
    }

    renderQr(JSON.stringify({
      app: "Gounass Voyages",
      code: ticket.code,
      trajet: ticket.trajet,
      places: ticket.places,
      passager: ticket.passager,
      montant: ticket.montant,
      refWave: ticket.refWave
    }));

    const goBtn = document.getElementById("go");
    if (goBtn) goBtn.disabled = false;

    toastMsg("Billet " + code + " confirmé avec QR code.");
  }

  document.addEventListener("DOMContentLoaded", () => {
    getAmount();

    document.getElementById("waveGoBtn")?.addEventListener("click", onValidateWave);
    document.getElementById("waveConfirmBtn")?.addEventListener("click", onConfirmWave);

    const sumEl = document.getElementById("sum");
    if (sumEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(getAmount).observe(sumEl, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }
  });
})();