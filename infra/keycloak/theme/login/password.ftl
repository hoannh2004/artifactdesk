<#macro input name label autocomplete invalid=false required=false describedby="">
<label for="${name}">${label}<#if required> *</#if></label>
<div class="password-input" dir="ltr">
  <input type="password" id="${name}" name="${name}" autocomplete="${autocomplete}" required<#if invalid> aria-invalid="true"</#if><#if describedby?has_content> aria-describedby="${describedby}"</#if>>
  <button type="button" aria-label="${msg("showPassword")}" aria-controls="${name}" data-password-toggle data-label-show="${msg("showPassword")}" data-label-hide="${msg("hidePassword")}"></button>
</div>
<p class="field-caps" role="status" data-caps-for="${name}" hidden>${msg("capsLock")}</p>
</#macro>
