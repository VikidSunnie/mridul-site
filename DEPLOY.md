# Putting the site on Vercel

The `website` folder is the whole site. It's plain HTML with no build step. GameNight and Munim are already inside it, as ready-made demo builds.

## Option 1: drag and drop (about 2 minutes, no GitHub)
1. Run `npm i -g vercel` once, then `cd website` and `vercel`.
2. Log in when it asks. Accept the defaults. When it asks for the framework, choose "Other". Leave the build command empty and the output directory as `.`.
3. It gives you a preview link. Run `vercel --prod` to make it live.

## Option 2: GitHub (best if you'll keep editing)
1. Make a new GitHub repository and push the `website` folder to it.
2. On vercel.com, go to Add New, then Project, and import the repository.
3. Set Framework Preset to "Other". Leave the build command empty and the output directory as `.`, or set Root Directory to `website` if you pushed the whole portfolio folder.
4. Every push from then on updates the live site.

## After it's live
- **Custom domain:** in your Vercel project, go to Settings, then Domains.
- **Link previews:** `index.html` has `og:image` set to `img/me.jpg`. LinkedIn and WhatsApp need the full address, so change it to `https://your-domain/img/me.jpg`.
- **Check the apps:** open GameNight and Munim from the Builds section on the live site.
