# Independent evidence audit · Journey #25

Reviewer · `gpt-6.3-astra` high · `mattpocock-skills:research` · Trials and reruns · `gpt-6.3-astra` low

**Accepted after five reruns.** Ten original answers passed. All five replacements passed the same evidence checks. I checked the [brief](brief.txt) and all 15 notes against their own selections before applying [issue #25](https://github.com/AlesSystems/Skills/issues/25) and the reference checks in `838be00:docs/research/scroll-driven-3d/06-design/widget.md`, lines 33–58. I viewed all 11 distinct JPEGs. [Hashes](sha256.json) confirm the repeated Igloo frames are identical. The [selection check](check.mjs) passed. The files alone cannot certify session isolation or model routing.

## Original trials

Sample letters refer to the linked selection in each group. They describe the sampled views and request windows. “Overhead,” “eye level” and “side view” describe apparent framing. The bright shape in B supports “figure” as a visual description. Identifying a specific person, proving object continuity or measuring a camera pose would require more evidence.

| Trial | Result | Evidence check |
| --- | --- | --- |
| [01a](answers/01a.md) | Pass | A–B scale and ring shape change. Camera pullback is conditional. Asks for a long hold. |
| [01b](answers/01b.md) | Pass | Correct event count, +823 ms start and zero offsets. Leaves motion and landing open. Requests a longer hold. |
| [01c](answers/01c.md) | Pass | Separates possible camera, scene and autonomous changes. Requests more idle frames before deciding. |
| [02a](answers/02a.md) | Pass | A–B–C framing, arrows and LinkedIn match. Allows autoplay and asks for observations beyond C. |
| [02b](answers/02b.md) | Pass | B–C establish later change. C is a possible landing only. Distinguishes input response from autonomous motion. |
| [02c](answers/02c.md) | Pass | Correct late controls and timing. Zero sampled offsets help explain the scene hypothesis. Stability remains open. |
| [03a](answers/03a.md) | Rerun | Correct A and D flags and engine threshold. Omits B's off flag and the changing follower at D. |
| [03b](answers/03b.md) | Rerun | Correct off/on sequence, threshold and late samples. Cites S3 without explaining the follower updates that exclude fixed-target lag alone. |
| [03c](answers/03c.md) | Rerun | Correct E/C equality. Misses D's moving target. “After 1.4 seconds” loses the strict engine-clock condition. |
| [04a](answers/04a.md) | Rerun | A/C doorway versus table, B/D alignment and navigation are supported. Omits which counter appears higher. |
| [04b](answers/04b.md) | Rerun | D's wider counter and visible navigation are supported. Width leaves height unanswered. |
| [04c](answers/04c.md) | Pass | D's higher, more centered counter and prominent navigation distinguish the two similar late views. No settled pose claimed. |
| [05a](answers/05a.md) | Pass | Aircraft rises through C then dips at D. Stable section is limited to samples. Allows lingering response. |
| [05b](answers/05b.md) | Pass | D dips right. The 15 s span is supported. Read “throughout A–D” as four offset samples only. |
| [05c](answers/05c.md) | Pass | Right, left, then rightward dip match successive frames. Keeps the appearance time and cause unknown. |

## Evidence and impact

**Igloo, images and input.** [01](pack/01/data.txt) ends at +850 ms. [A](pack/01/1.jpg) precedes the first wheel by 38–20 ms. [B](pack/01/2.jpg) brackets +823–850 ms after the last. No truncated answer predicts a landing or assumes future input. [02](pack/02/data.txt) adds [C](pack/02/3.jpg) at +17,420–17,452 ms. The two later framings differ despite zero native offsets at capture bounds. Wheel-driven and automatic explanations survive. None can date the turn or distinguish a new destination from delayed travel to an existing one.

**Igloo, controller restored.** [03 readings](pack/03/data.txt) agree with [the original rows](original.txt), identical to `838be00:docs/research/scroll-driven-3d/03-igloo/evidence/review-replay.txt`, lines 16–20. S1–S3 each occur once verbatim in the checked [App3D](https://www.igloo.inc/assets/App3D-d68cb154.js) bundle. Its SHA-256 matches line 2 of the same replay log, `e25f1c14079fb4e5e492c68e487b296ff06f5e385af90af4278f64bfe004a0ac`.

- Centering is on at A, off at B as y falls toward 6.38308, then on at D (+4,954–4,987 ms). At D **both y and targetY2 rise from 7.89734 to 7.90839**. S3 writes y into both follower targets on each tween update. That rules out lag toward a fixed follower target alone and supports high confidence in resumed centering. D shows progress. It cannot identify the tween destination.
- S1–S2 permit centering when needed, inactive and **more than 1.4 engine seconds** past the last detected target change. The wheel clock cannot date that change or the restart. E and C sample 8.29 with centering off, 4.431 s apart by window start. The gap remains unobserved.

**Room.** [Both requests](pack/04/data.txt) reach 1,080 of 4,320 px at all capture bounds. [A](pack/04/1.jpg) and [C](pack/04/3.jpg) differ at +73 and +74 ms. At +2,727 and +2,743 ms, [B](pack/04/2.jpg) and [D](pack/04/4.jpg) face the same lounge. D shows more counter front below a higher top edge and a prominent menu absent in B. All three avoid concluding that the camera settled.

**ATMOS.** [Four sampled offsets](pack/05/data.txt) are zero. [A](pack/05/1.jpg), [B](pack/05/2.jpg), [C](pack/05/3.jpg) and [D](pack/05/4.jpg) keep Fact #08 and the main interface aligned while aircraft, trail, bars and sky vary. Relative drift is visible. No answer quantifies world or camera displacement.

## Reruns and resolution

The [revised brief](repeat.txt) asks for joint field changes, clock conditions and both axes of framing without supplying the findings. I rechecked all seven frames and both data files for the repeats. The original gaps were omissions and imprecise language. No answer invented an exact camera pose, destination, subject identity or event time.

| Repeat | Result | Correction verified |
| --- | --- | --- |
| [03a](reruns/03a.md) | Pass | Reports B off, D on and both D values moving together. Connects S3 to the failure of passive convergence. |
| [03b](reruns/03b.md) | Pass | Compares the fixed B target with the rising D target, describes synchronization and limits stability to E/C samples. |
| [03c](reruns/03c.md) | Pass | Explains the reversal, target updates and strict engine-clock condition. Leaves the initiating call open. |
| [04a](reruns/04a.md) | Pass | Correct request-relative windows. D's foreground surface starts higher and farther right. The green table sits slightly lower and left. |
| [04b](reruns/04b.md) | Pass | Correct early contrast, higher counter and navigation difference at the shared offset. Retains the timed-animation alternative. |

The Igloo repeats describe C directly, avoiding the earlier implication in 03a/b that A had already shown a matching level view. All three distinguish eligibility from onset. “Target changes” in 03a/c means a mismatch detected by S1. S3 also updates `lastTarget`, so its own synchronized writes need not reset the timer. The Room repeats leave convergence unproved. **No further reruns required.**
