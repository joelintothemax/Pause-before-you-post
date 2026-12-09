/** A small, dependency-free fallback page for unexpected server errors. */
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Something went wrong — Pause Before You Post</title>
    <style>
      :root { color-scheme: light; font-family: system-ui, sans-serif; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #fff7f7; color: #242124; }
      main { max-width: 34rem; margin: 2rem; padding: 2.5rem; border: 1px solid #f1d8d8; border-radius: 1.5rem; background: white; text-align: center; }
      h1 { margin-top: 0; font-size: clamp(1.8rem, 5vw, 2.5rem); }
      p { line-height: 1.65; color: #625b60; }
      a { display: inline-block; margin-top: 1rem; padding: .8rem 1.3rem; border-radius: 999px; background: #c62828; color: white; text-decoration: none; font-weight: 650; }
    </style>
  </head>
  <body>
    <main>
      <h1>We hit a small problem.</h1>
      <p>Pause for a moment and try again. Your safety and privacy remain important to us.</p>
      <a href="/">Return to PBUP</a>
    </main>
  </body>
</html>`;
}
