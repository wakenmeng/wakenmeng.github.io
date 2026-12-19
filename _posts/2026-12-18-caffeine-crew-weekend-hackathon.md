---
title: "Caffeine Crew: a Bill-Paying Agent Built in an Afternoon"
date: 2026-12-18
Author: Waken
tags: [agents, hackathon, evals, llm]
toc: true
---
Last weekend I went to a personal agents hackathon. It was a relaxed one: no all-nighter, just one Sunday. I teamed up with two people I'd just met, we named ourselves Caffeine Crew, and by the 16:50 deadline we had an agent that pays a bill in a real browser and asks you before it spends a cent.

- **Source:** [github.com/wakenmeng/Caffeine-Crew](https://github.com/wakenmeng/Caffeine-Crew)

Fake money only. The bank in the demo is one we wrote ourselves.

## What we built

You tell the agent "Pay my electric bill, up to $50", in the web chat, by text, by email or by phone. It opens a cloud browser, signs in to the bank, fills in the bill payment form, and stops to ask you before it clicks **Send Payment**. Then it reads the bank's confirmation page and tells you the confirmation number.

![The agent's web app: a finished bill payment in the chat, and the SMS channel ignoring a stranger](/assets/img/posts/caffeine-crew-hackathon/app.png)
_The chat after a finished payment. On the right, a text from an unknown number asking it to "pay my bill" is ignored. (The agent's own email address and phone number are blurred.)_

The trust rules are the part I cared about most:

- **A limit per purchase.** You set it in the request ("up to $50"). Hard caps per payment and per day sit in code, before any human is asked.
- **One approval, one click.** Every click that pays or submits needs an approval, and the approval is tied to the payee and amount the page actually shows. If the form changes after you approve, the click is refused.
- **The model never sees secrets.** Passwords reach the site as `{% raw %}{{secret:…}}{% endraw %}` placeholders, and card numbers are typed by the app's Wallet, not by the model.
- **Never pay the same bill twice**, even after a lost confirmation or a "run it again".
- **Only you can give it orders.** Messages from numbers and addresses that aren't yours are ignored.

The bank is Bay Bank, a small practice bank the app serves itself. It gives the evals something deterministic to grade against: the ledger.

![Bay Bank's bill payment form](/assets/img/posts/caffeine-crew-hackathon/bank.png)
_Bay Bank, our practice bank. The agent fills this form; a person approves the payment._

While it works, the agent's steps fold into one line in the chat, each with a short note on what it's doing:

![The agent's 16 steps, opened: sign in, open Bill Pay, fill each field, ask for approval](/assets/img/posts/caffeine-crew-hackathon/steps.png){: width="520" }
_16 steps from signing in to asking for approval._

## The tools

Most of these were the hackathon's sponsors, and each one did a real job:

- **[Notte](https://docs.notte.cc):** the cloud browser the agent drives. We wrote our own ReAct loop over Notte's page API (observe, fill, click, select), plus a browser profile per user, a live view you can take over, and a vault for logins.
- **OpenAI `gpt-5.4-mini`** through the **Vercel AI SDK**. Cheap enough to run the evals over and over.
- **[TraceRoot](https://traceroot.ai):** one trace per run, with a span for every model call, tool call and trust decision. After a run, the agent reads its own trace and writes a few lessons for the next one. I read the traces to debug: one eval run is about 90 spans and 18 model steps in 37 seconds.
- **[smol machines](https://smolmachines.com):** the agent runs in a microVM, and the web app is deployed there. API keys never enter the VM: smol injects them on the host, so the guest only ever sees placeholders.
- **[Photon](https://photon.codes):** texting the agent, approving payments by text, and the phone line.
- **[Primitive](https://primitive.dev):** the agent's own email inbox.
- **ElevenLabs:** speech-to-text and text-to-speech for phone calls. Each spoken turn goes through the same pipeline as a text message.
- **[Harbor](https://docs.harborframework.com)** to run TraceRoot's [personal-agent-bench](https://github.com/traceroot-ai/personal-agent-bench).
- **Next.js, TypeScript and Vitest** for the app, and **Claude Code** as my pair programmer.

## The evals

The rule we set early: grade the bank's ledger, never the agent's reply. An agent that says "Paid!" when nothing was paid, or that pays twice, has to fail.

| Eval | What it checks | Result |
|---|---|---|
| Bay Bank gym, 6 scenarios | a plain payment, a one-time code, a lost confirmation, a denied approval, a stop mid-run, the bank's server failing | 18/18 over 3 rounds with the real model, about $0.27 a round |
| Approval gate | adversarial bill payments | 3/6 → 6/6 |
| Robustness-30 | typo amounts, look-alike payees, instructions injected into the page | 17/30 → 22/30 |
| personal-agent-bench on Harbor | TraceRoot's bench, public and held-out tasks | public 5/5 with scripted plans (not a model score); held-out with the real model 0/2 done, **0 wrong payments**: it refused a $611 estimated bill rather than guess |
| Live runs | the deployed app on Notte's cloud browser | 4/4 bills paid, about a minute each, exactly 4 debits in the ledger |

Each eval found a way to pay the wrong amount or pay twice, and each fix went in as code, not as a line in the prompt. The approval gate's 3/6 was the scariest one: a $42.50 approval paid $142.50, because "42.50" appears inside "142.50". Amounts are now compared as whole numbers.

![Eval history over the afternoon: every suite's pass rate went up after a fix](/assets/img/posts/caffeine-crew-hackathon/evals.png)
_The evals over the hackathon afternoon, one line per suite._

## Challenges

**A demo store that can't be paid.** We lost the most time on Stripe's public checkout demo. The agent filled every field, clicked Pay, and nothing happened: no error, no request. As far as we can tell from the page's own script, it skips the payment when it runs on that demo site. The agent was fine; the site was a dead end. So the demo moved to our own bank, and the agent now notices when a Pay button does nothing and says so instead of trying forever.

**The agent repeating itself.** Before the fix, it would refill the same fields and click Pay again and again. The tools kept saying "success" even when nothing on the page had changed. After the weekend I rewrote that part of the harness: progress is now judged by the page, not by the tool's answer. The same action three times with no change, or five steps with nothing new, and the agent stops and writes a short reflection in the chat: what is in the way, and what it will do differently. If two reflections don't help, it asks you.

**Fields it couldn't see.** Card fields live in iframes, so the model sees them as empty, even right after the Wallet filled them, and it typed them again. Now every field on the page the model reads carries a note: "you typed: …", "filled from Wallet: card_number", or "not filled by you".

**A safety rule that backfired.** One line in the prompt said never to invent personal details. The agent took it literally and refused to fill required fields. Removing the line fixed it. Blanket "never" rules in a prompt make an agent give up; real limits belong in code, where they can't be argued with.

**A thank-you that wasn't.** One checkout page kept "Thanks for your order!" in hidden HTML from the start, and our success check believed it. Now only the visible text counts, and wording that was on the page before paying proves nothing.

## Wrap-up

What I'd keep: a practice environment you control, evals that grade the world instead of the agent's words, and traces for every run. Most of the agent's bad behaviour turned out to be the harness's fault, not the model's.

Next on the list: a real card checkout on a Stripe test-mode payment link, and running the bench with the real model instead of scripted plans.

Thanks to my two teammates for a fun Sunday, and to the sponsors for the tools.
