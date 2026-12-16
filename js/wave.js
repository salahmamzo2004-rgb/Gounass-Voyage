(function () {
  const SUPABASE_URL = "https://ohanksriqtvlxajssmay.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_G5Y6m0aZ8o0Y18EDFnBPuA_d3yxGCAe";

  const sbClient =
    window.supabase && typeof window.supabase.createClient === "function" && SUPABASE_ANON_KEY
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : null;

  function getSelectedAmount() {
    const sumEl = document.getElementById("sum");
    const waveAmountEl = document.getElementById("waveAmount");
    const raw = sumEl ? sumEl.textContent : "0";
    const digits = parseInt(String(raw).replace(/[^0-9]/g, ""), 10) || 0;
    if (waveAmountEl) {
      waveAmountEl.textContent = digits.toLocaleString("fr-FR") + " F";
    }
    return digits;
  }

  function showWaveMessage(text) {
    const infoEl = document.getElementById("waveInfo");
    if (infoEl) infoEl.textContent = text;
    const toast = document.getElementById("toast");
    if (toast) {
      toast.textContent = text;
      toast.classList.add("on");
      clearTimeout(window.__waveToastTimer);
      window.__waveToastTimer = setTimeout(() => toast.classList.remove("on"), 3000);
    }
  }

  async function handleWaveAction() {
    const montant = getSelectedAmount();
    const passagerNom = (document.getElementById("who")?.value || "").trim() || "Passager";
    const telephone = (document.getElementById("tel")?.value || "").trim() || "";
    const waveRef = (document.getElementById("waveRef")?.value || "").trim() || "";
    const trajet = (document.getElementById("sTitle")?.textContent || "").trim() || "Départ Gounass";

    if (montant <= 0) {
      showWaveMessage("Choisis d'abord au moins une place avant de payer avec Wave.");
      return;
    }

    if (!sbClient) {
      showWaveMessage("Client Supabase indisponible. Vérifie le chargement du script Supabase.");
      return;
    }

    const statut = waveRef ? "depot_signale" : "en_attente_wave";

    const { error } = await sbClient.from("reservations").insert([
      {
        trajet,
        passager_nom: passagerNom,
        telephone,
        montant,
        statut,
        wave_session_id: waveRef || null
      }
    ]);

    if (error) {
      showWaveMessage("Erreur Supabase : " + error.message);
      return;
    }

    showWaveMessage("Réservation Wave enregistrée (" + montant.toLocaleString("fr-FR") + " F).");
  }

  document.addEventListener("DOMContentLoaded", () => {
    getSelectedAmount();

    const btn = document.getElementById("wavePayBtn");
    if (btn) {
      btn.addEventListener("click", handleWaveAction);
    }

    const sumEl = document.getElementById("sum");
    if (sumEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(getSelectedAmount).observe(sumEl, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }
  });
})();
