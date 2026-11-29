A network has `n` nodes labelled `0` to `n - 1`. Each entry `links[i] = [from, to, time]` is a **one-way** link: a signal at node `from` arrives at node `to` after `time` milliseconds.

A signal is sent from node `source` at time `0` and is forwarded over every link as soon as it arrives. Return the time until **every** node has received the signal, or `-1` if some node never receives it.

**Constraints:**

- `1 <= n <= 10⁴`
- `0 <= links.length <= 3 · 10⁴`
- `links[i].length == 3`
- `0 <= from, to < n` and `from != to`
- `0 <= time <= 10⁴`
- `0 <= source < n`
