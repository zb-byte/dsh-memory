# Security

## Reporting

Open a private security advisory on the repository, or email the maintainer. Do not paste real secrets, tokens, or personal memory contents into an issue.

## What this plugin stores

Plain Markdown files under the configured memory scopes. It does not encrypt them, does not upload them, and does not delete conversation logs.

## Secret handling

Writes are refused when the body matches private keys, common token formats, `KEY=value` passwords (including `_TOKEN` suffixes and Chinese key names), ID numbers, or Luhn-valid card numbers. Placeholders such as `${NAME}`, `$NAME`, `<...>`, and `{{ ... }}` pass, and a line containing `memory-allow` is exempt.

This is a guardrail, not a guarantee. A memory file is plain text: anyone who can read the directory can read it. Configure the scopes accordingly.
