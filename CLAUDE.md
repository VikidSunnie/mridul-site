# Mridul Doshi portfolio

- `website/` is the finished site: plain HTML, no build step. Upload this folder to any host.
- `gamenight/` and `munim/` are the app sources (Next.js). Their demo builds are copied into `website/`.

## After changing an app
    cd gamenight && npm install && npm run typecheck && npm run build:demo
    cp demo/dist/* ../website/gamenight/
Munim is the same, with `munim` in place of `gamenight`.

## Preview
    python3 -m http.server 8000 -d website

## Editing the site
The block at the foot of `website/index.html` holds SHOW_PRAXIS, PHOTO, PHOTOS, SPOTIFY, LIKES and TOOLS. Empty items stay hidden.

## Tone
The site is about Mridul as a person, not a job application. No relocation or hiring lines. Dry humour is welcome. Governance, people and tools come before audit.

## Next, once the site is finished
- Turn on and test Munim's AI agent, add a rate limit, then describe it on the site. Mridul asked to be reminded.

## Rules
- No client names, and nothing that hints at one. No EY screenshots, internal names or logos.
- Only state facts Mridul has confirmed. He shaped, tested or rolled out the EY tools; he did not code them. He maintained the file sharing platform, he did not build it.
- No phone numbers or other people's contact details in images.
- Munim is an original product. Do not copy screens, names or methods from any firm's internal tools.
- Munim's demo data stays made up. `src/lib/data.ts` and `financials.ts` are the original demo files; leave them as they are.
- Never commit an API key. Munim's live AI is off unless `.env.local` sets it.
- Motion: short, answers a tap, off under reduced motion.
