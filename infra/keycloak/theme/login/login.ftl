<#import "template.ftl" as layout>
<#import "password.ftl" as password>
<#import "passkeys.ftl" as passkeys>
<#assign failed = messagesPerField.existsError('username','password')>
<@layout.registrationLayout displayMessage=!failed displayInfo=realm.password && realm.registrationAllowed && !registrationDisabled??; section>
  <#if section = "header">${msg("loginAccountTitle")}
  <#elseif section = "form">
    <#if realm.password>
    <form id="kc-form-login" class="auth-form" action="${url.loginAction}" method="post" onsubmit="login.disabled = true; return true;">
      <#if !usernameHidden??>
      <div class="field">
        <label for="username"><#if !realm.loginWithEmailAllowed>${msg("username")}<#elseif !realm.registrationEmailAsUsername>${msg("usernameOrEmail")}<#else>${msg("email")}</#if></label>
        <input id="username" name="username" value="${(login.username!'')}" type="text" autocapitalize="none" spellcheck="false" required
          autocomplete="${(enableWebAuthnConditionalUI?has_content)?then('username webauthn', 'username')}"<#if failed> aria-invalid="true"</#if> dir="ltr">
      </div>
      </#if>
      <div class="field"><@password.input name="password" label=msg("password") autocomplete="current-password" invalid=failed /></div>
      <#if realm.rememberMe && !usernameHidden??>
      <label class="auth-check"><input id="rememberMe" name="rememberMe" type="checkbox"<#if login.rememberMe??> checked</#if>> ${msg("rememberMe")}</label>
      </#if>
      <#if failed><p id="input-error" class="portal-status portal-error" role="alert">${kcSanitize(messagesPerField.getFirstError('username','password'))?no_esc}</p></#if>
      <input type="hidden" id="id-hidden-input" name="credentialId"<#if auth.selectedCredential?has_content> value="${auth.selectedCredential}"</#if>>
      <button class="button primary auth-submit" name="login" id="kc-login" type="submit">${msg("doLogIn")}</button>
      <#if realm.resetPasswordAllowed><a class="auth-link" href="${url.loginResetCredentialsUrl}">${msg("doForgotPassword")}</a></#if>
    </form>
    </#if>
    <@passkeys.conditionalUIData />
    <script type="module" src="${url.resourcesPath}/js/passwordVisibility.js"></script>
  <#elseif section = "info">${msg("noAccount")} <a href="${url.registrationUrl}">${msg("doRegister")}</a>
  <#elseif section = "socialProviders">
    <#if realm.password && social?? && social.providers?has_content>
    <div class="welcome-actions"><#list social.providers as p><a id="social-${p.alias}" class="button" href="${p.loginUrl}">${p.displayName!}</a></#list></div>
    </#if>
  </#if>
</@layout.registrationLayout>
