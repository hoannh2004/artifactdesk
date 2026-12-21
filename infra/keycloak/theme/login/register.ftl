<#import "template.ftl" as layout>
<#import "password.ftl" as password>
<#import "user-profile-commons.ftl" as userProfileCommons>
<#import "register-commons.ftl" as registerCommons>
<@layout.registrationLayout displayMessage=messagesPerField.exists('global') displayInfo=true; section>
  <#if section = "header"><#if messageHeader??>${kcSanitize(msg("${messageHeader}"))?no_esc}<#else>${msg("registerTitle")}</#if>
  <#elseif section = "info">${msg("haveAccount")} <a href="${url.loginUrl}">${msg("doLogIn")}</a>
  <#elseif section = "form">
    <form id="kc-register-form" class="auth-form auth-form--wide" action="${url.registrationAction}" method="post">
      <@userProfileCommons.userProfileFormFields; callback, attribute>
        <#if callback = "afterField" && passwordRequired?? && (attribute.name == 'username' || (attribute.name == 'email' && realm.registrationEmailAsUsername))>
          <#list ["password", "password-confirm"] as name>
          <div class="field field--half">
            <@password.input name=name label=msg((name == "password")?then("password", "passwordConfirm")) autocomplete="new-password" required=true
              invalid=messagesPerField.existsError(name) describedby=(name == "password")?then("password-rule", "") />
            <#if messagesPerField.existsError(name)><span id="input-error-${name}" class="field-error" role="alert">${kcSanitize(messagesPerField.get(name))?no_esc}</span></#if>
          </div>
          </#list>
          <#if (passwordPolicies.length)??><p class="field-rule" id="password-rule" data-rule-for="password" data-min="${passwordPolicies.length}">${msg("passwordRule", passwordPolicies.length)}</p></#if>
        </#if>
      </@userProfileCommons.userProfileFormFields>
      <@registerCommons.termsAcceptance/>
      <#if recaptchaRequired??><div class="g-recaptcha" data-size="compact" data-sitekey="${recaptchaSiteKey}" data-action="${recaptchaAction}"></div></#if>
      <button class="button primary auth-submit" type="submit">${msg("doRegister")}</button>
    </form>
    <script type="module" src="${url.resourcesPath}/js/passwordVisibility.js"></script>
  </#if>
</@layout.registrationLayout>
