// Landing page: hero on paper with the sample case slip on a marigold counter, a how-it-works strip, then one reading column + help aside
import { t, getLang, setLang } from '../locales/index.js';
import { APP_META, SURGE_CONFIG } from '../config/rules.config.js';
import { loadDraft, deleteDraft, listAllCases } from '../core/caseService.js';
import { esc } from '../ui/components.js';

export function renderLanding(container, { navigate, openUrgent, openHowModal, openPrivacyModal, refresh }) {
  const draft = loadDraft();
  const openCount = listAllCases().filter((c) => c.status !== 'Closed').length;
  const surgeActive = openCount >= SURGE_CONFIG.activeQueueThreshold;
  const lang = getLang();

  const privacyTiles = t('landing.privacyTiles') || [];
  const howSteps = t('landing.howSteps') || [];
  const askLeft = t('landing.askLeftItems') || [];
  const askRight = t('landing.askRightItems') || [];
  const proofItems = t('landing.proofItems') || [];
  const faqs = t('landing.faqs') || [];

  const howBtnArrow = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  container.innerHTML = `
    <!-- Hero: the door, and the slip you get when you walk through it -->
    <div class="hero-band">
      <section class="hero-inner" id="landing-hero">
        <div class="hero-copy">
          ${draft ? `
            <div class="hero-note">
              <span>${esc(t('brand.draftBanner'))}</span>
              <span class="row-wrap">
                <button type="button" class="btn-primary btn-sm" id="resume-draft-btn">${esc(t('brand.draftContinue'))}</button>
                <button type="button" class="btn-quiet" id="discard-draft-btn">${esc(t('brand.draftDiscard'))}</button>
              </span>
            </div>
          ` : ''}
          ${surgeActive ? `<p class="hero-note">${esc(t('brand.surgeBanner'))}</p>` : ''}
          <h1 class="student-heading hero-title" tabindex="-1">${String(t('landing.heroTitle')).split(/(?<=[.।])\s+/).map((line) => `<span>${esc(line)}</span>`).join(' ')}</h1>
          <p class="hero-sub">${esc(t('landing.heroSub'))}</p>
          <div class="hero-cta-group">
            <button type="button" class="btn-primary btn-start" id="hero-start-btn">${esc(t('landing.startCta'))} ${howBtnArrow}</button>
            <button type="button" class="btn-secondary" id="hero-talk-btn">${esc(t('landing.talkCta'))}</button>
          </div>
          <p class="hero-micro">${esc(t('landing.heroMicro'))}</p>
        </div>

        <div class="hero-art">
        <figure class="slip" aria-label="${esc(t('landing.samplePreviewBadge'))}">
          <figcaption class="slip-label">${esc(t('landing.samplePreviewBadge'))}</figcaption>
          <p class="slip-no">OD-2026-7M2P</p>
          <dl class="slip-rows">
            <div><dt class="slip-label">${esc(t('landing.previewTimeline.assigned').split('·')[0].trim())}</dt><dd>${esc(t('landing.samplePreviewPerson'))}</dd></div>
            <div><dt class="slip-label">${esc(t('tracker.nextDate').replace(/:$/, ''))}</dt><dd>${esc(t('landing.samplePreviewStep'))}</dd></div>
            <div><dt class="slip-label">${esc(t('landing.previewTimeline.resolved'))}</dt><dd>${esc(t('landing.previewTimeline.resolvedSub'))}</dd></div>
          </dl>
          <span class="stamp" aria-hidden="true">${esc(t('landing.previewTimeline.received'))}</span>
        </figure>
        </div>
      </section>
    </div>

    <section class="how-rail" aria-labelledby="how-title">
      <div class="how-rail-inner">
        <h2 class="student-heading" id="how-title">${esc(t('landing.howTitle'))}</h2>
        <ol class="steps steps-row">
          ${howSteps.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.body)}</p></li>`).join('')}
        </ol>
        <button type="button" class="btn-text" id="how-works-modal-btn">${esc(t('nav.howThisWorks'))}</button>
      </div>
    </section>

    <div class="landing-body">
      <div class="landing-main">
        <section>
          <h2 class="student-heading">${esc(t('landing.privacyTitle'))}</h2>
          <ul class="promise-list">
            ${privacyTiles.map((tile) => `<li><strong>${esc(tile.title)}</strong><span>${esc(tile.body)}</span></li>`).join('')}
          </ul>
          <button type="button" class="btn-text" id="privacy-how-btn">${esc(t('landing.privacyLink'))}</button>
        </section>

        <section>
          <h2 class="student-heading">${esc(t('landing.seeTitle'))}</h2>
          <p class="lede">${esc(t('landing.seeBody'))}</p>
          <div class="ask-grid">
            <div>
              <h3>${esc(t('landing.askLeftTitle'))}</h3>
              <ul class="ask-list">${askLeft.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
            </div>
            <div>
              <h3>${esc(t('landing.askRightTitle'))}</h3>
              <ul class="ask-list never">${askRight.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
            </div>
          </div>
        </section>

        <section>
          <h2 class="student-heading">${esc(t('landing.waitsTitle'))}</h2>
          <p class="lede">${esc(t('landing.waitsBody'))}</p>
          <h3 style="margin:20px 0 8px;">${esc(t('landing.proofTitle'))}</h3>
          <ul class="ask-list">${proofItems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        </section>

        <section>
          <h2 class="student-heading">${esc(t('landing.faqTitle'))}</h2>
          <div class="faq-list">
            ${faqs.map((f, idx) => `
              <details class="faq-item"${idx === 0 ? ' open' : ''}>
                <summary>
                  <span>${esc(f.q)}</span>
                  <span class="faq-indicator" aria-hidden="true"></span>
                </summary>
                <div class="faq-body">${esc(f.a)}</div>
              </details>
            `).join('')}
          </div>
        </section>
      </div>

      <aside class="landing-aside">
        <div class="aside-block urgent">
          <h2>${esc(t('urgent.title'))}</h2>
          <p>${esc(t('urgent.badge'))}</p>
          <button type="button" class="btn-primary btn-full" id="final-urgent-btn">${esc(t('nav.needHelpNow'))}</button>
        </div>
        <div class="aside-block">
          <p>${esc(t('landing.ctaDiffHint'))}</p>
          <button type="button" class="btn-secondary btn-full" id="final-talk-btn">${esc(t('landing.talkCta'))}</button>
        </div>
      </aside>
    </div>

    <footer class="site-footer">
      <div class="site-footer-inner">
        <div class="stack-8">
          <p class="small muted">${esc(t('landing.footerNote'))}</p>
          <p class="caption">${esc(t('landing.footerCrisisMeta', { crisis: APP_META.crisisLineSample, emergency: APP_META.emergencyNumber, retention: t('landing.retentionNote') }))}</p>
        </div>
        <div class="row-wrap">
          <div class="lang-toggle" role="group" aria-label="Language">
            <button type="button" class="lang-btn" data-footer-lang="en" aria-pressed="${lang === 'en'}">EN</button>
            <button type="button" class="lang-btn" data-footer-lang="hi" aria-pressed="${lang === 'hi'}">हिन्दी</button>
            <button type="button" class="lang-btn" data-footer-lang="hinglish" aria-pressed="${lang === 'hinglish'}">Hinglish</button>
          </div>
          <button type="button" class="btn-text" id="footer-staff-link">${esc(t('landing.staffFooterLink'))}</button>
        </div>
      </div>
    </footer>

    <div class="mobile-sticky-cta" id="mobile-sticky-cta">
      <button type="button" class="btn-primary btn-full" id="sticky-start-btn">${esc(t('landing.startCta'))}</button>
    </div>
  `;

  const startNormal = () => {
    const seenGuide = localStorage.getItem('onedoor_guide_seen') === '1';
    if (!seenGuide) navigate('/guide');
    else navigate('/checkin', { quickStart: false, fresh: true });
  };
  const startTalk = () => navigate('/checkin', { quickStart: true, fresh: true });

  container.querySelector('#hero-start-btn')?.addEventListener('click', startNormal);
  container.querySelector('#final-start-btn')?.addEventListener('click', startNormal);
  container.querySelector('#sticky-start-btn')?.addEventListener('click', startNormal);
  container.querySelector('#hero-talk-btn')?.addEventListener('click', startTalk);
  container.querySelector('#final-talk-btn')?.addEventListener('click', startTalk);
  container.querySelector('#final-urgent-btn')?.addEventListener('click', () => openUrgent('/'));
  container.querySelector('#privacy-how-btn')?.addEventListener('click', openPrivacyModal);
  container.querySelector('#how-works-modal-btn')?.addEventListener('click', openHowModal);
  container.querySelector('#footer-staff-link')?.addEventListener('click', () => navigate('/login', { tab: 'staff' }));

  container.querySelector('#resume-draft-btn')?.addEventListener('click', () => navigate('/checkin', { resume: true }));
  container.querySelector('#discard-draft-btn')?.addEventListener('click', () => {
    deleteDraft();
    refresh();
  });

  container.querySelectorAll('[data-footer-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLang(btn.dataset.footerLang);
      refresh();
    });
  });

  const hero = container.querySelector('#landing-hero');
  const sticky = container.querySelector('#mobile-sticky-cta');
  if (hero && sticky && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      sticky.classList.toggle('visible', !entries[0].isIntersecting);
    }, { threshold: 0.1 });
    obs.observe(hero);
  }
}
