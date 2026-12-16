(() => {
  const SAMPLE_LOCATIONS = {
    "Lucknow (Demo)": {
      "Sadar": {
        "Chinhat": ["Gram Panchayat A", "Gram Panchayat B", "Ward 01"],
        "Kakori": ["Gram Panchayat C", "Gram Panchayat D", "Ward 02"]
      },
      "Malihabad": {
        "Malihabad": ["Gram Panchayat E", "Gram Panchayat F"]
      }
    },
    "Varanasi (Demo)": {
      "Pindra": {
        "Pindra": ["Gram Panchayat G", "Gram Panchayat H"],
        "Baragaon": ["Gram Panchayat I", "Gram Panchayat J"]
      },
      "Sadar": {
        "Kashi Vidyapeeth": ["Gram Panchayat K", "Ward 03"]
      }
    },
    "Prayagraj (Demo)": {
      "Phulpur": {
        "Phulpur": ["Gram Panchayat L", "Gram Panchayat M"]
      },
      "Soraon": {
        "Soraon": ["Gram Panchayat N", "Ward 04"]
      }
    }
  };

  const SAMPLE_SECTORS = {
    "हस्तशिल्प व वस्त्र (Handicraft & Apparel)": ["सिलाई / कढ़ाई (Tailoring)", "चिकनकारी / जरी", "बुटिक कार्य"],
    "खाद्य प्रसंस्करण (Food Processing)": ["अचार व मसाला निर्माण", "बेकरी व नमकीन", "डेयरी उत्पाद"],
    "सेवा क्षेत्र (Services)": ["ब्यूटी पार्लर", "कंप्यूटर / डेटा एंट्री", "डिजिटल सेवा केंद्र"]
  };

  const el = (id) => document.getElementById(id);
  const statusAlert = el("statusAlert");
  const form = el("practiceForm");

  let captcha1 = "";
  let captcha2 = "";
  let demoOtp = "";
  let captcha2Verified = false;
  let startTime = Date.now();
  let timerInterval = null;
  let fontSizePx = 16;

  function updateStepper(doneUpTo, activeStep) {
    for (let i = 1; i <= 5; i++) {
      const node = el(`prog${i}`);
      if (!node) continue;
      node.classList.remove("done", "active");
      if (i <= doneUpTo) node.classList.add("done");
      else if (i === activeStep) node.classList.add("active");
    }
  }

  function switchTab(tabName) {
    document.querySelectorAll(".nav-link").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".info-panel").forEach((panel) => {
      panel.classList.add("hidden");
    });
    el("tab-apply").classList.toggle("hidden", tabName !== "apply");
    if (tabName !== "apply") {
      const target = el(`tab-${tabName}`);
      if (target) target.classList.remove("hidden");
    }
    if (tabName === "status") {
      const raw = localStorage.getItem("cmkamal_practice_draft");
      el("draftStatusBox").innerHTML = raw
        ? `<strong>Local Draft Found:</strong> ${Object.keys(JSON.parse(raw)).length} fields saved in browser storage.`
        : "कोई स्थानीय ड्राफ्ट सेव नहीं है। फ़ॉर्म में 'ड्राफ्ट सेव करें (Local)' पर क्लिक करें।";
    }
  }

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll(".go-apply-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab("apply"));
  });

  el("fontDecBtn").addEventListener("click", () => {
    fontSizePx = Math.max(13, fontSizePx - 1);
    document.documentElement.style.setProperty("--base-font", `${fontSizePx}px`);
  });
  el("fontResetBtn").addEventListener("click", () => {
    fontSizePx = 16;
    document.documentElement.style.setProperty("--base-font", "16px");
  });
  el("fontIncBtn").addEventListener("click", () => {
    fontSizePx = Math.min(20, fontSizePx + 1);
    document.documentElement.style.setProperty("--base-font", `${fontSizePx}px`);
  });
  el("contrastBtn").addEventListener("click", () => {
    document.body.classList.toggle("high-contrast");
  });

  function randomCode(len = 6) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < len; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function randomOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function showAlert(msg, type = "error") {
    statusAlert.textContent = msg;
    statusAlert.className = `alert ${type}`;
    statusAlert.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function clearAlert() {
    statusAlert.className = "alert hidden";
    statusAlert.textContent = "";
  }

  function formatDuration(ms) {
    const totalSec = Math.floor(ms / 1000);
    const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const sec = String(totalSec % 60).padStart(2, "0");
    return `${min}:${sec}`;
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    startTime = Date.now();
    el("drillTimer").textContent = "00:00";
    timerInterval = setInterval(() => {
      el("drillTimer").textContent = formatDuration(Date.now() - startTime);
    }, 1000);
  }

  function refreshCaptcha1() {
    captcha1 = randomCode();
    el("captcha1Code").textContent = captcha1;
    el("captcha1Input").value = "";
  }

  function refreshCaptcha2() {
    captcha2 = randomCode();
    el("captcha2Code").textContent = captcha2;
    el("captcha2Input").value = "";
    captcha2Verified = false;
    el("captcha2Status").textContent = "";
    el("submitDrillBtn").disabled = true;
  }

  function populateSelect(selectEl, items, placeholder) {
    selectEl.innerHTML = `<option value="">${placeholder}</option>`;
    items.forEach((item) => {
      const opt = document.createElement("option");
      opt.value = item;
      opt.textContent = item;
      selectEl.appendChild(opt);
    });
  }

  function initDropdowns() {
    populateSelect(el("districtSelect"), Object.keys(SAMPLE_LOCATIONS), "-- जनपद चुनें --");
    populateSelect(el("sectorSelect"), Object.keys(SAMPLE_SECTORS), "-- सेक्टर चुनें --");
  }

  el("districtSelect").addEventListener("change", () => {
    const dist = el("districtSelect").value;
    const tehsils = dist ? Object.keys(SAMPLE_LOCATIONS[dist]) : [];
    populateSelect(el("tehsilSelect"), tehsils, "-- तहसील चुनें --");
    populateSelect(el("blockSelect"), [], "-- ब्लॉक चुनें --");
    populateSelect(el("villageSelect"), [], "-- ग्राम पंचायत / वार्ड --");
  });

  el("tehsilSelect").addEventListener("change", () => {
    const dist = el("districtSelect").value;
    const teh = el("tehsilSelect").value;
    const blocks = dist && teh ? Object.keys(SAMPLE_LOCATIONS[dist][teh]) : [];
    populateSelect(el("blockSelect"), blocks, "-- ब्लॉक चुनें --");
    populateSelect(el("villageSelect"), [], "-- ग्राम पंचायत / वार्ड --");
  });

  el("blockSelect").addEventListener("change", () => {
    const dist = el("districtSelect").value;
    const teh = el("tehsilSelect").value;
    const blk = el("blockSelect").value;
    const villages = dist && teh && blk ? SAMPLE_LOCATIONS[dist][teh][blk] : [];
    populateSelect(el("villageSelect"), villages, "-- ग्राम पंचायत / वार्ड --");
  });

  el("sectorSelect").addEventListener("change", () => {
    const sec = el("sectorSelect").value;
    const trades = sec ? SAMPLE_SECTORS[sec] : [];
    populateSelect(el("tradeSelect"), trades, "-- व्यवसाय चुनें --");
  });

  el("toggleIdVis").addEventListener("click", () => {
    const input = el("idNumber");
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    el("toggleIdVis").textContent = isHidden ? "Hide" : "Show";
  });

  el("refreshCaptcha1").addEventListener("click", refreshCaptcha1);
  el("refreshCaptcha2").addEventListener("click", refreshCaptcha2);

  el("sendOtpBtn").addEventListener("click", () => {
    clearAlert();
    const idVal = el("idNumber").value.trim();
    const capVal = el("captcha1Input").value.trim().toUpperCase();
    const consent = el("consentCheck").checked;

    if (!/^\d{12}$/.test(idVal)) {
      return showAlert("कृपया अभ्यास के लिए ठीक 12 अंकों का डेमो ID नंबर दर्ज करें।");
    }
    if (!consent) {
      return showAlert("कृपया चरण 1 में सहमति चेकबॉक्स को चिह्नित करें।");
    }
    if (capVal !== captcha1) {
      refreshCaptcha1();
      return showAlert("प्रैक्टिस कोड (Step 1) मेल नहीं खाया। कृपया नया कोड दर्ज करें।");
    }

    demoOtp = randomOtp();
    el("generatedOtpDisplay").textContent = demoOtp;
    el("otpSection").classList.remove("hidden");
    el("otpInput").value = "";
    el("otpInput").focus();
    showAlert("डेमो OTP स्क्रीन पर जनरेट किया गया है (यह वास्तविक SMS नहीं है)।", "success");
  });

  el("verifyOtpBtn").addEventListener("click", () => {
    clearAlert();
    const entered = el("otpInput").value.trim();
    if (!demoOtp || entered !== demoOtp) {
      return showAlert("डेमो OTP सही नहीं है। कृपया पीले बॉक्स में दिखाया गया 6-अंक का कोड दर्ज करें।");
    }

    el("step1Badge").textContent = "Verified";
    el("step1Badge").className = "step-status verified";
    el("otpSection").classList.add("hidden");
    el("step2Card").disabled = false;
    el("step2Badge").textContent = "Pending";
    el("step2Badge").className = "step-status pending";
    updateStepper(1, 2);
    showAlert("चरण 1 (डेमो OTP) सत्यापित हो गया। अब चरण 2 पूरा करें।", "success");
  });

  document.querySelectorAll('input[name="epicOption"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const wrap = el("epicInputWrap");
      if (radio.value === "epic") {
        el("epicInputLabel").innerHTML = 'वोटर आईडी (EPIC) संख्या <span class="req">*</span>';
        wrap.classList.remove("hidden");
      } else if (radio.value === "form6") {
        el("epicInputLabel").innerHTML = 'फॉर्म-6 पंजीकरण संख्या <span class="req">*</span>';
        wrap.classList.remove("hidden");
      } else {
        wrap.classList.add("hidden");
      }
    });
  });

  el("verifyStep2Btn").addEventListener("click", () => {
    clearAlert();
    const selected = document.querySelector('input[name="epicOption"]:checked');
    if (!selected) {
      return showAlert("कृपया चरण 2 में एक विकल्प चुनें।");
    }
    if (selected.value !== "none" && el("epicNumber").value.trim().length < 4) {
      return showAlert("कृपया वैध डेमो EPIC / फॉर्म-6 संख्या दर्ज करें।");
    }

    el("step2Badge").textContent = "Verified";
    el("step2Badge").className = "step-status verified";
    el("step3Card").disabled = false;
    el("step4Card").disabled = false;
    el("step5Card").disabled = false;
    updateStepper(2, 3);
    showAlert("चरण 2 पूरा हो गया! अब चरण 3, 4 और 5 अनलॉक हो गए हैं।", "success");
  });

  el("checkAllDeclBtn").addEventListener("click", () => {
    document.querySelectorAll(".decl-check").forEach((cb) => {
      cb.checked = true;
    });
  });

  el("verifyCaptcha2Btn").addEventListener("click", () => {
    clearAlert();
    const val = el("captcha2Input").value.trim().toUpperCase();
    if (val !== captcha2) {
      captcha2Verified = false;
      el("captcha2Status").textContent = "कोड गलत है — कृपया दोबारा प्रयास करें।";
      el("submitDrillBtn").disabled = true;
      refreshCaptcha2();
      return;
    }
    captcha2Verified = true;
    el("captcha2Status").textContent = "कोड सत्यापित हो गया (Verified)। अब आप प्रैक्टिस ड्रिल सबमिट कर सकते हैं।";
    el("submitDrillBtn").disabled = false;
    updateStepper(4, 5);
  });

  el("saveDraftBtn").addEventListener("click", () => {
    const data = Object.fromEntries(new FormData(form).entries());
    localStorage.setItem("cmkamal_practice_draft", JSON.stringify(data));
    showAlert("ड्राफ्ट आपके ब्राउज़र में स्थानीय रूप से (localStorage) सेव हो गया है।", "success");
  });

  el("fillDummyBtn").addEventListener("click", () => {
    clearAlert();
    el("idNumber").value = "123456789012";
    el("consentCheck").checked = true;
    el("captcha1Input").value = captcha1;
    el("sendOtpBtn").click();
    el("otpInput").value = demoOtp;
    el("verifyOtpBtn").click();

    document.querySelector('input[name="epicOption"][value="epic"]').checked = true;
    el("epicInputWrap").classList.remove("hidden");
    el("epicNumber").value = "UP12345678";
    el("verifyStep2Btn").click();

    el("districtSelect").value = "Lucknow (Demo)";
    el("districtSelect").dispatchEvent(new Event("change"));
    el("tehsilSelect").value = "Sadar";
    el("tehsilSelect").dispatchEvent(new Event("change"));
    el("blockSelect").value = "Chinhat";
    el("blockSelect").dispatchEvent(new Event("change"));
    el("villageSelect").value = "Gram Panchayat A";

    document.querySelector('input[name="maritalStatus"][value="विवाहित"]').checked = true;
    document.querySelector('input[name="category"][value="सामान्य वर्ग"]').checked = true;

    el("sectorSelect").value = "हस्तशिल्प व वस्त्र (Handicraft & Apparel)";
    el("sectorSelect").dispatchEvent(new Event("change"));
    el("tradeSelect").value = "सिलाई / कढ़ाई (Tailoring)";

    document.querySelectorAll(".decl-check").forEach((cb) => {
      cb.checked = true;
    });

    el("applicantName").value = "Demo Practice User";
    el("mobile1").value = "9876543210";
    el("mobile1Confirm").value = "9876543210";
    el("captcha2Input").value = captcha2;
    el("verifyCaptcha2Btn").click();
    showAlert("सभी फ़ील्ड में डमी प्रैक्टिस डेटा भर दिया गया है। अब आप सबमिट करके देख सकते हैं।", "success");
  });

  function resetDrill() {
    clearAlert();
    form.reset();
    el("summaryCard").classList.add("hidden");
    form.classList.remove("hidden");
    el("otpSection").classList.add("hidden");
    el("epicInputWrap").classList.add("hidden");

    el("step2Card").disabled = true;
    el("step3Card").disabled = true;
    el("step4Card").disabled = true;
    el("step5Card").disabled = true;

    el("step1Badge").textContent = "Pending";
    el("step1Badge").className = "step-status pending";
    el("step2Badge").textContent = "Locked";
    el("step2Badge").className = "step-status locked";

    refreshCaptcha1();
    refreshCaptcha2();
    updateStepper(0, 1);
    startTimer();
  }

  el("resetAllBtn").addEventListener("click", resetDrill);
  el("practiceAgainBtn").addEventListener("click", resetDrill);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearAlert();

    const m1 = el("mobile1").value.trim();
    const m1c = el("mobile1Confirm").value.trim();
    const m2 = el("mobile2").value.trim();
    const m2c = el("mobile2Confirm").value.trim();

    if (!/^\d{10}$/.test(m1) || m1 !== m1c) {
      return showAlert("कृपया 10 अंकों का मोबाइल नंबर और पुष्टि नंबर सही व एक समान दर्ज करें।");
    }
    if (m2 && (!/^\d{10}$/.test(m2) || m2 !== m2c)) {
      return showAlert("वैकल्पिक मोबाइल नंबर 10 अंकों का होना चाहिए और दोनों बॉक्स में समान होना चाहिए।");
    }
    const allDeclChecked = Array.from(document.querySelectorAll(".decl-check")).every((c) => c.checked);
    if (!allDeclChecked) {
      return showAlert("कृपया चरण 4 में सभी 8 स्व-घोषणाएँ चिह्नित करें।");
    }
    if (!captcha2Verified) {
      return showAlert("कृपया अंतिम प्रैक्टिस कोड सत्यापित करें।");
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return showAlert("कृपया सभी अनिवार्य (*) फ़ील्ड भरें।");
    }

    clearInterval(timerInterval);
    const elapsed = formatDuration(Date.now() - startTime);
    const summaryData = [
      ["Completion Time", elapsed],
      ["Demo 12-Digit ID", "********" + el("idNumber").value.slice(-4)],
      ["EPIC Option", document.querySelector('input[name="epicOption"]:checked')?.value || "-"],
      ["Area", document.querySelector('input[name="areaType"]:checked')?.value || "-"],
      ["Location", `${el("districtSelect").value} / ${el("tehsilSelect").value} / ${el("blockSelect").value} / ${el("villageSelect").value}`],
      ["Marital Status", document.querySelector('input[name="maritalStatus"]:checked')?.value || "-"],
      ["Category", document.querySelector('input[name="category"]:checked')?.value || "-"],
      ["Sector & Trade", `${el("sectorSelect").value} — ${el("tradeSelect").value}`],
      ["Applicant Name", el("applicantName").value.trim()],
      ["Mobile", m1]
    ];

    const list = el("summaryList");
    list.innerHTML = "";
    summaryData.forEach(([k, v]) => {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      list.append(dt, dd);
    });

    form.classList.add("hidden");
    el("summaryCard").classList.remove("hidden");
    updateStepper(5, 5);
  });

  initDropdowns();
  refreshCaptcha1();
  refreshCaptcha2();
  startTimer();
})();
