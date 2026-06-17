?/* ==========================================================================
   ??? + ?? ? ??????????????? ??????
   JavaScript ? ?????????, ??????????, ????????
   ========================================================================== */

// --- State -----------------------------------------------------------------
const CASE_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Fields for each case (used for save/load)
const CASE_FIELDS = {
    1: ['subject', 'weak', 'refined', 'ai-response', 'comment'],
    2: ['weak-response', 'strong-response', 'comparison', 'conclusion', 'cmp-weak-1', 'cmp-strong-1', 'cmp-weak-2', 'cmp-strong-2', 'cmp-weak-3', 'cmp-strong-3', 'cmp-weak-4', 'cmp-strong-4'],
    3: ['ai-text', 'usable', 'editable', 'exclude', 'corrected', 'justification'],
    4: ['ai-text', 'corrections', 'corrected-text', 'reflection'],
    5: ['reflection'], // source rows handled separately
    6: ['original', 'adapted', 'changes', 'reflection'],
    7: ['source-text', 'task1', 'task2', 'task3', 'task4', 'reflection'],
    8: ['subject', 'goal', 'stage', 'teacher-actions', 'student-actions', 'task', 'feedback', 'reflection'],
    9: ['task-desc', 'max-score', 'reflection'], // criteria handled separately
    10: ['reflection'] // rules handled separately
};

// --- Initialization ---------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
    loadAllSavedData();
    updateProgress();
    navigateTo('intro');

    // Auto-save on input change
    document.querySelectorAll('.form-input, .form-textarea, .form-select').forEach(el => {
        el.addEventListener('input', function () {
            const id = this.id;
            if (!id) return;
            const match = id.match(/^c(\d+)-/);
            if (match) {
                const caseNum = parseInt(match[1]);
                saveField(caseNum, id, this.value);
            }
        });
        el.addEventListener('change', function () {
            const id = this.id;
            if (!id) return;
            const match = id.match(/^c(\d+)-/);
            if (match) {
                const caseNum = parseInt(match[1]);
                saveField(caseNum, id, this.value);
            }
        });
    });

    // Sidebar toggle for mobile
    const toggleBtn = document.getElementById('sidebarToggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
            toggleSidebar();
        });
    }

    // Close sidebar on nav click (mobile)
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function () {
            closeSidebar();
        });
    });
});

// --- Navigation -------------------------------------------------------------
function navigateTo(sectionId) {
    // Update sections
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    const target = document.getElementById('section-' + sectionId);
    if (target) target.classList.add('active');

    // Update nav items
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navItem = document.querySelector(`.nav-item[data-section="${sectionId}"]`);
    if (navItem) navItem.classList.add('active');

    // Close sidebar on mobile
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    sidebar.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Show completion card if case 10 and all done
    if (sectionId === 'case10') {
        checkCompletion();
    }

    // Update AI quick prompts for current case
    updateQuickPrompts();
}

// --- Sidebar click handlers -------------------------------------------------
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', function (e) {
        e.preventDefault();
        const section = this.getAttribute('data-section');
        if (section) navigateTo(section);
    });
});

// --- Mobile sidebar ----------------------------------------------------------
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    sidebar.classList.toggle('open');
    if (backdrop) backdrop.classList.toggle('open');
}

function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    sidebar.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
}

// --- Save/Load --------------------------------------------------------------
function saveField(caseNum, fieldId, value) {
    try {
        const key = `case_${caseNum}_${fieldId}`;
        localStorage.setItem(key, value);
    } catch (e) {
        console.warn('Save failed:', e);
    }
}

function loadField(caseNum, fieldId) {
    try {
        const key = `case_${caseNum}_${fieldId}`;
        return localStorage.getItem(key) || '';
    } catch (e) {
        return '';
    }
}

function saveCase(caseNum) {
    const fields = CASE_FIELDS[caseNum];
    if (fields) {
        fields.forEach(field => {
            const el = document.getElementById(`c${caseNum}-${field}`);
            if (el) {
                saveField(caseNum, `c${caseNum}-${field}`, el.value);
            }
        });
    }

    // Save source rows for case 5
    if (caseNum === 5) {
        saveSourceRows();
    }

    // Save criteria for case 9
    if (caseNum === 9) {
        for (let i = 1; i <= 5; i++) {
            ['name', 'desc', 'score'].forEach(f => {
                const el = document.getElementById(`c9-criterion-${i}-${f}`);
                if (el) saveField(9, `c9-criterion-${i}-${f}`, el.value);
            });
        }
    }

    // Save rules for case 10
    if (caseNum === 10) {
        for (let i = 1; i <= 7; i++) {
            const el = document.getElementById(`c10-rule-${i}`);
            if (el) saveField(10, `c10-rule-${i}`, el.value);
        }
    }

    updateCaseStatus(caseNum);
    updateProgress();
    showSaveStatus(caseNum, '????????? ?');

    // Check completion for case 10
    if (caseNum === 10) {
        checkCompletion();
    }
}

function loadAllSavedData() {
    CASE_IDS.forEach(caseNum => {
        const fields = CASE_FIELDS[caseNum];
        if (fields) {
            fields.forEach(field => {
                const el = document.getElementById(`c${caseNum}-${field}`);
                if (el) {
                    const val = loadField(caseNum, `c${caseNum}-${field}`);
                    if (val) el.value = val;
                }
            });
        }

        // Load source rows for case 5
        if (caseNum === 5) loadSourceRows();

        // Load criteria for case 9
        if (caseNum === 9) {
            for (let i = 1; i <= 5; i++) {
                ['name', 'desc', 'score'].forEach(f => {
                    const el = document.getElementById(`c9-criterion-${i}-${f}`);
                    if (el) {
                        const val = loadField(9, `c9-criterion-${i}-${f}`);
                        if (val) el.value = val;
                    }
                });
            }
        }

        // Load rules for case 10
        if (caseNum === 10) {
            for (let i = 1; i <= 7; i++) {
                const el = document.getElementById(`c10-rule-${i}`);
                if (el) {
                    const val = loadField(10, `c10-rule-${i}`);
                    if (val) el.value = val;
                }
            }
        }

        updateCaseStatus(caseNum);
    });
}

// --- Source rows (Case 5) ----------------------------------------------------
function addSourceRow() {
    const tbody = document.getElementById('sourceTableBody');
    const rowCount = tbody.querySelectorAll('.source-row').length;
    const newRowNum = rowCount + 1;

    const tr = document.createElement('tr');
    tr.className = 'source-row';
    tr.innerHTML = `
        <td>${newRowNum}</td>
        <td><input type="text" class="form-input" id="c5-source-${newRowNum}-name" placeholder="????????"></td>
        <td><input type="text" class="form-input" id="c5-source-${newRowNum}-check" placeholder="??? ??????????"></td>
        <td>
            <select class="form-select" id="c5-source-${newRowNum}-status">
                <option value="">????????...</option>
                <option value="confirmed">??????????</option>
                <option value="not-found">?? ??????</option>
                <option value="outdated">???????</option>
                <option value="not-relevant">?? ????????????? ????</option>
            </select>
        </td>
        <td>
            <select class="form-select" id="c5-source-${newRowNum}-decision">
                <option value="">????????...</option>
                <option value="use">????????????</option>
                <option value="exclude">?????????</option>
                <option value="check">??????? ???. ????????</option>
            </select>
        </td>
        <td><button class="btn btn-sm btn-danger" onclick="removeSourceRow(this)">?</button></td>
    `;

    tbody.appendChild(tr);

    // Add auto-save
    tr.querySelectorAll('.form-input, .form-select').forEach(el => {
        el.addEventListener('input', function () { saveSourceRows(); });
        el.addEventListener('change', function () { saveSourceRows(); });
    });
}

function removeSourceRow(btn) {
    const tr = btn.closest('tr');
    if (tr && document.querySelectorAll('.source-row').length > 1) {
        tr.remove();
        renumberSourceRows();
        saveSourceRows();
    } else {
        showSaveStatus(5, '?????? ???????? ???? ?? ???? ??????', 'error');
    }
}

function renumberSourceRows() {
    const rows = document.querySelectorAll('.source-row');
    rows.forEach((row, idx) => {
        row.cells[0].textContent = idx + 1;
    });
}

function saveSourceRows() {
    const rows = document.querySelectorAll('.source-row');
    const data = [];
    rows.forEach((row, idx) => {
        const name = row.querySelector('input[id*="name"]')?.value || '';
        const check = row.querySelector('input[id*="check"]')?.value || '';
        const status = row.querySelector('select[id*="status"]')?.value || '';
        const decision = row.querySelector('select[id*="decision"]')?.value || '';
        data.push({ name, check, status, decision });
    });
    try {
        localStorage.setItem('case_5_sources', JSON.stringify(data));
    } catch (e) {
        console.warn('Save sources failed:', e);
    }
}

function loadSourceRows() {
    try {
        const data = JSON.parse(localStorage.getItem('case_5_sources') || '[]');
        if (data.length === 0) return;

        // Clear existing rows
        const tbody = document.getElementById('sourceTableBody');
        tbody.innerHTML = '';

        data.forEach((item, idx) => {
            const tr = document.createElement('tr');
            tr.className = 'source-row';
            tr.innerHTML = `
                <td>${idx + 1}</td>
                <td><input type="text" class="form-input" id="c5-source-${idx + 1}-name" value="${escapeHtml(item.name)}"></td>
                <td><input type="text" class="form-input" id="c5-source-${idx + 1}-check" value="${escapeHtml(item.check)}"></td>
                <td>
                    <select class="form-select" id="c5-source-${idx + 1}-status">
                        <option value="">????????...</option>
                        <option value="confirmed" ${item.status === 'confirmed' ? 'selected' : ''}>??????????</option>
                        <option value="not-found" ${item.status === 'not-found' ? 'selected' : ''}>?? ??????</option>
                        <option value="outdated" ${item.status === 'outdated' ? 'selected' : ''}>???????</option>
                        <option value="not-relevant" ${item.status === 'not-relevant' ? 'selected' : ''}>?? ????????????? ????</option>
                    </select>
                </td>
                <td>
                    <select class="form-select" id="c5-source-${idx + 1}-decision">
                        <option value="">????????...</option>
                        <option value="use" ${item.decision === 'use' ? 'selected' : ''}>????????????</option>
                        <option value="exclude" ${item.decision === 'exclude' ? 'selected' : ''}>?????????</option>
                        <option value="check" ${item.decision === 'check' ? 'selected' : ''}>??????? ???. ????????</option>
                    </select>
                </td>
                <td><button class="btn btn-sm btn-danger" onclick="removeSourceRow(this)">?</button></td>
            `;
            tbody.appendChild(tr);

            tr.querySelectorAll('.form-input, .form-select').forEach(el => {
                el.addEventListener('input', function () { saveSourceRows(); });
                el.addEventListener('change', function () { saveSourceRows(); });
            });
        });
    } catch (e) {
        console.warn('Load sources failed:', e);
    }
}

// --- Status & Progress ------------------------------------------------------
function updateCaseStatus(caseNum) {
    const fields = CASE_FIELDS[caseNum];
    let hasData = false;
    let allFilled = true;

    if (fields) {
        fields.forEach(field => {
            const el = document.getElementById(`c${caseNum}-${field}`);
            if (el) {
                if (el.value.trim()) hasData = true;
                if (!el.value.trim() && el.hasAttribute('required')) allFilled = false;
            }
        });
    }

    // Also check sub-items
    if (caseNum === 5) {
        try {
            const sources = JSON.parse(localStorage.getItem('case_5_sources') || '[]');
            if (sources.length > 0 && sources.some(s => s.name)) hasData = true;
        } catch (e) {}
    }

    if (caseNum === 9) {
        for (let i = 1; i <= 5; i++) {
            const name = document.getElementById(`c9-criterion-${i}-name`);
            if (name && name.value.trim()) hasData = true;
        }
    }

    if (caseNum === 10) {
        for (let i = 1; i <= 7; i++) {
            const rule = document.getElementById(`c10-rule-${i}`);
            if (rule && rule.value.trim()) hasData = true;
        }
    }

    const statusEl = document.getElementById(`status-case${caseNum}`);
    if (statusEl) {
        statusEl.className = 'nav-status';
        if (hasData) statusEl.classList.add('saved');
    }
}

function updateProgress() {
    let completed = 0;
    CASE_IDS.forEach(caseNum => {
        const fields = CASE_FIELDS[caseNum];
        let hasData = false;

        if (fields) {
            fields.forEach(field => {
                const el = document.getElementById(`c${caseNum}-${field}`);
                if (el && el.value.trim()) hasData = true;
            });
        }

        if (caseNum === 5) {
            try {
                const sources = JSON.parse(localStorage.getItem('case_5_sources') || '[]');
                if (sources.length > 0 && sources.some(s => s.name)) hasData = true;
            } catch (e) {}
        }

        if (!hasData && caseNum === 9) {
            for (let i = 1; i <= 5; i++) {
                const name = document.getElementById(`c9-criterion-${i}-name`);
                if (name && name.value.trim()) hasData = true;
            }
        }

        if (!hasData && caseNum === 10) {
            for (let i = 1; i <= 7; i++) {
                const rule = document.getElementById(`c10-rule-${i}`);
                if (rule && rule.value.trim()) hasData = true;
            }
        }

        if (hasData) completed++;
    });

    const pct = Math.round((completed / 10) * 100);
    const progressFill = document.getElementById('overallProgress');
    const progressText = document.getElementById('progressText');
    if (progressFill) progressFill.style.width = pct + '%';
    if (progressText) progressText.textContent = `${completed} / 10`;
}

function showSaveStatus(caseNum, msg, type) {
    const el = document.getElementById(`saveStatus-case${caseNum}`);
    if (el) {
        el.textContent = msg;
        el.className = 'save-status' + (type === 'error' ? ' error' : '');
        setTimeout(() => {
            if (el.textContent === msg) {
                el.textContent = '';
                el.className = 'save-status';
            }
        }, 3000);
    }
}

// --- Completion check -------------------------------------------------------
function checkCompletion() {
    let allDone = true;
    for (let n = 1; n <= 10; n++) {
        const fields = CASE_FIELDS[n];
        let hasData = false;
        if (fields) {
            fields.forEach(f => {
                const el = document.getElementById(`c${n}-${f}`);
                if (el && el.value.trim()) hasData = true;
            });
        }
        if (n === 5) {
            try {
                const s = JSON.parse(localStorage.getItem('case_5_sources') || '[]');
                if (s.length > 0 && s.some(x => x.name)) hasData = true;
            } catch (e) {}
        }
        if (n === 9) {
            for (let i = 1; i <= 5; i++) {
                const name = document.getElementById(`c9-criterion-${i}-name`);
                if (name && name.value.trim()) hasData = true;
            }
        }
        if (n === 10) {
            for (let i = 1; i <= 7; i++) {
                const rule = document.getElementById(`c10-rule-${i}`);
                if (rule && rule.value.trim()) hasData = true;
            }
        }
        if (!hasData) { allDone = false; break; }
    }

    const card = document.getElementById('completionCard');
    if (card) {
        card.style.display = allDone ? 'block' : 'none';
    }
}

// --- Download ---------------------------------------------------------------
function downloadAllData() {
    const data = {};
    const meta = {
        generated: new Date().toISOString(),
        resource: '???-?????????????? ??????? ? ??????? ?? ? ??????????????? ??????'
    };

    CASE_IDS.forEach(caseNum => {
        const caseData = {};
        const fields = CASE_FIELDS[caseNum];
        if (fields) {
            fields.forEach(field => {
                const el = document.getElementById(`c${caseNum}-${field}`);
                if (el) caseData[field] = el.value;
            });
        }

        // Source rows
        if (caseNum === 5) {
            try {
                const sources = JSON.parse(localStorage.getItem('case_5_sources') || '[]');
                caseData.sources = sources;
            } catch (e) {
                caseData.sources = [];
            }
        }

        // Criteria
        if (caseNum === 9) {
            const criteria = [];
            for (let i = 1; i <= 5; i++) {
                const name = document.getElementById(`c9-criterion-${i}-name`);
                const desc = document.getElementById(`c9-criterion-${i}-desc`);
                const score = document.getElementById(`c9-criterion-${i}-score`);
                criteria.push({
                    name: name ? name.value : '',
                    desc: desc ? desc.value : '',
                    score: score ? score.value : ''
                });
            }
            caseData.criteria = criteria;
        }

        // Rules
        if (caseNum === 10) {
            const rules = [];
            for (let i = 1; i <= 7; i++) {
                const rule = document.getElementById(`c10-rule-${i}`);
                rules.push(rule ? rule.value : '');
            }
            caseData.rules = rules;
        }

        data[`case_${caseNum}`] = caseData;
    });

    const output = { meta, data };
    const json = JSON.stringify(output, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ikt-ii-cases-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert('???? ??????! ????????? ????? ????????.');
}

// --- PDF generation (????? ?????? ???????? ? ??? ?????????) ------------------
function downloadPDF() {
    const date = new Date().toLocaleDateString('ru-RU');
    const teacherName = document.getElementById('teacherName')?.value || '???????';

    // ???????? ?????? ??????????? ??????
    let bodyHtml = '';
    let totalCompleted = 0;

    CASE_IDS.forEach(caseNum => {
        const titleEl = document.querySelector(`#section-case${caseNum} .section-header h2`);
        const caseTitle = titleEl ? titleEl.textContent : `???? ${caseNum}`;
        const fields = CASE_FIELDS[caseNum];
        let hasData = false;
        let fieldsHtml = '';

        if (fields) {
            fields.forEach(field => {
                const el = document.getElementById(`c${caseNum}-${field}`);
                if (el && el.value.trim()) {
                    hasData = true;
                    const label = el.closest('.form-group')?.querySelector('label')?.textContent || field;
                    const value = el.value.trim();
                    fieldsHtml += `
                        <div class="field">
                            <div class="field-label">${escapeHtml(label)}</div>
                            <div class="field-value">${escapeHtml(value)}</div>
                        </div>
                    `;
                }
            });
        }

        // ???? 2: ??????? ?????????
        if (caseNum === 2) {
            const criteria = [
                '???????? ???????????? ????',
                '??????? ???????????? ??????????',
                '??????????? ????????????? ?? ?????',
                '????? ??????? ? ???????????? ????????'
            ];
            let cmpRows = '';
            let cmpHasData = false;
            criteria.forEach((label, idx) => {
                const weak = document.getElementById(`c2-cmp-weak-${idx + 1}`);
                const strong = document.getElementById(`c2-cmp-strong-${idx + 1}`);
                const wVal = weak ? weak.value.trim() : '';
                const sVal = strong ? strong.value.trim() : '';
                if (wVal || sVal) cmpHasData = true;
                cmpRows += `<tr><td style="font-weight:600;font-size:10px">${escapeHtml(label)}</td><td>${escapeHtml(wVal || '?')}</td><td>${escapeHtml(sVal || '?')}</td></tr>`;
            });
            if (cmpHasData) {
                hasData = true;
                fieldsHtml += `
                    <div class="field">
                        <div class="field-label">??????? ????????? ???????</div>
                        <table class="data-table">
                            <tr><th>????????</th><th>?????? ??????</th><th>????????? ??????</th></tr>
                            ${cmpRows}
                        </table>
                    </div>
                `;
            }
        }

        // ???? 5: ??????? ??????????
        if (caseNum === 5) {
            try {
                const sources = JSON.parse(localStorage.getItem('case_5_sources') || '[]');
                const validSources = sources.filter(s => s.name);
                if (validSources.length > 0) {
                    hasData = true;
                    let rows = '';
                    validSources.forEach(s => {
                        rows += `<tr><td>${escapeHtml(s.name)}</td><td>${escapeHtml(s.status)}</td><td>${escapeHtml(s.decision)}</td></tr>`;
                    });
                    fieldsHtml += `
                        <div class="field">
                            <div class="field-label">??????? ???????? ??????????</div>
                            <table class="data-table">
                                <tr><th>????????</th><th>??????</th><th>???????</th></tr>
                                ${rows}
                            </table>
                        </div>
                    `;
                }
            } catch (e) {}
        }

        // ???? 9: ????????
        if (caseNum === 9) {
            let criteriaHtml = '';
            let criteriaHasData = false;
            for (let i = 1; i <= 5; i++) {
                const name = document.getElementById(`c9-criterion-${i}-name`);
                const desc = document.getElementById(`c9-criterion-${i}-desc`);
                const score = document.getElementById(`c9-criterion-${i}-score`);
                if (name && name.value.trim()) {
                    criteriaHasData = true;
                    criteriaHtml += `<tr><td>${escapeHtml(name.value)}</td><td style="font-size:11px">${escapeHtml(desc ? desc.value : '')}</td><td style="text-align:center">${escapeHtml(score ? score.value : '')}</td></tr>`;
                }
            }
            if (criteriaHasData) {
                hasData = true;
                fieldsHtml += `
                    <div class="field">
                        <div class="field-label">???????? ??????????</div>
                        <table class="data-table">
                            <tr><th>????????</th><th>????????</th><th>????</th></tr>
                            ${criteriaHtml}
                        </table>
                    </div>
                `;
            }
        }

        // ???? 10: ???????
        if (caseNum === 10) {
            let rulesHtml = '';
            let rulesHasData = false;
            for (let i = 1; i <= 7; i++) {
                const rule = document.getElementById(`c10-rule-${i}`);
                if (rule && rule.value.trim()) {
                    rulesHasData = true;
                    rulesHtml += `<div class="rule-item"><strong>${i}.</strong> ${escapeHtml(rule.value.trim())}</div>`;
                }
            }
            if (rulesHasData) {
                hasData = true;
                fieldsHtml += `
                    <div class="field">
                        <div class="field-label">??????? ?????????????? ????????????? ??</div>
                        ${rulesHtml}
                    </div>
                `;
            }
        }

        if (hasData) {
            totalCompleted++;
            bodyHtml += `
                <div class="case-block">
                    <h2 class="case-title">???? ${caseNum}: ${escapeHtml(caseTitle)}</h2>
                    ${fieldsHtml}
                </div>
            `;
        }
    });

    if (totalCompleted === 0) {
        alert('??? ??????????? ??????. ??????? ????????? ???? ?? ???? ???? ? ????????? ???.');
        return;
    }

    // ????????? ?????? HTML-???????? ??? ??????
    const printHtml = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>????? ? ??????????? ??????</title>
<style>
    @page { margin: 15mm 10mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
        font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
        color: #1E293B;
        line-height: 1.5;
        padding: 20px;
        max-width: 800px;
        margin: 0 auto;
    }
    .header {
        text-align: center;
        margin-bottom: 30px;
        padding-bottom: 16px;
        border-bottom: 2px solid #1D4ED8;
    }
    .header h1 {
        font-size: 20px;
        color: #0F172A;
        margin-bottom: 6px;
    }
    .header .sub {
        color: #64748B;
        font-size: 13px;
    }
    .header .meta {
        color: #94A3B8;
        font-size: 11px;
        margin-top: 6px;
    }
    .case-block {
        margin-bottom: 20px;
        page-break-inside: avoid;
    }
    .case-title {
        font-size: 15px;
        color: #0F172A;
        padding-bottom: 5px;
        border-bottom: 1px solid #CBD5E1;
        margin-bottom: 8px;
    }
    .field { margin-bottom: 10px; }
    .field-label {
        font-size: 10px;
        color: #64748B;
        font-weight: 600;
        margin-bottom: 2px;
        text-transform: uppercase;
        letter-spacing: 0.3px;
    }
    .field-value {
        font-size: 12px;
        color: #1E293B;
        background: #F8FAFC;
        padding: 6px 10px;
        border: 1px solid #E2E8F0;
        border-radius: 4px;
        white-space: pre-wrap;
        line-height: 1.5;
    }
    .data-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11px;
        margin-top: 4px;
    }
    .data-table th, .data-table td {
        padding: 5px 8px;
        border: 1px solid #CBD5E1;
        text-align: left;
    }
    .data-table th {
        background: #F1F5F9;
        font-weight: 600;
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.2px;
    }
    .rule-item {
        font-size: 12px;
        background: #F8FAFC;
        padding: 5px 10px;
        border: 1px solid #E2E8F0;
        border-radius: 4px;
        margin-bottom: 4px;
    }
    .footer {
        margin-top: 30px;
        padding-top: 12px;
        border-top: 1px solid #CBD5E1;
        text-align: center;
        color: #94A3B8;
        font-size: 10px;
    }
    @media print {
        body { padding: 0; }
        .case-block { page-break-inside: avoid; }
    }
</style>
</head>
<body>
    <div class="header">
        <h1>????? ? ??????????? ??????</h1>
        <div class="sub">???-?????????????? ??????? ? ??????? ?????????????? ??????????</div>
        <div class="meta">${escapeHtml(teacherName)} &nbsp;|&nbsp; ${date}</div>
    </div>
    ${bodyHtml}
    <div class="footer">
        ????????????? ${date} &nbsp;|&nbsp; ????????? ??????: ${totalCompleted} / 10
    </div>
    <script>
        window.onload = function() { window.print(); window.close(); };
    <\/script>
</body>
</html>`;

    // ????????? ? ????? ???? ? ????????
    const win = window.open('', '_blank');
    if (!win) {
        alert('??????????, ????????? ??????????? ???? ??? ????? ?????.');
        return;
    }
    win.document.write(printHtml);
    win.document.close();
}

// --- Email ------------------------------------------------------------------
function showEmailModal() {
    document.getElementById('emailModal').classList.add('open');
    // Load saved endpoint
    const saved = localStorage.getItem('email_endpoint') || '';
    document.getElementById('emailEndpoint').value = saved;
}

function closeEmailModal() {
    document.getElementById('emailModal').classList.remove('open');
}

function sendByEmail() {
    const endpoint = document.getElementById('emailEndpoint').value.trim();
    const email = document.getElementById('teacherEmail').value.trim();
    const name = document.getElementById('teacherName').value.trim();

    if (!endpoint) {
        alert('??????????, ??????? URL ??? ???????? (Formspree endpoint).');
        return;
    }

    if (!email) {
        alert('??????????, ??????? ??? Email.');
        return;
    }

    // Save endpoint
    localStorage.setItem('email_endpoint', endpoint);

    // Collect all data as text
    let text = `????? ? ??????????? ??????\n`;
    text += `???: ${name || '?? ???????'}\n`;
    text += `Email: ${email}\n`;
    text += `????: ${new Date().toLocaleString('ru-RU')}\n`;
    text += `\n${'='.repeat(60)}\n\n`;

    CASE_IDS.forEach(caseNum => {
        const title = document.querySelector(`#section-case${caseNum} .section-header h2`);
        const caseTitle = title ? title.textContent : `???? ${caseNum}`;
        text += `${'-'.repeat(50)}\n`;
        text += `???? ${caseNum}: ${caseTitle}\n`;
        text += `${'-'.repeat(50)}\n\n`;

        const fields = CASE_FIELDS[caseNum];
        if (fields) {
            fields.forEach(field => {
                const el = document.getElementById(`c${caseNum}-${field}`);
                if (el && el.value.trim()) {
                    const label = el.closest('.form-group')?.querySelector('label')?.textContent || field;
                    text += `${label}:\n${el.value}\n\n`;
                }
            });
        }

        text += '\n';
    });

    // Send via Formspree
    fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            name: name || '???????',
            email: email,
            subject: '????? ?? ?????? ??? + ??',
            message: text,
            report: text
        })
    })
    .then(response => {
        if (response.ok) {
            alert('?????? ??????? ??????????! ????????? ???? ?????.');
            closeEmailModal();
        } else {
            alert('?????? ????????. ????????? endpoint ? ?????????? ?????.');
        }
    })
    .catch(() => {
        alert('?????? ??????????. ????????? endpoint ? ????????-??????????.');
    });
}

// --- Reset ------------------------------------------------------------------
function resetAll() {
    if (!confirm('?? ???????? ??? ???? ?????? ????? ???????. ??? ???????? ?????? ????????.')) return;
    if (!confirm('????? ?????? ?????? ??????? ??? ??????????? ???? ?????????.')) return;

    CASE_IDS.forEach(caseNum => {
        const fields = CASE_FIELDS[caseNum];
        if (fields) {
            fields.forEach(field => {
                const el = document.getElementById(`c${caseNum}-${field}`);
                if (el) {
                    el.value = '';
                    localStorage.removeItem(`case_${caseNum}_c${caseNum}-${field}`);
                }
            });
        }
    });

    // Clear sources
    localStorage.removeItem('case_5_sources');
    const tbody = document.getElementById('sourceTableBody');
    if (tbody) tbody.innerHTML = '';
    addSourceRow();

    // Clear criteria
    for (let i = 1; i <= 5; i++) {
        ['name', 'desc', 'score'].forEach(f => {
            const el = document.getElementById(`c9-criterion-${i}-${f}`);
            if (el) {
                el.value = '';
                localStorage.removeItem(`case_9_c9-criterion-${i}-${f}`);
            }
        });
    }

    // Clear rules
    for (let i = 1; i <= 7; i++) {
        const el = document.getElementById(`c10-rule-${i}`);
        if (el) {
            el.value = '';
            localStorage.removeItem(`case_10_c10-rule-${i}`);
        }
    }

    updateProgress();
    updateCaseStatus(1);
    updateCaseStatus(2);
    updateCaseStatus(3);
    updateCaseStatus(4);
    updateCaseStatus(5);
    updateCaseStatus(6);
    updateCaseStatus(7);
    updateCaseStatus(8);
    updateCaseStatus(9);
    updateCaseStatus(10);

    document.getElementById('completionCard').style.display = 'none';
    navigateTo('intro');
}

// --- Helpers ----------------------------------------------------------------
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ==========================================================================
// AI Chat ? ?????????? AI-?????????
// ==========================================================================

const AI_PROVIDERS = {
    ollama: { endpoint: 'http://localhost:11434/v1/chat/completions', model: 'llama3.2:3b', needsKey: false, label: 'Ollama (?????????, ??????????)' },
    deepseek: { endpoint: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-chat', needsKey: true, label: 'DeepSeek API' },
    groq: { endpoint: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', needsKey: true, label: 'Groq API' }
};

const CASE_PROMPTS = {
    1: {
        weak: '?????? ???????? ??? ????? ?? ???? ????????????? ?????????.',
        strong: '??????? ??? ???????? ?? ???????????. ????????? ??????? ??????? ???????? ??? 8 ?????? ?? ???? "??? ????? ????????????? ????????? ? ??? ?? ???????????". ???????? ????? ?? ??????? ??? ????. ???????? ?????? ???? ????????? ?? 10 ????? ?????, ??????? ??????? ??????, ???????? 3 ????????? ???????, 2 ??????? ??? ?????????? ? ???? ????-??????? ?? ???????????. ?? ????????? ??????? ??????????? ??????? ??? ??????????.'
    },
    2: {
        weak: '???????? ??????? ?? ???? ?????.',
        strong: '??????? 5 ??????? ??????? ?? ?????????? ??? 6 ?????? ?? ???? "???????? ? ????????? ?????? ? ??????? ?????????????". ??????? ?????? ???? ?? ???????? ? ????????: 2 ??????? ?? ????????? ?????????, 2 ??????? ?? ?????????? ? ????????? ?????? ? 1 ??????? ??????????? ??????. ????? ??????? ??????? ?????, ????? ?????? ??? ?????????. ?????? ?? ?????.'
    },
    3: {
        weak: '??????? ?????????? ??????????.',
        strong: '????????? ?????????? ???? "??????????" ??? ???????? 6 ??????. ????? ?? ??????? 1200 ??????, ??? ????????????? ????????????, ? ???????????? ????????? ???? ?????, ????, ??????????? ????, ?????????? ? ??????????? ?????????. ????? ?????????? ? 3 ??????? ??? ???????? ?????????. ??????? ???????? ????????? ????? "???????? ???????? ???????".'
    },
    4: {
        weak: '?????? ????? ? ???????? ?????? ??????? ?????.',
        strong: '??????? ??????? ????? ??? 9 ?????? ? ???????? ?????? ??????? ?????. ??????? ??????? ?? ????????????, ????????????? ? ??????-???????. ?? ???????? ??????? ??????????? ??? ?????????. ????? ?????? ?????, ????? ????? ??????? ?????????? ????????????? ????????? ?? ???????? ??? ????????????? ?????????.'
    },
    5: {
        weak: '??? ????????? ??? ???????? ??????????? ??????????.',
        strong: '??????? ??????????? ?????? ?????????? ?? ???? "???????? ??????????? ??????????". ?? ????????? ????????????????? ????????. ??????? ?? ??? ??????: ??????????? ?????????, ??????? ??????, ???????????? ?????????. ??? ?????? ?????? ?????, ??? ??????? ????? ????????? ???????????? ?????????.'
    },
    6: {
        weak: '??????? ????? ??? ?????????.',
        strong: '????????? ????? ? ?????????? ??? ???????? 7 ??????. ??????? ???????? ?????: ????????? ????????? ?? ?????? ? ??????? ??????????????. ????? ??????????? ??????, ????????? ?????? ??????????. ?????? 2 ??????? ???????: ???????????? ????? ? ????????????? ????. ????? ?????? ? ?????? ??? ?????????? ? ???, ?????? ?? ????? ?????????.'
    },
    7: {
        weak: '?????? ??????? ? ??????.',
        strong: '?? ?????? ?????? ? ?????????? ????????????? ?? ??????? 4 ??????? ??? 8 ??????: ???? ?? ????????? ??????????, ???? ?? ????? ?????? ? ????????, ???? ?? ?????????? ??????? ? ??????? ?????? ? ???? ?????? ??? ??????????. ??????? ?????? ????????? ?? ?????????, ? ???????????? ?????????? ??????????.'
    },
    8: {
        weak: '?????? ???????? ????? ??? ??.',
        strong: '?????????? ???????? ????? ??????????? ??? 8 ?????? ?? 15 ????? ?? ???? "??? ?? ???????? ???????? ? ?????? ?? ????? ?????????". ????? ???? ?????????, ???? ?????, ???????? ???????, ???????? ???????????, ???? ?????? ??? ??????????, ???? ????-??????? ? ?????? ??????? ???????? ?????. ?? ????????? ??????? ???? ?? 45 ?????.'
    },
    9: {
        weak: '?????? ???????? ?????????? ???????????.',
        strong: '?????????? ???-???? ??? ?????? ??????????? ??????????? ? 7 ?????? ?? ???? "?????????? ????????? ? ?????????". ????? 5 ?????????, ?????? ??????? ???????. ??????? ???????????? ????? "??????? ??????????". ??? ??????? ???????? ?????, ??? ??????, ??? ?? ????????. ???????????? ???? ? 10.'
    },
    10: {
        weak: '?????? ??????? ????????????? ?? ??? ???????.',
        strong: '??????????? 7 ?????? ?????????????? ????????????? ?? ???????? ??? ?????????? ??????? ??????????. ??????? ?????? ?????????: ???????? ??????, ?????????????? ?????????? ???????????, ?????????? ?????????, ?????? ???????????? ??????, ????????? ???????????????, ???????????? ????????????? ? ????????????? ???????????? ????????? ??????????.'
    }
};

// --- Chat toggle ------------------------------------------------------------
function toggleAiChat() {
    const panel = document.getElementById('aiChatPanel');
    const overlay = document.getElementById('aiChatOverlay');
    const fab = document.getElementById('aiChatFab');
    if (panel.classList.contains('open')) {
        closeAiChat();
    } else {
        openAiChat();
    }
}

function openAiChat() {
    document.getElementById('aiChatPanel').classList.add('open');
    document.getElementById('aiChatOverlay').classList.add('open');
    document.getElementById('aiChatFab').classList.add('active');
    loadAiSettings();
    onProviderChange(); // update UI based on saved provider
    loadChatHistory();
    updateQuickPrompts();
    scrollChatToBottom();
}

function closeAiChat() {
    document.getElementById('aiChatPanel').classList.remove('open');
    document.getElementById('aiChatOverlay').classList.remove('open');
    document.getElementById('aiChatFab').classList.remove('active');
}

// --- Settings ---------------------------------------------------------------
function toggleChatSettings() {
    const body = document.getElementById('settingsBody');
    const arrow = document.getElementById('settingsArrow');
    body.classList.toggle('open');
    arrow.classList.toggle('open');
}

function saveAiSettings() {
    const settings = {
        provider: document.getElementById('aiProvider').value,
        apiKey: document.getElementById('aiApiKey').value,
        model: document.getElementById('aiModel').value,
        temperature: document.getElementById('aiTemperature').value
    };
    try {
        localStorage.setItem('ai_chat_settings', JSON.stringify(settings));
    } catch (e) {}
}

function loadAiSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem('ai_chat_settings'));
        if (saved) {
            if (saved.provider) document.getElementById('aiProvider').value = saved.provider;
            if (saved.apiKey) document.getElementById('aiApiKey').value = saved.apiKey;
            if (saved.model) document.getElementById('aiModel').value = saved.model;
            if (saved.temperature) document.getElementById('aiTemperature').value = saved.temperature;
        }
    } catch (e) {}
}

function onProviderChange() {
    const provider = document.getElementById('aiProvider').value;
    const info = AI_PROVIDERS[provider];
    if (info) {
        document.getElementById('aiModel').value = info.model;
    }

    // Toggle API key field and Ollama info
    const apiKeyGroup = document.getElementById('apiKeyGroup');
    const ollamaInfo = document.getElementById('ollamaInfo');
    const requiredLabel = document.getElementById('apiKeyRequired');

    if (provider === 'ollama') {
        apiKeyGroup.style.display = 'none';
        ollamaInfo.style.display = 'block';
    } else {
        apiKeyGroup.style.display = 'block';
        ollamaInfo.style.display = 'none';
        if (requiredLabel) {
            requiredLabel.textContent = info?.needsKey ? '(?????????)' : '(?????????????)';
        }
    }

    saveAiSettings();
}

// --- Chat history -----------------------------------------------------------
function loadChatHistory() {
    try {
        const messages = JSON.parse(localStorage.getItem('ai_chat_messages') || '[]');
        const container = document.getElementById('aiChatMessages');
        // Keep welcome message if no history
        if (messages.length === 0) return;
        container.innerHTML = '';
        messages.forEach(msg => {
            addMessageToDOM(msg.role, msg.content, false);
        });
    } catch (e) {}
}

function saveChatHistory() {
    const container = document.getElementById('aiChatMessages');
    const messages = [];
    container.querySelectorAll('.ai-message').forEach(el => {
        const role = el.classList.contains('ai-message-user') ? 'user'
                   : el.classList.contains('ai-message-assistant') ? 'assistant'
                   : 'system';
        const contentEl = el.querySelector('.ai-message-content');
        const content = contentEl ? contentEl.textContent : '';
        if (content && role !== 'system') {
            messages.push({ role, content });
        }
    });
    try {
        localStorage.setItem('ai_chat_messages', JSON.stringify(messages));
    } catch (e) {}
}

// --- Messages ---------------------------------------------------------------
function showChatMessage(role, content) {
    addMessageToDOM(role, content, true);
    saveChatHistory();
    scrollChatToBottom();
}

function addMessageToDOM(role, content, isNew) {
    const container = document.getElementById('aiChatMessages');
    const div = document.createElement('div');
    div.className = `ai-message ai-message-${role}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'ai-message-content';
    contentDiv.textContent = content;
    div.appendChild(contentDiv);

    // Add action buttons for assistant messages
    if (role === 'assistant' && content) {
        const actions = document.createElement('div');
        actions.className = 'ai-message-actions';
        actions.innerHTML = `
            <button class="ai-message-action-btn" onclick="copyAiResponse(this)" title="??????????">??</button>
            <button class="ai-message-action-btn" onclick="insertAiResponse(this)" title="???????? ? ?????">??</button>
        `;
        div.appendChild(actions);
    }

    container.appendChild(div);
}

function scrollChatToBottom() {
    const container = document.getElementById('aiChatMessages');
    setTimeout(() => {
        container.scrollTop = container.scrollHeight;
    }, 50);
}

function removeLoadingMessage() {
    const container = document.getElementById('aiChatMessages');
    const loading = container.querySelector('.ai-message-loading');
    if (loading) loading.remove();
}

// --- Send message to AI -----------------------------------------------------
async function sendToAi() {
    const input = document.getElementById('aiChatInput');
    const text = input.value.trim();
    if (!text) return;

    // Show user message
    showChatMessage('user', text);
    input.value = '';
    input.style.height = 'auto';

    // Show loading
    const container = document.getElementById('aiChatMessages');
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'ai-message ai-message-loading';
    loadingDiv.innerHTML = '<div class="ai-message-content">?????<span class="ai-loading-dots"></span></div>';
    container.appendChild(loadingDiv);
    scrollChatToBottom();

    // Disable send button
    document.getElementById('aiSendBtn').disabled = true;

    try {
        const settings = JSON.parse(localStorage.getItem('ai_chat_settings') || '{}');
        const provider = settings.provider || 'deepseek';
        const apiKey = settings.apiKey || '';
        const model = settings.model || AI_PROVIDERS[provider].model;
        const temperature = parseFloat(settings.temperature) || 0.7;

        const providerInfo = AI_PROVIDERS[provider];
        if (!providerInfo) {
            removeLoadingMessage();
            showChatMessage('assistant', '?? ??????????? ?????????. ???????? Ollama, DeepSeek ??? Groq.');
            document.getElementById('aiSendBtn').disabled = false;
            return;
        }

        // Ollama doesn't need an API key
        if (providerInfo.needsKey !== false && !apiKey) {
            removeLoadingMessage();
            showChatMessage('assistant', '?? ??????????, ??????? API-???? ? ?????????? (?????? ? ?????? ????).\n\n??? Ollama ???? ?? ????? ? ?????? ?????????? Ollama ?? ?????????.');
            document.getElementById('aiSendBtn').disabled = false;
            return;
        }

        // Collect previous messages for context
        const messages = [];
        document.querySelectorAll('#aiChatMessages .ai-message').forEach(el => {
            if (el.classList.contains('ai-message-loading')) return;
            const role = el.classList.contains('ai-message-user') ? 'user'
                       : el.classList.contains('ai-message-assistant') ? 'assistant'
                       : null;
            if (!role) return;
            const contentEl = el.querySelector('.ai-message-content');
            if (contentEl) messages.push({ role, content: contentEl.textContent });
        });

        const response = await fetch(providerInfo.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model,
                messages: messages.length > 0 ? messages : [{ role: 'user', content: text }],
                temperature: temperature,
                max_tokens: 4096
            })
        });

        removeLoadingMessage();

        if (!response.ok) {
            const errData = await response.text();
            let errMsg = `?????? ${response.status}`;
            try {
                const errJson = JSON.parse(errData);
                errMsg = errJson.error?.message || errMsg;
            } catch (e) {}
            showChatMessage('assistant', `? ${errMsg}`);
            document.getElementById('aiSendBtn').disabled = false;
            return;
        }

        const data = await response.json();
        const reply = data.choices?.[0]?.message?.content || '? ?????? ????? ?? API.';

        showChatMessage('assistant', reply);
    } catch (err) {
        removeLoadingMessage();
        const provider = JSON.parse(localStorage.getItem('ai_chat_settings') || '{}').provider || 'ollama';
        if (provider === 'ollama') {
            showChatMessage('assistant', '? Ollama ?? ????????. ?????????, ???:\n1. Ollama ?????????? (???????: ollama.ai)\n2. ??????? ? ?????????: ollama serve\n3. ?????? ?????????: ollama pull llama3.2:3b\n\n????? ????????? ???????? ?????? ?????????? ????????.');
        } else {
            showChatMessage('assistant', `? ?????? ??????????: ${err.message}. ????????? API-???? ? ????????.`);
        }
    }

    document.getElementById('aiSendBtn').disabled = false;
}

function onChatKeydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendToAi();
    }
}

// --- Quick prompts ----------------------------------------------------------
function updateQuickPrompts() {
    // Remove existing quick prompts
    const existing = document.querySelector('.ai-quick-prompts');
    if (existing) existing.remove();

    // Find current case
    const activeSection = document.querySelector('.section.active');
    if (!activeSection) return;
    const id = activeSection.id;
    const match = id.match(/section-case(\d+)/);
    if (!match) return;
    const caseNum = parseInt(match[1]);
    const prompts = CASE_PROMPTS[caseNum];
    if (!prompts) return;

    const bar = document.createElement('div');
    bar.className = 'ai-quick-prompts';

    const label = document.createElement('span');
    label.style.cssText = 'font-size:0.7rem;color:#94A3B8;margin-right:0.25rem;';
    label.textContent = '??????? ??????:';
    bar.appendChild(label);

    const weakBtn = document.createElement('button');
    weakBtn.className = 'ai-quick-btn weak';
    weakBtn.textContent = '?? ??????';
    weakBtn.title = prompts.weak;
    weakBtn.onclick = function () { setAiInput(prompts.weak); };
    bar.appendChild(weakBtn);

    const strongBtn = document.createElement('button');
    strongBtn.className = 'ai-quick-btn strong';
    strongBtn.textContent = '? ?????????';
    strongBtn.title = prompts.strong;
    strongBtn.onclick = function () { setAiInput(prompts.strong); };
    bar.appendChild(strongBtn);

    // Insert after chat header
    const header = document.querySelector('.ai-chat-header');
    if (header) {
        header.parentNode.insertBefore(bar, header.nextSibling);
    }
}

function setAiInput(text) {
    const input = document.getElementById('aiChatInput');
    input.value = text;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
    input.focus();
}

// --- Copy & Insert ----------------------------------------------------------
function copyAiResponse(btn) {
    const content = btn.closest('.ai-message').querySelector('.ai-message-content');
    if (!content) return;
    const text = content.textContent;
    navigator.clipboard.writeText(text).then(() => {
        btn.textContent = '?';
        setTimeout(() => { btn.textContent = '??'; }, 1500);
    }).catch(() => {
        // Fallback
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        btn.textContent = '?';
        setTimeout(() => { btn.textContent = '??'; }, 1500);
    });
}

function insertAiResponse(btn) {
    const content = btn.closest('.ai-message').querySelector('.ai-message-content');
    if (!content) return;
    const text = content.textContent;

    // Find active case's textarea
    const activeSection = document.querySelector('.section.active');
    if (activeSection) {
        const textareas = activeSection.querySelectorAll('.form-textarea');
        if (textareas.length > 0) {
            textareas[0].value = text;
            textareas[0].dispatchEvent(new Event('input'));
            btn.textContent = '?';
            setTimeout(() => { btn.textContent = '??'; }, 1500);
            return;
        }
    }

    // Fallback: copy instead
    copyAiResponse(btn);
}

// Auto-resize chat input
document.addEventListener('DOMContentLoaded', function () {
    const chatInput = document.getElementById('aiChatInput');
    if (chatInput) {
        chatInput.addEventListener('input', function () {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        });
    }
});
