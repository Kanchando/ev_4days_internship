/**
 * East Ventures 4日間インターンシップ - Pop & Mobile-First SPA
 */

(function () {
  'use strict';

  const DATA = window.INTERN_DATA;
  if (!DATA) {
    console.error('INTERN_DATA is not loaded.');
    return;
  }

  const STORAGE_KEY_CHECKLIST = 'ev_intern_2026_dec_checklist_v2';

  const app = document.getElementById('app');
  const topbarTitle = document.getElementById('topbar-title');
  const tabBtns = document.querySelectorAll('.tab-btn');

  // 横断検索モーダル要素
  const searchModalBackdrop = document.getElementById('search-modal-backdrop');
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('global-search-input');
  const searchResults = document.getElementById('global-search-results');
  const openSearchBtn = document.getElementById('open-global-search-btn');
  const closeSearchBtn = document.getElementById('search-modal-close');
  const searchQuickTags = document.getElementById('search-quick-tags');

  let currentTab = 'agenda';
  let dayFilter = '1';
  let docDayFilter = 'all';

  // 4日間スタンプ進捗（localStorage永続化）
  const STAMP_STORAGE_KEY = 'ev_intern_stamps_v1';
  function loadStamps() {
    try {
      const raw = localStorage.getItem(STAMP_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(Number) : [];
    } catch (_) {
      return [];
    }
  }
  function saveStamps(list) {
    try {
      localStorage.setItem(STAMP_STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }
  function toggleStamp(dayNum) {
    const stamps = loadStamps();
    const idx = stamps.indexOf(dayNum);
    if (idx >= 0) {
      stamps.splice(idx, 1);
    } else {
      stamps.push(dayNum);
      stamps.sort((a, b) => a - b);
    }
    saveStamps(stamps);
    return stamps;
  }

  // テキストや担当者名からEVメンバー情報を引くヘルパー
  function findPersonByName(text) {
    if (!text || !DATA.key_people) return null;
    const normalized = String(text).replace(/\s+/g, '');
    return DATA.key_people.find(p => {
      const full = p.name.replace(/\s+/g, '');
      const surname = p.name.split(/\s+/)[0];
      return normalized.includes(full) || (surname && normalized.includes(surname));
    }) || null;
  }

  function getSlotMembers(slot) {
    if (!DATA.key_people) return [];
    const found = [];
    const seen = new Set();
    const corpus = `${slot.title || ''} ${(slot.details || []).join(' ')}`.replace(/\s+/g, '');
    DATA.key_people.forEach(p => {
      const full = p.name.replace(/\s+/g, '');
      const surname = p.name.split(/\s+/)[0];
      if ((corpus.includes(full) || (surname && corpus.includes(surname))) && !seen.has(p.name)) {
        seen.add(p.name);
        found.push(p);
      }
    });
    return found;
  }

  // ルーティング
  function route() {
    const hash = window.location.hash.replace(/^#\/?/, '').trim();
    const validTabs = ['agenda', 'workshops', 'visits', 'people'];
    currentTab = validTabs.includes(hash) ? hash : 'agenda';

    tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === currentTab);
    });

    window.scrollTo({ top: 0, behavior: 'instant' });

    switch (currentTab) {
      case 'agenda':
        renderAgenda();
        break;
      case 'workshops':
        renderWorkshops();
        break;
      case 'visits':
        renderVisits();
        break;
      case 'people':
        renderPeople();
        break;
    }
  }

  window.addEventListener('hashchange', route);

  // =========================================================================
  // タブ①：全日程レジュメ（カレンダー形式）
  // =========================================================================
  function renderAgenda(options = {}) {
    topbarTitle.textContent = '全日程レジュメ';

    const visibleDays = dayFilter === 'all'
      ? DATA.schedule
      : DATA.schedule.filter(d => String(d.day) === String(dayFilter));

    // 2026年12月6日(日)〜12月19日(土)の2週間カレンダーを構築
    const dayByDate = {};
    DATA.schedule.forEach(d => {
      if (d.day_of_month) {
        dayByDate[d.day_of_month] = d;
      }
    });
    const calendarDates = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
    const weekdays = [
      { label: '日', cls: 'sun' },
      { label: '月', cls: '' },
      { label: '火', cls: '' },
      { label: '水', cls: '' },
      { label: '木', cls: '' },
      { label: '金', cls: '' },
      { label: '土', cls: 'sat' }
    ];

    const stamps = loadStamps();
    const completedCount = stamps.length;

    let html = `
      <!-- ビジュアル付き EVウェルカムヒーローバナー -->
      <section class="ev-welcome-hero" aria-label="East Ventures 4日間インターンシップ">
        <div class="ev-hero-bg-orbs" aria-hidden="true">
          <span class="ev-orb ev-orb-1"></span>
          <span class="ev-orb ev-orb-2"></span>
          <span class="ev-orb ev-orb-3"></span>
          <svg class="ev-hero-sparkles" viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M268 22L271 30L279 33L271 36L268 44L265 36L257 33L265 30L268 22Z" fill="rgba(255,255,255,0.55)"/>
            <path d="M296 58L298 63L303 65L298 67L296 72L294 67L289 65L294 63L296 58Z" fill="rgba(255,255,255,0.42)"/>
            <circle cx="242" cy="52" r="2.5" fill="rgba(255,255,255,0.45)"/>
            <circle cx="286" cy="24" r="2" fill="rgba(255,255,255,0.35)"/>
          </svg>
        </div>

        <div class="ev-hero-inner">
          <div class="ev-hero-top-row">
            <span class="ev-hero-pill">✨ WELCOME TO EAST VENTURES</span>
            <a href="#/people" class="ev-hero-avatar-stack" title="EVメンバー一覧を見る">
              ${(DATA.key_people || []).filter(p => p.avatar).map(p => `
                <img src="${escapeHtml(p.avatar)}" alt="${escapeHtml(p.name)}" class="ev-hero-mini-av">
              `).join('')}
            </a>
          </div>

          <h1 class="ev-hero-title">East Ventures 4日間インターンシップ</h1>

          <!-- 4日間スタンプ進捗カード -->
          <div class="stamp-card" aria-label="4日間の進捗スタンプ">
            <div class="stamp-card-head">
              <span class="stamp-card-label">🌟 4 DAYS STAMP</span>
              <span class="stamp-card-status">${completedCount === 4 ? '🎉 4 / 4 COMPLETE!' : `${completedCount} / 4 DAYS`}</span>
            </div>
            <div class="stamp-steps">
              ${DATA.schedule.map(d => {
                const isDone = stamps.includes(d.day);
                return `
                  <button type="button"
                          class="stamp-item ${isDone ? 'is-done' : ''}"
                          data-toggle-stamp="${d.day}"
                          aria-pressed="${isDone ? 'true' : 'false'}"
                          title="DAY ${d.day}（12/${d.day_of_month}）の完了スタンプを切り替え">
                    <span class="stamp-circle">
                      ${isDone ? '<span class="stamp-check">✓</span>' : `<span class="stamp-num">D${d.day}</span>`}
                    </span>
                    <span class="stamp-date">12/${d.day_of_month}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <div class="stamp-hint">終わった日の丸をタップして完了スタンプを押せます</div>
          </div>
        </div>
      </section>

      <!-- 2026年12月 プログラムカレンダー -->
      <section class="cal-section" aria-label="2026年12月 プログラムカレンダー">
        <div class="cal-card">
          <div class="cal-header">
            <div class="cal-month-wrap">
              <h2 class="cal-month-title" style="line-height: 1.2;">2026年<br>12月</h2>
            </div>
            <button type="button" class="cal-toggle-all-btn ${dayFilter === 'all' ? 'active' : ''}" id="cal-toggle-all-btn">
              ${dayFilter === 'all' ? '✓ 全4日間を表示中' : '全4日間をまとめて見る'}
            </button>
          </div>

          <div class="cal-weekdays">
            ${weekdays.map(w => `<div class="cal-weekday ${w.cls}">${w.label}</div>`).join('')}
          </div>

          <div class="cal-grid">
            ${calendarDates.map((dateNum, idx) => {
              const colIdx = idx % 7;
              const colClass = colIdx === 0 ? 'sun-col' : (colIdx === 6 ? 'sat-col' : '');
              const ev = dayByDate[dateNum];
              if (ev) {
                const isSelected = String(dayFilter) === String(ev.day);
                const labels = ev.cal_label || [];
                return `
                  <button type="button"
                          class="cal-cell event-day ${isSelected ? 'active' : ''}"
                          data-cal-day="${ev.day}"
                          aria-pressed="${isSelected ? 'true' : 'false'}"
                          aria-label="12月${dateNum}日 ${escapeHtml(ev.title)}">
                    <span class="cal-day-num">${dateNum}</span>
                    <span class="cal-day-label">
                      ${labels.map(l => `<span>${escapeHtml(l)}</span>`).join('')}
                    </span>
                  </button>
                `;
              }
              return `
                <div class="cal-cell ${colClass}" aria-hidden="true">
                  <span class="cal-day-num">${dateNum}</span>
                </div>
              `;
            }).join('')}
          </div>

          <div class="cal-hint">
            👆 8・10・15・17日をタップすると、その日のプログラム詳細が表示されます
          </div>
        </div>
      </section>

      <!-- 選択された日程（または全4日間）のタイムテーブル詳細カード -->
      <div id="agenda-day-details">
        ${visibleDays.map(day => {
          const dParts = day.title.split('：');
          const dMain = dParts[0] || day.title;
          const dSub = dParts.slice(1).join('：');
          const currentIdx = DATA.schedule.findIndex(s => s.day === day.day);
          const prevDay = currentIdx > 0 ? DATA.schedule[currentIdx - 1] : null;
          const nextDay = currentIdx < DATA.schedule.length - 1 ? DATA.schedule[currentIdx + 1] : null;
          return `
            <article class="study-section-card ${options.animate ? 'day-detail-pop' : ''}" id="day-card-${day.day}">
              <div class="study-step-header">
                <span class="study-step-tag">${escapeHtml(day.day_code)}｜${escapeHtml(day.date)}</span>
                <span class="study-step-time">⏰ ${escapeHtml(day.hours)}</span>
              </div>

              <h2 style="font-family: var(--serif); font-size: 17.5px; font-weight: 800; color: var(--ink); margin-bottom: 4px; line-height: 1.4;">
                ${escapeHtml(dMain)}
                ${dSub ? `<span style="display: block; font-size: 13px; font-weight: 600; color: var(--muted); margin-top: 2px;">${escapeHtml(dSub)}</span>` : ''}
              </h2>

              <!-- 集合場所・会場（タップでGoogleマップを開く） -->
              ${day.map_links && day.map_links.length > 0 ? `
                <div class="venue-links-row">
                  <span class="venue-links-label">集合・会場</span>
                  <div class="venue-links-list">
                    ${day.map_links.map((ml, mIdx) => `
                      ${mIdx > 0 ? '<span class="venue-arrow">→</span>' : ''}
                      <a href="${escapeHtml(ml.url)}" target="_blank" rel="noopener noreferrer" class="venue-map-chip">
                        <span>📍</span>
                        <span>${escapeHtml(ml.label)}</span>
                        <span class="venue-ext">↗</span>
                      </a>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <!-- タイムライン -->
              <div class="timeline">
                ${day.timeline.map((slot) => {
                  if (slot.tag === '移動' || slot.tag === '休憩') {
                    const noteText = (slot.details && slot.details.length > 0) ? slot.details.join('・') : '';
                    return `
                      <div class="timeline-item compact-slot">
                        <div class="timeline-node"></div>
                        <div class="detail-block compact-block">
                          <span class="compact-time">${escapeHtml(slot.time)}</span>
                          <span class="compact-title">${escapeHtml(slot.title)}</span>
                          ${noteText ? `<span class="compact-note">（${escapeHtml(noteText)}）</span>` : ''}
                        </div>
                      </div>
                    `;
                  }
                  const linkedDoc = slot.doc_id ? DATA.workshops.find(w => w.id === slot.doc_id) : null;
                  const directUrl = linkedDoc ? (linkedDoc.file_url || linkedDoc.embed_url || '') : '';
                  const slotMembers = getSlotMembers(slot);
                  return `
                    <div class="timeline-item ${slot.highlight ? 'featured' : ''}">
                      <div class="timeline-node"></div>
                      <div class="detail-block" style="${slot.doc_id ? 'cursor: pointer;' : 'cursor: default;'}" ${slot.doc_id ? `data-goto-doc="${escapeHtml(slot.doc_id)}"` : ''}>
                        <div class="detail-block-meta">
                          <span class="detail-block-time">${escapeHtml(slot.time)}</span>
                          ${slot.tag ? `<span class="detail-block-tag">${escapeHtml(slot.tag)}</span>` : ''}
                        </div>
                        <div class="detail-block-title">${escapeHtml(slot.title)}</div>
                        ${slot.map_url ? `
                          <div style="margin: 7px 0 2px;">
                            <a href="${escapeHtml(slot.map_url)}" target="_blank" rel="noopener noreferrer"
                               class="venue-map-chip" onclick="event.stopPropagation();">
                              <span>📍</span>
                              <span>${escapeHtml(slot.map_label || 'Googleマップを開く')}</span>
                              <span class="venue-ext">↗</span>
                            </a>
                          </div>
                        ` : ''}
                        ${slotMembers.length > 0 ? `
                          <div class="slot-member-row">
                            ${slotMembers.map(m => `
                              <a href="${escapeHtml(m.x_url || '#/people')}" target="${m.x_url ? '_blank' : '_self'}" rel="noopener noreferrer"
                                 class="slot-member-chip" onclick="event.stopPropagation();" title="${escapeHtml(m.name)}（${escapeHtml(m.x_handle || '')}）">
                                ${m.avatar ? `<img src="${escapeHtml(m.avatar)}" alt="${escapeHtml(m.name)}" class="slot-member-av">` : `<span class="slot-member-av-fallback">${escapeHtml(m.name.charAt(0))}</span>`}
                                <span class="slot-member-name">${escapeHtml(m.name)}</span>
                              </a>
                            `).join('')}
                          </div>
                        ` : ''}
                        ${slot.image_url ? `
                          <div class="zoomable-img-wrap" data-zoom-src="${escapeHtml(slot.image_url)}" data-zoom-alt="${escapeHtml(slot.title)}" style="margin: 10px 0;">
                            <img src="${escapeHtml(slot.image_url)}" alt="${escapeHtml(slot.title)}" style="width: 100%; height: auto; display: block; border-radius: 8px;">
                            <span class="zoomable-img-badge">🔍 クリックして拡大</span>
                          </div>
                        ` : ''}
                        ${linkedDoc && linkedDoc.slide_decks && linkedDoc.slide_decks.length > 0 ? renderSlideDeckViewerHtml(linkedDoc.slide_decks, `agenda-${day.day}-${slot.doc_id}`) : ''}
                        ${slot.details && slot.details.length > 0 ? `
                          <ul class="detail-block-summary-list" style="margin-bottom: 0;">
                            ${slot.details.map(det => `<li>${linkifyHtml(det)}</li>`).join('')}
                          </ul>
                        ` : ''}
                        ${slot.doc_id ? `
                          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px;">
                            <button type="button" data-goto-doc="${escapeHtml(slot.doc_id)}"
                                    style="display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 800; color: var(--ev-blue); background: #FFFFFF; border: 1px solid rgba(0, 149, 217, 0.35); padding: 4px 11px; border-radius: 999px; box-shadow: 0 2px 6px rgba(11, 78, 162, 0.06);">
                              📄 資料を見る →
                            </button>
                            ${directUrl ? `
                              <a href="${escapeHtml(directUrl)}" target="_blank" rel="noopener noreferrer"
                                 onclick="event.stopPropagation();"
                                 style="display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 700; color: var(--ev-cyan); background: rgba(0, 149, 217, 0.08); padding: 4px 10px; border-radius: 999px;">
                                別タブで開く ↗
                              </a>
                            ` : ''}
                          </div>
                        ` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              ${dayFilter !== 'all' ? `
                <div class="day-nav-footer">
                  ${prevDay ? `
                    <button type="button" class="day-nav-btn" data-cal-day="${prevDay.day}">
                      ← 12/${prevDay.day_of_month}（${escapeHtml(prevDay.day_code)}）
                    </button>
                  ` : '<span></span>'}
                  ${nextDay ? `
                    <button type="button" class="day-nav-btn" data-cal-day="${nextDay.day}">
                      12/${nextDay.day_of_month}（${escapeHtml(nextDay.day_code)}） →
                    </button>
                  ` : '<span></span>'}
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;

    app.innerHTML = html;

    // 4日間スタンプのトグル
    app.querySelectorAll('[data-toggle-stamp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dNum = Number(btn.getAttribute('data-toggle-stamp'));
        toggleStamp(dNum);
        renderAgenda({ animate: false });
      });
    });

    // 横スライド資料ビューアのイベント登録
    bindSlideDeckViewers(app);

    // スライド・イベント画像クリックで拡大
    app.querySelectorAll('[data-zoom-src]').forEach(wrap => {
      wrap.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightbox(wrap.getAttribute('data-zoom-src'), wrap.getAttribute('data-zoom-alt'));
      });
    });

    // カレンダーの日付（8・10・15・17日）または前後ボタンタップでその日の内容をバーンと表示
    app.querySelectorAll('[data-cal-day]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dNum = btn.getAttribute('data-cal-day');
        dayFilter = String(dNum);
        renderAgenda({ animate: true });
        setTimeout(() => {
          const el = document.getElementById(`day-card-${dNum}`);
          if (el) {
            const rect = el.getBoundingClientRect();
            const topbarOffset = 68;
            if (rect.top < topbarOffset || rect.top > window.innerHeight * 0.55) {
              const targetY = window.scrollY + rect.top - topbarOffset;
              window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
            }
          }
        }, 30);
      });
    });

    // 全4日間まとめて見るトグル
    const toggleAllBtn = document.getElementById('cal-toggle-all-btn');
    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', () => {
        dayFilter = dayFilter === 'all' ? '1' : 'all';
        renderAgenda({ animate: true });
      });
    }

    // 座学コマから「資料」タブの該当資料へジャンプ
    app.querySelectorAll('[data-goto-doc]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const docId = el.getAttribute('data-goto-doc');
        docDayFilter = 'all';
        window.location.hash = '#/workshops';
        setTimeout(() => {
          const target = document.getElementById(docId);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            target.classList.add('target-pulse-highlight');
            setTimeout(() => target.classList.remove('target-pulse-highlight'), 2200);
          }
        }, 80);
      });
    });
  }

  // =========================================================================
  // タブ②：資料（各日の座学資料ビューア）
  // =========================================================================
  function renderWorkshops() {
    topbarTitle.textContent = '資料';

    const visibleDocs = docDayFilter === 'all'
      ? DATA.workshops
      : DATA.workshops.filter(w => String(w.day) === String(docDayFilter));

    let html = `
      <div class="study-hero" style="padding: 16px 18px; margin-bottom: 16px;">
        <div class="study-hero-meta" style="margin-bottom: 6px;">
          <span class="study-badge">DAY 1〜DAY 4 座学・レクチャー資料</span>
        </div>
        <h1 style="font-family: var(--serif); font-size: 18.5px; font-weight: 800; color: var(--ink); margin-bottom: 0;">
          各日の座学資料ビューア
        </h1>
      </div>

      <!-- 日別資料フィルターピル -->
      <div class="filter-pills-bar">
        <button type="button" class="filter-pill-btn ${docDayFilter === 'all' ? 'active' : ''}" data-doc-day-filter="all">すべて表示（${DATA.workshops.length}）</button>
        ${[1, 2, 3, 4].filter(dNum => DATA.workshops.some(w => w.day === dNum)).map(dNum => {
          const cnt = DATA.workshops.filter(w => w.day === dNum).length;
          return `
            <button type="button" class="filter-pill-btn ${String(docDayFilter) === String(dNum) ? 'active' : ''}" data-doc-day-filter="${dNum}">
              DAY ${dNum}（${cnt}）
            </button>
          `;
        }).join('')}
      </div>

      <!-- 各座学資料カード -->
      ${visibleDocs.map(ws => {
        const openUrl = ws.file_url || ws.embed_url || '';
        return `
          <article class="study-section-card" id="${ws.id}">
            <div class="study-step-header">
              <span class="study-step-tag">${escapeHtml(ws.category)}</span>
              <span class="study-step-time">📅 ${escapeHtml(ws.day_label)}</span>
            </div>
            <h2 style="font-family: var(--serif); font-size: 16.5px; font-weight: 800; color: var(--ink); margin-bottom: 8px; line-height: 1.4;">
              ${escapeHtml(ws.title)}
            </h2>

            ${ws.topics && ws.topics.length > 0 ? `
              <ul class="detail-block-summary-list" style="margin: 0 0 12px;">
                ${ws.topics.map(tp => `<li>${escapeHtml(tp)}</li>`).join('')}
              </ul>
            ` : ''}

            <!-- スライド・資料ビューア枠 -->
            ${ws.embed_url ? `
              <div style="margin: 10px 0; border-radius: 14px; overflow: hidden; border: 1.5px solid var(--line); aspect-ratio: 16 / 9; background: var(--soft);">
                <iframe src="${escapeHtml(ws.embed_url)}" style="width: 100%; height: 100%; border: 0;" allowfullscreen loading="lazy"></iframe>
              </div>
            ` : ws.slide_decks && ws.slide_decks.length > 0 ? renderSlideDeckViewerHtml(ws.slide_decks, `ws-${ws.id}`) : ws.slides && ws.slides.length > 0 ? `
              <div style="display: flex; flex-direction: column; gap: 10px; margin: 10px 0;">
                ${ws.slides.map((sl, sIdx) => `
                  <div class="zoomable-img-wrap" data-zoom-src="${escapeHtml(sl)}" data-zoom-alt="${escapeHtml(ws.title)} スライド${sIdx + 1}">
                    <img src="${escapeHtml(sl)}" alt="${escapeHtml(ws.title)} スライド${sIdx + 1}" style="width: 100%; height: auto; display: block;">
                    <span class="zoomable-img-badge">🔍 クリックして拡大</span>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div style="margin: 10px 0; border-radius: 14px; border: 1.5px dashed rgba(0, 149, 217, 0.35); background: linear-gradient(135deg, #F5FAFF 0%, #EDF6FE 100%); padding: 20px 14px; text-align: center;">
                <div style="font-size: 13px; font-weight: 800; color: var(--ev-blue); margin-bottom: 4px;">
                  📊 座学スライド・資料ビューア
                </div>
                <div style="font-size: 11.5px; color: var(--muted);">
                  資料ファイル・スライドを追加すると、この枠内でそのまま閲覧＆別タブで開けます
                </div>
              </div>
            `}

            <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px;">
              <button type="button" data-back-agenda-day="${ws.day}"
                      style="display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 700; color: var(--muted); background: var(--soft); padding: 6px 12px; border-radius: 999px;">
                ← DAY ${ws.day} の日程へ戻る
              </button>
              ${openUrl ? `
                <a href="${escapeHtml(openUrl)}" target="_blank" rel="noopener noreferrer"
                   style="display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 800; color: #FFFFFF; background: var(--ev-grad); padding: 6px 14px; border-radius: 999px; box-shadow: 0 3px 10px rgba(0, 149, 217, 0.25);">
                  資料を別タブで開く ↗
                </a>
              ` : ''}
            </div>
          </article>
        `;
      }).join('')}
    `;

    app.innerHTML = html;

    // 4日間スタンプのトグル
    app.querySelectorAll('[data-toggle-stamp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dNum = Number(btn.getAttribute('data-toggle-stamp'));
        toggleStamp(dNum);
        renderAgenda({ animate: false });
      });
    });

    // 横スライド資料ビューアのイベント登録
    bindSlideDeckViewers(app);

    // 日別資料フィルターピル
    app.querySelectorAll('[data-doc-day-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        docDayFilter = btn.getAttribute('data-doc-day-filter');
        renderWorkshops();
      });
    });

    // 日程へ戻るボタン
    app.querySelectorAll('[data-back-agenda-day]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dNum = btn.getAttribute('data-back-agenda-day');
        dayFilter = String(dNum);
        window.location.hash = '#/agenda';
        setTimeout(() => {
          const el = document.getElementById(`day-card-${dNum}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            el.classList.add('target-pulse-highlight');
            setTimeout(() => el.classList.remove('target-pulse-highlight'), 2200);
          }
        }, 80);
      });
    });

    // スライド画像クリックでライトボックス拡大
    app.querySelectorAll('[data-zoom-src]').forEach(wrap => {
      wrap.addEventListener('click', () => {
        openLightbox(wrap.getAttribute('data-zoom-src'), wrap.getAttribute('data-zoom-alt'));
      });
    });
  }

  // =========================================================================
  // タブ③：訪問先・イベント
  // =========================================================================
  function renderVisits() {
    topbarTitle.textContent = '訪問先・イベント';

    let html = `
      <div class="study-hero" style="padding: 16px 18px; margin-bottom: 16px;">
        <div class="study-hero-meta" style="margin-bottom: 6px;">
          <span class="study-badge">DAY 2 & DAY 4 開催</span>
          <span class="study-badge amber">特別イベント ＋ 訪問2社</span>
        </div>
        <h1 style="font-family: var(--serif); font-size: 18.5px; font-weight: 800; color: var(--ink); margin-bottom: 2px;">
          訪問先・イベント一覧
        </h1>
      </div>

      <!-- 各訪問先・イベントカード -->
      ${DATA.visits.map(v => {
        const extraClass = v.id === 'visit-soshiso' ? 'soshiso' : '';
        const linkedVisitDoc = v.doc_id ? DATA.workshops.find(w => w.id === v.doc_id) : null;
        return `
          <article class="visit-card ${extraClass}" id="${v.id}" style="cursor: default;">
            <div class="study-step-header">
              <span class="study-step-tag">${escapeHtml(v.type)}</span>
              <span class="study-step-time">📅 ${escapeHtml(v.day_label)}</span>
            </div>
            <h2 style="font-family: var(--serif); font-size: 17px; font-weight: 800; color: var(--ink); margin-bottom: 4px;">
              ${escapeHtml(v.name)}
            </h2>
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
              <div style="font-size: 12px; font-weight: 700; color: var(--ev-cyan);">
                📍 ${escapeHtml(v.location)}
              </div>
              ${v.map_url ? `
                <a href="${escapeHtml(v.map_url)}" target="_blank" rel="noopener noreferrer"
                   style="display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 800; color: var(--ev-blue); background: var(--soft); border: 1px solid var(--line); padding: 4px 10px; border-radius: 999px; text-decoration: none;">
                  📍 Googleマップで開く ↗
                </a>
              ` : ''}
            </div>

            ${v.image_url ? `
              <div class="zoomable-img-wrap" data-zoom-src="${escapeHtml(v.image_url)}" data-zoom-alt="${escapeHtml(v.name)}">
                <img src="${escapeHtml(v.image_url)}" alt="${escapeHtml(v.name)}" style="width: 100%; height: auto; display: block;">
                <span class="zoomable-img-badge">🔍 クリックして拡大</span>
              </div>
            ` : ''}

            ${v.slides && v.slides.length > 0 ? `
              <div style="display: flex; flex-direction: column; gap: 8px; margin: 10px 0;">
                <div style="font-size: 12px; font-weight: 800; color: var(--ev-blue); margin-bottom: 2px;">
                  📊 会社概要・事業スライド（クリックで拡大）
                </div>
                ${v.slides.map((sl, sIdx) => `
                  <div class="zoomable-img-wrap" data-zoom-src="${escapeHtml(sl)}" data-zoom-alt="${escapeHtml(v.name)} スライド${sIdx + 1}">
                    <img src="${escapeHtml(sl)}" alt="${escapeHtml(v.name)} スライド${sIdx + 1}" style="width: 100%; height: auto; display: block; border-radius: 8px;">
                    <span class="zoomable-img-badge">🔍 スライド${sIdx + 1}（クリックして拡大）</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${v.map_embed_url ? `
              <div style="margin: 10px 0; border-radius: 12px; overflow: hidden; border: 1px solid var(--line); height: 175px; background: var(--soft);">
                <iframe src="${escapeHtml(v.map_embed_url)}" style="width: 100%; height: 100%; border: 0;" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
              </div>
            ` : ''}

            ${v.company_profile && v.company_profile.length > 0 ? `
              <div style="margin: 10px 0; border-radius: 12px; border: 1px solid var(--line); overflow: hidden; background: #FFFFFF;">
                <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
                  <tbody>
                    ${v.company_profile.map((row, rIdx) => `
                      <tr style="${rIdx < v.company_profile.length - 1 ? 'border-bottom: 1px solid var(--soft);' : ''}">
                        <th style="width: 88px; padding: 8px 11px; background: var(--soft); color: var(--ev-blue); font-weight: 800; text-align: left; vertical-align: top; white-space: nowrap;">
                          ${escapeHtml(row.label)}
                        </th>
                        <td style="padding: 8px 11px; color: var(--ink); font-weight: 600; line-height: 1.45;">
                          ${escapeHtml(row.value)}
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}

            ${v.business_summary && v.business_summary.length > 0 ? `
              <div class="summary-bullets-card" style="margin: 10px 0;">
                <div class="summary-bullets-head">${escapeHtml(v.summary_head || '事業・プロダクト概要まとめ')}</div>
                <ul class="summary-bullets-list">
                  ${v.business_summary.map(bs => `<li>${escapeHtml(bs)}</li>`).join('')}
                </ul>
              </div>
            ` : ''}

            ${linkedVisitDoc && linkedVisitDoc.slide_decks && linkedVisitDoc.slide_decks.length > 0 ? renderSlideDeckViewerHtml(linkedVisitDoc.slide_decks, `visit-${v.id}-${linkedVisitDoc.id}`) : ''}

            ${v.embed_url ? `
              <div style="margin: 10px 0; border-radius: 14px; overflow: hidden; border: 1.5px solid var(--line); aspect-ratio: 16 / 9; background: var(--soft);">
                <iframe src="${escapeHtml(v.embed_url)}" style="width: 100%; height: 100%; border: 0;" allowfullscreen loading="lazy"></iframe>
              </div>
            ` : ''}

            ${v.materials && v.materials.length > 0 ? `
              <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 8px;">
                ${v.materials.map(mat => `
                  <a href="${escapeHtml(mat.url || '#')}" ${mat.url && mat.url !== '#' ? 'target="_blank" rel="noopener noreferrer"' : ''}
                     style="display: flex; align-items: center; justify-content: space-between; gap: 10px; background: var(--soft); border: 1px solid var(--line); border-radius: 12px; padding: 11px 14px; text-decoration: none; transition: all 0.15s ease;">
                    <div style="min-width: 0; flex: 1;">
                      <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 2px;">
                        <span style="font-size: 10px; font-weight: 800; padding: 1px 7px; border-radius: 999px; background: #FFFFFF; color: var(--ev-blue); border: 1px solid var(--line);">
                          ${escapeHtml(mat.badge || 'LINK')}
                        </span>
                        <span style="font-family: var(--serif); font-size: 13.5px; font-weight: 800; color: var(--ink);">
                          ${escapeHtml(mat.title)}
                        </span>
                      </div>
                      ${mat.description ? `<div style="font-size: 11.5px; color: var(--muted);">${escapeHtml(mat.description)}</div>` : ''}
                    </div>
                    <span style="font-size: 12px; font-weight: 800; color: var(--ev-cyan); flex-shrink: 0;">開く ↗</span>
                  </a>
                `).join('')}
              </div>
            ` : ''}
          </article>
        `;
      }).join('')}
    `;

    app.innerHTML = html;

    // 画像クリックでライトボックス拡大
    app.querySelectorAll('[data-zoom-src]').forEach(wrap => {
      wrap.addEventListener('click', () => {
        openLightbox(wrap.getAttribute('data-zoom-src'), wrap.getAttribute('data-zoom-alt'));
      });
    });

    // スライドデッキビューアの初期化
    bindSlideDeckViewers(app);
  }

  // =========================================================================
  // タブ④：EVメンバー（https://eastventures.jp/team 準拠）
  // =========================================================================
  function renderPeople() {
    topbarTitle.textContent = 'EVメンバー';

    let html = `
      <div class="study-hero" style="padding: 16px 18px; margin-bottom: 16px;">
        <div class="study-hero-meta" style="margin-bottom: 8px; justify-content: space-between; align-items: center;">
          <span class="study-badge">East Ventures Team</span>
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <a href="https://eastventures.jp/team" target="_blank" rel="noopener noreferrer" class="study-badge amber" style="text-decoration: none;">
              公式サイト (eastventures.jp/team) ↗
            </a>
            <a href="https://x.com/EastVentures_JP" target="_blank" rel="noopener noreferrer" class="study-badge" style="text-decoration: none;">
              𝕏 @EastVentures_JP ↗
            </a>
          </div>
        </div>
        <h1 style="font-family: var(--serif); font-size: 18.5px; font-weight: 800; color: var(--ink); margin-bottom: 2px;">
          EVメンバー
        </h1>
      </div>

      <div style="display: flex; flex-direction: column; gap: 10px;">
        ${DATA.key_people.map((p, idx) => `
          <div class="study-section-card" id="person-${idx}" style="margin-bottom: 0; padding: 14px 16px;">
            <div style="display: flex; gap: 13px; align-items: center; justify-content: space-between;">
              <div style="display: flex; gap: 12px; align-items: center; min-width: 0; flex: 1;">
                <div class="speaker-avatar-circle ${p.avatar ? 'has-img' : ''}" style="width: 48px; height: 48px; font-size: 16px;">
                  ${p.avatar ? `<img src="${escapeHtml(p.avatar)}" alt="${escapeHtml(p.name)}" class="speaker-avatar-img" loading="lazy">` : escapeHtml(p.name.charAt(0))}
                </div>
                <div style="min-width: 0; flex: 1;">
                  <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    <h3 style="font-family: var(--serif); font-size: 16px; font-weight: 800; color: var(--ink); margin: 0;">
                      ${escapeHtml(p.name)}
                    </h3>
                    ${p.x_url ? `
                      <a href="${escapeHtml(p.x_url)}" target="_blank" rel="noopener noreferrer"
                         style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 9px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line); font-size: 11.5px; font-weight: 700; color: var(--ev-blue); transition: all 0.15s ease;"
                         aria-label="${escapeHtml(p.name)} X (Twitter)">
                        <span style="font-size: 12px; color: var(--ink);">𝕏</span>
                        <span>${escapeHtml(p.x_handle)}</span>
                      </a>
                    ` : ''}
                  </div>
                  ${(p.roles && p.roles.length > 0) || p.mbti ? `
                    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px;">
                      ${(p.roles || []).map(r => `
                        <span style="font-size: 11.5px; font-weight: 700; color: var(--ev-blue); background: rgba(0, 149, 217, 0.10); padding: 2px 10px; border-radius: 999px;">
                          ${escapeHtml(r)}
                        </span>
                      `).join('')}
                      ${p.mbti ? `
                        <span class="mbti-pill mbti-${escapeHtml(p.mbti_group || 'analyst')}">
                          <span class="mbti-code">${escapeHtml(p.mbti)}</span>${p.mbti_label ? `<span class="mbti-sep">・</span><span>${escapeHtml(p.mbti_label)}</span>` : ''}
                        </span>
                      ` : ''}
                    </div>
                  ` : ''}
                </div>
              </div>
              ${p.x_url ? `
                <a href="${escapeHtml(p.x_url)}" target="_blank" rel="noopener noreferrer"
                   style="width: 34px; height: 34px; border-radius: 50%; background: var(--soft); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--ink); font-size: 14px; font-weight: 800; flex-shrink: 0;"
                   title="${escapeHtml(p.x_url)}">
                  𝕏
                </a>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    app.innerHTML = html;
  }

  // =========================================================================
  // 全文・自然文横断検索モーダル (⌘K)
  // =========================================================================
  const particles = ['について', 'にとって', 'としての', 'に関する', 'への', 'から', 'より', 'など', 'とは', 'って', 'が', 'の', 'を', 'に', 'へ', 'で', 'と', 'は', 'も'];

  function tokenize(q) {
    if (!q) return [];
    let clean = q.toLowerCase().trim();
    particles.forEach(p => {
      clean = clean.replace(new RegExp(p, 'g'), ' ');
    });
    return clean.split(/\s+/).filter(Boolean);
  }

  function runSearch(query) {
    const tokens = tokenize(query);
    if (tokens.length === 0) return [];
    const results = [];

    // 1. 日程・各コマ
    DATA.schedule.forEach(day => {
      day.timeline.forEach((slot) => {
        const text = `${day.day_code} ${day.date} ${day.title} ${slot.time} ${slot.tag || ''} ${slot.title} ${(slot.details || []).join(' ')}`.toLowerCase();
        let hits = 0;
        tokens.forEach(t => { if (text.includes(t)) hits++; });
        if (hits > 0) {
          results.push({
            badge: `${day.day_code}｜${slot.time}`,
            title: slot.title,
            snippet: (slot.details && slot.details.length > 0) ? slot.details.join(' ／ ') : day.title,
            tab: 'agenda',
            targetId: `day-card-${day.day}`,
            score: hits * 10
          });
        }
      });
    });

    // 2. 資料
    DATA.workshops.forEach(ws => {
      const deckText = (ws.slide_decks || []).map(d => `${d.author || ''} ${d.label || ''} ${d.title || ''}`).join(' ');
      const text = `資料 ${ws.category} ${ws.day_label} ${ws.title} ${(ws.topics || []).join(' ')} ${deckText}`.toLowerCase();
      let hits = 0;
      tokens.forEach(t => { if (text.includes(t)) hits++; });
      if (hits > 0) {
        results.push({
          badge: ws.category,
          title: ws.title,
          snippet: `${ws.day_label}`,
          tab: 'workshops',
          targetId: ws.id,
          score: hits * 12
        });
      }
    });

    // 3. 訪問先・イベント
    DATA.visits.forEach(v => {
      const profText = (v.company_profile || []).map(p => `${p.label} ${p.value}`).join(' ');
      const busText = (v.business_summary || []).join(' ');
      const matText = (v.materials || []).map(m => `${m.title} ${m.description || ''}`).join(' ');
      const text = `訪問先 イベント ${v.type} ${v.day_label} ${v.location} ${v.name} ${profText} ${busText} ${matText}`.toLowerCase();
      let hits = 0;
      tokens.forEach(t => { if (text.includes(t)) hits++; });
      if (hits > 0) {
        results.push({
          badge: `訪問先・イベント｜${v.type}`,
          title: `${v.name}（${v.day_label}）`,
          snippet: v.location,
          tab: 'visits',
          targetId: v.id,
          score: hits * 12
        });
      }
    });

    // 4. EVメンバー
    DATA.key_people.forEach((p, idx) => {
      const rolesStr = (p.roles || []).join(' ／ ');
      const mbtiStr = p.mbti ? `${p.mbti}${p.mbti_label ? '・' + p.mbti_label : ''}` : '';
      const text = `EVメンバー MBTI ${p.name} ${p.x_handle || ''} ${rolesStr} ${mbtiStr}`.toLowerCase();
      let hits = 0;
      tokens.forEach(t => { if (text.includes(t)) hits++; });
      if (hits > 0) {
        results.push({
          badge: 'EVメンバー',
          title: p.name,
          snippet: `${rolesStr}${mbtiStr ? ' ｜ ' + mbtiStr : ''}${p.x_handle ? ' ｜ 𝕏 ' + p.x_handle : ''}`,
          tab: 'people',
          targetId: `person-${idx}`,
          score: hits * 11
        });
      }
    });

    return results.sort((a, b) => b.score - a.score);
  }

  function renderSearchResults(query) {
    if (!query || !query.trim()) {
      searchResults.innerHTML = `
        <div style="text-align: center; padding: 32px 16px; color: var(--muted); font-size: 13px;">
          上の検索窓に入力するか、「よく使う検索」のタグをタップしてください。
        </div>
      `;
      return;
    }

    const list = runSearch(query);
    if (list.length === 0) {
      searchResults.innerHTML = `
        <div style="text-align: center; padding: 32px 16px; color: var(--muted); font-size: 13px;">
          「${escapeHtml(query)}」に一致する項目は見つかりませんでした。
        </div>
      `;
      return;
    }

    searchResults.innerHTML = list.map(r => `
      <div class="search-result-item" data-tab="${r.tab}" data-target="${r.targetId}">
        <div class="search-result-meta">
          <span class="search-result-badge">${escapeHtml(r.badge)}</span>
          <span class="search-result-action">移動する →</span>
        </div>
        <div class="search-result-title">${escapeHtml(r.title)}</div>
        <div class="search-result-snippet">${escapeHtml(r.snippet)}</div>
      </div>
    `).join('');

    searchResults.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', () => {
        const tab = item.getAttribute('data-tab');
        const targetId = item.getAttribute('data-target');
        closeSearchModal();
        if (tab === 'agenda') {
          const m = targetId && targetId.match(/^day-card-(\d+)$/);
          dayFilter = m ? m[1] : 'all';
        }
        if (currentTab === tab) {
          route();
        } else {
          window.location.hash = `#/${tab}`;
        }
        setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('target-pulse-highlight');
            setTimeout(() => el.classList.remove('target-pulse-highlight'), 2200);
          }
        }, 120);
      });
    });
  }

  function openSearchModal() {
    searchModalBackdrop.classList.add('active');
    searchModal.classList.add('active');
    renderSearchResults(searchInput.value);
    setTimeout(() => searchInput.focus(), 50);
  }

  function closeSearchModal() {
    searchModalBackdrop.classList.remove('active');
    searchModal.classList.remove('active');
  }

  openSearchBtn.addEventListener('click', openSearchModal);
  closeSearchBtn.addEventListener('click', closeSearchModal);
  searchModalBackdrop.addEventListener('click', closeSearchModal);
  searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));

  if (searchQuickTags) {
    searchQuickTags.querySelectorAll('.search-tag-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const q = chip.getAttribute('data-query');
        searchInput.value = q;
        renderSearchResults(q);
      });
    });
  }

  // 画像拡大ライトボックス
  const imgLightbox = document.getElementById('img-lightbox');
  const imgLightboxTarget = document.getElementById('img-lightbox-target');
  const imgLightboxClose = document.getElementById('img-lightbox-close');

  function openLightbox(src, alt) {
    if (!imgLightbox || !imgLightboxTarget) return;
    imgLightboxTarget.src = src || '';
    imgLightboxTarget.alt = alt || '';
    imgLightbox.classList.add('active');
  }

  function closeLightbox() {
    if (!imgLightbox) return;
    imgLightbox.classList.remove('active');
  }

  if (imgLightbox) {
    imgLightbox.addEventListener('click', (e) => {
      if (e.target !== imgLightboxTarget) {
        closeLightbox();
      }
    });
  }
  if (imgLightboxClose) {
    imgLightboxClose.addEventListener('click', closeLightbox);
  }

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal.classList.contains('active')) {
        closeSearchModal();
      } else {
        openSearchModal();
      }
    } else if (e.key === 'Escape') {
      closeSearchModal();
      closeLightbox();
      closeSlideLightbox();
    } else if (slideLightbox && slideLightbox.classList.contains('active')) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepSlideLightbox(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepSlideLightbox(-1);
      }
    }
  });

  // =========================================================================
  // 拡大・横スライド資料ライトボックス
  // =========================================================================
  const slideLightbox = document.getElementById('slide-lightbox');
  const slideLbAuthor = document.getElementById('slide-lb-author');
  const slideLbCounter = document.getElementById('slide-lb-counter');
  const slideLbClose = document.getElementById('slide-lb-close');
  const slideLbViewport = document.getElementById('slide-lb-viewport');
  const slideLbTrack = document.getElementById('slide-lb-track');
  const slideLbPrev = document.getElementById('slide-lb-prev');
  const slideLbNext = document.getElementById('slide-lb-next');
  const slideLbFootPrev = document.getElementById('slide-lb-foot-prev');
  const slideLbFootNext = document.getElementById('slide-lb-foot-next');
  const slideLbProgress = document.getElementById('slide-lb-progress');

  let activeLbDeck = null;
  let activeLbIndex = 0;
  let activeLbOnChange = null;

  function updateSlideLightboxView() {
    if (!activeLbDeck || !slideLbTrack) return;
    const slides = activeLbDeck.slides || [];
    const total = slides.length;
    if (activeLbIndex < 0) activeLbIndex = 0;
    if (activeLbIndex >= total) activeLbIndex = Math.max(0, total - 1);

    slideLbTrack.style.transform = `translateX(-${activeLbIndex * 100}%)`;
    if (slideLbCounter) {
      slideLbCounter.textContent = total > 0 ? `${activeLbIndex + 1} / ${total}` : '0 / 0';
    }
    if (slideLbProgress) {
      slideLbProgress.style.width = total > 0 ? `${((activeLbIndex + 1) / total) * 100}%` : '0%';
    }
    [slideLbPrev, slideLbFootPrev].forEach(b => { if (b) b.disabled = activeLbIndex <= 0; });
    [slideLbNext, slideLbFootNext].forEach(b => { if (b) b.disabled = activeLbIndex >= total - 1; });

    if (typeof activeLbOnChange === 'function') {
      activeLbOnChange(activeLbIndex);
    }
  }

  function stepSlideLightbox(delta) {
    if (!activeLbDeck) return;
    const total = (activeLbDeck.slides || []).length;
    const nextIdx = activeLbIndex + delta;
    if (nextIdx >= 0 && nextIdx < total) {
      activeLbIndex = nextIdx;
      updateSlideLightboxView();
    }
  }

  function openSlideLightbox(deck, startIdx, onChange) {
    if (!slideLightbox || !slideLbTrack || !deck) return;
    const slides = deck.slides || [];
    if (slides.length === 0) return;

    activeLbDeck = deck;
    activeLbIndex = Math.max(0, Math.min(startIdx || 0, slides.length - 1));
    activeLbOnChange = onChange || null;

    if (slideLbAuthor) {
      const lbLabel = [deck.author || deck.label, deck.title].filter(Boolean).join('｜');
      slideLbAuthor.textContent = lbLabel;
    }

    slideLbTrack.style.transition = 'none';
    slideLbTrack.innerHTML = slides.map((src, sIdx) => `
      <div class="slide-lb-item">
        <img src="${escapeHtml(src)}" alt="${escapeHtml(deck.author)} 資料 ${sIdx + 1}/${slides.length}" draggable="false">
      </div>
    `).join('');
    slideLbTrack.style.transform = `translateX(-${activeLbIndex * 100}%)`;
    requestAnimationFrame(() => {
      slideLbTrack.style.transition = '';
    });

    updateSlideLightboxView();
    slideLightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeSlideLightbox() {
    if (!slideLightbox) return;
    slideLightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (slideLbClose) slideLbClose.addEventListener('click', closeSlideLightbox);
  if (slideLbPrev) slideLbPrev.addEventListener('click', () => stepSlideLightbox(-1));
  if (slideLbNext) slideLbNext.addEventListener('click', () => stepSlideLightbox(1));
  if (slideLbFootPrev) slideLbFootPrev.addEventListener('click', () => stepSlideLightbox(-1));
  if (slideLbFootNext) slideLbFootNext.addEventListener('click', () => stepSlideLightbox(1));

  if (slideLbViewport) {
    let lbTouchX = 0;
    let lbTouchY = 0;
    let lbSwiped = false;

    slideLbViewport.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        lbTouchX = e.touches[0].clientX;
        lbTouchY = e.touches[0].clientY;
        lbSwiped = false;
      }
    }, { passive: true });

    slideLbViewport.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1) {
        const dx = e.changedTouches[0].clientX - lbTouchX;
        const dy = e.changedTouches[0].clientY - lbTouchY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
          lbSwiped = true;
          stepSlideLightbox(dx < 0 ? 1 : -1);
        }
      }
    }, { passive: true });

    slideLbViewport.addEventListener('click', (e) => {
      if (lbSwiped) { lbSwiped = false; return; }
      const rect = slideLbViewport.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX < 0.35) {
        stepSlideLightbox(-1);
      } else {
        stepSlideLightbox(1);
      }
    });
  }

  // =========================================================================
  // 横スライド式・担当者別スライドデッキビューア
  // =========================================================================
  function renderSlideDeckViewerHtml(decks, viewerId) {
    if (!decks || decks.length === 0) return '';
    const firstDeck = decks[0];
    const total = (firstDeck.slides || []).length;
    const showTabs = !(decks.length === 1 && firstDeck.hide_tabs);
    return `
      <div class="slide-deck-viewer" data-viewer-id="${escapeHtml(viewerId)}" data-deck-idx="0" data-slide-idx="0">
        <div class="slide-deck-head">
          ${showTabs ? `
          <div class="slide-deck-tabs" role="tablist" aria-label="資料の担当者切り替え">
            ${decks.map((dk, idx) => {
              const person = findPersonByName(dk.author || dk.label);
              const avHtml = person && person.avatar
                ? `<img src="${escapeHtml(person.avatar)}" alt="${escapeHtml(dk.author || '')}" class="slide-deck-author-av">`
                : `<span class="slide-deck-author-icon">👤</span>`;
              return `
                <button type="button" class="slide-deck-tab ${idx === 0 ? 'active' : ''}" data-deck-select="${idx}" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}">
                  ${avHtml}
                  <span>${escapeHtml(dk.label || dk.author)}</span>
                </button>
              `;
            }).join('')}
          </div>
          ` : ''}
          <div class="slide-deck-meta">
            <span class="slide-deck-author-name" data-deck-title>${escapeHtml([firstDeck.author, firstDeck.title].filter(Boolean).join('｜'))}</span>
            <span class="slide-deck-counter" data-slide-counter>1 / ${total}</span>
          </div>
        </div>

        <div class="slide-carousel-stage">
          <div class="slide-carousel-viewport">
            <div class="slide-carousel-track" data-slide-track>
              ${(firstDeck.slides || []).map((src, sIdx) => `
                <div class="slide-carousel-item">
                  <img src="${escapeHtml(src)}" alt="${escapeHtml(firstDeck.author)} 資料 ${sIdx + 1}/${total}" loading="${sIdx === 0 ? 'eager' : 'lazy'}" draggable="false">
                </div>
              `).join('')}
            </div>
          </div>

          <button type="button" class="slide-nav-arrow slide-nav-prev" data-slide-prev aria-label="前のスライド" disabled>‹</button>
          <button type="button" class="slide-nav-arrow slide-nav-next" data-slide-next aria-label="次のスライド" ${total <= 1 ? 'disabled' : ''}>›</button>
          <button type="button" class="slide-zoom-btn" data-slide-zoom aria-label="拡大してスライドを読む">🔍 拡大してスライド</button>
        </div>

        <div class="slide-carousel-footer">
          <button type="button" class="slide-foot-btn" data-slide-prev disabled>‹ 前へ</button>
          <div class="slide-progress-wrap">
            <div class="slide-progress-bar">
              <div class="slide-progress-fill" data-slide-progress style="width: ${total > 0 ? (100 / total) : 0}%;"></div>
            </div>
            <span class="slide-swipe-hint">画像タップで拡大スライド ／ 左右スワイプ可</span>
          </div>
          <button type="button" class="slide-foot-btn" data-slide-next ${total <= 1 ? 'disabled' : ''}>次へ ›</button>
        </div>
      </div>
    `;
  }

  function bindSlideDeckViewers(container) {
    const viewers = container.querySelectorAll('.slide-deck-viewer');
    viewers.forEach(viewer => {
      // 親カードの資料タブ遷移クリックを遮断
      viewer.addEventListener('click', (e) => e.stopPropagation());

      const viewerId = viewer.getAttribute('data-viewer-id') || '';
      // 対応するworkshopのslide_decksを取得
      let decks = [];
      DATA.workshops.forEach(ws => {
        if (ws.slide_decks && (viewerId.endsWith(ws.id))) {
          decks = ws.slide_decks;
        }
      });
      if (!decks || decks.length === 0) return;

      let deckIdx = 0;
      let slideIdx = 0;

      const trackEl = viewer.querySelector('[data-slide-track]');
      const counterEl = viewer.querySelector('[data-slide-counter]');
      const titleEl = viewer.querySelector('[data-deck-title]');
      const progressEl = viewer.querySelector('[data-slide-progress]');
      const prevBtns = viewer.querySelectorAll('[data-slide-prev]');
      const nextBtns = viewer.querySelectorAll('[data-slide-next]');
      const zoomBtn = viewer.querySelector('[data-slide-zoom]');
      const tabBtns = viewer.querySelectorAll('[data-deck-select]');
      const viewportEl = viewer.querySelector('.slide-carousel-viewport');

      function updateView() {
        const deck = decks[deckIdx] || { author: '', title: '', slides: [] };
        const slides = deck.slides || [];
        const total = slides.length;
        if (slideIdx < 0) slideIdx = 0;
        if (slideIdx >= total) slideIdx = Math.max(0, total - 1);

        if (trackEl) {
          trackEl.style.transform = `translateX(-${slideIdx * 100}%)`;
        }
        if (counterEl) {
          counterEl.textContent = total > 0 ? `${slideIdx + 1} / ${total}` : '0 / 0';
        }
        if (progressEl) {
          progressEl.style.width = total > 0 ? `${((slideIdx + 1) / total) * 100}%` : '0%';
        }
        prevBtns.forEach(b => { b.disabled = slideIdx <= 0; });
        nextBtns.forEach(b => { b.disabled = slideIdx >= total - 1; });
      }

      function switchDeck(newIdx) {
        if (newIdx === deckIdx || !decks[newIdx]) return;
        deckIdx = newIdx;
        slideIdx = 0;
        const deck = decks[deckIdx];
        const slides = deck.slides || [];
        const total = slides.length;

        tabBtns.forEach((b, i) => {
          const active = i === deckIdx;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        if (titleEl) {
          titleEl.textContent = [deck.author, deck.title].filter(Boolean).join('｜');
        }
        if (trackEl) {
          trackEl.style.transition = 'none';
          trackEl.innerHTML = slides.map((src, sIdx) => `
            <div class="slide-carousel-item">
              <img src="${escapeHtml(src)}" alt="${escapeHtml(deck.author)} 資料 ${sIdx + 1}/${total}" loading="${sIdx === 0 ? 'eager' : 'lazy'}" draggable="false">
            </div>
          `).join('');
          trackEl.style.transform = 'translateX(0%)';
          requestAnimationFrame(() => {
            trackEl.style.transition = '';
          });
        }
        updateView();
      }

      tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          switchDeck(Number(btn.getAttribute('data-deck-select')));
        });
      });

      prevBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (slideIdx > 0) {
            slideIdx--;
            updateView();
          }
        });
      });

      nextBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const total = (decks[deckIdx].slides || []).length;
          if (slideIdx < total - 1) {
            slideIdx++;
            updateView();
          }
        });
      });

      function openCurrentInSlideLightbox() {
        const deck = decks[deckIdx];
        if (!deck || !deck.slides || deck.slides.length === 0) return;
        openSlideLightbox(deck, slideIdx, (syncedIdx) => {
          slideIdx = syncedIdx;
          updateView();
        });
      }

      if (zoomBtn) {
        zoomBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openCurrentInSlideLightbox();
        });
      }

      // 画像タップで拡大スライドライトボックスを起動（スワイプ時はインライン切替）
      if (viewportEl) {
        let touchStartX = 0;
        let touchStartY = 0;
        let swiped = false;

        viewportEl.addEventListener('touchstart', (e) => {
          if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            swiped = false;
          }
        }, { passive: true });

        viewportEl.addEventListener('touchend', (e) => {
          if (e.changedTouches.length === 1) {
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
              swiped = true;
              const total = (decks[deckIdx].slides || []).length;
              if (dx < 0 && slideIdx < total - 1) {
                slideIdx++;
                updateView();
              } else if (dx > 0 && slideIdx > 0) {
                slideIdx--;
                updateView();
              }
            }
          }
        }, { passive: true });

        viewportEl.addEventListener('click', (e) => {
          e.stopPropagation();
          if (swiped) { swiped = false; return; }
          openCurrentInSlideLightbox();
        });
      }

      updateView();
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function linkifyHtml(str) {
    return escapeHtml(str).replace(
      /(https?:\/\/[^\s<>"'）)、。]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();" style="color: var(--ev-blue); text-decoration: underline; word-break: break-all;">$1</a>'
    );
  }

  // 初回描画
  route();

})();
