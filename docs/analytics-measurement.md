# EventSound analytics measurement

Google Ads and Microsoft Clarity load only on `eventsound.ie` and `www.eventsound.ie`. They do not load for `/admin`, localhost or Netlify deploy previews. Contact-form fields are explicitly masked from Clarity.

Visitor consent controls are not included in this deployment and can be added separately later.

## Excluding EventSound staff traffic

Open this production URL once on each staff browser/device:

`https://eventsound.ie/?eventsound_internal=1`

The marker is stored locally, the query parameter is removed immediately, and Google/Clarity vendor scripts are not loaded on future visits from that browser profile.

To re-enable normal visitor measurement on that device:

`https://eventsound.ie/?eventsound_internal=0`

## Clarity funnel

Create the enquiry funnel in this order:

1. `cta_click` with `cta_type=quote`
2. `quote_form_view`
3. `quote_form_start`
4. `quote_form_submit_attempt`
5. `quote_form_submit`

The form has been a single page since December 2026, so the step events (`quote_form_step_view`, `quote_form_step_complete`, `quote_form_back`) and the `step` tag are no longer sent. A funnel built on them needs those two steps removed.

Diagnostic events:

- `quote_form_validation_error` (`field_group` lists what was missing: `event_date`, `message`, `contact`)
- `quote_form_abandon`
- `quote_form_submit_error` (`status` is the server's answer, or `network`)
- `quote_form_captcha_error` (`captcha_error` is Cloudflare's code; the enquiry still sends)
- `quote_form_fallback` (`fallback` is `email` or `phone`: the visitor used the offer shown after a failed send)

Useful Clarity tags:

- `form_context`
- `field_group`
- `status`
- `captcha_error`
- `human_check` (on `quote_form_submit`: `passed`, or why the check had not passed)
- `cta_type`
- `cta_location`
- `page_path`
- `page_type`
- `service_name`

Do not add customer names, email addresses, phone numbers, organisation names, event messages or other free text to analytics events or tags.

## Reporting segment

For commercial reporting, use Ireland + organic search and exclude `/admin`. Compare mobile and desktop separately and begin the clean baseline from the production deployment timestamp.
