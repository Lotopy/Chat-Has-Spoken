# Chat Has Spoken

**What if you could ask Twitch chat a question and hear everyone answer together?**

<p align="center">
  <a href="https://github.com/Lotopy/Chat-Has-Spoken/raw/refs/heads/main/promo/Chat-Has-Spoken.mp4"><img src="promo/demo.gif" width="288" alt="A knight dies carrying 12 health potions. Chat asks if the streamer is saving them for the afterlife."></a>
</p>

**[Watch the 20-second concept video with sound](https://github.com/Lotopy/Chat-Has-Spoken/raw/refs/heads/main/promo/Chat-Has-Spoken.mp4)** · [Download v0.1.0 ZIP](https://github.com/Lotopy/Chat-Has-Spoken/releases/download/v0.1.0/Chat-Has-Spoken-v0.1.0-community.zip) · [Try the offline demo](#try-it-without-a-twitch-account)

The video uses scripted chat. In live mode, viewers type `!take`, AI combines their replies, and you approve the answer before it appears in OBS.

This is the first project I’m sharing like this! I built Chat Has Spoken because I wanted to give streamers a way to hear what their community thinks.

**Free for streamers, including monetized channels.** You can also fork it and share your own version for free. Please [read the community license](LICENSE) before redistributing it. Selling the software or charging for access requires separate written permission.

Imagine you've been stuck on the same boss for an hour. You could run a poll, but “keep going” doesn't tell you *why* people want you to stay, or what they'd do differently on the next run.

## What a round might sound like

**You ask**

“Do we give this boss another shot or play something else?”

**Viewers type their own answers in Twitch chat**

```text
!take ONE MORE you had him down to like 2 hp
!take please switch games i can't watch that cutscene again
!take drink some water first lol
!take run it back but stop panic rolling
!take we've been here an hour we gotta see how this ends
!take i'm begging you to play literally anything else
!take one more and then we call it
```

**Chat answers**

> Okay, one more. You had him down to like 2 HP and we've been here an hour. We gotta see how this ends. Grab some water first, and PLEASE stop panic rolling. Some of us are ready to switch games just so we never have to watch that cutscene again.

That's the idea. The close call, the advice and the people who are completely over it all make it into the answer. I'd love for you to be able to recognize your own chat in it.

## How it works

1. **Ask a question** and open a timed round. Viewers opt in with `!take`. Ordinary chat stays out of the summary.
2. **Get one reply.** When the round closes, OpenAI combines the accepted answers into a draft. The goal is to keep the humor and the disagreement, even when most viewers agree.
3. **You get the last word.** Review the draft privately. Approve it for your OBS overlay or discard it. Nothing posts back to Twitch.

**What's working so far?** This is an early proof of concept (v0.1.0). The exchange above is an illustration. The offline demo uses a separate, scripted example and has automated tests. The live Twitch, OpenAI and OBS integrations still need real-world testing.

## Try it without a Twitch account

Install [Node.js](https://nodejs.org/) 22.15 or newer. Download and extract the source. No package installation is needed.

1. On Windows double-click **Demo.cmd**. On other systems run `node server.mjs` from the project directory with the live credentials unset.
2. Open [the local dashboard](http://127.0.0.1:4317). Check for **Offline demo**. Open the overlay in a second tab. It starts blank.
3. Click **Open round**. Eight scripted replies arrive immediately. Choose **Close early** or wait for the timer.
4. Inspect the sample answer. **Approve for OBS** reveals it in the second tab. **Clear overlay** removes it. Try rejecting a draft too.

The sample question and answer are fixed. Demo mode exercises the controls without Twitch, AI usage or a live audience. Stop the server with Ctrl+C.

## Try it on your channel

Use a test channel first. Live mode can incur API charges automatically when the timer ends, **before** you approve anything. Reset during collection to cancel. Reset after processing begins cannot undo an API request.

1. [Register a Twitch application](https://dev.twitch.tv/docs/authentication/register-app/) and get a [user access token](https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/) for the broadcaster with the `user:read:chat` scope. Use the matching client ID. The [token validation endpoint](https://dev.twitch.tv/docs/authentication/validate-tokens/) returns the numeric user ID. This prototype expects the reader and broadcaster to be the same account.
2. Copy `.env.example` to `.env` in the project folder. Fill in the client ID, raw token without a prefix, numeric ID, and your own [OpenAI API key](https://platform.openai.com/api-keys). Choose a text model available to the account that supports the Responses API. Set optional comma-separated blocked terms. Keep this file private.
3. Run `npm start` or `node --env-file-if-exists=.env server.mjs`. Check for **Twitch · connected**. Missing settings select demo mode. After a disconnect, revocation or reconnect request, check the credentials and restart. There is no automatic token refresh.
4. In OBS add a Browser source at `http://127.0.0.1:4317/overlay` on the same computer. Try 1280 × 720. **Never capture the dashboard.** Clear the overlay before stopping the app.
5. Announce the question and explain how replies are used. Example announcement below.

> Type !take followed by your answer to join. Accepted answers go to OpenAI to draft a collective reply that may appear on stream. Keep personal details out. First eligible answer per viewer counts.

## What to know before going live

- The first 500 eligible replies per round count. Each may contain up to 240 characters. Later submissions are skipped. Results represent participants only. There is no guarantee of accurate counts or representative coverage.
- Local checks reject some links, phone-like strings, instruction patterns and configured substrings. They can miss abuse and private information or reject innocent text. Deleted Twitch messages are not retracted automatically. Stop and reset a round if necessary.
- On close, the question and accepted text go to OpenAI in one request without attached chatter IDs. Text may itself identify people. The draft goes through output moderation and local checks. Failures block publication. **Always review both the question and the answer.** No text is sent back to Twitch.
- Data stays in process memory until reset or exit, apart from provider requests and browser display. The app does not save a chat log. Provider policies still apply. Use only on a trusted machine. Local processes can access the controls. Do not proxy the server to the internet.

## I'd love your feedback

I'd love to hear what you think, see how you use it, and work together to make it better. Feedback, ideas, bug reports, and contributions are all welcome.

**What would you ask your chat?** [Open an issue](https://github.com/Lotopy/Chat-Has-Spoken/issues/new) and share a question, a few made-up replies and what you think chat would say back. That would help me figure out what makes a response sound like a real community.

## Want to work on the code?

Run `node --test` with port 4317 free. Tests use mock providers and a temporary local server. No credentials required.

| File | Responsibility |
| --- | --- |
| round.mjs | Eligibility, deadlines, draft and approval state |
| providers.mjs | Twitch EventSub WebSocket and OpenAI requests |
| server.mjs | Local HTTP controls, timer and overlay feed |
| index.html | Dashboard and transparent overlay |
| app.test.mjs | Offline regression tests |

Good first contributions include handling Twitch deletions, reconnecting without losing a round, and measuring how well the summary preserves minority opinions. Include reproduction steps and tests with changes. Use invented messages in examples and remove tokens from logs and screenshots.

## Can I use this on a monetized stream?

**Yes.** Chat Has Spoken is free to use on monetized channels, including sponsored streams and subscriber-only content. You can earn money from your content. Your AI provider may still charge for API calls.

You can fork, modify and share the project for free under the [Chat Has Spoken Community License](LICENSE). Selling the software, bundling it in a paid product or charging for access to a hosted version requires separate written permission. This includes renamed and modified versions.
