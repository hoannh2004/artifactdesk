<#-- Khung trang chung với trang tĩnh: dùng lại /style.css, /theme.js và biểu tượng ở cùng tên miền. -->
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<#assign register = pageId?starts_with("register")>
<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#f6f6f6">
  <title>${msg("loginTitle", (realm.displayName!''))}</title>
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/fonts/be-vietnam-pro-latin-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/be-vietnam-pro-latin-600.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/be-vietnam-pro-vietnamese-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/be-vietnam-pro-vietnamese-600.woff2" as="font" type="font/woff2" crossorigin>
  <script src="/theme.js"></script>
  <link rel="stylesheet" href="/style.css">
  <script type="importmap">{ "imports": { "rfc4648": "${url.resourcesCommonPath}/vendor/rfc4648/rfc4648.js" } }</script>
  <#if scripts??><#list scripts as script><script src="${script}"></script></#list></#if>
  <script type="module">
    import { startSessionPolling } from "${url.resourcesPath}/js/authChecker.js";
    startSessionPolling("${url.ssoLoginInOtherTabsUrl?no_esc}");
  </script>
  <#if authenticationSession??>
  <script type="module">
    import { checkAuthSession } from "${url.resourcesPath}/js/authChecker.js";
    checkAuthSession("${authenticationSession.authSessionIdHash}");
  </script>
  </#if>
</head>
<body data-page-id="login-${pageId}">
  <header class="topbar">
    <div class="shell topbar-inner">
      <a class="brand" href="${(lang == 'en')?then('/en/', '/')}" aria-label="${(realm.displayName!'')}, ${msg("homePage")}"><img class="brand-mark" src="/favicon.svg" width="30" height="30" alt=""><svg class="wordmark" viewBox="0 0 567 80" fill="currentColor" aria-hidden="true"><path d="M2 75 30.3 4.7H41.4L69.6 75H55.1L33.3 17.3H38.3L16.2 75ZM17 61.9V50.5H54.8V61.9ZM75.3 75V26.7H88.4V75ZM88.4 48.3 83.3 44.9Q84.2 36 88.5 30.8Q92.8 25.7 100.9 25.7Q104.4 25.7 107.2 26.8Q110 28 112.3 30.6L104.1 40Q103 38.8 101.5 38.2Q99.9 37.6 97.9 37.6Q93.7 37.6 91.1 40.2Q88.4 42.9 88.4 48.3ZM122.4 75V6.6H135.5V75ZM111.1 38.2V26.7H146.8V38.2ZM152.2 75V26.7H165.4V75ZM158.8 18.9Q155.6 18.9 153.5 16.7Q151.4 14.6 151.4 11.4Q151.4 8.3 153.5 6.1Q155.6 3.9 158.8 3.9Q162.1 3.9 164.2 6.1Q166.2 8.3 166.2 11.4Q166.2 14.6 164.2 16.7Q162.1 18.9 158.8 18.9ZM181.4 75V21.5Q181.4 15.7 183.9 11.2Q186.4 6.8 191 4.2Q195.6 1.6 201.8 1.6Q206.5 1.6 209.9 3.2Q213.3 4.8 216 7.6L207.7 16Q206.6 14.9 205.3 14.3Q204 13.7 202 13.7Q198.4 13.7 196.5 15.6Q194.5 17.6 194.5 21.2V75ZM170.2 38.2V26.7H208.8V38.2ZM232.9 76Q226.3 76 221 72.7Q215.7 69.4 212.7 63.7Q209.7 58 209.7 50.9Q209.7 43.7 212.7 38Q215.7 32.3 221 29Q226.3 25.7 232.9 25.7Q238.1 25.7 242.2 27.8Q246.3 29.9 248.8 33.6Q251.2 37.4 251.4 42.1V59.5Q251.2 64.3 248.8 68Q246.3 71.7 242.2 73.8Q238.1 76 232.9 76ZM235.3 63.9Q240.8 63.9 244.2 60.2Q247.6 56.6 247.6 50.8Q247.6 47 246.1 44Q244.5 41.1 241.8 39.5Q239 37.8 235.3 37.8Q231.7 37.8 229 39.5Q226.2 41.1 224.7 44Q223.1 47 223.1 50.8Q223.1 54.7 224.7 57.7Q226.2 60.6 229 62.2Q231.7 63.9 235.3 63.9ZM246.9 75V62L249 50.2L246.9 38.6V26.7H259.9V75ZM292.3 76Q284.9 76 279 72.7Q273.1 69.4 269.7 63.7Q266.3 58 266.3 50.9Q266.3 43.7 269.7 38Q273.1 32.3 279 28.9Q285 25.6 292.3 25.6Q298 25.6 302.8 27.7Q307.6 29.8 311.1 33.7L302.7 42.2Q300.8 40.1 298.1 39Q295.5 37.9 292.3 37.9Q288.7 37.9 285.9 39.5Q283 41.2 281.4 44Q279.7 46.9 279.7 50.8Q279.7 54.6 281.4 57.5Q283 60.5 285.9 62.1Q288.7 63.8 292.3 63.8Q295.6 63.8 298.2 62.6Q300.9 61.5 302.8 59.3L311.3 67.8Q307.6 71.8 302.8 73.9Q298 76 292.3 76ZM323 75V6.6H336.1V75ZM311.7 38.2V26.7H347.4V38.2ZM363.5 75V62.9H381.4Q388.2 62.9 393.3 60Q398.4 57.2 401.2 52Q404.1 46.8 404.1 39.7Q404.1 32.8 401.2 27.6Q398.3 22.5 393.2 19.6Q388.1 16.8 381.4 16.8H363.2V4.7H381.6Q389.4 4.7 396 7.3Q402.7 9.9 407.6 14.6Q412.6 19.4 415.4 25.8Q418.1 32.2 418.1 39.8Q418.1 47.4 415.4 53.8Q412.6 60.3 407.7 65Q402.8 69.8 396.1 72.4Q389.5 75 381.8 75ZM354.2 75V4.7H367.8V75ZM448.6 76Q441 76 435.1 72.8Q429.2 69.5 425.8 63.8Q422.3 58.1 422.3 50.8Q422.3 43.6 425.7 37.9Q429 32.3 434.8 28.9Q440.6 25.6 447.7 25.6Q454.7 25.6 460.1 28.7Q465.4 31.9 468.5 37.3Q471.5 42.8 471.5 49.7Q471.5 51 471.4 52.4Q471.2 53.7 470.8 55.4L430.2 55.5V45.7L464.7 45.6L459.4 49.7Q459.2 45.4 457.9 42.5Q456.5 39.6 454 38Q451.4 36.5 447.7 36.5Q443.8 36.5 440.9 38.2Q438 40 436.5 43.1Q434.9 46.3 434.9 50.6Q434.9 55 436.6 58.2Q438.2 61.5 441.3 63.2Q444.4 65 448.5 65Q452.2 65 455.2 63.8Q458.2 62.5 460.4 60L468.1 67.7Q464.6 71.8 459.6 73.9Q454.5 76 448.6 76ZM494.2 76.1Q490.1 76.1 486.1 75Q482.2 73.9 478.9 72Q475.6 70 473.2 67.2L481 59.3Q483.5 62.1 486.8 63.5Q490.1 64.9 494.1 64.9Q497.3 64.9 499 64Q500.6 63.1 500.6 61.3Q500.6 59.3 498.9 58.2Q497.1 57.1 494.3 56.3Q491.5 55.6 488.5 54.6Q485.4 53.7 482.6 52.1Q479.8 50.6 478.1 47.8Q476.3 45.1 476.3 40.7Q476.3 36.1 478.6 32.7Q480.8 29.3 485 27.4Q489.2 25.5 494.9 25.5Q500.9 25.5 505.8 27.6Q510.6 29.7 513.8 33.9L505.9 41.8Q503.7 39.1 500.9 37.9Q498.2 36.7 495 36.7Q492.1 36.7 490.6 37.6Q489 38.5 489 40.1Q489 41.9 490.8 42.9Q492.5 43.9 495.3 44.6Q498.1 45.4 501.1 46.3Q504.2 47.3 506.9 49Q509.7 50.7 511.5 53.5Q513.2 56.3 513.2 60.7Q513.2 67.8 508.1 71.9Q503 76.1 494.2 76.1ZM550.8 75 532.1 50.1 550.7 26.7H565.8L544 53.1L544.5 46.7L566.8 75ZM520 75V2.7H533.1V75Z"/></svg></a>
      <div class="topbar-actions">
        <div class="theme-switch" role="group" aria-label="${msg("theme.group")}">
        <button type="button" data-theme-option="light" aria-pressed="false" aria-label="${msg("theme.light")}" title="${msg("theme.light")}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg></button>
        <button type="button" data-theme-option="dark" aria-pressed="false" aria-label="${msg("theme.dark")}" title="${msg("theme.dark")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg></button>
        <button type="button" data-theme-option="system" aria-pressed="false" aria-label="${msg("theme.system")}" title="${msg("theme.system")}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg></button>
        </div>
        <#if realm.internationalizationEnabled && locale.supported?size gt 1>
        <nav class="languages" aria-label="${msg("languages")}">
          <#list locale.supported?sort_by("languageTag")?reverse as l>
          <a href="${l.url}" lang="${l.languageTag}"<#if l.languageTag == locale.currentLanguageTag> aria-current="page"</#if>>${l.languageTag?upper_case}</a>
          </#list>
        </nav>
        </#if>
      </div>
    </div>
  </header>
  <main class="shell auth">
    <section class="auth-card"><div class="auth-body">
      <h1 id="kc-page-title"><#nested "header"></h1>
      <#if auth?has_content && auth.showUsername() && !auth.showResetCredentials()>
        <#nested "show-username">
        <p class="auth-switch"><strong id="kc-attempted-username">${auth.attemptedUsername}</strong> <a id="reset-login" href="${url.loginRestartFlowUrl}">${msg("restartLoginTooltip")}</a></p>
      </#if>
      <#if displayInfo><div class="auth-switch"><#nested "info"></div></#if>
      <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
        <p class="portal-status auth-message <#if message.type == 'error' || message.type == 'warning'>portal-error<#else>portal-notice</#if>" role="alert">${kcSanitize(message.summary)?no_esc}</p>
      </#if>
      <#nested "form">
      <#if auth?has_content && auth.showTryAnotherWayLink()>
        <form id="kc-select-try-another-way-form" action="${url.loginAction}" method="post">
          <input type="hidden" name="tryAnotherWay" value="on">
          <button class="auth-plain auth-link" type="submit">${msg("doTryAnotherWay")}</button>
        </form>
      </#if>
      <#nested "socialProviders">
    </div></section>
    <#if register>
    <aside class="auth-aside auth-aside--steps" aria-labelledby="steps-title">
      <h2 id="steps-title">${msg("steps.title")}</h2>
      <ol class="auth-steps">
        <li data-type="document"><span class="step-mark" aria-hidden="true"><svg class="shape" viewBox="0 0 250 250" aria-hidden="true"><rect width="250" height="250" rx="58"/></svg>1</span><div><strong>${msg("steps.1")}</strong><p>${msg("steps.1.text")}</p></div></li>
        <li data-type="slides"><span class="step-mark" aria-hidden="true"><svg class="shape" viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="125"/></svg>2</span><div><strong>${msg("steps.2")}</strong><p>${msg("steps.2.text")}</p></div></li>
        <li data-type="sheet"><span class="step-mark" aria-hidden="true"><svg class="shape" viewBox="0 0 250 250" aria-hidden="true"><path d="M102 14a26 26 0 0 1 46 0l99 190a26 26 0 0 1-23 38H26a26 26 0 0 1-23-38z"/></svg>3</span><div><strong>${msg("steps.3")}</strong><p>${msg("steps.3.text")}</p></div></li>
      </ol>
    </aside>
    <#else>
    <aside class="auth-aside" aria-hidden="true">
      <h2>${msg("aside.title")}</h2>
      <div class="auth-search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg><span>${msg("aside.query")}</span></div>
      <ul class="auth-results">
        <li data-type="document"><svg class="shape" viewBox="0 0 250 250" aria-hidden="true"><rect width="250" height="250" rx="58"/></svg><div><strong>${msg("aside.document")}</strong><small>Google Docs</small></div></li>
        <li data-type="sheet"><svg class="shape" viewBox="0 0 250 250" aria-hidden="true"><path d="M102 14a26 26 0 0 1 46 0l99 190a26 26 0 0 1-23 38H26a26 26 0 0 1-23-38z"/></svg><div><strong>${msg("aside.sheet")}</strong><small>Excel</small></div></li>
        <li data-type="slides"><svg class="shape" viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="125"/></svg><div><strong>${msg("aside.slides")}</strong><small>Google Slides</small></div></li>
      </ul>
    </aside>
    </#if>
  </main>
  <footer class="shell footer"><p><a class="footer-brand" href="${(lang == 'en')?then('/en/', '/')}">${(realm.displayName!'')}</a> <small>${msg("copyright")}</small></p></footer>
</body>
</html>
</#macro>
