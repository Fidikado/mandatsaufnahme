/* ==========================================================================
   Mandatsaufnahme Client Script - Branching, Touch/Keyboard Optimizations, Submission
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // Form and Wizard elements
    const form = document.getElementById("intakeForm");
    const verfahrenInput = document.getElementById("verfahren_type");
    const progressContainer = document.getElementById("progressContainer");
    const progressSteps = document.getElementById("progressSteps");
    const progressBar = document.getElementById("progressBar");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const formNav = document.getElementById("formNav");
    const newFormBtn = document.getElementById("newFormBtn");
    const addChildBtn = document.getElementById("addChildBtn");
    const childrenList = document.getElementById("childrenList");

    // E-mail opt-out elements
    const emailInput = document.getElementById("mandant_email_privat");
    const emailOptout = document.getElementById("mandant_email_optout");

    // Dynamic routing sequences
    const stepSequences = {
        ehescheidung: [0, 1, 2, 3, 4, 5],
        freiwillige: [0, 1, 2, 4, 5],
        zivil: [0, 1, 2, 5],
        inso: [0, 1, 5]
    };

    // Human-readable labels for the progress steps
    const stepLabels = {
        0: "Auswahl",
        1: "Mandant",
        2: "Gegner",
        3: "Ehe & Trennung",
        4: "Kinder",
        5: "Zusammenfassung"
    };

    let activeSequence = stepSequences.ehescheidung;
    let currentSeqIndex = 0; // Index in the activeSequence array

    // Set today's date as default for intake date
    const intakeDateInput = document.getElementById("mandatsaufnahme_am");
    if (intakeDateInput) {
        const today = new Date().toISOString().split('T')[0];
        intakeDateInput.value = today;
    }

    // Initialize Children list with one empty child row
    addChildRow();

    // Font size slider (Schriftgröße) - scales the form card for tablet readability
    const fontSizeSlider = document.getElementById("fontSizeSlider");
    const formCard = document.querySelector(".form-card");
    const FONT_SCALE_KEY = "mandat_font_scale";

    function applyFontScale(percent) {
        const zoom = percent / 100;
        if (formCard) formCard.style.zoom = zoom;
        if (progressContainer) progressContainer.style.zoom = zoom;
    }

    if (fontSizeSlider) {
        const savedScale = parseInt(localStorage.getItem(FONT_SCALE_KEY) || "100", 10);
        fontSizeSlider.value = savedScale;
        applyFontScale(savedScale);
        fontSizeSlider.addEventListener("input", () => {
            const percent = parseInt(fontSizeSlider.value, 10);
            applyFontScale(percent);
            localStorage.setItem(FONT_SCALE_KEY, String(percent));
        });
    }

    // Event Listeners for Step 0 Selection Cards
    const selectCards = document.querySelectorAll(".select-card");
    selectCards.forEach(card => {
        card.addEventListener("click", () => {
            const verfahren = card.getAttribute("data-value");
            selectProcedure(verfahren);
        });
    });

    // Email opt-out change listener
    emailOptout.addEventListener("change", () => {
        if (emailOptout.checked) {
            emailInput.value = "";
            emailInput.disabled = true;
            emailInput.removeAttribute("required");
            emailInput.classList.remove("error");
        } else {
            emailInput.disabled = false;
            emailInput.setAttribute("required", "required");
        }
    });

    // Gegner ist eine Firma change listener
    const gegnerIstFirmaCheck = document.getElementById("gegner_ist_firma");
    const gegnerNameLabel = document.querySelector("label[for='gegner_name']");
    const gegnerVornameLabel = document.querySelector("label[for='gegner_vorname']");
    const gegnerGeburtsnameInput = document.getElementById("gegner_geburtsname");
    const gegnerGeburtsortInput = document.getElementById("gegner_geburtsdatum_ort");
    const gegnerStaatsangehoerigkeitInput = document.getElementById("gegner_staatsangehoerigkeit");

    if (gegnerIstFirmaCheck) {
        gegnerIstFirmaCheck.addEventListener("change", () => {
            const gegnerGeburtsnameGroup = gegnerGeburtsnameInput ? gegnerGeburtsnameInput.closest(".form-group") : null;
            const gegnerGeburtsortGroup = gegnerGeburtsortInput ? gegnerGeburtsortInput.closest(".form-group") : null;
            const gegnerStaatsangehoerigkeitGroup = gegnerStaatsangehoerigkeitInput ? gegnerStaatsangehoerigkeitInput.closest(".form-group") : null;

            if (gegnerIstFirmaCheck.checked) {
                if (gegnerNameLabel) gegnerNameLabel.textContent = "Firmenname";
                if (gegnerVornameLabel) gegnerVornameLabel.textContent = "Ansprechpartner (optional)";
                
                // Hide fields not applicable to companies
                if (gegnerGeburtsnameGroup) gegnerGeburtsnameGroup.style.display = "none";
                if (gegnerGeburtsortGroup) gegnerGeburtsortGroup.style.display = "none";
                if (gegnerStaatsangehoerigkeitGroup) gegnerStaatsangehoerigkeitGroup.style.display = "none";
            } else {
                if (gegnerNameLabel) gegnerNameLabel.textContent = "Nachname";
                if (gegnerVornameLabel) gegnerVornameLabel.textContent = "Vorname";
                
                // Show fields back
                if (gegnerGeburtsnameGroup) gegnerGeburtsnameGroup.style.display = "block";
                if (gegnerGeburtsortGroup) gegnerGeburtsortGroup.style.display = "block";
                if (gegnerStaatsangehoerigkeitGroup) gegnerStaatsangehoerigkeitGroup.style.display = "block";
            }
        });
    }

    // Navigation and actions
    prevBtn.addEventListener("click", () => navigateStep(-1));
    nextBtn.addEventListener("click", () => navigateStep(1));
    newFormBtn.addEventListener("click", resetForm);
    addChildBtn.addEventListener("click", () => addChildRow());

    // Prevent default form submission on enter key
    form.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            const tagName = e.target.tagName.toLowerCase();
            if (tagName === "input" && e.target.type !== "submit" && e.target.type !== "button" && e.target.tagName.toLowerCase() !== "select") {
                e.preventDefault();
                handleKeyboardNext(e.target);
            }
        }
    });

    // Automatically go back on Escape
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && currentSeqIndex > 0) {
            navigateStep(-1);
        }
    });

    /**
     * Handle the selection of a procedure on Step 0
     */
    function selectProcedure(verfahren) {
        verfahrenInput.value = verfahren;
        activeSequence = stepSequences[verfahren];
        
        // Show/hide income/employer/profession fields depending on Ehescheidung
        const ehescheidungFields = document.querySelectorAll(".ehescheidung-only");
        ehescheidungFields.forEach(el => {
            if (verfahren === "ehescheidung") {
                el.style.display = "contents";
            } else {
                el.style.display = "none";
            }
        });

        // Show/hide opponent type selector depending on Zivil
        const gegnerFirmaContainer = document.getElementById("gegner_typ_container");
        if (gegnerFirmaContainer) {
            if (verfahren === "zivil") {
                gegnerFirmaContainer.style.display = "block";
            } else {
                gegnerFirmaContainer.style.display = "none";
                const check = document.getElementById("gegner_ist_firma");
                if (check && check.checked) {
                    check.checked = false;
                    check.dispatchEvent(new Event('change'));
                }
            }
        }

        // Initialize progress bar UI
        buildProgressBar();
        progressContainer.style.display = "block";
        formNav.style.display = "flex";

        // Transition to first data step (Mandant, which is sequence index 1)
        navigateStep(1);
    }

    /**
     * Dynamically create dots/labels in the progress tracker
     */
    function buildProgressBar() {
        progressSteps.innerHTML = "";
        
        activeSequence.forEach((stepNum, i) => {
            const indicator = document.createElement("div");
            indicator.className = "step-indicator";
            indicator.setAttribute("data-step", stepNum);
            
            // Highlight the selection starting step as completed or hidden
            if (i === 0) {
                indicator.classList.add("completed");
            }
            
            indicator.innerHTML = `
                <span class="step-num">${i === 0 ? "🏠" : i}</span>
                <span class="step-label">${stepLabels[stepNum]}</span>
            `;
            
            progressSteps.appendChild(indicator);
        });

        updateProgressIndicators();
    }

    /**
     * Add a child input row dynamically
     */
    function addChildRow(nameValue = "", dobValue = "") {
        const rows = childrenList.querySelectorAll(".child-row");
        const index = rows.length + 1;

        if (index > 10) {
            alert("Maximal 10 Kinder können hinzugefügt werden.");
            return;
        }

        const row = document.createElement("div");
        row.className = "child-row";
        row.innerHTML = `
            <div class="form-group">
                <label>Kind ${index} - Name</label>
                <input type="text" class="child-name" placeholder="z.B. Lukas" value="${nameValue}">
            </div>
            <div class="form-group">
                <label>Kind ${index} - Geburtsdatum</label>
                <input type="date" class="child-dob" value="${dobValue}">
            </div>
            <button type="button" class="btn-delete-child" title="Kind löschen">×</button>
        `;

        row.querySelector(".btn-delete-child").addEventListener("click", () => {
            row.remove();
            reindexChildren();
        });

        childrenList.appendChild(row);
    }

    /**
     * Re-number children labels if one is deleted
     */
    function reindexChildren() {
        const rows = childrenList.querySelectorAll(".child-row");
        rows.forEach((row, i) => {
            const index = i + 1;
            const labels = row.querySelectorAll("label");
            labels[0].textContent = `Kind ${index} - Name`;
            labels[1].textContent = `Kind ${index} - Geburtsdatum`;
        });
    }

    /**
     * Touchscreen virtual keyboard navigation helper.
     * Moves focus to the next visible text-entry input on 'Enter' (Go/Next on virtual keyboard).
     */
    function handleKeyboardNext(currentInput) {
        const activeStepNum = activeSequence[currentSeqIndex];
        const activeSection = document.getElementById(`step${activeStepNum}`);
        if (!activeSection) return;

        // Query all text-entry inputs in the current active step (filtering out hidden ones)
        const selector = 'input[type="text"], input[type="tel"], input[type="email"], input[type="number"], input[type="date"]';
        const allInputs = Array.from(activeSection.querySelectorAll(selector));
        
        // Filter out inputs that are hidden (e.g. inside display:none containers)
        const inputs = allInputs.filter(input => {
            return input.offsetParent !== null;
        });
        
        const currentIndex = inputs.indexOf(currentInput);
        if (currentIndex > -1 && currentIndex < inputs.length - 1) {
            inputs[currentIndex + 1].focus();
        } else {
            navigateStep(1);
        }
    }

    /**
     * Validate inputs in the active wizard step (Name and Vorname of Mandant, and Accept Checkbox)
     */
    function validateCurrentStep() {
        const activeStepNum = activeSequence[currentSeqIndex];
        const activeSection = document.getElementById(`step${activeStepNum}`);
        if (!activeSection) return true;

        const requiredFields = Array.from(activeSection.querySelectorAll("[required]"));
        let isValid = true;
        let firstInvalidField = null;

        requiredFields.forEach(field => {
            // Check if the required field is actually visible and enabled
            if (field.offsetParent === null || field.disabled) return;

            let fieldValid = true;
            if (field.type === "checkbox") {
                fieldValid = field.checked;
            } else {
                fieldValid = field.value.trim() !== "";
            }

            if (!fieldValid) {
                field.classList.add("error");
                isValid = false;
                if (!firstInvalidField) {
                    firstInvalidField = field;
                }
            } else {
                field.classList.remove("error");
            }
        });

        if (firstInvalidField) {
            firstInvalidField.focus();
        }

        return isValid;
    }

    /**
     * Navigate between wizard steps inside the dynamic activeSequence
     */
    function navigateStep(direction) {
        // Validate active step before going forward
        if (direction === 1 && !validateCurrentStep()) {
            return;
        }

        const targetSeqIndex = currentSeqIndex + direction;

        // Boundaries check
        if (targetSeqIndex < 0 || targetSeqIndex >= activeSequence.length) {
            if (targetSeqIndex >= activeSequence.length) {
                submitForm();
            }
            return;
        }

        // Hide current step
        const currentStepNum = activeSequence[currentSeqIndex];
        document.getElementById(`step${currentStepNum}`).classList.remove("active");
        
        // Update current sequence index
        currentSeqIndex = targetSeqIndex;

        // Show new step
        const targetStepNum = activeSequence[currentSeqIndex];
        const newActiveStep = document.getElementById(`step${targetStepNum}`);
        newActiveStep.classList.add("active");

        // Update indicators
        updateProgressIndicators();

        // Focus first visible input of the new step
        const allInputs = Array.from(newActiveStep.querySelectorAll('input'));
        const visibleInputs = allInputs.filter(input => input.offsetParent !== null && !input.disabled);
        if (visibleInputs.length > 0) {
            visibleInputs[0].focus();
        }

        // Generate summary if moving to final step (Zusammenfassung)
        if (targetStepNum === 5) {
            generateSummary();
        }
    }

    /**
     * Update progress bar and active/completed steps classes
     */
    function updateProgressIndicators() {
        if (currentSeqIndex === 0) {
            // Selection screen hides the tracker
            progressContainer.style.display = "none";
            formNav.style.display = "none";
            return;
        }

        progressContainer.style.display = "block";
        formNav.style.display = "flex";

        // Update progress bar width
        const percent = ((currentSeqIndex) / (activeSequence.length - 1)) * 100;
        progressBar.style.width = `${percent}%`;

        // Update step indicators active/completed states
        const indicators = progressSteps.querySelectorAll(".step-indicator");
        indicators.forEach((ind, i) => {
            ind.classList.remove("active", "completed");
            
            if (i === currentSeqIndex) {
                ind.classList.add("active");
            } else if (i < currentSeqIndex) {
                ind.classList.add("completed");
            }
        });

        // Navigation button labels
        prevBtn.disabled = currentSeqIndex === 0;
        
        const isLastStep = currentSeqIndex === activeSequence.length - 1;
        if (isLastStep) {
            nextBtn.textContent = "Absenden";
            nextBtn.classList.add("btn-success");
        } else {
            nextBtn.textContent = "Weiter";
            nextBtn.classList.remove("btn-success");
        }
    }

    /**
     * Gather form data and display in the review step
     */
    function generateSummary() {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        // Grab values for display
        const verfahren = verfahrenInput.value;
        const verfahrenLabels = {
            ehescheidung: "Ehescheidung und Folgesachen",
            freiwillige: "Freiwillige Gerichtsbarkeit",
            zivil: "Zivil- & sonstige Angelegenheiten",
            inso: "Insolvenzsachen"
        };

        const verfahrenText = verfahrenLabels[verfahren] || "Unbekannt";
        
        // Extract children
        const children = [];
        const rows = childrenList.querySelectorAll(".child-row");
        rows.forEach(row => {
            const name = row.querySelector(".child-name").value.trim();
            const dob = row.querySelector(".child-dob").value.trim();
            if (name || dob) {
                // Reformat dob to German for summary
                let formattedDob = dob;
                if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
                    const parts = dob.split('-');
                    formattedDob = `${parts[2]}.${parts[1]}.${parts[0]}`;
                }
                children.push({ name, dob: formattedDob });
            }
        });

        // Format email display
        const emailDisplay = emailOptout.checked 
            ? "<em>Keine E-Mail-Adresse angegeben (abgewählt)</em>" 
            : (data.mandant_email_privat || '');

        // Format phone display
        const phoneTypeLabel = data.mandant_tel_typ === "mobil" ? "Mobil" : "Privat";
        const phoneDisplay = `${data.mandant_tel_privat || ''} (${phoneTypeLabel})`;

        // Format dob display
        let dobDisplay = data.mandant_geburtsdatum || '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(dobDisplay)) {
            const parts = dobDisplay.split('-');
            dobDisplay = `${parts[2]}.${parts[1]}.${parts[0]}`;
        }
        if (data.mandant_geburtsort) {
            dobDisplay += ` in ${data.mandant_geburtsort}`;
        }

        // Dynamic HTML rendering depending on procedure
        let dynamicSummary = "";

        if (verfahren === "ehescheidung") {
            let kidsHtml = children.length > 0 
                ? children.map((k, i) => `<div><span class="summary-label">Kind ${i+1}:</span> <span class="summary-value">${k.name || 'Ohne Name'} (${k.dob || 'Kein Geburtsdatum'})</span></div>`).join("") 
                : `<div class="summary-value">Keine gemeinsamen Kinder angegeben</div>`;
                
            dynamicSummary = `
                <div class="summary-section">
                    <h3>Ehe- und Trennungsdaten</h3>
                    <div class="summary-grid">
                        <span class="summary-label">Eheschließung:</span> <span class="summary-value">${data.heiratsdaten_datum || ''} in ${data.heiratsdaten_ort || ''} ${data.heiratsdaten_registernummer ? '(Reg.-Nr: ' + data.heiratsdaten_registernummer + ')' : ''}</span>
                        <span class="summary-label">Trennungsdatum:</span> <span class="summary-value">${data.trennungsdaten_seit || ''}</span>
                        <span class="summary-label">Wer zog aus?</span> <span class="summary-value">${data.trennungsdaten_wer_zog_aus || 'Keine Angabe'}</span>
                        <span class="summary-label">Wohin:</span> <span class="summary-value">${data.trennungsdaten_wohin || 'Keine Angabe'}</span>
                    </div>
                </div>

                <div class="summary-section">
                    <h3>Kinder</h3>
                    <div class="summary-grid">
                        <span class="summary-label">Kinderliste:</span> 
                        <div class="summary-value">${kidsHtml}</div>
                        <span class="summary-label">Kinder leben bei:</span> <span class="summary-value">${data.kinder_bei_wem_lebt || 'Keine Angabe'}</span>
                        <span class="summary-label">Sorgerecht:</span> <span class="summary-value">${document.getElementById("kinder_sorgerecht").checked ? 'Gemeinsam' : 'Offen'}</span>
                        <span class="summary-label">Besuchsrecht:</span> <span class="summary-value">${data.kinder_besuchsrecht || 'Keine Angabe'}</span>
                    </div>
                </div>
            `;
        } else if (verfahren === "freiwillige") {
            let kidsHtml = children.length > 0 
                ? children.map((k, i) => `<div><span class="summary-label">Kind ${i+1}:</span> <span class="summary-value">${k.name || 'Ohne Name'} (${k.dob || 'Kein Geburtsdatum'})</span></div>`).join("") 
                : `<div class="summary-value">Keine gemeinsamen Kinder angegeben</div>`;
                
            dynamicSummary = `
                <div class="summary-section">
                    <h3>Kinder</h3>
                    <div class="summary-grid">
                        <span class="summary-label">Kinderliste:</span> 
                        <div class="summary-value">${kidsHtml}</div>
                        <span class="summary-label">Kinder leben bei:</span> <span class="summary-value">${data.kinder_bei_wem_lebt || 'Keine Angabe'}</span>
                        <span class="summary-label">Sorgerecht:</span> <span class="summary-value">${document.getElementById("kinder_sorgerecht").checked ? 'Gemeinsam' : 'Offen'}</span>
                        <span class="summary-label">Besuchsrecht:</span> <span class="summary-value">${data.kinder_besuchsrecht || 'Keine Angabe'}</span>
                    </div>
                </div>
            `;
        }

        const summaryContent = document.getElementById("summaryContent");
        summaryContent.innerHTML = `
            <div class="summary-section">
                <h3>Verfahren</h3>
                <div class="summary-grid">
                    <span class="summary-label">Ausgewählt:</span> <span class="summary-value"><strong>${verfahrenText}</strong></span>
                </div>
            </div>

            <div class="summary-section">
                <h3>1. Mandant</h3>
                <div class="summary-grid">
                    <span class="summary-label">Name:</span> <span class="summary-value">${data.mandant_vorname || ''} ${data.mandant_name || ''} ${data.mandant_geburtsname ? '(geb. ' + data.mandant_geburtsname + ')' : ''}</span>
                    <span class="summary-label">Geburtsdatum:</span> <span class="summary-value">${dobDisplay}</span>
                    <span class="summary-label">Anschrift:</span> <span class="summary-value">${data.mandant_strasse_hausnummer || ''}, ${data.mandant_plz_wohnort || ''}</span>
                    <span class="summary-label">Telefonnummer:</span> <span class="summary-value">${phoneDisplay}</span>
                    <span class="summary-label">E-Mail-Adresse:</span> <span class="summary-value">${emailDisplay}</span>
                    <span class="summary-label">RS-Versicherung:</span> <span class="summary-value">${data.mandant_rs_versicherung || 'Keine Angabe'}</span>
                    ${verfahren === "ehescheidung" && data.mandant_nettoverdienst ? `<span class="summary-label">Beruf / Netto:</span> <span class="summary-value">${data.mandant_beruf || ''} / ${data.mandant_nettoverdienst} €</span>` : ''}
                </div>
            </div>

            ${verfahren !== "inso" ? `
            <div class="summary-section">
                <h3>2. Gegner</h3>
                <div class="summary-grid">
                    <span class="summary-label">Name:</span> <span class="summary-value">${
                        (data.gegner_ist_firma === 'true' || data.gegner_ist_firma === 'on' || data.gegner_ist_firma === true)
                            ? `${data.gegner_name || ''} ${data.gegner_vorname ? '(Ansprechpartner: ' + data.gegner_vorname + ')' : ''}`
                            : `${data.gegner_vorname || ''} ${data.gegner_name || ''} ${data.gegner_geburtsname ? '(geb. ' + data.gegner_geburtsname + ')' : ''}`
                    }</span>
                    <span class="summary-label">Anschrift:</span> <span class="summary-value">${data.gegner_strasse_hausnummer || ''}, ${data.gegner_plz_wohnort || ''}</span>
                    ${verfahren === "ehescheidung" && data.gegner_nettoverdienst ? `<span class="summary-label">Beruf / Netto:</span> <span class="summary-value">${data.gegner_beruf || ''} / ${data.gegner_nettoverdienst} €</span>` : ''}
                </div>
            </div>
            ` : ''}

            ${dynamicSummary}
        `;
    }

    /**
     * Serialize form data and submit to server
     */
    function submitForm() {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        // Set values explicitly
        data.kinder_sorgerecht = document.getElementById("kinder_sorgerecht").checked ? "gemeinsam" : "";
        data.verfahren_type = verfahrenInput.value;
        data.mandant_email_optout = emailOptout.checked;
        data.gegner_ist_firma = gegnerIstFirmaCheck ? gegnerIstFirmaCheck.checked : false;
        
        // Grab children
        const children = [];
        const rows = childrenList.querySelectorAll(".child-row");
        rows.forEach(row => {
            const name = row.querySelector(".child-name").value.trim();
            const dob = row.querySelector(".child-dob").value.trim();
            if (name || dob) {
                children.push({ name, dob });
            }
        });
        data.children = children;

        // Show loading state
        nextBtn.disabled = true;
        nextBtn.textContent = "Übermittelt...";

        fetch("/submit", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        })
        .then(response => {
            if (!response.ok) {
                throw new Error("Netzwerkantwort war nicht OK");
            }
            return response.json();
        })
        .then(res => {
            if (res.status === "success") {
                // Transition to success screen
                const currentStepNum = activeSequence[currentSeqIndex];
                document.getElementById(`step${currentStepNum}`).classList.remove("active");
                document.getElementById("stepSuccess").classList.add("active");
                
                // Hide footer navigation
                formNav.style.display = "none";
                progressBar.style.width = "100%";
                
                // Set indicators completed
                const indicators = progressSteps.querySelectorAll(".step-indicator");
                indicators.forEach(ind => ind.classList.add("completed"));
            } else {
                alert("Fehler beim Speichern: " + res.message);
                nextBtn.disabled = false;
                nextBtn.textContent = "Absenden";
            }
        })
        .catch(err => {
            alert("Verbindungsfehler zum Server: " + err.message);
            nextBtn.disabled = false;
            nextBtn.textContent = "Absenden";
        });
    }

    /**
     * Reset form fields and go back to step 0
     */
    function resetForm() {
        form.reset();
        
        // Reset children
        childrenList.innerHTML = "";
        addChildRow();

        // Reset step state
        document.getElementById("stepSuccess").classList.remove("active");
        
        const activeStepNum = activeSequence[currentSeqIndex];
        document.getElementById(`step${activeStepNum}`).classList.remove("active");
        
        currentSeqIndex = 0;
        activeSequence = stepSequences.ehescheidung;
        
        document.getElementById("step0").classList.add("active");
        
        progressContainer.style.display = "none";
        formNav.style.display = "none";
        
        // Reset navigation button states
        nextBtn.disabled = false;
        nextBtn.textContent = "Weiter";
        nextBtn.classList.remove("btn-success");
        
        // Clear validation error highlights
        const errorFields = form.querySelectorAll(".error");
        errorFields.forEach(f => f.classList.remove("error"));

        // Reset email input states (opt-out checkbox reset is handled by form.reset())
        emailInput.disabled = false;
        emailInput.setAttribute("required", "required");
        
        // Reset defaults
        if (intakeDateInput) {
            const today = new Date().toISOString().split('T')[0];
            intakeDateInput.value = today;
        }
    }
});
