# UX Psychology: Behavioral Design

> How people **decide**, not just how screens **look**. Our screens are technically clean
> (tokens, states, a11y) but behaviorally flat. This doc adds the missing layer: six
> psychology principles, each mapped to a real screen with a concrete before/after and the
> file that needs to change.
>
> **Audience:** anyone designing or building an onboarding, auth, paywall, empty-state,
> or upgrade flow. Enforced via [`.claude/rules/ui.md`](../.claude/rules/ui.md) →
> "Behavioral UX". Referenced by the `frontend-designer` and `screen-builder` skills.

## Why this exists

Users are busy, skeptical, and often on a phone between other things. Every extra decision,
every cold empty form, every "sign up to see anything" wall is a reason to close the tab.
These six principles reduce friction and build commitment **without** dark patterns - we
frame honestly, we never fabricate scarcity, and we never hide a real cost. The goal is that
the easy path is also the honest path.

---

## The six principles at a glance

| #   | Principle                | One-line rule                                                                      | Primary surface                                 |
| --- | ------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1   | **Smart Defaults**       | Pre-select the most common choice; never hand out a blank form                     | Personal + Team onboarding                      |
| 2   | **Goal Gradient**        | Never start a user at 0% - count what they've already done                         | Onboarding step indicators                      |
| 3   | **Reciprocity**          | Give real value _before_ asking for signup/payment                                 | Signup, pricing, dashboard preview              |
| 4   | **Endowment / IKEA**     | Let users build something before they commit; button says "Continue" not "Sign up" | Signup, personal onboarding                     |
| 5   | **Loss Aversion**        | Frame prompts as what they'll _lose_, not just what they'll gain                   | Upgrade prompts, usage limits, expiring invites |
| 6   | **Contrast / Anchoring** | Control the first number a user sees; never show a price in isolation              | Pricing, subscription, seat billing             |

---

## 1. Smart Defaults: kill decision fatigue

**The science.** Columbia jam study: 24 flavors → 3% bought; 6 flavors → 30% bought. More
choice = harder, not better. And 70 to 90% of users never change a default - they read it as
a _recommendation_. A smart default turns "fill this out from scratch" into "scan and adjust."

**The gap.** `PersonalOnboardingScreen.tsx` step 0 (project type) has **no default** - the
user faces a cold Template-vs-Blank choice. The template setup requires a **start date with no
default**. `TeamOnboardingScreen` does better (timezone → `America/Chicago`, plan → `free`,
role → `member`) - extend that discipline everywhere.

| Before                                              | After                                                                                                                                                                 |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Step 0: two unselected radio cards, "Next" disabled | "Start from a template" pre-selected (it's what ~80% of new users pick), most-popular template pre-set, start date defaulted to **today**, "Next" enabled immediately |
| Button: "Search open items"                         | Button: **"View 12 open items"** - the CTA states the payoff that already exists                                                                                      |
| Manual entry: empty date/time row                   | First row pre-filled with the user's most likely next entry (today, sensible default values)                                                                          |

**Rules**

- Every selection field ships with the statistically-most-common option pre-selected.
- Dates default to a sensible value (today, or last-used-value), never empty.
- CTA labels state the _result_, not the _action_ - "View 12 open items", "Invite 4 members",
  not "Search" / "Send".
- If you can't justify a default, that's a signal the field may not belong in onboarding at all.

**Honesty guard:** a default is a recommendation, so only default to what genuinely fits most
users. Don't default to the paid tier or the option that benefits us over the user.

---

## 2. Goal Gradient: never start at zero

**The science.** Car-wash loyalty study: a card needing 8 stamps was completed ~2× more often
when printed as "10 stamps, 2 already filled" vs "8 blank stamps." Same work, different
starting line. The closer people feel to done, the faster they move. LinkedIn's profile-
strength meter is never at 0%.

**The gap.** Both onboarding wizards render `StepIndicator` starting at **step 0** with no
completed steps - the user reads "you haven't started, lots ahead." Deflating.

| Before                                                 | After                                                                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Wizard opens on step 0 of 3, nothing checked, "0 of 3" | Account creation counts as **step 1 already complete** → user lands on "step 2 of 3", first circle is a green check |
| Progress bar at 0%                                     | Progress bar at **~33%** on arrival - momentum, not a cold start                                                    |
| Team summary step: dry recap                           | Frame as "You're 90% set up - one tap to go live"                                                                   |

**Rules**

- The first thing a user did (signed up, accepted an invite, picked a plan) is **step 1, done**.
  The wizard opens already partially complete.
- Progress indicators (`StepIndicator` in `PersonalOnboardingScreen` / `TeamOnboardingScreen`)
  must never display 0% or "step 0". Reframe the entry action as the first completed step.
- Profile/setup completeness meters (member profile, workspace config) start above zero and
  show the _next_ concrete action to raise it.

**Honesty guard:** the head start must reflect something the user actually did (signed up,
accepted an invite). Don't invent phantom completed steps for work that doesn't exist.

---

## 3. Reciprocity: give value before you ask

**The science.** Cialdini's most powerful lever. Free grocery samples lift purchases up to
2,000%. Give first and people feel an unconscious pull to reciprocate. The failure mode is the
"sign up to see your results" wall - holding the user's own output hostage behind a form.

**The gap.** Signup asks name/email/password **before** the user experiences anything. The
public dashboard/preview story is exactly the "analyze then blur the report" pattern - we
should show a real (partial) taste first.

| Before                                                            | After                                                                                                                                                |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marketing → "Sign up to build your workspace" → empty signup form | Let a visitor build a preview (template + a few items) and _see their real populated view_ first, then "Save your workspace - create a free account" |
| Dashboard gated entirely behind login                             | Public demo dashboard with real-looking sample data; signup to make it _your_ workspace                                                              |
| Team trial: pay to see the analytics dashboard                    | Show a populated sample analytics dashboard, then convert                                                                                            |

**Rules**

- A first-time visitor should reach a genuine "aha" (a rendered view, a populated dashboard)
  **before** any signup wall.
- When gating is unavoidable, show a _partial_ real result (score/top issues/what passed),
  not a blurred placeholder. The taste must be genuinely useful.
- Signup is the moment you _save_ value the user already created - not the toll to enter.

**Honesty guard:** the preview must be real, not a bait screenshot. If we show an analytics
dashboard, the numbers should be plausible sample data clearly framed as a demo.

---

## 4. Endowment / IKEA Effect: let them build before they commit

**The science.** People value what they build (IKEA effect) and what they feel they own
(endowment effect) far more than an identical thing handed to them. Duolingo has you pick a
language, set a goal, and finish a lesson _before_ the signup screen - by then you won't throw
that away. The tell is the button: it says **"Continue"**, not "Sign up."

**The gap.** `Signup.tsx` presents an empty name/email/password form with a **"Sign up"**
button and nothing the user has created - closing the tab costs them nothing.

| Before                                          | After                                                                                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Empty signup form, button "Sign up"             | User first picks a template / adds a first item / sets a color, sees their workspace populate, _then_ an email+password step with button **"Continue"** |
| Team: create account → then configure workspace | Reorder so the owner names the workspace, adds a project, picks a plan **first**; account creation is the "save what you built" step                    |
| "Sign up" everywhere                            | "Continue" / "Save my workspace" / "Go live" on the commit step                                                                                         |

**Rules**

- Front-load the _building_ (template, first item, color, workspace name, first project) ahead of
  the credentials step wherever the architecture allows.
- The commit button reads **"Continue" / "Save …"**, not "Sign up", once the user has built something.
- Preserve in-progress work across the auth boundary - never make the user re-enter what they
  already configured pre-signup. (Persist to local state / draft, hydrate after auth.)

**Honesty guard:** don't trap work behind signup as a _hostage_ (that's principle 3's failure
mode) - the point is to let them build and keep it, not to weaponize sunk cost.

---

## 5. Loss Aversion: frame the loss, not just the gain

**The science.** Kahneman: losing hurts ~2× as much as gaining feels good. A screen that sells
what a user _could gain_ uses the weaker motivator. Status-quo bias means people protect what
they already have. "Maybe later" is a frictionless escape; make the cost of inaction visible.

**The gap.** Every upgrade/paywall (`OnboardingEntryScreen`, `SubscriptionScreen`,
`PricingScreen`, `PricingCard`) uses **pure gains framing** - checkmark feature lists. No screen
surfaces what the user _loses_ by staying free or by ignoring an action.

| Before                                               | After                                                                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Pro card: "✓ Ad-free ✓ Team sharing" + "Maybe later" | "On Free, ads stay on every screen and your team can't see your projects. Pro removes both." Dismiss reads "I'll risk it" |
| Team sharing sell: "Share your workspace"            | "Your team can't see your projects. 3 people are waiting on your workspace."                                              |
| Usage/quota: neutral count                           | "You're 1 record away from your Free plan limit - new items will stop syncing tomorrow." (loss = work that stops saving)  |
| Pending invite: passive                              | "This invite expires in 4h. Let it lapse and you keep your current seat count."                                           |

**Rules**

- For retention-critical prompts (team sharing, trial expiry, expiring invites), lead with the
  concrete thing at risk (visibility, saved work, an active seat), then the fix.
- Replace frictionless "Maybe later" with a label that names the risk ("I'll risk it",
  "Stay on Free") **only where the risk is real**.
- Use the product's real stakes - hitting a plan limit, losing access, an expiring invite - these
  are genuine losses, not manufactured urgency.

**Honesty guard:** never fabricate a loss. Only frame a loss that will actually happen (a limit
really is reached; an invite really does expire). Manufactured countdowns and fake scarcity are
banned.

---

## 6. Contrast / Anchoring: control the first number

**The science.** The brain evaluates every number relative to the one just before it. $50/mo
feels expensive alone; shown right under a $1,900 laptop as "just 2.6%", it barely registers.
Restaurants anchor with a $90 steak so the $40 salmon feels reasonable.

**The gap.** `PricingScreen` / `OnboardingEntryScreen` show Free / Pro ($2.99) / Team (flat
plans by seat count, from $60/mo) as three equal side-by-side cards. No anchor is set, so $2.99
and the team plan are each judged in isolation. Team pricing (Starter $60/mo up to 25, Growth
$150 up to 75, Business $350 up to 200) is presented without a reference frame.

| Before                        | After                                                                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pro shown alone as "$2.99/mo" | Anchor first on the value: "Less than one coffee a month, $2.99" or place it visually beside the team plans so it reads as trivial                   |
| Team plan price cold          | Anchor against the alternative it replaces: "vs. spreadsheets, scattered docs, and manual status chasing", then "Starter $60/mo for up to 25 people" |
| Annual vs monthly unframed    | Show monthly price first as the anchor, then annual (two months free) as the "you save" contrast                                                     |
| Flat plan price cold          | Break it to a per-person frame: "$60/mo for a 25-person team is about $2.40 per member, a fraction of one hour of anyone's time"                     |

**Rules**

- Never present a price in isolation. Establish the anchor first - a higher tier, a per-person
  breakdown, or the real-world cost being replaced.
- Order matters: the first number on the screen becomes the ruler. Put the most favorable honest
  anchor first (annual→monthly, total→per-seat, replaced-cost→price).
- Break big numbers into small honest units (a per-seat monthly cost; $600/yr shown as $50/mo).

**Honesty guard:** the anchor must be a _true_ comparison (a real higher tier, a real per-seat
figure, a real replaced cost). Don't invent a fake "was $99" strike-through.

---

## Applying this to a new screen (checklist)

When you design or build any onboarding, auth, paywall, empty-state, or upgrade screen, run it
against these before shipping:

- [ ] **Defaults:** every field pre-selected with the most common option; no empty date pickers;
      CTAs name the result, not the action.
- [ ] **Progress:** no 0% / step-0 starts; the entry action counts as step 1 complete.
- [ ] **Reciprocity:** the user hits a real "aha" before any signup/payment wall; gated previews
      show a partial _real_ result, never a blur.
- [ ] **Endowment:** building precedes credentials; commit button says "Continue"/"Save …";
      in-progress work survives the auth boundary.
- [ ] **Loss framing:** retention/action prompts lead with the concrete thing at risk (real,
      never fabricated); no frictionless "Maybe later" where a real cost exists.
- [ ] **Anchoring:** no price shown in isolation; a true anchor is set first; big numbers broken
      into small honest units.
- [ ] **Honesty:** every principle above passes its honesty guard - no dark patterns, no fake
      scarcity, no hostage-held output.

## Where this is enforced

- **`.claude/rules/ui.md`** → "Behavioral UX" section: the short, enforceable rules.
- **`frontend-designer` skill** → design specs must include a "Behavioral UX" note per screen.
- **`docs/testing/features/onboarding.md`** → UX-psychology test criteria (defaults, non-zero
  progress, value-before-signup).
- This doc → the full rationale, science, and product-specific before/afters.
