# Paperclip MVP Landing + Signup

Minimal MVP web app with:
- Login gate for internal users
- Post-login landing page UI
- Signup form inside the landing page with client and server validation
- Lead persistence to newline-delimited JSON (`data/leads.ndjson`)
- Success/failure UX states
- Automated tests for signup and login flows

## Frontend Structure

The frontend is organized by responsibility:

```txt
public/
  index.html
  js/
    main.js
    api.js
    constants.js
    dom.js
    session.js
    status.js
    validation.js
    views.js
  styles/
    main.css
    base/
      tokens.css
      reset.css
    layout/
      shell.css
    components/
      forms.css
      landing.css
```

## Run

```bash
npm start
```

Server runs on `http://localhost:3000` by default.

## Test

```bash
npm test
```
