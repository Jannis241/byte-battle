# Using Byte Battle

Byte Battle is built for **learning to solve problems**, not just for collecting solved ones. This guide shows a good way to use it and explains every screen.

- [The learning loop](#the-learning-loop)
- [Problems page](#problems-page)
- [Roadmap](#roadmap)
- [The problem page](#the-problem-page)
- [The coach](#the-coach)
- [Hints, editorial and reference solutions](#hints-editorial-and-reference-solutions)
- [Run, submit and analysis](#run-submit-and-analysis)
- [Debugger](#debugger)
- [Learn: guides and study plans](#learn-guides-and-study-plans)
- [Mock interviews](#mock-interviews)
- [Together: pair programming, interviews and battles](#together-pair-programming-interviews-and-battles)
- [Stats, daily challenge and badges](#stats-daily-challenge-and-badges)
- [Playground, notes, lists and backup](#playground-notes-lists-and-backup)
- [Keyboard shortcuts](#keyboard-shortcuts)

---

## The learning loop

The fastest way to get good is a fixed routine for every problem:

1. **Pick the next problem from the roadmap.** The roadmap orders 151 problems into 18 topics (like NeetCode). Each topic builds on the ones before it. Inside a topic, the problems go from easy to hard.
2. **Read the topic's guide first.** Every guide explains the pattern with small code examples and links the problems that train it.
3. **Try for 15–25 minutes on your own.** Write a correct solution first, even a slow one.
4. **Stuck or too slow? Ask the coach.** It reads your code, tells you what your approach is and where its weak spot is, and gives you one guiding question. If that is not enough, it reveals the problem's hints one at a time. Take only as many as you need.
5. **Submit.** A wrong answer shows the failing input. *Use as test case* puts that input into the test cases, so you can run it or step through it with the debugger.
6. **After it is accepted, read the editorial.** It walks through every approach from brute force to optimal, with complexities and the most common mistakes. Then look at *Analyze complexity* to see how your solution scales.
7. **Come back later.** Re-solving a problem a few days later, without hints, is what makes the pattern stick. Mark such problems with a ★ or put them into a list.

---

## Problems page

The list of all problems with search and filters (difficulty, status, topic, your lists). *Pick one* opens a random unsolved problem from the current filter.

The sidebar on the right has three cards:

- **Continue learning** – the next problem on your roadmap.
- **Daily challenge** – one problem per day. It keeps a streak.
- **Progress** – your solved problems per difficulty.

## Roadmap

The roadmap is a map of 18 topics, from *Arrays & Hashing* to *Math & Geometry*. The lines show which topics build on which. Each topic is in one of four states:

- **not yet** – its prerequisites are less than half solved;
- **ready** – its prerequisites are at least half solved;
- **in progress**;
- **done**.

The card at the top always shows the recommended next problem. Click a topic to see its problems, its guide and your progress in it.

## The problem page

The left side has these tabs:

| Tab | What it is |
| --- | --- |
| **Description** | The task, examples, constraints and time limits. At the bottom: the target complexity (hidden until you open it) and three hints. |
| **Coach** | Feedback on your current code (see below). |
| **Editorial** | Intuition, every approach with its complexity, common mistakes, and reference solutions in Python, Rust and C. |
| **Submissions** | Every submission you made. Click one to see it, or load its code back into the editor. |
| **Notes** | Your own notes for this problem. |
| **Result** | The last submission's verdict (after you submit). |

On the right is the editor, with the language switch. Below it is the console, with your test cases and the run results. The bar at the top has *Debug*, *Run* and *Submit*. It also shows a ★ to mark the problem, *Lists*, and the topic chip, which links back to the roadmap.

## The coach

The coach looks at the code in your editor **without running it**. It works out what your approach is and how it compares with a good solution.

**What it shows:**

- **Your approach** – the estimated time complexity, what drives it, and which tools the code uses. For example: *“loop over `nums` (line 3), then nested loop (line 4)”*, or *“uses a hash map”*. Clicking a line number jumps to it in the editor. If your approach matches one in the editorial, the coach names it.
- **The verdict on speed:**
  - **Too slow** – it compares with the target complexity and puts numbers on it: *“With inputs up to 100,000, O(n²) means about 10¹⁰ steps, O(n) only about 10⁵.”*
  - **Almost there** – the difference is only a log factor.
  - **On track** – the speed is fine.
- **Weak spots** – hidden work inside loops. Examples: `x in list` or `list.pop(0)` in Python, `.chars().nth(i)` in Rust, `strlen` in a loop condition in C. Also: recursion that recomputes the same subproblems, and integers that may overflow.
- **After a failed submission:**
  - *wrong answer* – it points you to the edge cases;
  - *runtime error* – it explains the error, e.g. an index out of range, a `usize` going below zero in Rust, or a segmentation fault in C;
  - *compile error* – it explains the common causes;
  - *memory limit* – it suggests where to save memory.
- **Next step** – a ladder of tips, each a bit more concrete than the one before:
  1. a guiding question from the coach (it points at the idea without giving it away);
  2. Hint 1, Hint 2, Hint 3 of the problem, one click at a time;
  3. finally, the editorial approach that reaches the target, with a link.

  The coach remembers how many tips you have opened for each problem.
- **Common mistakes to check** – a checklist taken from the editorial. It opens by itself after a wrong answer or a runtime error.
- A link to the **guide** of the problem's topic.

After a submission, the *Result* tab shows the coach's one-line summary. Click it to open the coach.

The coach is a careful estimate, not a proof – it reads text, it does not execute anything. The judge has the last word. After an accepted submission, *Analyze complexity* measures how your code really scales.

The coach (and the editorial) are hidden during mock interviews and battles, and for the candidate in interview mode.

## Hints, editorial and reference solutions

- **Hints** build on each other: the first one points at the obstacle, the third one almost describes the solution.
- The **editorial** of every problem has the same structure:
  - *Intuition* – the key idea in plain words;
  - *Approaches* – usually brute force first, then better ones, each with complexity;
  - *Common mistakes*;
  - *Reference solutions* in all three languages, commented and following the editorial's best approach.
- The **target complexity** at the bottom of the description tells you what to aim for, without telling you how.

## Run, submit and analysis

- **Run** (`Ctrl/⌘ + '`) runs your code on the test cases in the console. You can edit them, add more (`+`) or reset them to the examples.
- **Submit** (`Ctrl/⌘ + Enter`) runs all hidden tests, including large inputs. The large tests are designed so that only a solution with the target complexity passes.
- The verdicts:
  - *Accepted*
  - *Wrong Answer* – with the failing input, your output and the expected one;
  - *Time Limit Exceeded* – with the last executed input;
  - *Runtime Error*
  - *Compile Error* – with the compiler's message;
  - *Memory Limit Exceeded*
- After an accepted submission you see:
  - **Runtime and memory** next to the reference solutions in all three languages, measured on your computer;
  - **Analyze complexity** – runs your solution on growing input sizes and fits the curve: *O(n)*, *O(n log n)*, *O(n²)* …;
  - the **next problem** of the topic.

## Debugger

1. Click left of a line number to set a breakpoint (a red dot).
2. Select a test case in the console.
3. Click **Debug**.

The debug panel shows the call stack, the variables (expand lists, maps and objects), the program's output and finally the verdict for this test case. It also has these controls:

| Control | Key |
| --- | --- |
| Continue | F5 |
| Step over | F10 |
| Step into | F11 |
| Step out | ⇧F11 |
| Stop | ⇧F5 |

Python debugging is built in. Rust and C need LLDB (see [INSTALL.md](INSTALL.md)).

## Learn: guides and study plans

- **17 guides** explain the patterns behind the problems: hash maps, two pointers, sliding window, binary search, stacks, linked lists, trees, tries, heaps, backtracking, graphs, union-find, dynamic programming, greedy and intervals, bit manipulation, prefix sums, and math and geometry.
- **Study plans** are fixed sequences of problems with progress:
  - *Interview Essentials* – 70 classic problems across all patterns;
  - *Dynamic Programming*;
  - *Graphs and Trees*;
  - *Quick Start*.

## Mock interviews

**Mock** starts a timed interview: choose the number of problems, the difficulty and the time. During the interview, the editorial, coach, hints and your old submissions are hidden, just like in a real interview. At the end you get an evaluation: what you solved, how long it took, and how many attempts you needed.

## Together: pair programming, interviews and battles

Two computers in the same network can connect without any server (setup: [INSTALL.md](INSTALL.md#playing-with-someone-else-over-the-network)). One person hosts and the other joins with the 6-digit code. Then:

- **Pair programming** – one shared editor:
  - you see the other person's cursor;
  - you can chat;
  - your run results are shared.
- **Interview mode** – one person is the interviewer:
  - the candidate cannot see the editorial;
  - the interviewer reveals hints one by one.
- **Battle** – both of you solve the same problem against the clock:
  - countdown, time limit, several rounds, penalties for wrong submissions;
  - live progress of the opponent;
  - both solutions side by side afterwards;
  - a history of all battles.

## Stats, daily challenge and badges

- **Stats** shows:
  - solved problems by difficulty;
  - acceptance rate;
  - your streak and an activity heatmap;
  - progress per topic;
  - the languages you use.
- **Daily challenge** – a new problem every day, with a streak calendar.
- **Badges** – milestones such as a first solved hard problem, streaks and solving in all three languages.

## Playground, notes, lists and backup

- **More → Playground** runs whole programs with your own standard input, in any of the three languages.
- **Notes** (a tab on every problem) and **lists** (★ favorites and your own lists, from the *Lists* menu on the problem page) help you plan repetitions.
- **Settings → Export / Import** saves all of your progress into one file, or restores it. It covers submissions, drafts, notes, lists and battles.

## Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Run | `Ctrl + '` (macOS: `⌘ + '`) |
| Submit | `Ctrl + Enter` (macOS: `⌘ + Enter`) |
| Debugger | `F5` continue · `F10` step over · `F11` step into · `⇧F11` step out · `⇧F5` stop |
| Vim mode | *Settings → Vim mode* (motions, operators, `:` commands) |
