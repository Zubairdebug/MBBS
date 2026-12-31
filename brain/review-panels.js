/* Shared AnKing dialogs for the desk and QBank. Only static, local markup. */
document.body.insertAdjacentHTML('beforeend', `
  <dialog id="an-page" aria-labelledby="an-title">
    <div class="an-wrap">
      <div class="an-head">
        <button type="button" class="ctl" id="an-back">← Study hub</button>
        <div class="an-row">
          <button type="button" id="an-export" class="ctl solid" disabled>Export</button></div>
      </div>
      <div class="an-title"><div><p class="an-mono">AnKing / Study report</p><h1 id="an-title">Analytics</h1></div>
        <p id="an-date" class="an-mono"></p></div>
      <div id="an-filters"></div>
      <div id="an-status" role="status" hidden></div>
      <nav aria-label="Analytics views" id="an-nav"></nav>
      <div id="an-body"></div>
    </div>
  </dialog>
  <dialog id="an-detail" aria-labelledby="an-heading">
    <div class="an-head"><h2 id="an-heading"></h2><button type="button" class="ctl br" id="an-close">Close</button></div>
    <div id="an-content"></div>
  </dialog>
  <dialog class="dk" id="deck-library" aria-labelledby="dk-title">
    <div class="dk-row dk-header">
      <div><div class="dk-label">AnKing / Collection</div><h2 id="dk-title">Deck library</h2></div>
      <button class="ctl br" type="button" id="dk-close">Close</button>
    </div>
    <div id="dk-body"></div>
    <p id="dk-error" role="alert" hidden></p>
  </dialog>

  <dialog id="daily-review" aria-labelledby="dr-title">
    <div class="dr-top">
      <div class="dr-row">
        <div><p id="dr-date" class="dr-kicker"></p><h2 id="dr-title">AnKing daily review</h2></div>
        <button type="button" class="ctl" id="dr-close" autofocus>Close</button>
      </div>
      <div class="dr-nav" role="group" aria-label="Daily review views">
        <button class="ctl" data-dr="today" aria-pressed="true">Today</button>
        <button class="ctl" data-dr="activity" aria-pressed="false">Activity</button>
        <button class="ctl" data-dr="plan" aria-pressed="false">Plan</button>
      </div>
    </div>
    <div class="dr-body">
      <p id="dr-error" role="alert" hidden></p>
      <section id="dr-today">
        <p id="dr-loading" role="status">Preparing your review…</p>
        <div id="dr-loaded" hidden>
          <div class="dr-row"><h3 id="dr-size" aria-live="polite"></h3><span class="dr-meta" id="dr-done"></span></div>
          <p class="dr-help" id="dr-pace"></p>
          <div class="dr-meter" id="dr-meter" aria-hidden="true"></div>
          <div class="dr-legend" id="dr-legend"></div>
          <div id="dr-times" role="group" aria-label="Study time in minutes"></div>
          <p class="dr-help" id="dr-notes"></p>
          <div class="dr-buttons">
            <button class="ctl solid" id="dr-go">Begin daily review</button>
            <button class="ctl br" id="dr-reset" hidden>End saved session</button>
            <button class="ctl br" id="dr-adjust">Edit plan</button>
          </div>
          <div id="dr-confirm" hidden>
            <p>End this session and build a fresh queue? Your ratings will stay saved.</p>
            <div class="dr-buttons"><button class="ctl br" id="dr-keep">Keep session</button><button class="ctl solid" id="dr-end">End session</button></div>
          </div>
          <div class="dr-rule"><h3>Next seven days</h3>
            <div id="dr-week"></div><p class="dr-help">Scheduled cards only. Future ratings can change these counts.</p>
          </div>
          <div class="dr-rule"><h3>By subject</h3><p class="dr-help">Cards in this session. Each card counts once, even if several chapters use it.</p>
            <div id="dr-subjects"></div>
          </div>
        </div>
        <div id="dr-empty" hidden><h3>Bring your cards</h3><p class="dr-help">Load your AnKing pack on this device to build a queue. You can set your plan now.</p></div>
        <div class="dr-buttons dr-rule"><button class="ctl br" data-deck-open aria-haspopup="dialog" hidden>Deck library</button><a href="#analytics" class="ctl br">Analytics</a><button class="ctl br" id="dr-pack">Load AnKing pack</button><a class="ctl br" href="./qbank.html#mistakes">Mistake deck</a></div>
      </section>
      <section id="dr-activity" hidden>
        <div class="dr-row"><h3 id="dr-streak"></h3><span class="dr-meta" id="dr-best"></span></div>
        <p id="dr-year" class="dr-help"></p>
        <div id="dr-heat" aria-hidden="true"></div>
        <div class="dr-row dr-key"><span>Fewer</span><i></i><i></i><i></i><i></i><i></i><span>More</span></div>
        <div class="dr-row"><label for="dr-day">Inspect a day</label><input type="date" id="dr-day"></div>
        <p id="dr-inspect" class="dr-help" aria-live="polite"></p>
        <div class="dr-rule"><h3>Recall on first try</h3><div id="dr-retention"></div>
          <p class="dr-help">Recall compares successful first attempts on previously studied cards. New cards and same-session retries count toward activity only. Tracking starts with your first rating after this update.</p>
        </div>
        <div class="dr-rule" id="dr-memory" hidden>
          <h3>Card memory</h3>
          <p class="dr-help" id="dr-model"></p>
          <div id="dr-metrics"></div>
          <p class="dr-help" id="dr-hard"></p>
          <button type="button" id="dr-focus" class="ctl br" hidden>Preview leeches</button>
        </div>
      </section>
      <section id="dr-plan" hidden>
        <h3>Daily limits</h3>
        <p class="dr-help">These limits apply to the daily queue. Ratings in other AnKing sessions count toward them. Timed learning steps return when due.</p>
        <form id="dr-form">
          <div class="dr-fields">
            <label>New cards<input id="dr-new" required type="number" inputmode="numeric" min="0" step="1"></label>
            <label>Reviews<input id="dr-limit" required type="number" inputmode="numeric" min="0" step="1"></label>
          </div>
          <label>New cards from<select id="dr-scope"><option value="0">Chapters I’ve started</option><option value="1">All matched chapters</option></select></label>
          <p id="dr-topic-note" hidden>New cards and reviews come from My topics. Edit your selection in AnKing.</p>
          <div class="dr-rule"><h3>Exam preparation</h3>
            <p class="dr-help">Spread new cards across the days before your exam, within your limit. Exam day is for reviews only. Clear the date to turn this off.</p>
            <label>Exam date (optional)<input type="date" id="dr-exam"></label>
          </div>
          <div class="dr-rule">
            <h3>Review scheduling</h3>
            <p class="dr-help">FSRS adapts to each rating. Your existing due dates stay in place until you rate a card. Switch to Classic to restore the original schedules. A Classic rating replaces that card’s FSRS state.</p>
            <label>Scheduler<select id="dr-engine"><option value="1">FSRS 6 · Adaptive</option><option value="0">Classic · Fixed intervals</option></select></label>
            <div id="dr-options">
              <label>Target recall (%)<input type="number" id="dr-goal" min="70" max="99" required></label>
              <p class="dr-help">Higher targets mean more frequent reviews. Ratings apply to a card wherever it appears, including the mistake deck.</p>
              <details id="dr-advanced">
                <summary>Advanced settings</summary>
                <label>Maximum interval (days)<input type="number" id="dr-max" min="1" max="36500" required></label>
                <label>Learning steps (minutes)<input type="text" id="dr-learn" required></label>
                <label>After a lapse (minutes)<input type="text" id="dr-relearn" required></label>
                <p class="dr-help">Enter increasing whole minutes separated by commas. Each step must be shorter than a day.</p>
                <label>Flag a leech after this many misses<input type="number" id="dr-leech" min="2" max="100" required></label>
                <label class="dr-option"><input type="checkbox" id="dr-bury">Keep sibling clozes on separate days</label>
                <label class="dr-option"><input type="checkbox" id="dr-balance">Move long intervals to quieter days</label>
                <label class="dr-option"><input type="checkbox" id="dr-adapt">Calibrate intervals to my recall</label>
                <label class="dr-option"><input type="checkbox" id="dr-before">Schedule a final review before the exam</label>
                <p class="dr-help">Balancing can move a review by up to 10%, capped at seven days. Exam preparation caps new intervals at the day before the exam.</p>
              </details>
            </div>
          </div>
          <div class="dr-buttons"><button type="submit" class="ctl solid">Save plan</button><button type="button" class="ctl br" id="dr-defaults">Use defaults</button></div>
        </form>
        <p class="dr-help">Changes apply to the next queue. With sync enabled, open the hub with the same pack to continue on another device.</p>
      </section>
    </div>
  </dialog>
`);
