# Privacy Policy for ReConText

**Last Updated:** 2026-12-03

ReConText is a personal, self-hosted project. Each deployment is run by its owner and signs in only the GitHub accounts that owner allows. This policy explains what the software stores and why.

## 1. What Is Stored

- **Your GitHub profile:** login, name, email address and avatar URL, to identify you.
- **Your ideas:** the text you save, which project it belongs to, its status and when it was created, changed and closed.
- **Your projects:** the name, description and visibility of each GitHub repo the app can see, plus projects you create yourself.
- **Sign-in sessions:** a session record and a signed cookie in your browser, so you stay signed in.
- **API tokens:** only a SHA-256 hash and a short prefix of each token. The token itself is shown once and never stored.

## 2. GitHub Access

Sign-in uses a GitHub App with read-only access to repository metadata (names, descriptions, visibility) and your email address. ReConText cannot read or change your code. GitHub's access and refresh tokens are stored so repos can sync in the background.

## 3. Where It Lives

Data is stored in the deployment's own Postgres database (Neon) and the app runs on the deployment's own host (Vercel). Nothing is sent to anyone else, except GitHub when listing your repos.

## 4. No Advertisements or Trackers

ReConText has **no advertisements**, **no analytics** and **no third-party tracking**. The only cookies are the ones that keep you signed in.

## 5. Agents and the API

Agents and scripts you connect with an API token can read, add, change and delete your ideas, as you can. Revoke a token in Settings, Agent Access to cut off its access at once.

## 6. Removing Your Data

Delete ideas and projects from the app at any time; deleted ideas are removed for good. Revoking the GitHub App in your GitHub settings stops repo syncing. To remove your account and everything stored with it, ask the deployment's owner, who can delete it from the database.

## 7. The Website

The project website on GitHub Pages loads nothing from other sites except GitHub's public API, for the star, fork and download counts.

## 8. Contact

Questions about this policy can be raised through [GitHub Issues](https://github.com/qtremors/recontext/issues).
