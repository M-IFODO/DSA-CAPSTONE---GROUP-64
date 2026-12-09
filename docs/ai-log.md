# AI log and Build summary for Group- 64

## How we used AI

We used an AI coding tool throughout this project, in small steps, to save
time and to make our work more accurate. The AI drafted parts of our code
and parts of our documents, including the first drafts of this log. After
each draft, we reviewed it, ran it, checked it by hand, fixed what was
wrong, and rewrote the wording ourselves. The entries below describe what
we asked, what came back, and what was wrong.

## Summary

This is our Group 64 event ticketing capstone.
It has a plain JavaScript website, a Node.js API and a SQLite database.
The work was split into nine Builds and merged into `main` through pull requests.
Different team members contributed at different steps of the project;

AI was used in small steps and the output was checked.
Public signup once let a person choose an organizer role; it now makes attendees only.
Build 8 tests failed while they relied on Builds 5 and 7, which were not merged yet which was addressed adequately.

## Build AI logs

- Build 1: [AI log](ai-log/ai-log-build-1.md)
- Build 2: [AI log](ai-log/ai-log-build-2.md)
- Build 3: [AI log](ai-log/ai-log-build-3.md)
- Build 4: [AI log](ai-log/ai-log-build-4.md)
- Build 5: [AI log](ai-log/ai-log-build-5.md)
- Build 6: [AI log](ai-log/ai-log-build-6.md)
- Build 7: [AI log](ai-log/ai-log-build-7.md)
- Build 8: [AI log](ai-log/ai-log-build-8.md)
- Build 9: [AI log](ai-log/ai-log-build-9.md)

## How the Builds were merged

This order and these dates come from `git log --merges --date=short --format="%ad | %s"`.
The author names and handles come from `git shortlog -sne` and the commit records.

1. **2026-12-04 — PR #1, Build 2:** `sabbathjacob03-source/build-2`; Git shows `sabbathjacob03-source` as the commit author. (Davidson Orji)
2. **2026-12-06 — PR #2, Build 8:** `UNIQUE1234567890/Build-8`; Edekere Peculiar.
3. **2026-12-07 — PR #3, Build 1:** `M-IFODO/build-1`; the author is Njoku Ifeanyi (`aify6`).
4. **2026-12-07 — PR #4, Build 4:** `M-IFODO/build-4`; the author is Joy Ebube Iwedike.
5. **2026-12-07 — PR #5, Build 5:** `M-IFODO/build-5`; author shown as M-IFODO.
6. **2026-12-07 — PR #6, Build 9:** `M-IFODO/build-9`; author shown as M-IFODO.
7. **2026-12-07 — PR #7, Build 3:** `M-IFODO/build-3`; author shown as M-IFODO.
8. **2026-12-08 — PR #8, remove-event-ui:** removed the React folder so the site could use plain HTML, CSS and JavaScript.
9. **2026-12-08 — PR #9, Build 6:** `M-IFODO/build-6`; author shown as M-IFODO.
10. **2026-12-08 — PR #10, Build 7:** `M-IFODO/build-7`; the author shown as Akasawua Prosper Godspower. 

Enigma and M-IFODO are the same person. We use M-IFODO here, though the older Git history still contains both names. Builds 2 and 8 were merged before we reviewed them. Build 8 assumed Builds 5 and 7 were already present, so many tests failed until those builds were added. The owners of Builds 7 could not push because of PC problems. All the Builds landed close together, so the history is not one clean step per Build. 

Because the AI produced first drafts, several Builds needed fixes when
they were merged. Each fix is described in that Build's entry.

## What we checked by hand at the end

We saw the typing effect on the live page after asking for it again. We saw both login and sign-up forms together and asked for a switch; we did not record checking the finished switch. We also saw that the staff page header button was misaligned and asked for it to be lined up. We did not record a final check of that alignment. We did not try a ticket scan in the browser. 

## What is still missing

The website now has waitlist join and offer controls, and the tickets page shows a refund preview before confirming cancellation. The API does not return a ticket token or code to the tickets page, so it cannot display a scannable ticket code. There is no `public/js/qr.js`, so QR encoder was not made. 
